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
  biddingDeadlineAt: string | null;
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

export type MyBidStatus = 'not_started' | 'in_progress' | 'submitted';

export interface OpenForBiddingItem {
  orderCycleId: string;
  societyName: string;
  cycleMonth: string;
  biddingDeadlineAt: string | null;
  myBidStatus: MyBidStatus;
}
