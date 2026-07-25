export type FlatMappingStatus = 'pending_approval' | 'approved' | 'unmapped';

export interface Flat {
  id: string;
  societyId: string;
  flatNumber: string;
  status: 'active' | 'inactive';
}

export interface DuplicateFlatWarning {
  flatNumber: string;
  residentName: string;
  status: FlatMappingStatus;
}

export interface Resident {
  id: string;
  flatId: string | null;
  flat?: (Flat & { society?: { id: string; name: string } }) | null;
  name: string;
  mobile: string;
  email: string;
  flatMappingStatus: FlatMappingStatus;
  duplicateFlatWarning?: DuplicateFlatWarning[];
  createdAt: string;
}

export interface SelectFlatRequest {
  societyId: string;
  flatNumber: string;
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
