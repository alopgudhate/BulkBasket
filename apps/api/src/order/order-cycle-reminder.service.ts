import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { In, Repository } from 'typeorm';
import {
  NotificationChannel,
  NotificationUserType,
} from '../notification/entities/notification.entity';
import { NotificationsService } from '../notification/notification.service';
import { Flat } from '../resident/entities/flat.entity';
import { FlatMappingStatus, Resident } from '../resident/entities/resident.entity';
import { OrderCycle } from './entities/order-cycle.entity';
import {
  ResidentOrder,
  ResidentOrderStatus,
} from './entities/resident-order.entity';
import { OrderCycleService } from './order-cycle.service';

const REMINDER_DAYS_BEFORE_CUTOFF = 2;

@Injectable()
export class OrderCycleReminderService {
  private readonly logger = new Logger(OrderCycleReminderService.name);

  constructor(
    private readonly orderCycleService: OrderCycleService,
    @InjectRepository(Flat)
    private readonly flatRepository: Repository<Flat>,
    @InjectRepository(Resident)
    private readonly residentRepository: Repository<Resident>,
    @InjectRepository(ResidentOrder)
    private readonly orderRepository: Repository<ResidentOrder>,
    private readonly notificationsService: NotificationsService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async sendCutoffReminders(): Promise<void> {
    const now = new Date();
    const openCycles = await this.orderCycleService.findAllOpen();

    for (const cycle of openCycles) {
      if (!this.isCutoffDaysAway(cycle.cutoffAt, now, REMINDER_DAYS_BEFORE_CUTOFF)) {
        continue;
      }

      try {
        await this.remindResidentsForCycle(cycle);
      } catch (error) {
        this.logger.error(
          `Failed to send cutoff reminders for cycle ${cycle.id}`,
          error,
        );
      }
    }
  }

  private isCutoffDaysAway(cutoffAt: Date, now: Date, days: number): boolean {
    const cutoffDateOnly = new Date(
      cutoffAt.getFullYear(),
      cutoffAt.getMonth(),
      cutoffAt.getDate(),
    );
    const todayDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round(
      (cutoffDateOnly.getTime() - todayDateOnly.getTime()) / (1000 * 60 * 60 * 24),
    );
    return diffDays === days;
  }

  private async remindResidentsForCycle(cycle: OrderCycle): Promise<void> {
    const flats = await this.flatRepository.find({
      where: { societyId: cycle.societyId },
    });
    if (flats.length === 0) {
      return;
    }

    const residents = await this.residentRepository.find({
      where: {
        flatId: In(flats.map((flat) => flat.id)),
        flatMappingStatus: FlatMappingStatus.APPROVED,
      },
    });

    for (const resident of residents) {
      // Non-null: the query above filtered to APPROVED residents only, who
      // always have a flat (only UNMAPPED residents have a null flatId).
      const order = await this.orderRepository.findOne({
        where: { flatId: resident.flatId!, orderCycleId: cycle.id },
        relations: { lineItems: { itemVariant: true } },
      });

      if (order?.status === ResidentOrderStatus.SUBMITTED) {
        continue;
      }

      const hasItems = (order?.lineItems.length ?? 0) > 0;
      const body = hasItems
        ? `Hi ${resident.name}, cutoff is in ${REMINDER_DAYS_BEFORE_CUTOFF} days. Your cart currently has ${order!.lineItems
            .map((li) => `${li.quantity} x ${li.itemVariant.name}`)
            .join(', ')} — this will be submitted automatically if you don't change it.`
        : `Hi ${resident.name}, cutoff is in ${REMINDER_DAYS_BEFORE_CUTOFF} days and you haven't placed an order yet for this cycle.`;

      try {
        await this.notificationsService.notify({
          userId: resident.id,
          userType: NotificationUserType.RESIDENT,
          eventType: 'cutoff_approaching',
          channels: [NotificationChannel.PUSH, NotificationChannel.IN_APP],
          subject: 'Cutoff approaching',
          body,
          relatedEntityType: 'OrderCycle',
          relatedEntityId: cycle.id,
        });
      } catch (error) {
        this.logger.error(
          `Failed to notify resident ${resident.id} of approaching cutoff`,
          error,
        );
      }
    }
  }
}
