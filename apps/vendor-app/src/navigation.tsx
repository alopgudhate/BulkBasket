export type AuthStackParamList = {
  RequestOtp: undefined;
  VerifyOtp: { mobile: string; otpForDev: string };
};

export type MainStackParamList = {
  LiveBids: undefined;
  BidDetails: { orderCycleId: string; societyName: string; cycleMonth: string };
};
