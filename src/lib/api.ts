const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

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

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  try {
    const res = await fetch(url, { ...options, headers });
    const json = await res.json();

    if (!res.ok) {
      return {
        success: false,
        message: json.message || json.error || 'API request failed',
        error: json.message || json.error,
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
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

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
    const json = await res.json();

    if (!res.ok) {
      return {
        success: false,
        message: json.message || json.error || 'Upload failed',
        error: json.message || json.error,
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
