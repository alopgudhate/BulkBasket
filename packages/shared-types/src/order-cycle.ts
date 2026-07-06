export type OrderCycleStatus =
  | 'open'
  | 'closed_for_orders'
  | 'bidding'
  | 'awarded'
  | 'fulfilled';

export interface OrderCycle {
  id: string;
  societyId: string;
  cycleMonth: string;
  cutoffAt: string;
  status: OrderCycleStatus;
  createdAt: string;
}

export interface OpenOrderCycleRequest {
  societyId: string;
}

export interface ConsolidatedDemandItem {
  itemVariantId: string;
  itemVariantName: string;
  unit: string;
  totalQuantity: number;
}
