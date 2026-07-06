export type SocietyOnboardingRequestStatus = 'pending' | 'approved' | 'rejected';

export interface SocietyOnboardingRequest {
  id: string;
  pincode: string;
  societyName: string;
  societyAddress: string;
  requesterName: string;
  requesterMobile: string;
  requesterEmail: string;
  status: SocietyOnboardingRequestStatus;
  requestedAt: string;
}

export interface CreateSocietyOnboardingRequestRequest {
  pincode: string;
  societyName: string;
  societyAddress: string;
  requesterName: string;
  requesterMobile: string;
  requesterEmail: string;
}

export interface ApproveSocietyOnboardingRequestRequest {
  cutoffDayOfMonth: number;
}
