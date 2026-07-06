export type AuthStackParamList = {
  RequestOtp: undefined;
  VerifyOtp: { mobile: string; otpForDev: string };
};

export type LiveBidsStackParamList = {
  LiveBids: undefined;
  BidDetails: { orderCycleId: string; societyName: string; cycleMonth: string };
};

export type PackingStackParamList = {
  PackingList: undefined;
  PackingDetail: { orderCycleId: string; societyName: string; cycleMonth: string };
};

export type MainTabParamList = {
  LiveBidsTab: undefined;
  PackingTab: undefined;
};
