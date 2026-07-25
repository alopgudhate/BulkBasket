export type AuthStackParamList = {
  RequestOtp: undefined;
  VerifyOtp: { mobile: string; otpForDev: string };
};

export type LiveBidsStackParamList = {
  LiveBids: undefined;
  BidDetails: {
    orderCycleId: string;
    societyName: string;
    cycleMonth: string;
    // Present when opened from the Closed tab — a fully-loaded, read-only
    // bid the vendor already has, so we skip re-fetching (the "current bid"
    // endpoint this screen normally uses would reject a closed cycle anyway).
    closedBid?: import('@bulkbasket/shared-types').Bid;
  };
};

export type PackingStackParamList = {
  PackingList: undefined;
  PackingDetail: { orderCycleId: string; societyName: string; cycleMonth: string };
};

export type MainTabParamList = {
  LiveBidsTab: undefined;
  PackingTab: undefined;
  ProfileTab: undefined;
};
