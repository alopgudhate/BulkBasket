import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ItemVariant } from './item-variant.entity';

@Entity('item_categories')
export class ItemCategory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @OneToMany(() => ItemVariant, (variant) => variant.category)
  variants: ItemVariant[];

  @CreateDateColumn()
  createdAt: Date;
}
