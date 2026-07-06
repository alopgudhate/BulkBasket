import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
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
    return this.orderCycleRepository.save(
      this.orderCycleRepository.create(
        this.buildCycle(dto.societyId, society.cutoffDayOfMonth, now.getFullYear(), now.getMonth()),
      ),
    );
  }

  /**
   * Closes a cycle whose cutoff has passed and immediately opens the next
   * month's cycle for the same society, so residents are never left without
   * something to order against.
   */
  async advanceToNextCycle(
    closedCycle: OrderCycle,
    society: Society,
  ): Promise<OrderCycle> {
    const [year, month] = closedCycle.cycleMonth.split('-').map(Number);
    // `month` is 1-based in cycleMonth ('YYYY-MM'); Date's monthIndex is
    // 0-based, so passing `month` as-is already lands on the next month.
    const nextYear = month === 12 ? year + 1 : year;
    const nextMonthIndex = month === 12 ? 0 : month;

    return this.orderCycleRepository.save(
      this.orderCycleRepository.create(
        this.buildCycle(
          society.id,
          society.cutoffDayOfMonth,
          nextYear,
          nextMonthIndex,
        ),
      ),
    );
  }

  private buildCycle(
    societyId: string,
    cutoffDayOfMonth: number,
    year: number,
    monthIndex: number,
  ): {
    societyId: string;
    cycleMonth: string;
    cutoffAt: Date;
    status: OrderCycleStatus;
  } {
    return {
      societyId,
      cycleMonth: `${year}-${String(monthIndex + 1).padStart(2, '0')}`,
      cutoffAt: new Date(year, monthIndex, cutoffDayOfMonth, 23, 59, 59),
      status: OrderCycleStatus.OPEN,
    };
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

  findCyclesPastCutoff(now: Date): Promise<OrderCycle[]> {
    return this.orderCycleRepository.find({
      where: { status: OrderCycleStatus.OPEN, cutoffAt: LessThanOrEqual(now) },
      relations: { society: true },
    });
  }

  async close(cycle: OrderCycle): Promise<void> {
    cycle.status = OrderCycleStatus.CLOSED_FOR_ORDERS;
    await this.orderCycleRepository.save(cycle);
  }

  async openBidding(cycle: OrderCycle): Promise<void> {
    cycle.status = OrderCycleStatus.BIDDING;
    await this.orderCycleRepository.save(cycle);
  }
}
