export type FlatMappingStatus = 'pending_approval' | 'approved';

export interface Flat {
  id: string;
  societyId: string;
  flatNumber: string;
  status: 'active' | 'inactive';
}

export interface Resident {
  id: string;
  flatId: string;
  flat?: Flat & { society?: { id: string; name: string } };
  name: string;
  mobile: string;
  email: string;
  flatMappingStatus: FlatMappingStatus;
  createdAt: string;
}

export interface SignupResidentRequest {
  societyId: string;
  flatNumber: string;
  name: string;
  mobile: string;
  email: string;
  password: string;
}

export interface LoginResidentRequest {
  mobile: string;
  password: string;
}

export interface ResidentAuthResponse {
  accessToken: string;
  user: { id: string; username: string; role: 'resident' };
  flatMappingStatus: FlatMappingStatus;
}
