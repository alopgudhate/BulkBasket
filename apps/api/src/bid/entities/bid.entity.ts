import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { OrderCycle } from '../../order/entities/order-cycle.entity';
import { Vendor } from '../../vendor/entities/vendor.entity';
import { BidLineItem } from './bid-line-item.entity';

export enum BidStatus {
  IN_PROGRESS = 'in_progress',
  SUBMITTED = 'submitted',
  WON = 'won',
  LOST = 'lost',
}

@Entity('bids')
@Index(['orderCycleId', 'vendorId'], { unique: true })
export class Bid {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => OrderCycle, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderCycleId' })
  orderCycle: OrderCycle;

  @Column()
  orderCycleId: string;

  @ManyToOne(() => Vendor, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'vendorId' })
  vendor: Vendor;

  @Column()
  vendorId: string;

  @Column({ type: 'enum', enum: BidStatus, default: BidStatus.IN_PROGRESS })
  status: BidStatus;

  @Column({ type: 'timestamp', nullable: true })
  submittedAt: Date | null;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  totalAmount: number;

  @OneToMany(() => BidLineItem, (lineItem) => lineItem.bid)
  lineItems: BidLineItem[];

  @CreateDateColumn()
  createdAt: Date;
}
