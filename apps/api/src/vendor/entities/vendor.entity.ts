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

  // Dev-only OTP login — see VendorAuthService. Real Msg91 integration swaps
  // this generation/verification logic without changing the login shape.
  @Column({ type: 'varchar', nullable: true, select: false })
  otpCode: string | null;

  @Column({ type: 'timestamp', nullable: true, select: false })
  otpExpiresAt: Date | null;

  @Column({ type: 'varchar', nullable: true })
  pushToken: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
