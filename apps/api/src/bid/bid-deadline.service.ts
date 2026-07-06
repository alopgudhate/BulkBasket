import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OrderCycle } from '../order/entities/order-cycle.entity';
import { OrderCycleService } from '../order/order-cycle.service';
import {
  NotificationChannel,
  NotificationUserType,
} from '../notification/entities/notification.entity';
import { NotificationsService } from '../notification/notification.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { VendorService } from '../vendor/vendor.service';
import { BidStatus } from './entities/bid.entity';
import { BidAwardService } from './bid-award.service';
import { BidService } from './bid.service';

const REMINDER_DAYS_BEFORE_DEADLINE = 1;

@Injectable()
export class BidDeadlineService {
  private readonly logger = new Logger(BidDeadlineService.name);

  constructor(
    private readonly orderCycleService: OrderCycleService,
    private readonly bidService: BidService,
    private readonly bidAwardService: BidAwardService,
    private readonly vendorService: VendorService,
    private readonly notificationsService: NotificationsService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async sendDeadlineReminders(): Promise<void> {
    const now = new Date();
    const openCycles = await this.orderCycleService.findAllOpenForBidding();

    for (const cycle of openCycles) {
      if (
        !cycle.biddingDeadlineAt ||
        !this.isDaysAway(cycle.biddingDeadlineAt, now, REMINDER_DAYS_BEFORE_DEADLINE)
      ) {
        continue;
      }

      try {
        await this.remindVendorsForCycle(cycle);
      } catch (error) {
        this.logger.error(
          `Failed to send bid-deadline reminders for cycle ${cycle.id}`,
          error,
        );
      }
    }
  }

  @Cron('*/15 * * * *')
  async closeBiddingWindows(): Promise<void> {
    const closedCycles = await this.orderCycleService.findCyclesWithBiddingJustClosed(
      new Date(),
    );

    for (const cycle of closedCycles) {
      try {
        this.realtimeGateway.emitBiddingClosed(cycle.id);
        await this.autoAwardLowestBid(cycle.id);
        await this.orderCycleService.markBiddingClosedNotified(cycle);
      } catch (error) {
        this.logger.error(
          `Failed to close bidding window for cycle ${cycle.id}`,
          error,
        );
      }
    }
  }

  /**
   * Default resolution: the lowest submitted bid wins automatically once the
   * deadline passes. If a Super Admin already awarded this cycle manually
   * before the deadline, its status is no longer BIDDING and getRankedBids'
   * award() call below will throw — caught and logged, not re-thrown, since
   * that's an expected no-op here, not a real failure.
   */
  private async autoAwardLowestBid(orderCycleId: string): Promise<void> {
    const ranked = await this.bidAwardService.getRankedBids(orderCycleId);
    if (ranked.length === 0) {
      return;
    }

    try {
      await this.bidAwardService.award(orderCycleId, ranked[0].vendorId, {
        awardedBy: null,
      });
    } catch (error) {
      this.logger.log(
        `Skipped auto-award for cycle ${orderCycleId} (likely already awarded manually): ${error instanceof Error ? error.message : error}`,
      );
    }
  }

  private isDaysAway(target: Date, now: Date, days: number): boolean {
    const targetDateOnly = new Date(
      target.getFullYear(),
      target.getMonth(),
      target.getDate(),
    );
    const todayDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round(
      (targetDateOnly.getTime() - todayDateOnly.getTime()) / (1000 * 60 * 60 * 24),
    );
    return diffDays === days;
  }

  private async remindVendorsForCycle(cycle: OrderCycle): Promise<void> {
    const vendors = await this.vendorService.findActiveByPincode(
      cycle.society.pincode,
    );

    for (const vendor of vendors) {
      const bids = await this.bidService.findMyBids(vendor.id);
      const alreadySubmitted = bids.some(
        (bid) =>
          bid.orderCycleId === cycle.id && bid.status === BidStatus.SUBMITTED,
      );
      if (alreadySubmitted) {
        continue;
      }

      try {
        await this.notificationsService.notify({
          userId: vendor.id,
          userType: NotificationUserType.VENDOR,
          eventType: 'bid_deadline_approaching',
          channels: [NotificationChannel.PUSH, NotificationChannel.IN_APP],
          subject: 'Bid submission deadline approaching',
          body: `Hi ${vendor.name}, the bid deadline for ${cycle.society.name} (${cycle.cycleMonth}) is in ${REMINDER_DAYS_BEFORE_DEADLINE} day. Submit your bid before it closes.`,
          relatedEntityType: 'OrderCycle',
          relatedEntityId: cycle.id,
        });
      } catch (error) {
        this.logger.error(
          `Failed to notify vendor ${vendor.id} of approaching bid deadline`,
          error,
        );
      }
    }
  }
}
