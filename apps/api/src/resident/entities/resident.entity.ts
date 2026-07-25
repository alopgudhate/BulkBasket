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
  UNMAPPED = 'unmapped',
}

@Entity('residents')
export class Resident {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Nullable — an unmapped resident (see FlatMappingStatus.UNMAPPED) keeps
  // their account but has no current flat until they select one again.
  @OneToOne(() => Flat, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'flatId' })
  flat: Flat | null;

  @Column({ unique: true, nullable: true })
  flatId: string | null;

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
