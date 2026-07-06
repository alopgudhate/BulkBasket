import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  NotificationChannel,
  NotificationUserType,
} from '../notification/entities/notification.entity';
import { NotificationsService } from '../notification/notification.service';
import { OrderCycleStatus } from '../order/entities/order-cycle.entity';
import { OrderCycleService } from '../order/order-cycle.service';
import { ResidentOrderService } from '../order/resident-order.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { Bid, BidStatus } from './entities/bid.entity';
import { BidAward } from './entities/bid-award.entity';
import { BidService } from './bid.service';

export interface RankedBid {
  bidId: string;
  vendorId: string;
  vendorName: string;
  totalAmount: number;
  submittedAt: Date | null;
  isLowest: boolean;
}

export interface AwardBidOptions {
  awardedBy: string | null;
  overrideReason?: string;
}

@Injectable()
export class BidAwardService {
  constructor(
    @InjectRepository(BidAward)
    private readonly bidAwardRepository: Repository<BidAward>,
    @InjectRepository(Bid)
    private readonly bidRepository: Repository<Bid>,
    private readonly bidService: BidService,
    private readonly orderCycleService: OrderCycleService,
    private readonly residentOrderService: ResidentOrderService,
    private readonly notificationsService: NotificationsService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async getRankedBids(orderCycleId: string): Promise<RankedBid[]> {
    const bids = await this.bidService.findAllForCycle(orderCycleId);
    const submitted = this.submittedSortedByTotal(bids);

    return submitted.map((bid, index) => ({
      bidId: bid.id,
      vendorId: bid.vendorId,
      vendorName: bid.vendor.name,
      totalAmount: Number(bid.totalAmount),
      submittedAt: bid.submittedAt,
      isLowest: index === 0,
    }));
  }

  async award(
    orderCycleId: string,
    vendorId: string,
    options: AwardBidOptions,
  ): Promise<BidAward> {
    const cycle = await this.orderCycleService.findOne(orderCycleId);
    if (!cycle) {
      throw new NotFoundException(`Order cycle ${orderCycleId} not found`);
    }
    if (cycle.status !== OrderCycleStatus.BIDDING) {
      throw new BadRequestException(
        'This cycle is not awaitable — bidding has already resolved',
      );
    }

    const bids = await this.bidService.findAllForCycle(orderCycleId);
    const submitted = this.submittedSortedByTotal(bids);
    if (submitted.length === 0) {
      throw new BadRequestException('No submitted bids for this cycle');
    }

    const targetBid = submitted.find((bid) => bid.vendorId === vendorId);
    if (!targetBid) {
      throw new NotFoundException(
        'No submitted bid from this vendor for this cycle',
      );
    }

    const isLowestBid = targetBid.id === submitted[0].id;
    if (!isLowestBid && !options.overrideReason) {
      throw new BadRequestException(
        'An override reason is required to award a bid that is not the lowest',
      );
    }

    const bidAward = await this.bidAwardRepository.save(
      this.bidAwardRepository.create({
        orderCycleId,
        vendorId,
        awardedBy: options.awardedBy,
        isLowestBid,
        overrideReason: options.overrideReason ?? null,
      }),
    );

    for (const bid of submitted) {
      bid.status = bid.vendorId === vendorId ? BidStatus.WON : BidStatus.LOST;
      await this.bidRepository.save(bid);
    }

    await this.orderCycleService.award(cycle);
    await this.residentOrderService.notifyOrderAwarded(orderCycleId);

    await this.notificationsService.notify({
      userId: targetBid.vendorId,
      userType: NotificationUserType.VENDOR,
      eventType: 'bid_awarded_won',
      channels: [
        NotificationChannel.PUSH,
        NotificationChannel.IN_APP,
        NotificationChannel.EMAIL,
      ],
      subject: 'Your bid has been awarded',
      body: `Hi ${targetBid.vendor.name}, congratulations — your bid for ${cycle.society.name} (${cycle.cycleMonth}) has been awarded.`,
      emailAddress: targetBid.vendor.email,
      relatedEntityType: 'OrderCycle',
      relatedEntityId: orderCycleId,
    });

    for (const bid of submitted) {
      if (bid.vendorId === vendorId) {
        continue;
      }
      await this.notificationsService.notify({
        userId: bid.vendorId,
        userType: NotificationUserType.VENDOR,
        eventType: 'bid_awarded_lost',
        channels: [NotificationChannel.IN_APP, NotificationChannel.EMAIL],
        subject: 'Bid result for a recent cycle',
        body: `Hi ${bid.vendor.name}, another vendor was awarded the bid for ${cycle.society.name} (${cycle.cycleMonth}). Thanks for participating.`,
        emailAddress: bid.vendor.email,
        relatedEntityType: 'OrderCycle',
        relatedEntityId: orderCycleId,
      });
    }

    this.realtimeGateway.emitBidAwarded(orderCycleId, {
      vendorId,
      isLowestBid,
      totalAmount: Number(targetBid.totalAmount),
      societyName: cycle.society.name,
      cycleMonth: cycle.cycleMonth,
    });

    return bidAward;
  }

  findRecentActivity(limit = 20): Promise<BidAward[]> {
    return this.bidAwardRepository.find({
      relations: { vendor: true, orderCycle: { society: true } },
      order: { awardedAt: 'DESC' },
      take: limit,
    });
  }

  findByOrderCycleId(orderCycleId: string): Promise<BidAward | null> {
    return this.bidAwardRepository.findOne({ where: { orderCycleId } });
  }

  findAllForVendor(vendorId: string): Promise<BidAward[]> {
    return this.bidAwardRepository.find({
      where: { vendorId },
      relations: { orderCycle: { society: true } },
      order: { awardedAt: 'DESC' },
    });
  }

  private submittedSortedByTotal(bids: Bid[]): Bid[] {
    return bids
      .filter((bid) => bid.status === BidStatus.SUBMITTED)
      .sort((a, b) => Number(a.totalAmount) - Number(b.totalAmount));
  }
}
