import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Notification,
  NotificationChannel,
  NotificationStatus,
  NotificationUserType,
} from './entities/notification.entity';

export interface NotifyInput {
  userId: string;
  userType: NotificationUserType;
  eventType: string;
  channels: NotificationChannel[];
  subject: string;
  body: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
  ) {}

  /**
   * Writes one Notification row per requested channel. No email/push/SMS
   * provider is wired up yet — rows are persisted as `pending` for a later
   * phase's dispatcher to pick up and mark `sent`/`failed`.
   */
  async notify(input: NotifyInput): Promise<Notification[]> {
    const rows = input.channels.map((channel) =>
      this.notificationRepository.create({
        userId: input.userId,
        userType: input.userType,
        eventType: input.eventType,
        channel,
        subject: input.subject,
        body: input.body,
        relatedEntityType: input.relatedEntityType ?? null,
        relatedEntityId: input.relatedEntityId ?? null,
        status: NotificationStatus.PENDING,
        readAt: null,
        sentAt: null,
      }),
    );
    return this.notificationRepository.save(rows);
  }
}
