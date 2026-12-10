import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatDueDate,
  formatMoney,
  getDebtStatusMeta,
  pluralizeDays,
} from './format.js';

describe('debt formatting and status helpers', () => {
  it('formats rubles and due dates cleanly', () => {
    assert.equal(formatMoney('3400.00'), '3\u00a0400 ₽');
    assert.equal(formatMoney('500.25'), '500,25 ₽');
    assert.equal(formatDueDate(null), 'Без срока');
    assert.equal(formatDueDate('2026-11-28'), 'До 28 ноября');
  });

  it('pluralizes Russian days properly', () => {
    assert.equal(pluralizeDays(1), '1 день');
    assert.equal(pluralizeDays(3), '3 дня');
    assert.equal(pluralizeDays(5), '5 дней');
    assert.equal(pluralizeDays(11), '11 дней');
    assert.equal(pluralizeDays(21), '21 день');
  });

  it('derives overdue, partial repayment, no-due-date, closed and active states', () => {
    const overdue = getDebtStatusMeta({
      status: 'overdue',
      overdue_days: 3,
      repaid_amount: '0.00',
      due_date: '2026-11-28',
    });
    assert.equal(overdue.tone, 'danger');
    assert.equal(overdue.text, 'Просрочен · 3 дня');

    const partial = getDebtStatusMeta({
      status: 'active',
      overdue_days: 0,
      repaid_amount: '2500.00',
      due_date: '2026-12-25',
    });
    assert.equal(partial.tone, 'info');
    assert.equal(partial.hasPartial, true);
    assert.equal(partial.text, 'Возвращено 2\u00a0500 ₽');

    const noDue = getDebtStatusMeta({
      status: 'active',
      overdue_days: 0,
      repaid_amount: '0.00',
      due_date: null,
    });
    assert.equal(noDue.tone, 'muted');
    assert.equal(noDue.text, 'Бессрочный');

    const closed = getDebtStatusMeta({
      status: 'closed',
      overdue_days: 0,
      repaid_amount: '1200.00',
      due_date: null,
    });
    assert.equal(closed.tone, 'muted');
    assert.equal(closed.text, 'Закрыт');
  });
});
