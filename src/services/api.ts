import Constants from 'expo-constants';
import { Platform } from 'react-native';
import type { Memo, MemoFolder, Task, UserProfile } from '../types';

export function detectDefaultApiUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim()) return envUrl.trim().replace(/\/+$/, '');
  if (Platform.OS === 'web') return 'http://localhost:4000';
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })?.manifest2?.extra?.expoGo?.debuggerHost;
  if (hostUri && typeof hostUri === 'string') {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:4000`;
    }
  }
  return 'http://localhost:4000';
}

export type AuthResponse = {
  token: string;
  user: { id: string; name: string; email: string; initials: string };
};

export type SyncSnapshot = {
  profile: UserProfile;
  folders: MemoFolder[];
  tasks: Task[];
  memos: Memo[];
  syncedAt: number;
};

async function requestJson<T>(url: string, init: RequestInit = {}, timeoutMs = 6000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { error?: string }).error || `Request gagal (${res.status})`);
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function apiCheckHealth(baseUrl: string): Promise<boolean> {
  try {
    const data = await requestJson<{ ok?: boolean }>(`${baseUrl.replace(/\/+$/, '')}/api/health`, {}, 3500);
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function apiRegister(
  baseUrl: string,
  payload: { name: string; email: string; password: string },
): Promise<AuthResponse> {
  return requestJson<AuthResponse>(`${baseUrl.replace(/\/+$/, '')}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function apiLogin(
  baseUrl: string,
  payload: { email: string; password: string },
): Promise<AuthResponse> {
  return requestJson<AuthResponse>(`${baseUrl.replace(/\/+$/, '')}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function apiPullSync(baseUrl: string, token: string): Promise<SyncSnapshot> {
  return requestJson<SyncSnapshot>(`${baseUrl.replace(/\/+$/, '')}/api/sync`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function apiPushSync(
  baseUrl: string,
  token: string,
  payload: { profile: UserProfile; folders: MemoFolder[]; tasks: Task[]; memos: Memo[]; replace?: boolean },
): Promise<SyncSnapshot> {
  return requestJson<SyncSnapshot>(`${baseUrl.replace(/\/+$/, '')}/api/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function apiUploadMedia(
  baseUrl: string,
  token: string,
  uri: string,
  mimeType: string,
  filename: string,
): Promise<string | null> {
  if (!token || !uri || uri.startsWith('http://') || uri.startsWith('https://')) return null;
  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/media/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': mimeType || blob.type || 'application/octet-stream',
        'X-Filename': encodeURIComponent(filename || 'media'),
      },
      body: blob,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { url?: string };
    return data.url ?? null;
  } catch {
    return null;
  }
}
