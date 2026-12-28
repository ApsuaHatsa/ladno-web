import { DEFAULT_MOCK_DELAY_MS, getStoredSession, sessionOwnerChanged } from './config.js';
import { createApiError } from './errors.js';
import { createDefaultSettings, createInitialMockState } from './fixtures.js';

const STORAGE_KEY = 'ladno_mock_state_v1';
const DEMO_SEED_IDS = new Set([1, 2]);
const DEMO_LOGIN_SECRET = 'Password123';

let mockConfig = {
  delayMs: DEFAULT_MOCK_DELAY_MS,
  scenario: 'default',
};

export function getMockConfig() {
  return { ...mockConfig };
}

export function setMockConfig(patch = {}) {
  mockConfig = {
    delayMs:
      typeof patch.delayMs === 'number' && patch.delayMs >= 0
        ? patch.delayMs
        : mockConfig.delayMs,
    scenario: patch.scenario || mockConfig.scenario,
  };
  return getMockConfig();
}

export function resetMockState() {
  const initial = createInitialMockState();
  saveState(initial);
  mockConfig = { delayMs: DEFAULT_MOCK_DELAY_MS, scenario: 'default' };
  return initial;
}

function wait(ms, signal) {
  if (ms <= 0) {
    if (signal?.aborted) {
      return Promise.reject(new DOMException('Aborted', 'AbortError'));
    }
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function loadState() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialMockState();
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return createInitialMockState();
  }
}

function saveState(state) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors in mock mode
  }
}

function getSessionUserId() {
  return getStoredSession()?.user?.id ?? null;
}

function isStrongPassword(password) {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    /[A-Za-zА-Яа-яЁё]/.test(password) &&
    /\d/.test(password)
  );
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function digestMockPassword(password) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const str = String(password || '');
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193);
    h2 = Math.imul(h2 ^ (code + i), 0x85ebca6b);
  }
  return `${h1 >>> 0}:${h2 >>> 0}`;
}

function parseCents(amountValue) {
  const normalized = String(amountValue ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}

function formatCents(cents) {
  return (cents / 100).toFixed(2);
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    created_at: user.created_at,
  };
}

function toPublicDebt(debt) {
  const { user_id: _userId, ...rest } = debt;
  return computeDebtStatus(rest);
}

function computeDebtStatus(debt) {
  if (debt.status === 'closed' || parseCents(debt.remaining_amount) === 0) {
    return { ...debt, status: 'closed', overdue_days: 0 };
  }
  if (!debt.due_date) {
    return { ...debt, status: 'active', overdue_days: 0 };
  }
  const todayIso = new Date().toISOString().slice(0, 10);
  if (debt.due_date < todayIso) {
    const msPerDay = 86_400_000;
    const diffDays = Math.max(
      1,
      Math.round((Date.parse(todayIso) - Date.parse(debt.due_date)) / msPerDay),
    );
    return { ...debt, status: 'overdue', overdue_days: diffDays };
  }
  return { ...debt, status: 'active', overdue_days: 0 };
}

function isDueSoon(dueDate) {
  if (!dueDate) return false;
  const todayIso = new Date().toISOString().slice(0, 10);
  const diffDays = Math.round(
    (Date.parse(dueDate) - Date.parse(todayIso)) / 86_400_000,
  );
  return diffDays >= 0 && diffDays <= 3;
}

function makeTokens(userId) {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  return {
    access_token: `mock_access_${userId}_${stamp}_${rand}`,
    refresh_token: `mock_refresh_${userId}_${stamp}_${rand}`,
    token_type: 'bearer',
  };
}

function sortDebts(items, sort = 'due_date_asc') {
  const list = [...items];
  list.sort((a, b) => {
    if (sort === 'created_desc') {
      return b.created_at.localeCompare(a.created_at);
    }
    if (sort === 'amount_desc') {
      return parseCents(b.remaining_amount) - parseCents(a.remaining_amount);
    }
    if (sort === 'due_date_desc') {
      if (!a.due_date && !b.due_date) return 0;
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return b.due_date.localeCompare(a.due_date);
    }
    if (!a.due_date && !b.due_date) return a.id - b.id;
    if (!a.due_date) return 1;
    if (!b.due_date) return -1;
    return a.due_date.localeCompare(b.due_date);
  });
  return list;
}

