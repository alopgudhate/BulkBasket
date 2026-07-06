import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EmailService } from './email.service';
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
  // Only needed when 'email' is among the requested channels.
  emailAddress?: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    private readonly emailService: EmailService,
  ) {}

  /**
   * Writes one Notification row per requested channel. Email is actually
   * dispatched (via a dev-only Ethereal SMTP account, see EmailService) —
   * push/in_app rows are persisted as `pending` for a later phase's
   * dispatcher, since there's no push/SMS provider wired up yet.
   */
  async notify(input: NotifyInput): Promise<Notification[]> {
    const rows = await this.notificationRepository.save(
      input.channels.map((channel) =>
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
      ),
    );

    const emailRow = rows.find(
      (row) => row.channel === NotificationChannel.EMAIL,
    );
    if (emailRow && input.emailAddress) {
      try {
        await this.emailService.send(
          input.emailAddress,
          input.subject,
          input.body,
        );
        emailRow.status = NotificationStatus.SENT;
        emailRow.sentAt = new Date();
      } catch (error) {
        this.logger.error(
          `Failed to send email for event ${input.eventType}`,
          error,
        );
        emailRow.status = NotificationStatus.FAILED;
      }
      await this.notificationRepository.save(emailRow);
    }

    return rows;
  }
}
