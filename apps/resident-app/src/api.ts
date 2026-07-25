import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  CreateSocietyOnboardingRequestRequest,
  ItemCategory,
  LoginResidentRequest,
  Resident,
  ResidentAuthResponse,
  ResidentOrder,
  SelectFlatRequest,
  SignupResidentRequest,
  Society,
  SocietyOnboardingRequest,
} from '@bulkbasket/shared-types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
const TOKEN_KEY = 'bulkbasket_resident_token';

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

export function findServiceableSocieties(pincode: string) {
  return request<Society[]>(`/societies/serviceable?pincode=${encodeURIComponent(pincode)}`);
}

export function requestSocietyOnboarding(payload: CreateSocietyOnboardingRequestRequest) {
  return request<SocietyOnboardingRequest>('/society-onboarding-requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function signupResident(payload: SignupResidentRequest) {
  return request<ResidentAuthResponse>('/auth/resident/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginResident(payload: LoginResidentRequest) {
  return request<ResidentAuthResponse>('/auth/resident/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function listItemCategories() {
  return request<ItemCategory[]>('/item-categories');
}

export function getCurrentOrder() {
  return request<ResidentOrder>('/resident-orders/current');
}

export function upsertOrderItem(itemVariantId: string, quantity: number) {
  return request<ResidentOrder>('/resident-orders/current/items', {
    method: 'PUT',
    body: JSON.stringify({ itemVariantId, quantity }),
  });
}

export function listMyOrders() {
  return request<ResidentOrder[]>('/resident-orders');
}

export function updatePushToken(pushToken: string) {
  return request<void>('/residents/me/push-token', {
    method: 'PUT',
    body: JSON.stringify({ pushToken }),
  });
}

export function selectFlat(payload: SelectFlatRequest) {
  return request<Resident>('/residents/me/select-flat', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
