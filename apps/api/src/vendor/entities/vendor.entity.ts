import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum VendorStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

@Entity('vendors')
export class Vendor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  mobile: string;

  @Column()
  email: string;

  // The pincode this vendor was onboarded to serve — bidding is only opened
  // to vendors whose pincode matches the society's.
  @Column()
  pincode: string;

  @Column({ type: 'enum', enum: VendorStatus, default: VendorStatus.ACTIVE })
  status: VendorStatus;

  @CreateDateColumn()
  createdAt: Date;
}
