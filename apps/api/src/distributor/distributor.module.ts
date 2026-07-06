import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DistributorSocietyAssignment } from './entities/distributor-society-assignment.entity';
import { Distributor } from './entities/distributor.entity';
import { AssignmentController } from './assignment.controller';
import { AssignmentService } from './assignment.service';
import { DistributorController } from './distributor.controller';
import { DistributorService } from './distributor.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Distributor, DistributorSocietyAssignment]),
  ],
  controllers: [DistributorController, AssignmentController],
  providers: [DistributorService, AssignmentService],
  exports: [AssignmentService],
})
export class DistributorModule {}
