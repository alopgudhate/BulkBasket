import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrderCycleService } from '../order/order-cycle.service';
import { ApproveSocietyOnboardingRequestDto } from './dto/approve-society-onboarding-request.dto';
import { CreateSocietyOnboardingRequestDto } from './dto/create-society-onboarding-request.dto';
import {
  SocietyOnboardingRequest,
  SocietyOnboardingRequestStatus,
} from './entities/society-onboarding-request.entity';
import { Society } from './entities/society.entity';

@Injectable()
export class SocietyOnboardingRequestService {
  constructor(
    @InjectRepository(SocietyOnboardingRequest)
    private readonly requestRepository: Repository<SocietyOnboardingRequest>,
    @InjectRepository(Society)
    private readonly societyRepository: Repository<Society>,
    private readonly orderCycleService: OrderCycleService,
  ) {}

  create(
    dto: CreateSocietyOnboardingRequestDto,
  ): Promise<SocietyOnboardingRequest> {
    return this.requestRepository.save(this.requestRepository.create(dto));
  }

  findAll(): Promise<SocietyOnboardingRequest[]> {
    return this.requestRepository.find({ order: { requestedAt: 'DESC' } });
  }

  private async findPending(id: string): Promise<SocietyOnboardingRequest> {
    const request = await this.requestRepository.findOne({ where: { id } });
    if (!request) {
      throw new NotFoundException(`SocietyOnboardingRequest ${id} not found`);
    }
    if (request.status !== SocietyOnboardingRequestStatus.PENDING) {
      throw new BadRequestException(
        `Request ${id} has already been ${request.status}`,
      );
    }
    return request;
  }

  async approve(
    id: string,
    dto: ApproveSocietyOnboardingRequestDto,
  ): Promise<Society> {
    const request = await this.findPending(id);
    const society = await this.societyRepository.save(
      this.societyRepository.create({
        name: request.societyName,
        address: request.societyAddress,
        pincode: request.pincode,
        cutoffDayOfMonth: dto.cutoffDayOfMonth,
      }),
    );
    await this.orderCycleService.open({ societyId: society.id });
    request.status = SocietyOnboardingRequestStatus.APPROVED;
    await this.requestRepository.save(request);
    return society;
  }

  async reject(id: string): Promise<SocietyOnboardingRequest> {
    const request = await this.findPending(id);
    request.status = SocietyOnboardingRequestStatus.REJECTED;
    return this.requestRepository.save(request);
  }
}
