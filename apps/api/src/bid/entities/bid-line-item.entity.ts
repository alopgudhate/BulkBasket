import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ItemVariant } from '../../catalog/entities/item-variant.entity';
import { Bid } from './bid.entity';

@Entity('bid_line_items')
export class BidLineItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Bid, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'bidId' })
  bid: Bid;

  @Column()
  bidId: string;

  @ManyToOne(() => ItemVariant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'itemVariantId' })
  itemVariant: ItemVariant;

  @Column()
  itemVariantId: string;

  // Snapshot of ConsolidatedDemand at bid-draft-creation time — not vendor-editable.
  @Column({ type: 'decimal', precision: 10, scale: 3 })
  quantity: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  unitPrice: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  lineTotal: number;
}
