import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ConsolidatedDemandItem,
  OrderCycleService,
} from '../order/order-cycle.service';
import { OrderCycleStatus } from '../order/entities/order-cycle.entity';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { BidLineItem } from './entities/bid-line-item.entity';
import { Bid, BidStatus } from './entities/bid.entity';

export interface OpenForBiddingItem {
  orderCycleId: string;
  societyName: string;
  cycleMonth: string;
  biddingDeadlineAt: Date | null;
  myBidStatus: 'not_started' | 'in_progress' | 'submitted';
}

@Injectable()
export class BidService {
  constructor(
    @InjectRepository(Bid)
    private readonly bidRepository: Repository<Bid>,
    @InjectRepository(BidLineItem)
    private readonly lineItemRepository: Repository<BidLineItem>,
    private readonly orderCycleService: OrderCycleService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async listOpenForBiddingWithMyStatus(
    vendorId: string,
    pincode: string,
  ): Promise<OpenForBiddingItem[]> {
    const cycles = await this.orderCycleService.findOpenForBiddingByPincode(
      pincode,
    );
    if (cycles.length === 0) {
      return [];
    }

    const myBids = await this.bidRepository.find({
      where: { vendorId },
    });
    const myBidByCycleId = new Map(myBids.map((bid) => [bid.orderCycleId, bid]));

    return cycles.map((cycle) => {
      const myBid = myBidByCycleId.get(cycle.id);
      return {
        orderCycleId: cycle.id,
        societyName: cycle.society.name,
        cycleMonth: cycle.cycleMonth,
        biddingDeadlineAt: cycle.biddingDeadlineAt,
        myBidStatus: !myBid
          ? 'not_started'
          : myBid.status === BidStatus.SUBMITTED
            ? 'submitted'
            : 'in_progress',
      };
    });
  }

  private async getCycleOpenForBidding(orderCycleId: string) {
    const cycle = await this.orderCycleService.findOne(orderCycleId);
    if (!cycle) {
      throw new NotFoundException(`Order cycle ${orderCycleId} not found`);
    }
    if (cycle.status !== OrderCycleStatus.BIDDING) {
      throw new BadRequestException('This cycle is not open for bidding');
    }
    if (
      cycle.biddingDeadlineAt &&
      cycle.biddingDeadlineAt.getTime() < Date.now()
    ) {
      throw new BadRequestException('The bid submission deadline has passed');
    }
    return cycle;
  }

  async getOrCreateCurrentBid(
    vendorId: string,
    orderCycleId: string,
  ): Promise<Bid> {
    await this.getCycleOpenForBidding(orderCycleId);

    const existing = await this.bidRepository.findOne({
      where: { orderCycleId, vendorId },
    });
    if (existing) {
      return this.findOneWithLineItems(existing.id);
    }

    const demand = await this.orderCycleService.getConsolidatedDemand(
      orderCycleId,
    );
    const lastPrices = await this.getLastBidPrices(vendorId);

    const bid = await this.bidRepository.save(
      this.bidRepository.create({
        orderCycleId,
        vendorId,
        status: BidStatus.IN_PROGRESS,
      }),
    );

    await this.lineItemRepository.save(
      demand.map((item: ConsolidatedDemandItem) => {
        const unitPrice = lastPrices.get(item.itemVariantId) ?? 0;
        return this.lineItemRepository.create({
          bidId: bid.id,
          itemVariantId: item.itemVariantId,
          quantity: item.totalQuantity,
          unitPrice,
          lineTotal: unitPrice * item.totalQuantity,
        });
      }),
    );

    return this.findOneWithLineItems(bid.id);
  }

  /**
   * Per-item prices from this vendor's single most recent past bid — used to
   * prefill a new bid draft so the vendor only has to fill in genuinely new
   * items or edit what they want to change.
   */
  private async getLastBidPrices(
    vendorId: string,
  ): Promise<Map<string, number>> {
    const lastBid = await this.bidRepository.findOne({
      where: { vendorId },
      order: { createdAt: 'DESC' },
      relations: { lineItems: true },
    });
    if (!lastBid) {
      return new Map();
    }
    return new Map(
      lastBid.lineItems.map((li) => [li.itemVariantId, Number(li.unitPrice)]),
    );
  }

  private findOneWithLineItems(bidId: string): Promise<Bid> {
    return this.bidRepository.findOneOrFail({
      where: { id: bidId },
      relations: { lineItems: { itemVariant: true }, orderCycle: true },
    });
  }

  async upsertLineItemPrice(
    vendorId: string,
    orderCycleId: string,
    itemVariantId: string,
    unitPrice: number,
  ): Promise<Bid> {
    await this.getCycleOpenForBidding(orderCycleId);

    const bid = await this.bidRepository.findOne({
      where: { orderCycleId, vendorId },
    });
    if (!bid) {
      throw new NotFoundException(
        'Start a bid for this cycle before pricing items',
      );
    }
    // Editing after submission is allowed (up to the deadline) — the change
    // only takes effect on the bid's competing totalAmount once re-submitted.

    const lineItem = await this.lineItemRepository.findOne({
      where: { bidId: bid.id, itemVariantId },
    });
    if (!lineItem) {
      throw new NotFoundException(
        `Item ${itemVariantId} is not part of this cycle's consolidated demand`,
      );
    }

    lineItem.unitPrice = unitPrice;
    lineItem.lineTotal = unitPrice * lineItem.quantity;
    await this.lineItemRepository.save(lineItem);

    return this.findOneWithLineItems(bid.id);
  }

  async submit(vendorId: string, orderCycleId: string): Promise<Bid> {
    const cycle = await this.getCycleOpenForBidding(orderCycleId);

    const bid = await this.findOneByVendorAndCycle(vendorId, orderCycleId);

    // Re-submitting is allowed (up to the deadline) — this recomputes
    // totalAmount from whatever prices are currently saved.
    const unpriced = bid.lineItems.filter(
      (li) => Number(li.unitPrice) <= 0,
    );
    if (unpriced.length > 0) {
      throw new BadRequestException(
        'Every item must be priced before submitting',
      );
    }

    bid.totalAmount = bid.lineItems.reduce(
      (sum, li) => sum + Number(li.lineTotal),
      0,
    );
    bid.status = BidStatus.SUBMITTED;
    bid.submittedAt = new Date();
    await this.bidRepository.save(bid);

    this.realtimeGateway.emitBidSubmitted(orderCycleId, {
      vendorId,
      vendorName: bid.vendor.name,
      totalAmount: bid.totalAmount,
      societyName: cycle.society.name,
      cycleMonth: cycle.cycleMonth,
    });

    return this.findOneWithLineItems(bid.id);
  }

  private async findOneByVendorAndCycle(
    vendorId: string,
    orderCycleId: string,
  ): Promise<Bid> {
    const bid = await this.bidRepository.findOne({
      where: { orderCycleId, vendorId },
      relations: { lineItems: true, vendor: true },
    });
    if (!bid) {
      throw new ForbiddenException('No bid found for this cycle');
    }
    return bid;
  }

  findMyBids(vendorId: string): Promise<Bid[]> {
    return this.bidRepository.find({
      where: { vendorId },
      relations: { lineItems: { itemVariant: true }, orderCycle: true },
      order: { createdAt: 'DESC' },
    });
  }

  // "Closed" bids for the vendor's history tab — every bid this vendor has
  // placed where bidding is no longer open, whether it was awarded to them
  // or not. Active/still-biddable cycles are deliberately excluded here;
  // those come from listOpenForBiddingWithMyStatus instead.
  async findMyClosedBids(vendorId: string): Promise<Bid[]> {
    const bids = await this.bidRepository.find({
      where: { vendorId },
      relations: {
        lineItems: { itemVariant: true },
        orderCycle: { society: true },
      },
      order: { createdAt: 'DESC' },
    });
    const now = Date.now();
    return bids.filter((bid) => {
      const cycle = bid.orderCycle;
      return (
        cycle.status !== OrderCycleStatus.BIDDING ||
        (cycle.biddingDeadlineAt !== null &&
          cycle.biddingDeadlineAt.getTime() <= now)
      );
    });
  }

  findAllForCycle(orderCycleId: string): Promise<Bid[]> {
    return this.bidRepository.find({
      where: { orderCycleId },
      relations: { vendor: true, lineItems: true },
    });
  }
}