function handleAuthRoute(method, path, body, state) {
  if (method === 'POST' && path === '/auth/register') {
    const name = (body?.name || '').trim();
    const email = (body?.email || '').trim().toLowerCase();
    const password = body?.password || '';

    const details = [];
    if (!name) details.push({ field: 'name', reason: 'Укажите ваше имя' });
    if (!isValidEmail(email)) {
      details.push({ field: 'email', reason: 'Введите корректный email' });
    }
    if (!isStrongPassword(password)) {
      details.push({
        field: 'password',
        reason: 'Минимум 8 символов, буквы и цифры',
      });
    }
    if (details.length) {
      throw createApiError(
        422,
        'validation_error',
        'Проверьте правильность заполнения полей',
        details,
      );
    }

    if (state.users.some((u) => u.email.toLowerCase() === email)) {
      throw createApiError(
        409,
        'email_already_exists',
        'Аккаунт с такой почтой уже существует',
      );
    }

    const id = ++state.nextId;
    const user = {
      id,
      name,
      email,
      created_at: new Date().toISOString(),
    };
    state.users.push(user);
    state.settingsByUser[id] = createDefaultSettings();
    saveState(state);

    return {
      ...makeTokens(id),
      user: toPublicUser(user),
    };
  }

  if (method === 'POST' && path === '/auth/login') {
    const email = (body?.email || '').trim().toLowerCase();
    const password = body?.password || '';

    if (email === 'error@example.com') {
      throw createApiError(
        500,
        'server_error',
        'Сервер временно недоступен, попробуйте позже',
      );
    }

    const user = state.users.find((u) => u.email.toLowerCase() === email);
    const savedDigest = user ? state.passwordDigests?.[user.id] : undefined;
    const validPassword =
      user && password !== 'error123'
        ? savedDigest
          ? digestMockPassword(password) === savedDigest
          : DEMO_SEED_IDS.has(user.id)
            ? password === DEMO_LOGIN_SECRET
            : isStrongPassword(password)
        : false;

    if (!user || !validPassword) {
      throw createApiError(
        401,
        'invalid_credentials',
        'Неверная электронная почта или пароль',
      );
    }

    return {
      ...makeTokens(user.id),
      user: toPublicUser(user),
    };
  }

  if (method === 'POST' && path === '/auth/refresh') {
    const token = body?.refresh_token || '';
    if ((state.revokedRefreshTokens || []).includes(token)) {
      throw createApiError(
        401,
        'invalid_refresh_token',
        'Сессия завершена, войдите снова',
      );
    }
    const match = /^mock_refresh_(\d+)_/.exec(token);
    if (!match) {
      throw createApiError(
        401,
        'invalid_refresh_token',
        'Сессия истекла, войдите снова',
      );
    }
    const userId = Number(match[1]);
    const user = state.users.find((u) => u.id === userId);
    if (!user) {
      throw createApiError(401, 'invalid_refresh_token', 'Сессия не найдена');
    }
    return {
      ...makeTokens(userId),
      user: toPublicUser(user),
    };
  }

  if (method === 'POST' && path === '/auth/logout') {
    if (!getStoredSession()?.access_token) {
      throw createApiError(401, 'unauthorized', 'Требуется авторизация');
    }
    const token = body?.refresh_token;
    if (token) {
      state.revokedRefreshTokens = state.revokedRefreshTokens || [];
      if (!state.revokedRefreshTokens.includes(token)) {
        state.revokedRefreshTokens.push(token);
      }
      saveState(state);
    }
    return null;
  }

  if (method === 'POST' && path === '/auth/password/reset-request') {
    const email = (body?.email || '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      throw createApiError(
        422,
        'validation_error',
        'Введите корректную электронную почту',
      );
    }
    if (email === 'ratelimit@example.com') {
      throw createApiError(
        429,
        'rate_limited',
        'Повторный запрос возможен через 60 секунд',
      );
    }
    state.lastResetEmail = email;
    state.usedResetTokens = (state.usedResetTokens || []).filter(
      (t) => t !== 'mock_reset_token',
    );
    saveState(state);
    return {
      message:
        'Если аккаунт с такой почтой существует, ссылка для сброса отправлена',
      retry_after_seconds: 60,
    };
  }

  if (method === 'POST' && path === '/auth/password/resets') {
    const token = (body?.token || '').trim();
    const newPassword = body?.new_password || '';
    const usedTokens = state.usedResetTokens || [];
    if (!token || token === 'expired' || usedTokens.includes(token)) {
      throw createApiError(
        401,
        'invalid_or_expired_token',
        'Ссылка устарела или уже использована',
      );
    }
    if (!isStrongPassword(newPassword)) {
      throw createApiError(
        422,
        'validation_error',
        'Минимум 8 символов, буквы и цифры',
      );
    }
    const targetEmail = (state.lastResetEmail || '').toLowerCase();
    const user =
      state.users.find((u) => u.email.toLowerCase() === targetEmail) ||
      state.users[0];
    state.passwordDigests = state.passwordDigests || {};
    state.passwordDigests[user.id] = digestMockPassword(newPassword);
    state.usedResetTokens = [...usedTokens, token];
    saveState(state);
    return {
      ...makeTokens(user.id),
      user: toPublicUser(user),
    };
  }

  return undefined;
}

