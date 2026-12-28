import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDebtFormInitialState,
  buildDebtPayload,
  getDebtOpeningDate,
  validateDebtForm,
  parseDebtAmountError,
} from './debtForm.js';

describe('debt form helpers (ID=73)', () => {
  it('accepts the largest API amount and rejects the next kopeck', () => {
    assert.equal(parseDebtAmountError('9 999 999 999,99'), '');
    assert.match(parseDebtAmountError('10 000 000 000'), /Максимальная сумма/);
  });

  it('initializes empty defaults and saved debt values for editing', () => {
    const emptyState = buildDebtFormInitialState(null, 'owed_to_me');
    assert.deepEqual(emptyState, {
      direction: 'owed_to_me',
      counterparty: '',
      amount: '',
      dueDate: '',
      comment: '',
      remindEnabled: true,
    });

    const editState = buildDebtFormInitialState({
      direction: 'i_owe',
      counterparty_name: 'Мария Волкова',
      initial_amount: '2500.00',
      due_date: '2026-12-15',
      comment: 'За билеты на концерт',
      remind_enabled: false,
    });
    assert.deepEqual(editState, {
      direction: 'i_owe',
      counterparty: 'Мария Волкова',
      amount: '2500',
      dueDate: '2026-12-15',
      comment: 'За билеты на концерт',
      remindEnabled: false,
    });

    const fromAmountField = buildDebtFormInitialState({ amount: 900.5 });
    assert.equal(fromAmountField.amount, '900.5');
  });

  it('validates required counterparty and positive numeric amount', () => {
    const emptyCheck = validateDebtForm({ counterparty: '   ', amount: '' });
    assert.equal(emptyCheck.isValid, false);
    assert.equal(emptyCheck.counterpartyError, 'Укажите имя человека');
    assert.equal(emptyCheck.amountError, 'Укажите сумму');

    const zeroCheck = validateDebtForm({ counterparty: 'Артур', amount: '0' });
    assert.equal(zeroCheck.isValid, false);
    assert.equal(zeroCheck.amountError, 'Сумма должна быть больше 0');

    const validSpacedCheck = validateDebtForm({
      counterparty: 'Мария Волкова',
      amount: '2 500,50',
    });
    assert.equal(validSpacedCheck.isValid, true);
    assert.equal(validSpacedCheck.counterpartyError, '');
    assert.equal(validSpacedCheck.amountError, '');
  });

  it('builds payload with due date, comment, reminders, and clears reminder when undated', () => {
    const datedPayload = buildDebtPayload({
      direction: 'i_owe',
      counterparty: ' Мария Волкова ',
      amount: '2 500',
      dueDate: '2026-12-15',
      comment: ' За билеты на концерт ',
      remindEnabled: true,
    });
    assert.deepEqual(datedPayload, {
      direction: 'i_owe',
      counterparty_name: 'Мария Волкова',
      amount: '2500.00',
      due_date: '2026-12-15',
      comment: 'За билеты на концерт',
      remind_enabled: true,
    });

    const undatedPayload = buildDebtPayload({
      direction: 'owed_to_me',
      counterparty: 'Денис',
      amount: '1500,5',
      dueDate: '',
      comment: '   ',
      remindEnabled: true,
    });
    assert.deepEqual(undatedPayload, {
      direction: 'owed_to_me',
      counterparty_name: 'Денис',
      amount: '1500.50',
      due_date: null,
      comment: null,
      remind_enabled: false,
    });
  });
});

describe('debt due date (ID=104)', () => {
  const fields = { counterparty: 'Анна', amount: '100' };

  it('uses the owner’s calendar for the opening date', () => {
    const createdAt = '2026-12-27T21:00:00Z';
    assert.equal(getDebtOpeningDate(createdAt, 'Europe/Moscow'), '2026-12-28');
    assert.equal(getDebtOpeningDate(createdAt, 'UTC'), '2026-12-27');
  });

  it('rejects a date before opening and allows the opening day, later dates or no deadline', () => {
    const validate = (dueDate) => validateDebtForm({ ...fields, dueDate }, '2026-12-28');
    for (const date of ['1990-01-01', '2026-12-27']) {
      assert.equal(validate(date).isValid, false);
      assert.ok(validate(date).dueDateError);
    }
    for (const date of ['2026-12-28', '2027-01-01', '']) {
      assert.equal(validate(date).isValid, true);
    }
  });
});
