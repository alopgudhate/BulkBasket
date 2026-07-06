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
  pincode: string;
}

export interface Vendor {
  id: string;
  name: string;
  mobile: string;
  email: string;
  pincode: string;
  status: VendorStatus;
  createdAt: string;
}

export interface CreateVendorRequest {
  name: string;
  mobile: string;
  email: string;
  pincode: string;
}

export interface RequestVendorOtpRequest {
  mobile: string;
}

export interface RequestVendorOtpResponse {
  otpForDev: string;
}

export interface VerifyVendorOtpRequest {
  mobile: string;
  otp: string;
}

export interface VendorAuthResponse {
  accessToken: string;
  user: {
    id: string;
    username: string;
    role: 'vendor';
  };
}
