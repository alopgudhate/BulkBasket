import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ItemCategory } from './item-category.entity';

export enum ItemUnit {
  KG = 'kg',
  PIECE = 'piece',
  LITER = 'liter',
  DOZEN = 'dozen',
}

export enum ItemVariantStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

@Entity('item_variants')
export class ItemVariant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ItemCategory, (category) => category.variants, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'categoryId' })
  category: ItemCategory;

  @Column()
  categoryId: string;

  @Column()
  name: string;

  @Column({ type: 'enum', enum: ItemUnit })
  unit: ItemUnit;

  // Minimum order increment, in `unit` — e.g. 0.25 for a kg item sold in
  // 250g multiples, always 1 for `piece` (enforced in ItemVariantService).
  @Column({ type: 'decimal', precision: 6, scale: 3, default: 1 })
  step: number;

  // Inactive items are hidden from residents/vendors but kept around so
  // historic orders/bids that reference them stay intact — retire, don't delete.
  @Column({
    type: 'enum',
    enum: ItemVariantStatus,
    default: ItemVariantStatus.ACTIVE,
  })
  status: ItemVariantStatus;

  @CreateDateColumn()
  createdAt: Date;
}
