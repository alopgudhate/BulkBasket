import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Society } from '../society/entities/society.entity';
import { OpenOrderCycleDto } from './dto/open-order-cycle.dto';
import { OrderCycle, OrderCycleStatus } from './entities/order-cycle.entity';

@Injectable()
export class OrderCycleService {
  constructor(
    @InjectRepository(OrderCycle)
    private readonly orderCycleRepository: Repository<OrderCycle>,
    @InjectRepository(Society)
    private readonly societyRepository: Repository<Society>,
  ) {}

  async open(dto: OpenOrderCycleDto): Promise<OrderCycle> {
    const society = await this.societyRepository.findOne({
      where: { id: dto.societyId },
    });
    if (!society) {
      throw new NotFoundException(`Society ${dto.societyId} not found`);
    }

    const existingOpenCycle = await this.orderCycleRepository.findOne({
      where: { societyId: dto.societyId, status: OrderCycleStatus.OPEN },
    });
    if (existingOpenCycle) {
      throw new BadRequestException(
        'This society already has an open order cycle',
      );
    }

    const now = new Date();
    const cycleMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const cutoffAt = new Date(
      now.getFullYear(),
      now.getMonth(),
      society.cutoffDayOfMonth,
      23,
      59,
      59,
    );

    return this.orderCycleRepository.save(
      this.orderCycleRepository.create({
        societyId: dto.societyId,
        cycleMonth,
        cutoffAt,
        status: OrderCycleStatus.OPEN,
      }),
    );
  }

  findAllForSociety(societyId: string): Promise<OrderCycle[]> {
    return this.orderCycleRepository.find({
      where: { societyId },
      order: { createdAt: 'DESC' },
    });
  }

  findOpenForSociety(societyId: string): Promise<OrderCycle | null> {
    return this.orderCycleRepository.findOne({
      where: { societyId, status: OrderCycleStatus.OPEN },
    });
  }
}
