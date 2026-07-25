import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ItemVariant } from '../catalog/entities/item-variant.entity';
import {
  NotificationChannel,
  NotificationUserType,
} from '../notification/entities/notification.entity';
import { NotificationsService } from '../notification/notification.service';
import { Flat } from '../resident/entities/flat.entity';
import {
  FlatMappingStatus,
  Resident,
} from '../resident/entities/resident.entity';
import { UpsertLineItemDto } from './dto/upsert-line-item.dto';
import { OrderCycleStatus } from './entities/order-cycle.entity';
import { ResidentOrderLineItem } from './entities/resident-order-line-item.entity';
import {
  ResidentOrder,
  ResidentOrderStatus,
} from './entities/resident-order.entity';
import { OrderCycleService } from './order-cycle.service';

@Injectable()
export class ResidentOrderService {
  constructor(
    @InjectRepository(Resident)
    private readonly residentRepository: Repository<Resident>,
    @InjectRepository(ResidentOrder)
    private readonly orderRepository: Repository<ResidentOrder>,
    @InjectRepository(ResidentOrderLineItem)
    private readonly lineItemRepository: Repository<ResidentOrderLineItem>,
    @InjectRepository(ItemVariant)
    private readonly itemVariantRepository: Repository<ItemVariant>,
    private readonly orderCycleService: OrderCycleService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async getApprovedResidentWithFlat(
    residentId: string,
  ): Promise<Resident & { flatId: string; flat: Flat }> {
    const resident = await this.residentRepository.findOne({
      where: { id: residentId },
      relations: { flat: true },
    });
    if (!resident) {
      throw new ForbiddenException('Resident not found');
    }
    if (resident.flatMappingStatus === FlatMappingStatus.UNMAPPED) {
      throw new ForbiddenException(
        'Your flat mapping was removed — please select your flat again',
      );
    }
    if (resident.flatMappingStatus !== FlatMappingStatus.APPROVED) {
      throw new ForbiddenException(
        'Your flat mapping is still pending Super Admin approval',
      );
    }
    // Guaranteed by the status checks above — only unmapped residents (just
    // rejected) have a null flat, and that's already handled.
    return resident as Resident & { flatId: string; flat: Flat };
  }

  async getOrCreateCurrentOrder(residentId: string): Promise<ResidentOrder> {
    const resident = await this.getApprovedResidentWithFlat(residentId);
    const cycle = await this.orderCycleService.findOpenForSociety(
      resident.flat.societyId,
    );
    if (!cycle) {
      throw new BadRequestException('No open order cycle for your society yet');
    }

    const existing = await this.orderRepository.findOne({
      where: { flatId: resident.flatId, orderCycleId: cycle.id },
    });

    const order =
      existing ??
      (await this.orderRepository.save(
        this.orderRepository.create({
          flatId: resident.flatId,
          orderCycleId: cycle.id,
          status: ResidentOrderStatus.DRAFT,
        }),
      ));

    return this.findOneWithLineItems(order.id);
  }

  private findOneWithLineItems(orderId: string): Promise<ResidentOrder> {
    return this.orderRepository.findOneOrFail({
      where: { id: orderId },
      relations: { lineItems: { itemVariant: true }, orderCycle: true },
    });
  }

  async upsertLineItem(
    residentId: string,
    dto: UpsertLineItemDto,
  ): Promise<ResidentOrder> {
    const order = await this.getOrCreateCurrentOrder(residentId);
    await this.assertOpenForEditing(order);

    if (dto.quantity !== 0) {
      const variant = await this.itemVariantRepository.findOne({
        where: { id: dto.itemVariantId },
      });
      if (!variant) {
        throw new BadRequestException(
          `Item ${dto.itemVariantId} does not exist`,
        );
      }
      const step = Number(variant.step);
      const steps = dto.quantity / step;
      if (Math.abs(steps - Math.round(steps)) > 1e-6) {
        throw new BadRequestException(
          `Quantity must be in multiples of ${step} ${variant.unit} for this item`,
        );
      }
    }

    const existing = await this.lineItemRepository.findOne({
      where: { residentOrderId: order.id, itemVariantId: dto.itemVariantId },
    });

    if (dto.quantity === 0) {
      if (existing) {
        await this.lineItemRepository.remove(existing);
      }
    } else if (existing) {
      existing.quantity = dto.quantity;
      await this.lineItemRepository.save(existing);
    } else {
      await this.lineItemRepository.save(
        this.lineItemRepository.create({
          residentOrderId: order.id,
          itemVariantId: dto.itemVariantId,
          quantity: dto.quantity,
        }),
      );
    }

    return this.findOneWithLineItems(order.id);
  }

  async submit(residentId: string): Promise<ResidentOrder> {
    const order = await this.getOrCreateCurrentOrder(residentId);
    await this.assertOpenForEditing(order);

    order.status = ResidentOrderStatus.SUBMITTED;
    order.submittedAt = new Date();
    await this.orderRepository.save(order);

    const resident = await this.getApprovedResidentWithFlat(residentId);
    await this.notificationsService.notify({
      userId: resident.id,
      userType: NotificationUserType.RESIDENT,
      eventType: 'order_submitted',
      channels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
      subject: 'Your order has been submitted',
      body: `Hi ${resident.name}, your order for this month has been submitted and is locked until delivery.`,
      emailAddress: resident.email,
      relatedEntityType: 'ResidentOrder',
      relatedEntityId: order.id,
    });

    return this.findOneWithLineItems(order.id);
  }

  private async assertOpenForEditing(order: ResidentOrder): Promise<void> {
    if (order.status !== ResidentOrderStatus.DRAFT) {
      throw new BadRequestException('This order has already been submitted');
    }

    const orderWithCycle = await this.orderRepository.findOneOrFail({
      where: { id: order.id },
      relations: { orderCycle: true },
    });
    if (orderWithCycle.orderCycle.status !== OrderCycleStatus.OPEN) {
      throw new BadRequestException(
        'The order cycle for this order is no longer open',
      );
    }
  }

  async findMyOrders(residentId: string): Promise<ResidentOrder[]> {
    const resident = await this.getApprovedResidentWithFlat(residentId);
    return this.orderRepository.find({
      where: { flatId: resident.flatId },
      relations: { lineItems: { itemVariant: true }, orderCycle: true },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Notifies every resident whose flat had a submitted order in this cycle
   * that a vendor has been awarded — deliberately vendor-anonymous, residents
   * never learn which vendor was selected.
   */
  async notifyOrderAwarded(orderCycleId: string): Promise<void> {
    const orders = await this.orderRepository.find({
      where: { orderCycleId, status: ResidentOrderStatus.SUBMITTED },
    });
    if (orders.length === 0) {
      return;
    }

    const residents = await this.residentRepository.find({
      where: { flatId: In(orders.map((order) => order.flatId)) },
    });

    for (const resident of residents) {
      await this.notificationsService.notify({
        userId: resident.id,
        userType: NotificationUserType.RESIDENT,
        eventType: 'order_awarded',
        channels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
        subject: 'A vendor has been selected for your order',
        body: `Hi ${resident.name}, a vendor has been selected for this month's order. Your items will be delivered soon.`,
        emailAddress: resident.email,
        relatedEntityType: 'OrderCycle',
        relatedEntityId: orderCycleId,
      });
    }
  }

  /**
   * Every submitted order in the cycle, for the awarded vendor's packing
   * list. Deliberately no `flat`/resident relation here — the privacy gate
   * is enforced at the query level, not just in a response mapper.
   */
  findSubmittedForCycle(orderCycleId: string): Promise<ResidentOrder[]> {
    return this.orderRepository.find({
      where: { orderCycleId, status: ResidentOrderStatus.SUBMITTED },
      relations: { lineItems: { itemVariant: true } },
      order: { createdAt: 'ASC' },
    });
  }

  async setLineItemPacked(
    residentOrderId: string,
    lineItemId: string,
    packed: boolean,
  ): Promise<void> {
    await this.lineItemRepository.update(
      { id: lineItemId, residentOrderId },
      { packedAt: packed ? new Date() : null },
    );

    const lineItems = await this.lineItemRepository.find({
      where: { residentOrderId },
    });
    const allPacked =
      lineItems.length > 0 && lineItems.every((li) => li.packedAt !== null);
    await this.orderRepository.update(
      { id: residentOrderId },
      { packedAt: allPacked ? new Date() : null },
    );
  }
}
