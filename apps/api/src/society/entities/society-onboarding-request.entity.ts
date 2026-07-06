import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum SocietyOnboardingRequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Entity('society_onboarding_requests')
export class SocietyOnboardingRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  pincode: string;

  @Column()
  societyName: string;

  @Column()
  societyAddress: string;

  @Column()
  requesterName: string;

  @Column()
  requesterMobile: string;

  @Column()
  requesterEmail: string;

  @Column({
    type: 'enum',
    enum: SocietyOnboardingRequestStatus,
    default: SocietyOnboardingRequestStatus.PENDING,
  })
  status: SocietyOnboardingRequestStatus;

  @CreateDateColumn()
  requestedAt: Date;
}