function handleAuthorizedAuthRoute(method, path, body, state, userId) {
  if (method === 'POST' && path === '/auth/password/change') {
    const currentPassword = body?.current_password || '';
    const newPassword = body?.new_password || '';

    const savedDigest = state.passwordDigests?.[userId];
    const validCurrent =
      Boolean(currentPassword) &&
      currentPassword !== 'wrong' &&
      (savedDigest
        ? digestMockPassword(currentPassword) === savedDigest
        : DEMO_SEED_IDS.has(userId)
          ? currentPassword === DEMO_LOGIN_SECRET
          : true);

    if (!validCurrent) {
      throw createApiError(
        400,
        'invalid_current_password',
        'Текущий пароль указан неверно',
      );
    }
    if (!isStrongPassword(newPassword)) {
      throw createApiError(
        422,
        'validation_error',
        'Новый пароль: минимум 8 символов, буквы и цифры',
      );
    }
    if (newPassword === currentPassword) {
      throw createApiError(
        422,
        'validation_error',
        'Новый пароль должен отличаться от текущего',
      );
    }

    state.passwordDigests = state.passwordDigests || {};
    state.passwordDigests[userId] = digestMockPassword(newPassword);
    const activeSession = getStoredSession();
    if (activeSession?.refresh_token) {
      state.revokedRefreshTokens = state.revokedRefreshTokens || [];
      if (!state.revokedRefreshTokens.includes(activeSession.refresh_token)) {
        state.revokedRefreshTokens.push(activeSession.refresh_token);
      }
    }
    saveState(state);
    return { message: 'Пароль изменен' };
  }
  return undefined;
}

function handleMeRoute(method, path, body, state, userId) {
  if (method === 'GET' && path === '/me') {
    const user = state.users.find((u) => u.id === userId);
    if (!user) throw createApiError(401, 'unauthorized', 'Пользователь не найден');
    return toPublicUser(user);
  }

  if (method === 'GET' && path === '/me/settings') {
    return state.settingsByUser[userId] || createDefaultSettings();
  }

  if (method === 'PATCH' && path === '/me/settings') {
    const allowedThemes = new Set(['light', 'dark', 'system']);
    const allowedDays = new Set([0, 1, 2, 3, 7, 14, 30]);
    const hhmmRe = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (body?.theme !== undefined && !allowedThemes.has(body.theme)) {
      throw createApiError(
        422,
        'validation_error',
        'Недопустимая тема оформления',
      );
    }
    if (
      body?.remind_days_before !== undefined &&
      (!Array.isArray(body.remind_days_before) ||
        body.remind_days_before.some((d) => !allowedDays.has(Number(d))))
    ) {
      throw createApiError(
        422,
        'validation_error',
        'Недопустимый набор дней напоминания',
      );
    }
    for (const timeField of ['remind_time', 'quiet_hours_start', 'quiet_hours_end']) {
      if (body?.[timeField] !== undefined && !hhmmRe.test(String(body[timeField]))) {
        throw createApiError(
          422,
          'validation_error',
          'Некорректный формат времени (ожидается ЧЧ:ММ)',
        );
      }
    }

    const current = state.settingsByUser[userId] || createDefaultSettings();
    const updated = { ...current, ...(body || {}) };
    state.settingsByUser[userId] = updated;
    saveState(state);
    return updated;
  }

  return undefined;
}

