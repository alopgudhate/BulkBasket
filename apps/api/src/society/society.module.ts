import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SocietyOnboardingRequest } from './entities/society-onboarding-request.entity';
import { Society } from './entities/society.entity';
import { SocietyController } from './society.controller';
import { SocietyOnboardingRequestController } from './society-onboarding-request.controller';
import { SocietyOnboardingRequestService } from './society-onboarding-request.service';
import { SocietyService } from './society.service';

@Module({
  imports: [TypeOrmModule.forFeature([Society, SocietyOnboardingRequest])],
  controllers: [SocietyController, SocietyOnboardingRequestController],
  providers: [SocietyService, SocietyOnboardingRequestService],
})
export class SocietyModule {}
