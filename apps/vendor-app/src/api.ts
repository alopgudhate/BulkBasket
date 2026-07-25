import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  Bid,
  OpenForBiddingItem,
  PackingCycleSummary,
  PackingOrderItem,
  RequestVendorOtpRequest,
  RequestVendorOtpResponse,
  Vendor,
  VendorAuthResponse,
  VerifyVendorOtpRequest,
} from '@bulkbasket/shared-types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
const TOKEN_KEY = 'bulkbasket_vendor_token';

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function setToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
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

export function requestOtp(payload: RequestVendorOtpRequest) {
  return request<RequestVendorOtpResponse>('/auth/vendor/request-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function verifyOtp(payload: VerifyVendorOtpRequest) {
  return request<VendorAuthResponse>('/auth/vendor/verify-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function listOpenForBidding() {
  return request<OpenForBiddingItem[]>('/order-cycles/open-for-bidding');
}

export function getCurrentBid(orderCycleId: string) {
  return request<Bid>(`/bids/current?orderCycleId=${encodeURIComponent(orderCycleId)}`);
}

export function upsertBidItemPrice(orderCycleId: string, itemVariantId: string, unitPrice: number) {
  return request<Bid>(
    `/bids/current/items/${itemVariantId}?orderCycleId=${encodeURIComponent(orderCycleId)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ unitPrice }),
    },
  );
}

export function submitBid(orderCycleId: string) {
  return request<Bid>(`/bids/current/submit?orderCycleId=${encodeURIComponent(orderCycleId)}`, {
    method: 'POST',
  });
}

export function listMyClosedBids() {
  return request<Bid[]>('/bids');
}

export function getMyProfile() {
  return request<Vendor>('/vendors/me');
}

export function updatePushToken(pushToken: string) {
  return request<void>('/vendors/me/push-token', {
    method: 'PUT',
    body: JSON.stringify({ pushToken }),
  });
}

export function listMyPackingCycles() {
  return request<PackingCycleSummary[]>('/packing/cycles');
}

export function getPackingList(orderCycleId: string) {
  return request<PackingOrderItem[]>(`/packing/cycles/${encodeURIComponent(orderCycleId)}`);
}

export function setItemPacked(
  orderCycleId: string,
  residentOrderId: string,
  lineItemId: string,
  packed: boolean,
) {
  return request<PackingOrderItem[]>(
    `/packing/cycles/${encodeURIComponent(orderCycleId)}/orders/${encodeURIComponent(residentOrderId)}/items/${encodeURIComponent(lineItemId)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ packed }),
    },
  );
}