function handleDebtsRoute(method, path, body, query, state, userId) {
  if (method === 'GET' && path === '/debts/summary') {
    const direction = query.direction || 'i_owe';
    if (mockConfig.scenario === 'empty') {
      return {
        direction,
        total_remaining: '0.00',
        active_count: 0,
        overdue_count: 0,
        closed_count: 0,
      };
    }

    const userDebts = state.debts
      .filter((d) => d.user_id === userId && d.direction === direction)
      .map(toPublicDebt);
    const active = userDebts.filter((d) => d.status !== 'closed');
    const overdue = active.filter((d) => d.status === 'overdue');
    const closed = userDebts.filter((d) => d.status === 'closed');
    const totalRemainingCents = active.reduce(
      (sum, d) => sum + parseCents(d.remaining_amount),
      0,
    );

    return {
      direction,
      total_remaining: formatCents(totalRemainingCents),
      active_count: active.length,
      overdue_count: overdue.length,
      closed_count: closed.length,
    };
  }

  if (method === 'GET' && path === '/debts') {
    if (mockConfig.scenario === 'empty') {
      return { total: 0, items: [] };
    }

    let list = state.debts
      .filter((d) => d.user_id === userId)
      .map(toPublicDebt);

    if (query.direction) {
      list = list.filter((d) => d.direction === query.direction);
    }
    if (query.state === 'closed' || (!query.state && query.status === 'closed')) {
      list = list.filter((d) => d.status === 'closed');
    } else if (query.state === 'active' || !query.state) {
      list = list.filter((d) => d.status !== 'closed');
    }

    if (query.status === 'no_due_date') {
      list = list.filter((d) => d.due_date === null && d.status !== 'closed');
    } else if (query.status === 'due_soon') {
      list = list.filter((d) => d.status === 'active' && isDueSoon(d.due_date));
    } else if (query.status === 'in_time') {
      list = list.filter(
        (d) =>
          d.status === 'active' && d.due_date !== null && !isDueSoon(d.due_date),
      );
    } else if (query.status) {
      list = list.filter((d) => d.status === query.status);
    }

    if (query.search) {
      const q = query.search.trim().toLowerCase();
      list = list.filter(
        (d) =>
          d.counterparty_name.toLowerCase().includes(q) ||
          (d.comment && d.comment.toLowerCase().includes(q)),
      );
    }

    const sorted = sortDebts(list, query.sort || 'due_date_asc');
    const offset = Math.max(0, Number(query.offset || 0));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 50)));

    return {
      total: sorted.length,
      items: sorted.slice(offset, offset + limit),
    };
  }

  if (method === 'POST' && path === '/debts') {
    const counterparty = (body?.counterparty_name || '').trim();
    const direction = body?.direction;
    const cents = parseCents(body?.amount);

    const details = [];
    if (direction !== 'i_owe' && direction !== 'owed_to_me') {
      details.push({ field: 'direction', reason: 'Укажите направление долга' });
    }
    if (!counterparty) {
      details.push({
        field: 'counterparty_name',
        reason: 'Укажите имя человека',
      });
    }
    if (cents === null || cents <= 0) {
      details.push({ field: 'amount', reason: 'Сумма должна быть больше 0' });
    }
    if (details.length) {
      throw createApiError(
        422,
        'validation_error',
        'Некорректные данные долга',
        details,
      );
    }

    const now = new Date().toISOString();
    const formatted = formatCents(cents);
    const created = {
      id: ++state.nextId,
      user_id: userId,
      direction,
      counterparty_name: counterparty,
      initial_amount: formatted,
      remaining_amount: formatted,
      repaid_amount: '0.00',
      due_date: body?.due_date || null,
      comment: body?.comment ? String(body.comment).trim() : null,
      status: 'active',
      overdue_days: 0,
      remind_enabled: body?.remind_enabled ?? null,
      remind_days_before: body?.remind_days_before ?? null,
      remind_time: body?.remind_time ?? null,
      created_at: now,
      updated_at: now,
      closed_at: null,
    };

    state.debts.push(created);
    saveState(state);
    return toPublicDebt(created);
  }

  const repaymentMatch = /^\/debts\/(\d+)\/repayments$/.exec(path);
  if (method === 'POST' && repaymentMatch) {
    const debtId = Number(repaymentMatch[1]);
    const idx = state.debts.findIndex(
      (d) => d.id === debtId && d.user_id === userId,
    );
    if (idx === -1) {
      throw createApiError(404, 'debt_not_found', 'Долг не найден');
    }

    const debt = state.debts[idx];
    const remainingCents = parseCents(debt.remaining_amount);
    if (debt.status === 'closed' || remainingCents === 0) {
      throw createApiError(409, 'debt_already_closed', 'Долг уже закрыт');
    }

    const mode = body?.mode === 'full' ? 'full' : 'partial';
    const amountCents =
      mode === 'full' ? remainingCents : parseCents(body?.amount);

    if (mode === 'partial' && (amountCents === null || amountCents <= 0 || amountCents >= remainingCents)) {
      throw createApiError(
        400,
        'invalid_repayment_amount',
        'Сумма частичного возврата должна быть больше нуля и меньше остатка',
      );
    }

    const now = new Date().toISOString();
    const repaymentDate = body?.repayment_date || now.slice(0, 10);
    const nextRemaining = remainingCents - amountCents;
    const nextRepaid = parseCents(debt.repaid_amount) + amountCents;
    const isClosed = nextRemaining === 0;

    const repayment = {
      id: ++state.nextId,
      debt_id: debtId,
      amount: formatCents(amountCents),
      repayment_date: repaymentDate,
      note: body?.note ? String(body.note).trim() : null,
      created_at: now,
    };

    const updatedDebt = {
      ...debt,
      remaining_amount: formatCents(nextRemaining),
      repaid_amount: formatCents(nextRepaid),
      status: isClosed ? 'closed' : debt.status,
      closed_at: isClosed ? now : null,
      updated_at: now,
    };

    state.debts[idx] = updatedDebt;
    state.repayments = state.repayments || [];
    state.repayments.push(repayment);
    state.notifications.unshift({
      id: ++state.nextId,
      user_id: userId,
      debt_id: debtId,
      event_type: 'repayment_recorded',
      title: `Записан возврат · ${debt.counterparty_name}`,
      body: isClosed
        ? `Возвращено ${repayment.amount} ₽. Долг закрыт.`
        : `Возвращено ${repayment.amount} ₽. Осталось ${updatedDebt.remaining_amount} ₽.`,
      is_read: false,
      read_at: null,
      created_at: now,
    });
    saveState(state);

    return {
      repayment,
      debt: toPublicDebt(updatedDebt),
    };
  }

  const historyMatch = /^\/debts\/(\d+)\/history$/.exec(path);
  if (method === 'GET' && historyMatch) {
    const debtId = Number(historyMatch[1]);
    const debt = state.debts.find(
      (d) => d.id === debtId && d.user_id === userId,
    );
    if (!debt) {
      throw createApiError(404, 'debt_not_found', 'Долг не найден');
    }

    const items = [
      {
        id: `created_${debt.id}`,
        kind: 'debt_created',
        title: 'Долг создан',
        amount: debt.initial_amount,
        note: debt.comment,
        event_date: debt.created_at.slice(0, 10),
        created_at: debt.created_at,
      },
      ...(state.repayments || [])
        .filter((r) => r.debt_id === debtId)
        .map((r) => ({
          id: `rep_${r.id}`,
          kind: 'repayment',
          title: 'Записан возврат',
          amount: r.amount,
          note: r.note,
          event_date: r.repayment_date,
          created_at: r.created_at,
        })),
    ].sort((a, b) => b.created_at.localeCompare(a.created_at));

    return { items };
  }

  const debtMatch = /^\/debts\/(\d+)$/.exec(path);
  if (debtMatch) {
    const debtId = Number(debtMatch[1]);
    const idx = state.debts.findIndex(
      (d) => d.id === debtId && d.user_id === userId,
    );
    if (idx === -1) {
      throw createApiError(404, 'debt_not_found', 'Долг не найден');
    }

    if (method === 'GET') {
      return toPublicDebt(state.debts[idx]);
    }

    if (method === 'PATCH') {
      const current = state.debts[idx];
      if (current.status === 'closed') {
        throw createApiError(
          409,
          'debt_closed',
          'Закрытый долг нельзя редактировать',
        );
      }

      const repaidCents = parseCents(current.repaid_amount);
      let nextInitialCents = parseCents(current.initial_amount);
      const rawAmount =
        body?.initial_amount !== undefined ? body.initial_amount : body?.amount;
      if (rawAmount !== undefined) {
        const parsed = parseCents(rawAmount);
        if (parsed === null || parsed <= 0 || parsed < repaidCents) {
          throw createApiError(
            400,
            'invalid_amount',
            'Сумма долга не может быть меньше уже возвращенной',
          );
        }
        nextInitialCents = parsed;
      }

      const nextRemainingCents = nextInitialCents - repaidCents;
      const now = new Date().toISOString();
      const updated = {
        ...current,
        direction: body?.direction ?? current.direction,
        counterparty_name:
          body?.counterparty_name !== undefined
            ? String(body.counterparty_name).trim()
            : current.counterparty_name,
        initial_amount: formatCents(nextInitialCents),
        remaining_amount: formatCents(nextRemainingCents),
        due_date:
          body?.due_date !== undefined ? body.due_date : current.due_date,
        comment: body?.comment !== undefined ? body.comment : current.comment,
        remind_enabled:
          body?.remind_enabled !== undefined
            ? body.remind_enabled
            : current.remind_enabled,
        remind_days_before:
          body?.remind_days_before !== undefined
            ? body.remind_days_before
            : current.remind_days_before,
        remind_time:
          body?.remind_time !== undefined
            ? body.remind_time
            : current.remind_time,
        status: nextRemainingCents === 0 ? 'closed' : 'active',
        closed_at: nextRemainingCents === 0 ? now : null,
        updated_at: now,
      };

      state.debts[idx] = updated;
      saveState(state);
      return toPublicDebt(updated);
    }

    if (method === 'DELETE') {
      state.debts.splice(idx, 1);
      state.repayments = (state.repayments || []).filter(
        (r) => r.debt_id !== debtId,
      );
      state.notifications = (state.notifications || []).filter(
        (n) => n.debt_id !== debtId,
      );
      saveState(state);
      return null;
    }
  }

  return undefined;
}

