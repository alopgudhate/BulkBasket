export type VendorSignupRequestStatus = 'pending' | 'approved' | 'rejected';
export type VendorStatus = 'active' | 'inactive';

export interface VendorSignupRequest {
  id: string;
  mobile: string;
  email: string;
  status: VendorSignupRequestStatus;
  requestedAt: string;
}

export interface CreateSignupRequestRequest {
  mobile: string;
  email: string;
}

export interface ApproveSignupRequestRequest {
  name: string;
}

export interface Vendor {
  id: string;
  name: string;
  mobile: string;
  email: string;
  status: VendorStatus;
  createdAt: string;
}

export interface CreateVendorRequest {
  name: string;
  mobile: string;
  email: string;
}
