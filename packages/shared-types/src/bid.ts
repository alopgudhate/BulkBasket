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

export interface BidOrderCycleSummary {
  id: string;
  cycleMonth: string;
  biddingDeadlineAt: string | null;
  status?: string;
  society?: { id: string; name: string };
}

export interface Bid {
  id: string;
  orderCycleId: string;
  vendorId: string;
  status: BidStatus;
  submittedAt: string | null;
  totalAmount: number;
  lineItems: BidLineItem[];
  orderCycle: BidOrderCycleSummary;
  createdAt: string;
}

export interface UpdateBidItemPriceRequest {
  unitPrice: number;
}

export interface RankedBid {
  bidId: string;
  vendorId: string;
  vendorName: string;
  totalAmount: number;
  submittedAt: string | null;
  isLowest: boolean;
}

export interface AwardBidRequest {
  vendorId: string;
  overrideReason?: string;
}

export interface BidAward {
  id: string;
  orderCycleId: string;
  vendorId: string;
  awardedBy: string | null;
  isLowestBid: boolean;
  overrideReason: string | null;
  awardedAt: string;
  vendor: { id: string; name: string };
  orderCycle: { id: string; cycleMonth: string; society: { id: string; name: string } };
}

export interface ActivityEvent {
  type: 'bid_awarded' | 'bid_submitted';
  orderCycleId: string;
  vendorId: string;
  vendorName?: string;
  isLowestBid?: boolean;
  totalAmount: number;
  societyName: string;
  cycleMonth: string;
  at: string;
}
