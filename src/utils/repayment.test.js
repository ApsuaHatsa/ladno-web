import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateRepaymentPreview,
  formatCentsForInput,
  formatCentsToApi,
  parseAmountCents,
} from './repayment.js';

describe('repayment helpers (ID=83)', () => {
  it('parses money safely in cents', () => {
    assert.equal(parseAmountCents('2 500,50'), 250050);
    assert.equal(parseAmountCents('-10'), null);
    assert.equal(formatCentsToApi(250050), '2500.50');
    assert.equal(formatCentsForInput(550000), '5500');
  });

  it('computes future remaining amount for partial repayment and validates bounds', () => {
    const partial = calculateRepaymentPreview({
      mode: 'partial',
      amountInput: '2000',
      remainingAmount: '5500.00',
    });
    assert.equal(partial.isValid, true);
    assert.equal(partial.amountCents, 200000);
    assert.equal(partial.futureRemainingCents, 350000);

    const over = calculateRepaymentPreview({
      mode: 'partial',
      amountInput: '6000',
      remainingAmount: '5500.00',
    });
    assert.equal(over.isValid, false);
    assert.equal(over.exceedsRemaining, true);

    const empty = calculateRepaymentPreview({
      mode: 'partial',
      amountInput: '',
      remainingAmount: '5500.00',
    });
    assert.equal(empty.isValid, false);
    assert.equal(empty.futureRemainingCents, 550000);
  });

  it('requires full mode for the last kopeck', () => {
    const partial = calculateRepaymentPreview({
      mode: 'partial', amountInput: '0,01', remainingAmount: '0.01',
    });
    assert.equal(partial.isValid, false);
    assert.match(partial.error, /Весь долг/);
    const full = calculateRepaymentPreview({ mode: 'full', remainingAmount: '0.01' });
    assert.equal(full.isValid, true);
    assert.equal(full.amountCents, 1);
  });

  it('handles full repayment mode with zero future remaining', () => {
    const full = calculateRepaymentPreview({
      mode: 'full',
      amountInput: '',
      remainingAmount: '5500.00',
    });
    assert.equal(full.isValid, true);
    assert.equal(full.amountCents, 550000);
    assert.equal(full.futureRemainingCents, 0);
  });
});
