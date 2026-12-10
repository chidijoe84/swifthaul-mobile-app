import axios, { InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import EncryptedStorage from 'react-native-encrypted-storage';

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    _retry?: boolean;
  }
}

const defaultApiBaseUrl =
  Platform.OS === 'android' ? 'http://10.0.2.2:4000/api/v1' : 'http://localhost:4000/api/v1';

export const API_BASE_URL = (process.env.API_BASE_URL || defaultApiBaseUrl).replace(/\/+$/, '');
export const API_SOCKET_URL = API_BASE_URL.replace(/\/api\/v1$/, '');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

let refreshInFlight: Promise<string> | null = null;

async function clearStoredTokens(): Promise<void> {
  await Promise.all([
    EncryptedStorage.removeItem('access_token'),
    EncryptedStorage.removeItem('refresh_token'),
  ]);
}

apiClient.interceptors.request.use(async (config) => {
  const token = await EncryptedStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config as InternalAxiosRequestConfig | undefined;
    const isAuthRequest =
      original?.url?.includes('/auth/login') ||
      original?.url?.includes('/auth/register/') ||
      original?.url?.includes('/auth/google/') ||
      original?.url?.includes('/auth/forgot-password') ||
      original?.url?.includes('/auth/reset-password') ||
      original?.url?.includes('/auth/refresh');
    if (error.response?.status !== 401 || !original || original._retry || isAuthRequest) {
      return Promise.reject(error);
    }
    original._retry = true;

    const storedRefreshToken = await EncryptedStorage.getItem('refresh_token');
    if (!storedRefreshToken) {
      await clearStoredTokens();
      return Promise.reject(error);
    }

    if (!refreshInFlight) {
      refreshInFlight = axios
        .post(`${API_BASE_URL}/auth/refresh`, { refreshToken: storedRefreshToken })
        .then(async (res) => {
          const data = res.data.data;
          const accessToken: string | undefined = data?.accessToken || data?.token;
          const nextRefreshToken: string | undefined = data?.refreshToken;
          if (!accessToken || !nextRefreshToken) {
            throw new Error('Backend refresh response did not include both tokens');
          }
          await EncryptedStorage.setItem('access_token', accessToken);
          await EncryptedStorage.setItem('refresh_token', nextRefreshToken);
          return accessToken;
        })
        .catch(async (refreshError) => {
          if (refreshError.response?.status === 401) await clearStoredTokens();
          throw refreshError;
        })
        .finally(() => {
          refreshInFlight = null;
        });
    }

    const accessToken = await refreshInFlight;
    original.headers.Authorization = `Bearer ${accessToken}`;
    return apiClient(original);
  }
);
