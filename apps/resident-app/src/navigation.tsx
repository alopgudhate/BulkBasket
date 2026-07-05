import type { Society } from '@bulkbasket/shared-types';

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Pincode: undefined;
  SocietyPicker: { pincode: string; societies: Society[] };
  RequestOnboarding: { pincode: string };
  Signup: { societyId: string; societyName: string };
};

export type MainTabParamList = {
  Home: undefined;
  Cart: undefined;
  Orders: undefined;
};
