import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Repository } from 'typeorm';
import {
  NotificationChannel,
  NotificationUserType,
} from '../notification/entities/notification.entity';
import { NotificationsService } from '../notification/notification.service';
import { Resident } from '../resident/entities/resident.entity';
import { Vendor, VendorStatus } from '../vendor/entities/vendor.entity';
import { OrderCycle } from './entities/order-cycle.entity';
import {
  ResidentOrder,
  ResidentOrderStatus,
} from './entities/resident-order.entity';
import { OrderCycleService } from './order-cycle.service';

@Injectable()
export class OrderCycleCutoffService {
  private readonly logger = new Logger(OrderCycleCutoffService.name);

  constructor(
    private readonly orderCycleService: OrderCycleService,
    @InjectRepository(ResidentOrder)
    private readonly orderRepository: Repository<ResidentOrder>,
    @InjectRepository(Resident)
    private readonly residentRepository: Repository<Resident>,
    @InjectRepository(Vendor)
    private readonly vendorRepository: Repository<Vendor>,
    private readonly notificationsService: NotificationsService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async processCutoffs(): Promise<void> {
    const cycles = await this.orderCycleService.findCyclesPastCutoff(
      new Date(),
    );

    for (const cycle of cycles) {
      try {
        await this.autoSubmitDraftsForCycle(cycle.id);
        await this.orderCycleService.close(cycle);
        await this.orderCycleService.openBidding(cycle);
        await this.notifyVendorsBiddingOpened(cycle);
        await this.orderCycleService.advanceToNextCycle(cycle, cycle.society);
      } catch (error) {
        this.logger.error(
          `Failed to process cutoff for cycle ${cycle.id} (society ${cycle.societyId})`,
          error,
        );
      }
    }
  }

  private async notifyVendorsBiddingOpened(cycle: OrderCycle): Promise<void> {
    const vendors = await this.vendorRepository.find({
      where: { pincode: cycle.society.pincode, status: VendorStatus.ACTIVE },
    });

    for (const vendor of vendors) {
      try {
        await this.notificationsService.notify({
          userId: vendor.id,
          userType: NotificationUserType.VENDOR,
          eventType: 'bidding_opened',
          channels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
          subject: 'Bidding is open for a new cycle',
          body: `Hi ${vendor.name}, a new consolidated demand sheet for ${cycle.society.name} (${cycle.cycleMonth}) is ready for bidding.`,
          emailAddress: vendor.email,
          relatedEntityType: 'OrderCycle',
          relatedEntityId: cycle.id,
        });
      } catch (error) {
        this.logger.error(
          `Failed to notify vendor ${vendor.id} of bidding opening for cycle ${cycle.id}`,
          error,
        );
      }
    }
  }

  private async autoSubmitDraftsForCycle(orderCycleId: string): Promise<void> {
    const draftOrders = await this.orderRepository.find({
      where: { orderCycleId, status: ResidentOrderStatus.DRAFT },
    });

    for (const order of draftOrders) {
      order.status = ResidentOrderStatus.SUBMITTED;
      order.submittedAt = new Date();
      await this.orderRepository.save(order);

      const resident = await this.residentRepository.findOne({
        where: { flatId: order.flatId },
      });
      if (!resident) {
        continue;
      }

      try {
        await this.notificationsService.notify({
          userId: resident.id,
          userType: NotificationUserType.RESIDENT,
          eventType: 'order_auto_submitted',
          channels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
          subject: 'Your order was submitted at cutoff',
          body: `Hi ${resident.name}, this month's ordering window has closed. Whatever was in your cart has been submitted automatically and is now locked until delivery.`,
          emailAddress: resident.email,
          relatedEntityType: 'ResidentOrder',
          relatedEntityId: order.id,
        });
      } catch (error) {
        this.logger.error(
          `Failed to notify resident ${resident.id} of auto-submitted order ${order.id}`,
          error,
        );
      }
    }
  }
}
