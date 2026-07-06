import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Society } from '../../society/entities/society.entity';
import { Distributor } from './distributor.entity';

@Entity('distributor_society_assignments')
export class DistributorSocietyAssignment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Distributor, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'distributorId' })
  distributor: Distributor;

  @Column()
  distributorId: string;

  @ManyToOne(() => Society, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'societyId' })
  society: Society;

  @Column()
  societyId: string;

  @Column()
  assignedBy: string;

  @CreateDateColumn()
  assignedAt: Date;
}
