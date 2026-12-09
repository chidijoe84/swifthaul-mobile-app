import axios from 'axios';
import { create } from 'zustand';
import EncryptedStorage from 'react-native-encrypted-storage';
import { apiClient } from '../api/client';
import { GoogleAuthMode, openGoogleAuth } from '../utils/googleAuth';

export type UserType = 'customer' | 'rider';

export interface MobileUser {
  id: number;
  uuid: string;
  user_type: UserType;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  avatar_url?: string | null;
  status?: string;
  email_verified_at?: string | null;
  phone_verified_at?: string | null;
  onboarding_status?: string;
  availability_status?: string;
  customerId?: number | null;
  riderId?: number | null;
}

export interface CustomerRegistration {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}

export interface RiderRegistration extends CustomerRegistration {
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  vehicleType: 'motorcycle' | 'bicycle' | 'car' | 'van' | 'truck';
  vehicleMake: string;
  vehicleModel: string;
  plateNumber: string;
  termsAccepted: boolean;
}

interface AuthState {
  user: MobileUser | null;
  accessToken: string | null;
  loading: boolean;
  initialized: boolean;
  sessionError: string | null;
  googleLoading: boolean;
  googleError: string | null;
  initialize: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<void>;
  registerCustomer: (input: CustomerRegistration) => Promise<void>;
  registerRider: (input: RiderRegistration) => Promise<void>;
  startGoogleAuth: (mode: GoogleAuthMode) => Promise<void>;
  completeGoogleAuth: (code: string) => Promise<void>;
  setGoogleAuthError: (message: string | null) => void;
  updateUser: (patch: Partial<MobileUser>) => void;
  logout: () => Promise<void>;
}

function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || error.message;
  }
  return error instanceof Error ? error.message : 'Authentication failed';
}

async function persistSession(payload: any): Promise<{ user: MobileUser; token: string }> {
  const { user, accessToken, refreshToken, token } = payload || {};
  const sessionToken = accessToken || token;
  if (!sessionToken || !refreshToken) throw new Error('Backend response did not include both tokens');
  if (user?.user_type !== 'customer' && user?.user_type !== 'rider') {
    throw new Error('Admin accounts must sign in through the web dashboard');
  }
  await EncryptedStorage.setItem('access_token', sessionToken);
  await EncryptedStorage.setItem('refresh_token', refreshToken);
  return { user, token: sessionToken };
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  loading: false,
  initialized: false,
  sessionError: null,
  googleLoading: false,
  googleError: null,
  initialize: async () => {
    if (get().initialized) return;
    set({ loading: true, sessionError: null });
    try {
      const savedToken = await EncryptedStorage.getItem('access_token');
      if (!savedToken) return;

      const res = await apiClient.get('/auth/me');
      const currentToken = await EncryptedStorage.getItem('access_token');
      set({ user: res.data.data, accessToken: currentToken || savedToken });
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      if (status === 401) await Promise.all([
        EncryptedStorage.removeItem('access_token'),
        EncryptedStorage.removeItem('refresh_token'),
      ]);
      set({ user: null, accessToken: null, sessionError: errorMessage(error) });
    } finally {
      set({ loading: false, initialized: true });
    }
  },
  login: async (identifier, password) => {
    set({ loading: true, sessionError: null, googleError: null });
    try {
      const res = await apiClient.post('/auth/login', { identifier, password });
      const { user, token } = await persistSession(res.data.data);
      set({ user, accessToken: token, loading: false, initialized: true });
    } catch (error) {
      set({ loading: false, sessionError: errorMessage(error) });
      throw error;
    }
  },
  registerCustomer: async (input) => {
    set({ loading: true, sessionError: null, googleError: null });
    try {
      const res = await apiClient.post('/auth/register/customer', input);
      const { user, token } = await persistSession(res.data.data);
      set({ user, accessToken: token, loading: false, initialized: true });
    } catch (error) {
      set({ loading: false, sessionError: errorMessage(error) });
      throw error;
    }
  },
  registerRider: async (input) => {
    set({ loading: true, sessionError: null, googleError: null });
    try {
      const res = await apiClient.post('/auth/register/rider', input);
      const { user, token } = await persistSession(res.data.data);
      set({ user, accessToken: token, loading: false, initialized: true });
    } catch (error) {
      set({ loading: false, sessionError: errorMessage(error) });
      throw error;
    }
  },
  startGoogleAuth: async (mode) => {
    set({ googleError: null });
    try {
      const res = await apiClient.get('/auth/google/status');
      if (res.data?.data?.enabled !== true) {
        set({
          googleError: 'Google sign-in is not set up yet. Use email and password for now.',
        });
        return;
      }
      await openGoogleAuth(mode);
    } catch (_error) {
      set({
        googleError: 'Could not reach SwiftHaul. Check your connection and try again.',
      });
    }
  },
  completeGoogleAuth: async (code) => {
    set({ googleLoading: true, googleError: null });
    try {
      const res = await apiClient.post('/auth/google/exchange', { code });
      const { user, token } = await persistSession(res.data.data);
      set({ user, accessToken: token, loading: false, initialized: true, googleLoading: false });
    } catch (error) {
      set({ googleLoading: false, googleError: errorMessage(error) });
    }
  },
  setGoogleAuthError: (message) => set({ googleError: message }),
  updateUser: (patch) => set((state) => (state.user ? { user: { ...state.user, ...patch } } : {})),
  logout: async () => {
    await Promise.all([
      EncryptedStorage.removeItem('access_token'),
      EncryptedStorage.removeItem('refresh_token'),
    ]);
    set({ user: null, accessToken: null, sessionError: null, googleError: null });
  },
}));
