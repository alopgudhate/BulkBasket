import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum SocietyStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

@Entity('societies')
export class Society {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  address: string;

  @Column()
  pincode: string;

  @Column({ type: 'int' })
  cutoffDayOfMonth: number;

  @Column({ type: 'enum', enum: SocietyStatus, default: SocietyStatus.ACTIVE })
  status: SocietyStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
