import type { Society } from './society';

export interface Distributor {
  id: string;
  name: string;
  mobile: string;
  createdAt: string;
}

export interface CreateDistributorRequest {
  name: string;
  mobile: string;
  password: string;
}

export interface DistributorSocietyAssignment {
  id: string;
  distributorId: string;
  distributor?: Distributor;
  societyId: string;
  society?: Society;
  assignedBy: string;
  assignedAt: string;
}

export interface CreateAssignmentRequest {
  distributorId: string;
  societyId: string;
}
