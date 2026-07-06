import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum NotificationUserType {
  RESIDENT = 'resident',
  VENDOR = 'vendor',
  DISTRIBUTOR = 'distributor',
  SUPER_ADMIN = 'super_admin',
}

export enum NotificationChannel {
  EMAIL = 'email',
  PUSH = 'push',
  IN_APP = 'in_app',
}

export enum NotificationStatus {
  PENDING = 'pending',
  SENT = 'sent',
  FAILED = 'failed',
}

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // No FK: userId can point at Resident, Vendor, Distributor, or SuperAdmin
  // depending on userType — a real FK constraint can't span multiple tables.
  @Column()
  userId: string;

  @Column({ type: 'enum', enum: NotificationUserType })
  userType: NotificationUserType;

  @Column()
  eventType: string;

  @Column({ type: 'enum', enum: NotificationChannel })
  channel: NotificationChannel;

  @Column({ type: 'varchar', nullable: true })
  relatedEntityType: string | null;

  @Column({ type: 'varchar', nullable: true })
  relatedEntityId: string | null;

  @Column()
  subject: string;

  @Column({ type: 'text' })
  body: string;

  @Column({
    type: 'enum',
    enum: NotificationStatus,
    default: NotificationStatus.PENDING,
  })
  status: NotificationStatus;

  @Column({ type: 'timestamp', nullable: true })
  readAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  sentAt: Date | null;
}
