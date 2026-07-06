import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum VendorSignupRequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Entity('vendor_signup_requests')
export class VendorSignupRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  mobile: string;

  @Column()
  email: string;

  @Column({
    type: 'enum',
    enum: VendorSignupRequestStatus,
    default: VendorSignupRequestStatus.PENDING,
  })
  status: VendorSignupRequestStatus;

  @CreateDateColumn()
  requestedAt: Date;
}
