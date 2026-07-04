export type Role = 'super_admin' | 'resident' | 'vendor' | 'distributor';

export interface SuperAdminLoginRequest {
  username: string;
  password: string;
}

export interface AuthenticatedUser {
  id: string;
  username: string;
  role: Role;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthenticatedUser;
}
