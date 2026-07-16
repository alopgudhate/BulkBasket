import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BidAwardService } from '../bid/bid-award.service';
import { AssignmentService } from '../distributor/assignment.service';
import {
  NotificationChannel,
  NotificationUserType,
} from '../notification/entities/notification.entity';
import { NotificationsService } from '../notification/notification.service';
import { OrderCycle } from '../order/entities/order-cycle.entity';
import { OrderCycleService } from '../order/order-cycle.service';
import { ResidentOrderService } from '../order/resident-order.service';

export interface PackingCycleSummary {
  orderCycleId: string;
  societyName: string;
  cycleMonth: string;
  totalOrders: number;
  packedOrders: number;
  readyForHandoffAt: Date | null;
}

export interface PackingOrderItem {
  residentOrderId: string;
  sequenceNumber: number;
  items: {
    lineItemId: string;
    itemVariantId: string;
    name: string;
    unit: string;
    quantity: number;
    packed: boolean;
  }[];
  packed: boolean;
}

@Injectable()
export class PackingService {
  constructor(
    private readonly bidAwardService: BidAwardService,
    private readonly orderCycleService: OrderCycleService,
    private readonly residentOrderService: ResidentOrderService,
    private readonly assignmentService: AssignmentService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async listMyPackingCycles(vendorId: string): Promise<PackingCycleSummary[]> {
    const awards = await this.bidAwardService.findAllForVendor(vendorId);
    const summaries: PackingCycleSummary[] = [];

    for (const award of awards) {
      const orders = await this.residentOrderService.findSubmittedForCycle(
        award.orderCycleId,
      );
      summaries.push({
        orderCycleId: award.orderCycleId,
        societyName: award.orderCycle.society.name,
        cycleMonth: award.orderCycle.cycleMonth,
        totalOrders: orders.length,
        packedOrders: orders.filter((order) => order.packedAt !== null).length,
        readyForHandoffAt: award.orderCycle.readyForHandoffAt,
      });
    }

    return summaries;
  }

  private async assertWinningVendor(
    vendorId: string,
    orderCycleId: string,
  ): Promise<void> {
    const award = await this.bidAwardService.findByOrderCycleId(orderCycleId);
    if (!award || award.vendorId !== vendorId) {
      throw new ForbiddenException('You were not awarded this cycle');
    }
  }

  async getPackingList(
    vendorId: string,
    orderCycleId: string,
  ): Promise<PackingOrderItem[]> {
    await this.assertWinningVendor(vendorId, orderCycleId);
    const orders = await this.residentOrderService.findSubmittedForCycle(
      orderCycleId,
    );
    return this.toPackingOrderItems(orders);
  }

  async setItemPacked(
    vendorId: string,
    orderCycleId: string,
    residentOrderId: string,
    lineItemId: string,
    packed: boolean,
  ): Promise<PackingOrderItem[]> {
    await this.assertWinningVendor(vendorId, orderCycleId);

    const orders = await this.residentOrderService.findSubmittedForCycle(
      orderCycleId,
    );
    const target = orders.find((order) => order.id === residentOrderId);
    if (!target) {
      throw new NotFoundException(
        `Order ${residentOrderId} is not part of this cycle`,
      );
    }
    const lineItem = target.lineItems.find((li) => li.id === lineItemId);
    if (!lineItem) {
      throw new NotFoundException(
        `Item ${lineItemId} is not part of this order`,
      );
    }

    await this.residentOrderService.setLineItemPacked(
      residentOrderId,
      lineItemId,
      packed,
    );

    const refreshed = await this.residentOrderService.findSubmittedForCycle(
      orderCycleId,
    );
    const allPacked =
      refreshed.length > 0 && refreshed.every((order) => order.packedAt !== null);

    const cycle = await this.orderCycleService.findOne(orderCycleId);
    const wasReady = cycle?.readyForHandoffAt != null;

    if (allPacked && !wasReady) {
      await this.orderCycleService.setReadyForHandoff(orderCycleId, true);
      if (cycle) {
        await this.notifyDistributors(cycle);
      }
    } else if (!allPacked && wasReady) {
      await this.orderCycleService.setReadyForHandoff(orderCycleId, false);
    }

    return this.toPackingOrderItems(refreshed);
  }

  private async notifyDistributors(cycle: OrderCycle): Promise<void> {
    const assignments = await this.assignmentService.findBySociety(
      cycle.societyId,
    );
    for (const assignment of assignments) {
      await this.notificationsService.notify({
        userId: assignment.distributor.id,
        userType: NotificationUserType.DISTRIBUTOR,
        eventType: 'bulk_shipment_ready',
        channels: [NotificationChannel.PUSH, NotificationChannel.IN_APP],
        subject: 'Bulk shipment ready for receipt',
        body: `A bulk shipment for ${cycle.society.name} (${cycle.cycleMonth}) has been packed and is ready for receipt confirmation.`,
        relatedEntityType: 'OrderCycle',
        relatedEntityId: cycle.id,
      });
    }
  }

  private toPackingOrderItems(
    orders: Awaited<
      ReturnType<ResidentOrderService['findSubmittedForCycle']>
    >,
  ): PackingOrderItem[] {
    return orders.map((order, index) => ({
      residentOrderId: order.id,
      sequenceNumber: index + 1,
      items: order.lineItems.map((lineItem) => ({
        lineItemId: lineItem.id,
        itemVariantId: lineItem.itemVariantId,
        name: lineItem.itemVariant.name,
        unit: lineItem.itemVariant.unit,
        quantity: lineItem.quantity,
        packed: lineItem.packedAt !== null,
      })),
      packed: order.packedAt !== null,
    }));
  }
}
