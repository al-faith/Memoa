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
  revision?: number;
  syncedAt: number;
};

export type SyncConflictSnapshot = SyncSnapshot & {
  code: 'SYNC_CONFLICT';
  error: string;
};

export type UploadMediaResult = {
  url: string | null;
  error?: string;
};

export class ApiError extends Error {
  status: number;
  code?: string;
  data?: unknown;

  constructor(message: string, status = 0, data?: unknown, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

function baseUrlOf(baseUrl: string) {
  return baseUrl.replace(/\/+$/, '');
}

async function requestJson<T>(url: string, init: RequestInit = {}, timeoutMs = 6000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let res: Response;
    try {
      res = await fetch(url, { ...init, signal: controller.signal });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new ApiError('Permintaan ke server melebihi batas waktu. Coba lagi.', 0);
      }
      throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.', 0);
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const payload = data as { error?: string; code?: string };
      throw new ApiError(payload.error || `Request gagal (${res.status})`, res.status, data, payload.code);
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function apiCheckHealth(baseUrl: string): Promise<boolean> {
  try {
    const data = await requestJson<{ ok?: boolean }>(`${baseUrlOf(baseUrl)}/api/health`, {}, 3500);
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function apiRegister(
  baseUrl: string,
  payload: { name: string; email: string; password: string },
): Promise<AuthResponse> {
  return requestJson<AuthResponse>(`${baseUrlOf(baseUrl)}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function apiLogin(
  baseUrl: string,
  payload: { email: string; password: string },
): Promise<AuthResponse> {
  return requestJson<AuthResponse>(`${baseUrlOf(baseUrl)}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function apiUpdateProfile(
  baseUrl: string,
  token: string,
  payload: Partial<UserProfile>,
): Promise<{ user: { id: string; name: string; email: string; initials: string } }> {
  return requestJson(`${baseUrlOf(baseUrl)}/api/auth/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function apiPullSync(baseUrl: string, token: string): Promise<SyncSnapshot> {
  return requestJson<SyncSnapshot>(`${baseUrlOf(baseUrl)}/api/sync`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function apiPushSync(
  baseUrl: string,
  token: string,
  payload: {
    profile: UserProfile;
    folders: MemoFolder[];
    tasks: Task[];
    memos: Memo[];
    replace?: boolean;
    baseRevision?: number | null;
  },
): Promise<SyncSnapshot> {
  return requestJson<SyncSnapshot>(`${baseUrlOf(baseUrl)}/api/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function apiDeleteMedia(baseUrl: string, token: string, filename: string): Promise<boolean> {
  if (!token || !filename) return false;
  try {
    await requestJson(`${baseUrlOf(baseUrl)}/api/media/${encodeURIComponent(filename)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return true;
  } catch {
    return false;
  }
}

export async function apiUploadMedia(
  baseUrl: string,
  token: string,
  uri: string,
  mimeType: string,
  filename: string,
): Promise<UploadMediaResult> {
  if (!token || !uri || uri.startsWith('http://') || uri.startsWith('https://')) {
    return { url: null };
  }
  const endpoint = `${baseUrlOf(baseUrl)}/api/media/upload`;
  try {
    if (Platform.OS === 'web') {
      const blobResponse = await fetch(uri);
      const blob = await blobResponse.blob();
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': mimeType || blob.type || 'application/octet-stream',
          'X-Filename': encodeURIComponent(filename || 'media'),
        },
        body: blob,
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok) return { url: null, error: data.error || `Upload gagal (${res.status})` };
      return { url: data.url ?? null };
    }

    const { File } = await import('expo-file-system');
    const base64 = await new File(uri).base64();
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ filename: filename || 'media', mimeType, base64 }),
    });
    const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!res.ok) return { url: null, error: data.error || `Upload gagal (${res.status})` };
    return { url: data.url ?? null };
  } catch (error) {
    return { url: null, error: error instanceof Error ? error.message : 'Upload gagal' };
  }
}
