import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateAssignmentDto } from './dto/create-assignment.dto';
import { DistributorSocietyAssignment } from './entities/distributor-society-assignment.entity';

@Injectable()
export class AssignmentService {
  constructor(
    @InjectRepository(DistributorSocietyAssignment)
    private readonly assignmentRepository: Repository<DistributorSocietyAssignment>,
  ) {}

  create(
    dto: CreateAssignmentDto,
    assignedBy: string,
  ): Promise<DistributorSocietyAssignment> {
    return this.assignmentRepository.save(
      this.assignmentRepository.create({ ...dto, assignedBy }),
    );
  }

  findAll(): Promise<DistributorSocietyAssignment[]> {
    return this.assignmentRepository.find({
      relations: { distributor: true, society: true },
      order: { assignedAt: 'DESC' },
    });
  }

  findBySociety(societyId: string): Promise<DistributorSocietyAssignment[]> {
    return this.assignmentRepository.find({
      where: { societyId },
      relations: { distributor: true },
    });
  }

  async remove(id: string): Promise<void> {
    const assignment = await this.assignmentRepository.findOne({
      where: { id },
    });
    if (!assignment) {
      throw new NotFoundException(`Assignment ${id} not found`);
    }
    await this.assignmentRepository.remove(assignment);
  }
}