function handleNotificationsRoute(method, path, body, query, state, userId) {
  if (method === 'GET' && path === '/notifications') {
    if (mockConfig.scenario === 'empty') {
      return { unread_count: 0, items: [] };
    }

    let items = (state.notifications || [])
      .filter((n) => n.user_id === userId)
      .slice()
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const unreadCount = items.filter((n) => !n.is_read).length;
    const onlyUnread = query.unread_only === true || query.unread_only === 'true';
    if (onlyUnread) {
      items = items.filter((n) => !n.is_read);
    }
    const offset = Math.max(0, Number(query.offset || 0));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 50)));

    return {
      unread_count: unreadCount,
      items: items.slice(offset, offset + limit),
    };
  }

  if (method === 'PATCH' && path === '/notifications/read') {
    const now = new Date().toISOString();
    let updatedCount = 0;
    state.notifications = (state.notifications || []).map((n) => {
      if (n.user_id !== userId || n.is_read) return n;
      if (body?.mark_all || (body?.notification_ids || []).includes(n.id)) {
        updatedCount += 1;
        return { ...n, is_read: true, read_at: now };
      }
      return n;
    });
    saveState(state);
    const unreadCount = state.notifications.filter(
      (n) => n.user_id === userId && !n.is_read,
    ).length;
    return { updated_count: updatedCount, unread_count: unreadCount };
  }

  return undefined;
}

