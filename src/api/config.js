const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const parsedDelay = Number(env.VITE_MOCK_DELAY_MS ?? 250);

export const API_BASE_URL = String(
  env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
).replace(/\/$/, '');

export const USE_MOCKS =
  String(env.VITE_USE_MOCKS ?? 'true').toLowerCase() === 'true';

export const DEFAULT_MOCK_DELAY_MS =
  Number.isFinite(parsedDelay) && parsedDelay >= 0 ? parsedDelay : 250;

export const SESSION_KEY = 'ladno_auth_session_v1';

export function getStoredSession() {
  try {
    const raw = globalThis.localStorage?.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Вкладка принадлежит пользователю, открывшему форму, даже до события storage.
let tabUserId = getStoredSession()?.user?.id;

export function sessionOwnerChanged(session = getStoredSession()) {
  return tabUserId !== session?.user?.id;
}

export function setStoredSession(session) {
  tabUserId = session?.user?.id;
  try {
    if (!session) {
      globalThis.localStorage?.removeItem(SESSION_KEY);
    } else {
      globalThis.localStorage?.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors
  }
}

export function clearStoredSession() {
  setStoredSession(null);
}
