import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ItemVariant } from '../../catalog/entities/item-variant.entity';
import { ResidentOrder } from './resident-order.entity';

@Entity('resident_order_line_items')
export class ResidentOrderLineItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ResidentOrder, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'residentOrderId' })
  residentOrder: ResidentOrder;

  @Column()
  residentOrderId: string;

  @ManyToOne(() => ItemVariant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'itemVariantId' })
  itemVariant: ItemVariant;

  @Column()
  itemVariantId: string;

  @Column({ type: 'decimal', precision: 10, scale: 3 })
  quantity: number;

  // Set by the awarded vendor via the Packing module. `ResidentOrder.packedAt`
  // is a derived rollup recomputed from these whenever one changes.
  @Column({ type: 'timestamp', nullable: true })
  packedAt: Date | null;
}
