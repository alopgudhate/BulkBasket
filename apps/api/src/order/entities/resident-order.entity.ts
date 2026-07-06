import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Flat } from '../../resident/entities/flat.entity';
import { ResidentOrderLineItem } from './resident-order-line-item.entity';
import { OrderCycle } from './order-cycle.entity';

export enum ResidentOrderStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
}

@Entity('resident_orders')
export class ResidentOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Flat, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'flatId' })
  flat: Flat;

  @Column()
  flatId: string;

  @ManyToOne(() => OrderCycle, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderCycleId' })
  orderCycle: OrderCycle;

  @Column()
  orderCycleId: string;

  @Column({
    type: 'enum',
    enum: ResidentOrderStatus,
    default: ResidentOrderStatus.DRAFT,
  })
  status: ResidentOrderStatus;

  @Column({ type: 'timestamp', nullable: true })
  submittedAt: Date | null;

  // Set by the awarded vendor via the Packing module. Deliberately not
  // exposed alongside flat/resident data anywhere in the packing API.
  @Column({ type: 'timestamp', nullable: true })
  packedAt: Date | null;

  @OneToMany(() => ResidentOrderLineItem, (lineItem) => lineItem.residentOrder)
  lineItems: ResidentOrderLineItem[];

  @CreateDateColumn()
  createdAt: Date;
}
