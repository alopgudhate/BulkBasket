import type { ItemVariant } from './catalog';
import type { OrderCycle } from './order-cycle';

export type ResidentOrderStatus = 'draft' | 'submitted';

export interface ResidentOrderLineItem {
  id: string;
  residentOrderId: string;
  itemVariantId: string;
  itemVariant?: ItemVariant;
  quantity: number;
}

export interface ResidentOrder {
  id: string;
  flatId: string;
  orderCycleId: string;
  orderCycle?: OrderCycle;
  status: ResidentOrderStatus;
  submittedAt: string | null;
  lineItems: ResidentOrderLineItem[];
  createdAt: string;
}

export interface UpsertLineItemRequest {
  itemVariantId: string;
  quantity: number;
}
