import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Society } from '../../society/entities/society.entity';

export enum OrderCycleStatus {
  OPEN = 'open',
  CLOSED_FOR_ORDERS = 'closed_for_orders',
  BIDDING = 'bidding',
  AWARDED = 'awarded',
  FULFILLED = 'fulfilled',
}

@Entity('order_cycles')
export class OrderCycle {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Society, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'societyId' })
  society: Society;

  @Column()
  societyId: string;

  // 'YYYY-MM'
  @Column()
  cycleMonth: string;

  @Column({ type: 'timestamp' })
  cutoffAt: Date;

  @Column({
    type: 'enum',
    enum: OrderCycleStatus,
    default: OrderCycleStatus.OPEN,
  })
  status: OrderCycleStatus;

  // Set when bidding opens (cutoffAt-passing moment + 3 days). Bid
  // creation/edits/submission are rejected once this passes.
  @Column({ type: 'timestamp', nullable: true })
  biddingDeadlineAt: Date | null;

  // Dedupe flag so the bidding-closed socket emit only fires once per cycle.
  @Column({ type: 'timestamp', nullable: true })
  biddingClosedNotifiedAt: Date | null;

  // Set once every submitted order in the cycle is packed by the awarded
  // vendor; cleared if any order gets un-packed afterward.
  @Column({ type: 'timestamp', nullable: true })
  readyForHandoffAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
