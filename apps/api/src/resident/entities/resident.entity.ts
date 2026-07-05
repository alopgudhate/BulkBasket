import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Flat } from './flat.entity';

export enum FlatMappingStatus {
  PENDING_APPROVAL = 'pending_approval',
  APPROVED = 'approved',
}

@Entity('residents')
export class Resident {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Flat, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'flatId' })
  flat: Flat;

  @Column({ unique: true })
  flatId: string;

  @Column()
  name: string;

  @Column({ unique: true })
  mobile: string;

  @Column()
  email: string;

  @Column({ select: false })
  passwordHash: string;

  @Column({
    type: 'enum',
    enum: FlatMappingStatus,
    default: FlatMappingStatus.PENDING_APPROVAL,
  })
  flatMappingStatus: FlatMappingStatus;

  @Column({ type: 'varchar', nullable: true })
  pushToken: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
