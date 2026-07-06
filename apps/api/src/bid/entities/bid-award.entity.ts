import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { OrderCycle } from '../../order/entities/order-cycle.entity';
import { Vendor } from '../../vendor/entities/vendor.entity';

@Entity('bid_awards')
export class BidAward {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => OrderCycle, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderCycleId' })
  orderCycle: OrderCycle;

  @Column({ unique: true })
  orderCycleId: string;

  @ManyToOne(() => Vendor, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'vendorId' })
  vendor: Vendor;

  @Column()
  vendorId: string;

  // Super Admin id; null when the award was made automatically at deadline.
  @Column({ type: 'varchar', nullable: true })
  awardedBy: string | null;

  @Column({ type: 'boolean' })
  isLowestBid: boolean;

  @Column({ type: 'varchar', nullable: true })
  overrideReason: string | null;

  @CreateDateColumn()
  awardedAt: Date;
}
