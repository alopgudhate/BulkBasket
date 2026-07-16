export interface PackingCycleSummary {
  orderCycleId: string;
  societyName: string;
  cycleMonth: string;
  totalOrders: number;
  packedOrders: number;
  readyForHandoffAt: string | null;
}

export interface PackingOrderItemLine {
  lineItemId: string;
  itemVariantId: string;
  name: string;
  unit: string;
  quantity: number;
  packed: boolean;
}

export interface PackingOrderItem {
  residentOrderId: string;
  sequenceNumber: number;
  items: PackingOrderItemLine[];
  packed: boolean;
}

export interface SetPackedRequest {
  packed: boolean;
}
