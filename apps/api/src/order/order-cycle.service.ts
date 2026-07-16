import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, LessThanOrEqual, Repository } from 'typeorm';
import { Society } from '../society/entities/society.entity';
import { OpenOrderCycleDto } from './dto/open-order-cycle.dto';
import { OrderCycle, OrderCycleStatus } from './entities/order-cycle.entity';
import { ResidentOrderLineItem } from './entities/resident-order-line-item.entity';
import { ResidentOrderStatus } from './entities/resident-order.entity';

export interface ConsolidatedDemandItem {
  itemVariantId: string;
  itemVariantName: string;
  unit: string;
  totalQuantity: number;
}

const BIDDING_WINDOW_DAYS = 3;

@Injectable()
export class OrderCycleService {
  constructor(
    @InjectRepository(OrderCycle)
    private readonly orderCycleRepository: Repository<OrderCycle>,
    @InjectRepository(Society)
    private readonly societyRepository: Repository<Society>,
    @InjectRepository(ResidentOrderLineItem)
    private readonly lineItemRepository: Repository<ResidentOrderLineItem>,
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
    let year = now.getFullYear();
    let monthIndex = now.getMonth();
    // If this month's cutoff day has already passed, the nearest upcoming
    // cutoff is next month's, not a past date this month.
    if (society.cutoffDayOfMonth < now.getDate()) {
      monthIndex += 1;
      if (monthIndex > 11) {
        monthIndex = 0;
        year += 1;
      }
    }

    return this.orderCycleRepository.save(
      this.orderCycleRepository.create(
        this.buildCycle(dto.societyId, society.cutoffDayOfMonth, year, monthIndex),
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

  findAllOpen(): Promise<OrderCycle[]> {
    return this.orderCycleRepository.find({
      where: { status: OrderCycleStatus.OPEN },
    });
  }

  findAllOpenForBidding(): Promise<OrderCycle[]> {
    return this.orderCycleRepository.find({
      where: { status: OrderCycleStatus.BIDDING },
      relations: { society: true },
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
    cycle.biddingDeadlineAt = new Date(
      Date.now() + BIDDING_WINDOW_DAYS * 24 * 60 * 60 * 1000,
    );
    await this.orderCycleRepository.save(cycle);
  }

  async award(cycle: OrderCycle): Promise<void> {
    cycle.status = OrderCycleStatus.AWARDED;
    await this.orderCycleRepository.save(cycle);
  }

  // Deadline check matters here (not just status = BIDDING): a cycle that
  // received zero bids stays in BIDDING forever since auto-award has nothing
  // to award, so without this it would show as "active" indefinitely.
  findOpenForBiddingByPincode(pincode: string): Promise<OrderCycle[]> {
    return this.orderCycleRepository
      .createQueryBuilder('cycle')
      .innerJoinAndSelect('cycle.society', 'society')
      .where('cycle.status = :status', { status: OrderCycleStatus.BIDDING })
      .andWhere('society.pincode = :pincode', { pincode })
      .andWhere('cycle.biddingDeadlineAt > :now', { now: new Date() })
      .orderBy('cycle.biddingDeadlineAt', 'ASC')
      .getMany();
  }

  findCyclesWithBiddingJustClosed(now: Date): Promise<OrderCycle[]> {
    return this.orderCycleRepository.find({
      where: {
        status: OrderCycleStatus.BIDDING,
        biddingDeadlineAt: LessThanOrEqual(now),
        biddingClosedNotifiedAt: IsNull(),
      },
    });
  }

  // Partial update, not a full-entity save — `cycle` here may be a stale
  // in-memory snapshot fetched before other logic (e.g. an auto-award) ran
  // and changed the row's status; a full save would silently clobber that.
  async markBiddingClosedNotified(cycle: OrderCycle): Promise<void> {
    await this.orderCycleRepository.update(
      { id: cycle.id },
      { biddingClosedNotifiedAt: new Date() },
    );
  }

  async setReadyForHandoff(cycleId: string, ready: boolean): Promise<void> {
    await this.orderCycleRepository.update(
      { id: cycleId },
      { readyForHandoffAt: ready ? new Date() : null },
    );
  }

  findOne(cycleId: string): Promise<OrderCycle | null> {
    return this.orderCycleRepository.findOne({
      where: { id: cycleId },
      relations: { society: true },
    });
  }

  /**
   * SUM(quantity) grouped by item variant across every SUBMITTED order in the
   * cycle — the demand sheet vendors bid against.
   */
  async getConsolidatedDemand(
    cycleId: string,
  ): Promise<ConsolidatedDemandItem[]> {
    const rows = await this.lineItemRepository
      .createQueryBuilder('lineItem')
      .innerJoin('lineItem.residentOrder', 'residentOrder')
      .innerJoin('lineItem.itemVariant', 'itemVariant')
      .where('residentOrder.orderCycleId = :cycleId', { cycleId })
      .andWhere('residentOrder.status = :status', {
        status: ResidentOrderStatus.SUBMITTED,
      })
      .select('lineItem.itemVariantId', 'itemVariantId')
      .addSelect('itemVariant.name', 'itemVariantName')
      .addSelect('itemVariant.unit', 'unit')
      .addSelect('SUM(lineItem.quantity)', 'totalQuantity')
      .groupBy('lineItem.itemVariantId')
      .addGroupBy('itemVariant.name')
      .addGroupBy('itemVariant.unit')
      .getRawMany<{
        itemVariantId: string;
        itemVariantName: string;
        unit: string;
        totalQuantity: string;
      }>();

    return rows.map((row) => ({
      itemVariantId: row.itemVariantId,
      itemVariantName: row.itemVariantName,
      unit: row.unit,
      totalQuantity: Number(row.totalQuantity),
    }));
  }
}
