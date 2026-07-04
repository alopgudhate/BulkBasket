export type SocietyStatus = 'active' | 'inactive';

export interface Society {
  id: string;
  name: string;
  address: string;
  pincode: string;
  cutoffDayOfMonth: number;
  status: SocietyStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSocietyRequest {
  name: string;
  address: string;
  pincode: string;
  cutoffDayOfMonth: number;
  status?: SocietyStatus;
}

export type UpdateSocietyRequest = Partial<CreateSocietyRequest>;
