import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  SESSION_KEY,
  authApi,
  clearStoredSession,
  debtsApi,
  getStoredSession,
  meApi,
  notificationsApi,
  resetMockState,
  setMockConfig,
  setStoredSession,
} from './index.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
    dump: () => Array.from(store.entries()).map(([k, v]) => `${k}=${v}`).join('\n'),
  };
}

let storage;

beforeEach(() => {
  storage = createMemoryStorage();
  globalThis.localStorage = storage;
  resetMockState();
  setMockConfig({ delayMs: 0, scenario: 'default' });
  clearStoredSession();
});

describe('ladno-web mock API layer', () => {
  it('reproduces success login, debts summary, CRUD, repayment and history without saving passwords', async () => {
    const session = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    assert.equal(session.token_type, 'bearer');
    assert.equal(session.user.email, 'alex@example.com');
    setStoredSession(session);

    assert.equal(storage.dump().includes('Password123'), false);

    const summary = await debtsApi.getSummary('i_owe');
    assert.equal(summary.active_count, 3);
    assert.equal(summary.overdue_count, 1);
    assert.equal(summary.total_remaining, '4500.00');

    const created = await debtsApi.create({
      direction: 'owed_to_me',
      counterparty_name: 'Игорь',
      amount: '1500.50',
      comment: 'Такси',
    });
    assert.equal(created.remaining_amount, '1500.50');
    assert.equal(created.status, 'active');

    const repRes = await debtsApi.recordRepayment(created.id, {
      mode: 'partial',
      amount: '500.25',
      repayment_date: '2026-12-10',
      note: 'Часть наличными',
    });
    assert.equal(repRes.repayment.amount, '500.25');
    assert.equal(repRes.debt.remaining_amount, '1000.25');
    assert.equal(repRes.debt.repaid_amount, '500.25');

    const history = await debtsApi.getHistory(created.id);
    assert.equal(history.items.length, 2);

    const closedList = await debtsApi.getList({ status: 'closed' });
    assert.equal(closedList.total, 1);

    const notifs = await notificationsApi.getList();
    assert.equal(notifs.unread_count, 3);
    const event = notifs.items.find((item) => item.debt_id === created.id);
    assert.equal(event.event_type, 'repayment_recorded');
    assert.equal(event.is_read, false);
    await assert.rejects(
      debtsApi.recordRepayment(created.id, { mode: 'partial', amount: '1000.25' }),
      { code: 'invalid_repayment_amount' },
    );
    await debtsApi.recordRepayment(created.id, { mode: 'full' });
    assert.equal((await notificationsApi.getList()).unread_count, 4);
    assert.equal((await debtsApi.getHistory(created.id)).items.length, 3);
    const readRes = await notificationsApi.markRead({ mark_all: true });
    assert.equal(readRes.unread_count, 0);

    const settings = await meApi.updateSettings({ theme: 'dark' });
    assert.equal(settings.theme, 'dark');
  });

  it('blocks a stale form before the storage event and accepts same-owner rotation', async () => {
    const session = await authApi.login({ email: 'alex@example.com', password: 'Password123' });
    setStoredSession(session);
    storage.setItem(SESSION_KEY, JSON.stringify(await authApi.refresh(session.refresh_token)));
    assert.equal((await meApi.getProfile()).id, session.user.id);

    const other = await authApi.login({ email: 'empty@example.com', password: 'Password123' });
    storage.setItem(SESSION_KEY, JSON.stringify(other));
    await assert.rejects(
      debtsApi.create({ direction: 'i_owe', counterparty_name: 'Анна', amount: '100' }),
      { code: 'session_changed' },
    );
    assert.equal(getStoredSession().user.id, other.user.id);
  });

  it('never stores newly registered user passwords in localStorage', async () => {
    const secret = 'SuperSecret99';
    const res = await authApi.register({
      name: 'Тамаз',
      email: 'tamaz@example.com',
      password: secret,
    });
    setStoredSession(res);

    assert.equal(res.user.email, 'tamaz@example.com');
    assert.equal('password' in res.user, false);
    assert.equal(storage.dump().includes(secret), false);
  });

  it('reproduces empty state via empty account and empty scenario', async () => {
    const emptySession = await authApi.login({
      email: 'empty@example.com',
      password: 'Password123',
    });
    setStoredSession(emptySession);

    const list = await debtsApi.getList({ direction: 'i_owe' });
    const summary = await debtsApi.getSummary('i_owe');
    const notifs = await notificationsApi.getList();

    assert.deepEqual(list, { total: 0, items: [] });
    assert.equal(summary.total_remaining, '0.00');
    assert.equal(summary.active_count, 0);
    assert.deepEqual(notifs, { unread_count: 0, items: [] });

    const alexSession = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    setStoredSession(alexSession);
    setMockConfig({ scenario: 'empty' });
    assert.deepEqual(await debtsApi.getList(), { total: 0, items: [] });
  });

  it('reproduces configurable delay and abort support', async () => {
    setMockConfig({ delayMs: 60 });
    const started = Date.now();
    await authApi.login({ email: 'alex@example.com', password: 'Password123' });
    assert.ok(Date.now() - started >= 45);

    setMockConfig({ delayMs: 500 });
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 20);
    await assert.rejects(
      () =>
        authApi.login(
          { email: 'alex@example.com', password: 'Password123' },
          { signal: controller.signal },
        ),
      { name: 'AbortError' },
    );
  });

  it('reproduces auth, validation and server errors matching contract', async () => {
    await assert.rejects(
      () => authApi.login({ email: 'alex@example.com', password: 'WrongPass1' }),
      { status: 401, code: 'invalid_credentials' },
    );

    await assert.rejects(
      () => authApi.login({ email: 'alex@example.com', password: 'error123' }),
      { status: 401, code: 'invalid_credentials' },
    );

    await assert.rejects(
      () => authApi.login({ email: 'error@example.com', password: 'Password123' }),
      { status: 500, code: 'server_error' },
    );

    await assert.rejects(
      () => authApi.register({ name: '', email: 'bad', password: '123' }),
      (err) => err.status === 422 && err.code === 'validation_error' && err.details.length === 3,
    );

    setMockConfig({ scenario: 'error' });
    await assert.rejects(
      () => authApi.login({ email: 'alex@example.com', password: 'Password123' }),
      { status: 503, code: 'service_unavailable' },
    );
  });

  it('creates an undated debt and exposes it in list and summary', async () => {
    const session = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    setStoredSession(session);

    const created = await debtsApi.create({
      direction: 'i_owe',
      counterparty_name: 'Мария Волкова',
      amount: '2500.00',
      due_date: null,
      comment: 'За билеты на концерт',
      remind_enabled: false,
    });

    assert.equal(created.due_date, null);
    assert.equal(created.status, 'active');

    const list = await debtsApi.getList({ direction: 'i_owe' });
    const saved = list.items.find((item) => item.id === created.id);
    assert.ok(saved);
    assert.equal(saved.counterparty_name, 'Мария Волкова');
    assert.equal(saved.remaining_amount, '2500.00');
  });

  it('filters debts by name, comment, state, status and sort order', async () => {
    const session = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    setStoredSession(session);

    const byNote = await debtsApi.getList({ search: 'поездка', state: 'active' });
    assert.equal(byNote.total, 1);
    assert.equal(byNote.items[0].counterparty_name, 'Денис');

    const byName = await debtsApi.getList({ search: 'Андрей', state: 'active' });
    assert.equal(byName.total, 1);
    assert.equal(byName.items[0].counterparty_name, 'Андрей Сафронов');

    const dueSoon = await debtsApi.getList({ state: 'active', status: 'due_soon' });
    assert.equal(dueSoon.total, 1);
    assert.equal(dueSoon.items[0].counterparty_name, 'Саид');

    const closed = await debtsApi.getList({ state: 'closed' });
    assert.equal(closed.total, 1);
    assert.equal(closed.items[0].counterparty_name, 'Полина');

    const byAmount = await debtsApi.getList({ state: 'active', sort: 'amount_desc' });
    assert.equal(byAmount.items[0].counterparty_name, 'Денис');

    const empty = await debtsApi.getList({ search: 'НесуществующееИмя', state: 'active' });
    assert.deepEqual(empty, { total: 0, items: [] });
  });

  it('PATCH /debts/:id updates debt fields and clears due_date on overdue debt', async () => {
    const session = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    setStoredSession(session);

    const updated = await debtsApi.update(1, {
      counterparty_name: 'Игорь Петров',
      initial_amount: '5500.00',
      due_date: '2026-12-30',
      comment: 'Обновленный комментарий',
      remind_enabled: true,
    });
    assert.equal(updated.counterparty_name, 'Игорь Петров');
    assert.equal(updated.initial_amount, '5500.00');
    assert.equal(updated.remaining_amount, '5500.00');
    assert.equal(updated.due_date, '2026-12-30');
    assert.equal(updated.comment, 'Обновленный комментарий');

    const cleared = await debtsApi.update(1, {
      due_date: null,
      remind_enabled: false,
    });
    assert.equal(cleared.due_date, null);
    assert.equal(cleared.remind_enabled, false);
    assert.equal(cleared.status, 'active');

    const fetched = await debtsApi.getById(1);
    assert.equal(fetched.due_date, null);
    assert.equal(fetched.status, 'active');
    assert.equal(fetched.initial_amount, '5500.00');

    await assert.rejects(
      () => debtsApi.update(5, { counterparty_name: 'Полина' }),
      (err) => err.status === 409 && err.code === 'debt_closed',
    );
  });

  it('handles password reset request validation, rate limit and success', async () => {
    const res = await authApi.requestPasswordReset('alex@example.com');
    assert.equal(res.retry_after_seconds, 60);
    assert.ok(res.message);

    await assert.rejects(
      () => authApi.requestPasswordReset('bad-email'),
      (err) => err.status === 422 && err.code === 'validation_error',
    );

    await assert.rejects(
      () => authApi.requestPasswordReset('ratelimit@example.com'),
      (err) => err.status === 429 && err.code === 'rate_limited',
    );
  });

  it('confirms password reset with one-time token and updates login password without saving plaintext', async () => {
    await authApi.requestPasswordReset('alex@example.com');

    await assert.rejects(
      () =>
        authApi.confirmPasswordReset({
          token: 'expired',
          new_password: 'NewPassword99',
        }),
      (err) => err.status === 401 && err.code === 'invalid_or_expired_token',
    );

    await assert.rejects(
      () =>
        authApi.confirmPasswordReset({
          token: 'reset-tok-1',
          new_password: 'short',
        }),
      (err) => err.status === 422 && err.code === 'validation_error',
    );

    const resetRes = await authApi.confirmPasswordReset({
      token: 'reset-tok-1',
      new_password: 'NewPassword99',
    });
    assert.equal(resetRes.user.email, 'alex@example.com');
    assert.equal(storage.dump().includes('NewPassword99'), false);

    await assert.rejects(
      () =>
        authApi.confirmPasswordReset({
          token: 'reset-tok-1',
          new_password: 'AnotherPassword99',
        }),
      (err) => err.status === 401 && err.code === 'invalid_or_expired_token',
    );

    await assert.rejects(
      () => authApi.login({ email: 'alex@example.com', password: 'Password123' }),
      (err) => err.status === 401 && err.code === 'invalid_credentials',
    );

    const loginRes = await authApi.login({
      email: 'alex@example.com',
      password: 'NewPassword99',
    });
    assert.equal(loginRes.user.email, 'alex@example.com');
  });

  it('lists all and unread notifications and marks selected or all as read', async () => {
    const session = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    setStoredSession(session);

    const allRes = await notificationsApi.getList({ unread_only: false });
    assert.equal(allRes.unread_count, 2);
    assert.equal(allRes.items.length, 3);

    const unreadRes = await notificationsApi.getList({ unread_only: true });
    assert.equal(unreadRes.items.length, 2);

    const oneRead = await notificationsApi.markRead({
      mark_all: false,
      notification_ids: [101],
    });
    assert.equal(oneRead.updated_count, 1);
    assert.equal(oneRead.unread_count, 1);

    const allRead = await notificationsApi.markRead({ mark_all: true });
    assert.equal(allRead.updated_count, 1);
    assert.equal(allRead.unread_count, 0);

    const afterRead = await notificationsApi.getList({ unread_only: true });
    assert.equal(afterRead.items.length, 0);
  });

  it('reads user settings and revokes refresh token on logout', async () => {
    const session = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    setStoredSession(session);

    const settings = await meApi.getSettings();
    assert.equal(settings.theme, 'system');
    assert.equal(settings.due_reminders_enabled, true);
    assert.equal(settings.timezone, 'Europe/Moscow');

    await authApi.logout(session.refresh_token);
    await assert.rejects(
      () => authApi.refresh(session.refresh_token),
      (err) => err.status === 401 && err.code === 'invalid_refresh_token',
    );
  });

  it('keeps the refreshed session if the retried request returns 404', async () => {
    const session = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    setStoredSession({ ...session, user: null });
    await assert.rejects(() => debtsApi.getById(999999), (err) => err.status === 404);
    assert.notEqual(getStoredSession().refresh_token, session.refresh_token);
    assert.equal((await meApi.getProfile()).id, session.user.id);
  });

  it('clears the session when the refresh token is rejected', async () => {
    setStoredSession({ access_token: 'expired', refresh_token: 'invalid' });
    await assert.rejects(() => meApi.getProfile(), (err) => err.status === 401);
    assert.equal(getStoredSession(), null);
  });

  it('revokes the rotated refresh token when logout is retried after a 401', async () => {
    const session = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    setStoredSession({ ...session, access_token: null });

    await authApi.logout(session.refresh_token);

    const rotated = getStoredSession();
    assert.notEqual(rotated.refresh_token, session.refresh_token);
    await assert.rejects(
      () => authApi.refresh(rotated.refresh_token),
      (err) => err.status === 401 && err.code === 'invalid_refresh_token',
    );
  });

  it('validates current password, updates digest and revokes refresh on password change', async () => {
    const session = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    setStoredSession(session);

    await assert.rejects(
      () =>
        authApi.changePassword({
          current_password: 'WrongPassword1',
          new_password: 'NewPassword77',
        }),
      (err) => err.status === 400 && err.code === 'invalid_current_password',
    );

    const changed = await authApi.changePassword({
      current_password: 'Password123',
      new_password: 'NewPassword77',
    });
    assert.equal(changed.message, 'Пароль изменен');

    await assert.rejects(
      () => authApi.refresh(session.refresh_token),
      (err) => err.status === 401 && err.code === 'invalid_refresh_token',
    );

    await assert.rejects(
      () => authApi.login({ email: 'alex@example.com', password: 'Password123' }),
      (err) => err.status === 401 && err.code === 'invalid_credentials',
    );

    const relogin = await authApi.login({
      email: 'alex@example.com',
      password: 'NewPassword77',
    });
    assert.equal(relogin.user.email, 'alex@example.com');
  });

  it('persists selected theme via PATCH /me/settings across logout and relogin', async () => {
    const session = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    setStoredSession(session);

    await assert.rejects(
      () => meApi.updateSettings({ theme: 'invalid' }),
      (err) => err.status === 422 && err.code === 'validation_error',
    );

    const updated = await meApi.updateSettings({ theme: 'dark' });
    assert.equal(updated.theme, 'dark');

    await authApi.logout(session.refresh_token);
    const secondSession = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    setStoredSession(secondSession);

    const reloaded = await meApi.getSettings();
    assert.equal(reloaded.theme, 'dark');
  });

  it('updates and persists notification channels, schedule and quiet hours', async () => {
    const session = await authApi.login({
      email: 'alex@example.com',
      password: 'Password123',
    });
    setStoredSession(session);

    await assert.rejects(
      () => meApi.updateSettings({ remind_time: '99:00' }),
      (err) => err.status === 422 && err.code === 'validation_error',
    );

    const updated = await meApi.updateSettings({
      push_enabled: false,
      email_enabled: true,
      due_reminders_enabled: true,
      remind_days_before: [3, 1, 0],
      remind_time: '10:30',
      quiet_hours_enabled: true,
      quiet_hours_start: '23:00',
      quiet_hours_end: '08:00',
    });
    assert.equal(updated.push_enabled, false);
    assert.equal(updated.email_enabled, true);
    assert.deepEqual(updated.remind_days_before, [3, 1, 0]);
    assert.equal(updated.remind_time, '10:30');
    assert.equal(updated.quiet_hours_start, '23:00');
    assert.equal(updated.quiet_hours_end, '08:00');

    const freshRead = await meApi.getSettings();
    assert.equal(freshRead.email_enabled, true);
    assert.equal(freshRead.remind_time, '10:30');
    assert.deepEqual(freshRead.remind_days_before, [3, 1, 0]);
  });
});
