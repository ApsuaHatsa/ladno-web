import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDebtFormInitialState,
  buildDebtPayload,
  validateDebtForm,
} from './debtForm.js';

describe('debt form helpers (ID=73)', () => {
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
