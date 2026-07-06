export type BidStatus = 'in_progress' | 'submitted' | 'won' | 'lost';

export interface ItemVariantSummary {
  id: string;
  name: string;
  unit: string;
}

export interface BidLineItem {
  id: string;
  bidId: string;
  itemVariantId: string;
  itemVariant: ItemVariantSummary;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Bid {
  id: string;
  orderCycleId: string;
  vendorId: string;
  status: BidStatus;
  submittedAt: string | null;
  totalAmount: number;
  lineItems: BidLineItem[];
  createdAt: string;
}

export interface UpdateBidItemPriceRequest {
  unitPrice: number;
}
