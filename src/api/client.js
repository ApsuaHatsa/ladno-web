import {
  API_BASE_URL,
  USE_MOCKS,
  clearStoredSession,
  getStoredSession,
  sessionOwnerChanged,
  setStoredSession,
} from './config.js';
import { createApiError } from './errors.js';
import { handleMockRequest } from './mockServer.js';

let refreshPromise = null;
let onSessionLost = null;

export function registerSessionLostHandler(fn) {
  onSessionLost = fn;
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      sp.set(key, String(value));
    }
  });
  const str = sp.toString();
  return str ? `?${str}` : '';
}

async function rawFetch(
  method,
  path,
  body = null,
  query = {},
  accessToken,
  signal,
) {
  const headers = { 'Content-Type': 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.throwIfAborted();
  signal?.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, 20_000);
  let res;
  let payload;
  try {
    res = await fetch(`${API_BASE_URL}${path}${buildQuery(query)}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    if (res.status === 204) return null;
    payload = await res.json();
  } catch (err) {
    if (controller.signal.aborted && !signal?.aborted) {
      const hint = method === 'GET' ? 'Повторите запрос.' : 'Проверьте результат перед повтором.';
      throw createApiError(0, 'timeout', `Сервер не ответил вовремя. ${hint}`);
    }
    if (!res || res.ok || err.name === 'AbortError') throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }

  if ([404, 405].includes(res.status) && path.startsWith('/auth/password/reset')) {
    throw createApiError(res.status, 'reset_unavailable', 'Восстановление пароля временно недоступно');
  }

  if (!res.ok) {
    throw createApiError(
      res.status,
      payload?.code || 'http_error',
      payload?.message || 'Ошибка сервера',
      payload?.details || [],
    );
  }

  return payload;
}

async function refreshTokens(session) {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    if (!session?.refresh_token) {
      throw createApiError(401, 'no_refresh_token', 'Отсутствует refresh token');
    }

    const data = USE_MOCKS
      ? await handleMockRequest('POST', '/auth/refresh', {
          refresh_token: session.refresh_token,
        })
      : await rawFetch('POST', '/auth/refresh', { refresh_token: session.refresh_token });

    if (getStoredSession()?.refresh_token !== session.refresh_token) {
      throw createApiError(401, 'session_changed', 'Сессия изменилась');
    }
    setStoredSession(data);
    return data;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

export async function apiRequest(
  method,
  path,
  { body = null, query = {}, auth = true, signal } = {},
) {
  const original = auth ? getStoredSession() : null;
  if (auth && sessionOwnerChanged(original)) {
    throw createApiError(401, 'session_changed', 'Аккаунт изменился. Откройте страницу заново.');
  }
  const exec = (session, requestBody = body) =>
    USE_MOCKS
      ? handleMockRequest(method, path, requestBody, query, { signal })
      : rawFetch(method, path, requestBody, query, session?.access_token, signal);

  try {
    return await exec(original);
  } catch (err) {
    if (err?.status !== 401 || !auth || path === '/auth/refresh') throw err;
    signal?.throwIfAborted();

    let session = getStoredSession();
    if (session?.access_token === original?.access_token) {
      try {
        session = await refreshTokens(original);
      } catch (refreshError) {
        if (refreshError.status === 401 &&
            getStoredSession()?.refresh_token === original?.refresh_token) {
          clearStoredSession();
          if (onSessionLost) onSessionLost();
        }
        throw refreshError;
      }
    } else if (!session || session.user?.id !== original?.user?.id) {
      throw err;
    }

    signal?.throwIfAborted();
    if (getStoredSession()?.access_token !== session.access_token) throw err;
    const retryBody = path === '/auth/logout' ? { refresh_token: session.refresh_token } : body;
    return exec(session, retryBody);
  }
}

export const authApi = {
  register: (data, options) =>
    apiRequest('POST', '/auth/register', { ...options, body: data, auth: false }),
  login: (data, options) =>
    apiRequest('POST', '/auth/login', { ...options, body: data, auth: false }),
  refresh: (refreshToken, options) =>
    apiRequest('POST', '/auth/refresh', {
      ...options,
      body: { refresh_token: refreshToken },
      auth: false,
    }),
  logout: (refreshToken, options) =>
    apiRequest('POST', '/auth/logout', {
      ...options,
      body: { refresh_token: refreshToken },
      auth: true,
    }),
  requestPasswordReset: (email, options) =>
    apiRequest('POST', '/auth/password/reset-request', {
      ...options,
      body: { email },
      auth: false,
    }),
  confirmPasswordReset: (data, options) =>
    apiRequest('POST', '/auth/password/resets', {
      ...options,
      body: data,
      auth: false,
    }),
  changePassword: (data, options) =>
    apiRequest('POST', '/auth/password/change', {
      ...options,
      body: data,
      auth: true,
    }),
};

export const meApi = {
  getProfile: (options) => apiRequest('GET', '/me', options),
  getSettings: (options) => apiRequest('GET', '/me/settings', options),
  updateSettings: (patch, options) =>
    apiRequest('PATCH', '/me/settings', { ...options, body: patch }),
};

export const debtsApi = {
  getSummary: (direction, options) =>
    apiRequest('GET', '/debts/summary', { ...options, query: { direction } }),
  getList: (params, options) =>
    apiRequest('GET', '/debts', { ...options, query: params }),
  getById: (debtId, options) =>
    apiRequest('GET', `/debts/${debtId}`, options),
  create: (data, options) =>
    apiRequest('POST', '/debts', { ...options, body: data }),
  update: (debtId, patch, options) =>
    apiRequest('PATCH', `/debts/${debtId}`, { ...options, body: patch }),
  remove: (debtId, options) =>
    apiRequest('DELETE', `/debts/${debtId}`, options),
  recordRepayment: (debtId, data, options) =>
    apiRequest('POST', `/debts/${debtId}/repayments`, { ...options, body: data }),
  getHistory: (debtId, options) =>
    apiRequest('GET', `/debts/${debtId}/history`, options),
};

export const notificationsApi = {
  getList: (params, options) =>
    apiRequest('GET', '/notifications', { ...options, query: params }),
  markRead: (body, options) =>
    apiRequest('PATCH', '/notifications/read', { ...options, body }),
};
