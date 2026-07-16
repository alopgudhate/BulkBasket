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

  @CreateDateColumn()
  createdAt: Date;
}
