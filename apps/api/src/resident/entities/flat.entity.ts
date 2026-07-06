import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Society } from '../../society/entities/society.entity';

export enum FlatStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

@Entity('flats')
@Index(['societyId', 'flatNumber'], { unique: true })
export class Flat {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Society, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'societyId' })
  society: Society;

  @Column()
  societyId: string;

  @Column()
  flatNumber: string;

  @Column({ type: 'enum', enum: FlatStatus, default: FlatStatus.ACTIVE })
  status: FlatStatus;

  @CreateDateColumn()
  createdAt: Date;
}
