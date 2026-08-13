const getApiBase = (): string => {
  const raw = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
  const clean = raw.trim().replace(/\/+$/, '');
  return clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`;
};

export const API_BASE = getApiBase();

/**
 * Builds a clean, single-slash normalized URL pointing to the /api/v1 backend endpoint.
 * Prevents double slashes (//) and ensures /api/v1 prefix is always present exactly once.
 */
export function buildApiUrl(endpoint: string): string {
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }
  const cleanEndpoint = endpoint.trim().replace(/^\/+/, '');
  return `${API_BASE}/${cleanEndpoint}`;
}

export function getStoredTokens() {
  if (typeof window === 'undefined') return { accessToken: null, refreshToken: null };
  return {
    accessToken: localStorage.getItem('km_hospital_access_token'),
    refreshToken: localStorage.getItem('km_hospital_refresh_token'),
  };
}

export function setStoredTokens(accessToken: string, refreshToken: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('km_hospital_access_token', accessToken);
  localStorage.setItem('km_hospital_refresh_token', refreshToken);
}

export function clearStoredTokens() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('km_hospital_access_token');
  localStorage.removeItem('km_hospital_refresh_token');
}

export async function fetchApi<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; message?: string; error?: string }> {
  const { accessToken } = getStoredTokens();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  const url = buildApiUrl(endpoint);

  try {
    const res = await fetch(url, { ...options, headers });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        success: false,
        message: json.message || json.error || `API request failed (${res.status})`,
        error: json.message || json.error || `HTTP ${res.status}`,
      };
    }

    return {
      success: true,
      data: json.data,
      message: json.message,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || 'Network error connecting to KnockMedic backend',
      error: err.message,
    };
  }
}

export async function uploadFileApi<T = any>(
  endpoint: string,
  file: File,
  docType: string
): Promise<{ success: boolean; data?: T; message?: string; error?: string }> {
  const { accessToken } = getStoredTokens();
  const url = buildApiUrl(endpoint);

  const formData = new FormData();
  formData.append('file', file);
  formData.append('docType', docType);

  const headers: Record<string, string> = {};
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
    });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        success: false,
        message: json.message || json.error || `Upload failed (${res.status})`,
        error: json.message || json.error || `HTTP ${res.status}`,
      };
    }

    return {
      success: true,
      data: json.data,
      message: json.message,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || 'Network error during upload',
      error: err.message,
    };
  }
}
