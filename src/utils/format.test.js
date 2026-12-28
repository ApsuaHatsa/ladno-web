import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatDateDayMonth,
  formatDebtCreationDate,
  formatDebtDate,
  formatDueDate,
  formatFoundDebtsCount,
  formatMoney,
  formatSummaryMeta,
  getDebtStatusMeta,
  pluralizeDays,
} from './format.js';

describe('debt formatting and status helpers', () => {
  it('uses the owner calendar for deadlines and pluralizes overdue counts', () => {
    const now = new Date('2026-12-27T21:00:00Z');
    const debt = { status: 'active', due_date: '2026-12-28' };
    assert.match(getDebtStatusMeta(debt, now, 'Europe/Moscow').text, /сегодня/);
    assert.match(getDebtStatusMeta(debt, now, 'UTC').text, /завтра/);
    assert.equal(formatSummaryMeta({ active_count: 2, overdue_count: 2 }), '2 открытых · 2 просрочены');
  });

  it('formats rubles, due dates and summary counts cleanly', () => {
    assert.equal(formatMoney('3400.00'), '3\u00a0400 ₽');
    assert.equal(formatMoney('500.25'), '500,25 ₽');
    assert.equal(formatDateDayMonth('2026-11-12T10:00:00Z'), '12 ноября');
    assert.equal(formatDueDate(null), 'Без срока');
    assert.equal(formatDueDate('2026-11-28'), 'До 28 ноября');
    assert.equal(
      formatSummaryMeta({ active_count: 3, overdue_count: 1 }),
      '3 открытых · 1 просрочен',
    );
    assert.equal(
      formatSummaryMeta({ active_count: 1, overdue_count: 0 }),
      '1 открытый',
    );
  });

  it('uses the creation event date in the account time zone', () => {
    const createdAt = '2026-12-27T21:07:00Z';
    const history = [
      { kind: 'repayment', event_date: '2026-12-29' },
      { kind: 'debt_created', event_date: '2026-12-28', created_at: createdAt },
    ];

    assert.equal(formatDebtCreationDate(createdAt, history), '28 декабря');
    assert.equal(formatDebtCreationDate(createdAt, []), '27 декабря');
  });

  it('converts closure timestamps but preserves calendar repayment dates', () => {
    const closedAt = '2026-12-27T21:15:00Z';
    assert.equal(formatDebtDate(closedAt, 'Unknown/Zone'), formatDebtDate(closedAt));
    assert.equal(formatDebtDate(closedAt, 'Europe/Moscow'), '28 декабря');
    assert.equal(formatDebtDate(closedAt, 'America/New_York'), '27 декабря');
    assert.equal(
      formatDebtDate('2026-12-28', 'America/New_York', { year: 'numeric' }),
      '28 декабря 2026',
    );
  });

  it('pluralizes Russian days properly', () => {
    assert.equal(pluralizeDays(1), '1 день');
    assert.equal(pluralizeDays(3), '3 дня');
    assert.equal(pluralizeDays(5), '5 дней');
    assert.equal(pluralizeDays(11), '11 дней');
    assert.equal(pluralizeDays(21), '21 день');
  });

  it('derives all 5 debt statuses plus partial repayment', () => {
    const ref = new Date(2026, 11, 10);

    const overdue = getDebtStatusMeta(
      {
        status: 'overdue',
        overdue_days: 3,
        repaid_amount: '0.00',
        due_date: '2026-12-07',
      },
      ref,
    );
    assert.equal(overdue.tone, 'danger');
    assert.equal(overdue.text, 'Просрочен · 3 дня');

    const dueSoon = getDebtStatusMeta(
      {
        status: 'active',
        overdue_days: 0,
        repaid_amount: '0.00',
        due_date: '2026-12-12',
      },
      ref,
    );
    assert.equal(dueSoon.tone, 'info');
    assert.equal(dueSoon.text, 'Скоро возврат · через 2 дня');

    const partial = getDebtStatusMeta(
      {
        status: 'active',
        overdue_days: 0,
        repaid_amount: '2500.00',
        due_date: '2026-12-25',
      },
      ref,
    );
    assert.equal(partial.tone, 'info');
    assert.equal(partial.hasPartial, true);
    assert.equal(partial.text, 'Возвращено 2\u00a0500 ₽');

    const active = getDebtStatusMeta(
      {
        status: 'active',
        overdue_days: 0,
        repaid_amount: '0.00',
        due_date: '2026-12-25',
      },
      ref,
    );
    assert.equal(active.tone, 'success');
    assert.equal(active.text, 'В срок');

    const noDue = getDebtStatusMeta(
      {
        status: 'active',
        overdue_days: 0,
        repaid_amount: '0.00',
        due_date: null,
      },
      ref,
    );
    assert.equal(noDue.tone, 'muted');
    assert.equal(noDue.text, 'Бессрочный');

    const closed = getDebtStatusMeta(
      {
        status: 'closed',
        overdue_days: 0,
        repaid_amount: '1200.00',
        due_date: null,
      },
      ref,
    );
    assert.equal(closed.tone, 'muted');
    assert.equal(closed.text, 'Закрыт');
    assert.equal(formatFoundDebtsCount(0), 'Ничего не найдено');
    assert.equal(formatFoundDebtsCount(1), 'Найден 1 долг');
    assert.equal(formatFoundDebtsCount(3), 'Найдено 3 долга');
    assert.equal(formatFoundDebtsCount(5), 'Найдено 5 долгов');
    assert.equal(formatFoundDebtsCount(21), 'Найден 21 долг');
  });
});
