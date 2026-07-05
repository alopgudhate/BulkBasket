import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ItemCategory } from './item-category.entity';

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

  @Column()
  unit: string;

  @CreateDateColumn()
  createdAt: Date;
}