export async function handleMockRequest(
  method,
  path,
  body = null,
  query = {},
  options = {},
) {
  const emailHint = String(body?.email || '').trim().toLowerCase();
  const effectiveDelay =
    emailHint === 'slow@example.com' || mockConfig.scenario === 'delay'
      ? Math.max(mockConfig.delayMs, 1200)
      : mockConfig.delayMs;

  await wait(effectiveDelay, options.signal);
  if (sessionOwnerChanged()) {
    throw createApiError(401, 'session_changed', 'Аккаунт изменился. Откройте страницу заново.');
  }

  if (mockConfig.scenario === 'error') {
    throw createApiError(
      503,
      'service_unavailable',
      'Мок-режим: имитация ошибки сервера',
    );
  }

  const state = loadState();

  const authResult = handleAuthRoute(method, path, body, state);
  if (authResult !== undefined) return authResult;

  const userId = getSessionUserId();
  if (!userId) {
    throw createApiError(401, 'unauthorized', 'Требуется авторизация');
  }

  const authedAuthResult = handleAuthorizedAuthRoute(
    method,
    path,
    body,
    state,
    userId,
  );
  if (authedAuthResult !== undefined) return authedAuthResult;

  const meResult = handleMeRoute(method, path, body, state, userId);
  if (meResult !== undefined) return meResult;

  const debtsResult = handleDebtsRoute(method, path, body, query, state, userId);
  if (debtsResult !== undefined) return debtsResult;

  const notificationsResult = handleNotificationsRoute(
    method,
    path,
    body,
    query,
    state,
    userId,
  );
  if (notificationsResult !== undefined) return notificationsResult;

  throw createApiError(404, 'not_found', `Mock route not implemented: ${method} ${path}`);
}
