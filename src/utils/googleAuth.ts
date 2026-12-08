import { Linking } from 'react-native';
import { API_BASE_URL } from '../api/client';

export const GOOGLE_AUTH_PREFIX = 'swifthaul://auth/google';
export type GoogleAuthMode = 'login' | 'customer';

/** Opens the backend OAuth bridge in the device browser. */
export async function openGoogleAuth(mode: GoogleAuthMode): Promise<void> {
  await Linking.openURL(`${API_BASE_URL}/auth/google/start?mode=${mode}`);
}

export interface GoogleRedirect {
  code?: string;
  error?: string;
}

/** Parses the one-time exchange code or error returned by the backend callback. */
export function parseGoogleRedirect(url: string): GoogleRedirect | null {
  if (!url.startsWith(GOOGLE_AUTH_PREFIX)) return null;

  const query = url.split('?')[1] || '';
  const params: Record<string, string> = {};
  for (const pair of query.split('&')) {
    if (!pair) continue;
    const separator = pair.indexOf('=');
    const key = separator === -1 ? pair : pair.slice(0, separator);
    const value = separator === -1 ? '' : pair.slice(separator + 1);
    if (key) params[decodeURIComponent(key)] = decodeURIComponent(value);
  }

  return { code: params.code, error: params.error };
}

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: 'Google sign-in is not set up yet. Use email and password for now.',
  access_denied: 'Google sign-in was cancelled.',
  invalid_request: 'Google sign-in could not be started. Please try again.',
  account_unavailable: 'This SwiftHaul account is not active. Please contact support.',
  use_web_dashboard: 'Admin accounts must sign in through the SwiftHaul web dashboard.',
  google_account_conflict: 'That email is linked to a different Google account.',
  google_auth_failed: 'Google sign-in could not be completed. Please try again.',
};

export function googleAuthErrorMessage(error?: string): string {
  return (
    (error ? GOOGLE_ERROR_MESSAGES[error] : undefined) ||
    'Google sign-in could not be completed. Please try again.'
  );
}
