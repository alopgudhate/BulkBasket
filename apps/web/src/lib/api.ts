import type {
  ApproveSignupRequestRequest,
  ApproveSocietyOnboardingRequestRequest,
  AwardBidRequest,
  BidAward,
  CreateAssignmentRequest,
  CreateDistributorRequest,
  CreateItemCategoryRequest,
  CreateItemVariantRequest,
  CreateVendorRequest,
  Distributor,
  DistributorSocietyAssignment,
  FlatMappingStatus,
  ItemCategory,
  ItemVariant,
  LoginResponse,
  OpenOrderCycleRequest,
  OrderCycle,
  RankedBid,
  Resident,
  Society,
  SocietyOnboardingRequest,
  SuperAdminLoginRequest,
  UpdateItemVariantRequest,
  UpdateSocietyRequest,
  Vendor,
  VendorSignupRequest,
} from '@bulkbasket/shared-types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
const TOKEN_KEY = 'bulkbasket_admin_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(body.message ?? `Request failed with status ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function loginSuperAdmin(payload: SuperAdminLoginRequest) {
  return request<LoginResponse>('/auth/super-admin/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function listSocieties() {
  return request<Society[]>('/societies');
}

export function createSociety(payload: {
  name: string;
  address: string;
  pincode: string;
  cutoffDayOfMonth: number;
}) {
  return request<Society>('/societies', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateSociety(id: string, payload: UpdateSocietyRequest) {
  return request<Society>(`/societies/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function listItemCategories() {
  return request<ItemCategory[]>('/item-categories?includeInactive=true');
}

export function createItemCategory(payload: CreateItemCategoryRequest) {
  return request<ItemCategory>('/item-categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function createItemVariant(payload: CreateItemVariantRequest) {
  return request<ItemVariant>('/item-variants', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateItemVariant(id: string, payload: UpdateItemVariantRequest) {
  return request<ItemVariant>(`/item-variants/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function listDistributors() {
  return request<Distributor[]>('/distributors');
}

export function createDistributor(payload: CreateDistributorRequest) {
  return request<Distributor>('/distributors', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function listAssignments() {
  return request<DistributorSocietyAssignment[]>('/distributor-society-assignments');
}

export function createAssignment(payload: CreateAssignmentRequest) {
  return request<DistributorSocietyAssignment>('/distributor-society-assignments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteAssignment(id: string) {
  return request<void>(`/distributor-society-assignments/${id}`, {
    method: 'DELETE',
  });
}

export function listVendorSignupRequests() {
  return request<VendorSignupRequest[]>('/vendor-signup-requests');
}

export function approveVendorSignupRequest(id: string, payload: ApproveSignupRequestRequest) {
  return request<Vendor>(`/vendor-signup-requests/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function rejectVendorSignupRequest(id: string) {
  return request<VendorSignupRequest>(`/vendor-signup-requests/${id}/reject`, {
    method: 'POST',
  });
}

export function listVendors() {
  return request<Vendor[]>('/vendors');
}

export function createVendor(payload: CreateVendorRequest) {
  return request<Vendor>('/vendors', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function listSocietyOnboardingRequests() {
  return request<SocietyOnboardingRequest[]>('/society-onboarding-requests');
}

export function approveSocietyOnboardingRequest(
  id: string,
  payload: ApproveSocietyOnboardingRequestRequest,
) {
  return request<Society>(`/society-onboarding-requests/${id}/approve`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function rejectSocietyOnboardingRequest(id: string) {
  return request<SocietyOnboardingRequest>(`/society-onboarding-requests/${id}/reject`, {
    method: 'POST',
  });
}

export function listResidents(flatMappingStatus?: FlatMappingStatus) {
  const query = flatMappingStatus ? `?flatMappingStatus=${flatMappingStatus}` : '';
  return request<Resident[]>(`/residents${query}`);
}

export function approveFlatMapping(id: string) {
  return request<Resident>(`/residents/${id}/approve-flat-mapping`, {
    method: 'POST',
  });
}

export function rejectFlatMapping(id: string) {
  return request<void>(`/residents/${id}/reject-flat-mapping`, {
    method: 'POST',
  });
}

export function unmapFlatMapping(id: string) {
  return request<Resident>(`/residents/${id}/unmap-flat`, {
    method: 'POST',
  });
}

export function listOrderCycles(societyId: string) {
  return request<OrderCycle[]>(`/order-cycles?societyId=${societyId}`);
}

export function openOrderCycle(payload: OpenOrderCycleRequest) {
  return request<OrderCycle>('/order-cycles', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function listRankedBids(orderCycleId: string) {
  return request<RankedBid[]>(`/order-cycles/${orderCycleId}/bids`);
}

export function awardBid(orderCycleId: string, payload: AwardBidRequest) {
  return request<BidAward>(`/order-cycles/${orderCycleId}/award`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function listActivity() {
  return request<BidAward[]>('/activity');
}
