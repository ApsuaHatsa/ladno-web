import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { evaluateChangePassword } from './passwordForm.js';

describe('change password form helpers (ID=85)', () => {
  it('flags missing fields, weak passwords, reused password and mismatches', () => {
    const empty = evaluateChangePassword();
    assert.equal(empty.isValid, false);
    assert.equal(empty.rules.allSatisfied, false);
    assert.equal(empty.errors.current, 'Введите текущий пароль');
    assert.equal(empty.errors.newPassword, 'Минимум 8 символов, буквы и цифры');
    assert.equal(empty.errors.confirm, 'Повторите новый пароль');

    const same = evaluateChangePassword({
      currentPassword: 'Password123',
      newPassword: 'Password123',
      confirmPassword: 'Password123',
    });
    assert.equal(same.isValid, false);
    assert.equal(same.rules.allSatisfied, true);
    assert.equal(same.errors.newPassword, 'Новый пароль должен отличаться от текущего');

    const mismatch = evaluateChangePassword({
      currentPassword: 'Password123',
      newPassword: 'NewPassword99',
      confirmPassword: 'NewPassword00',
    });
    assert.equal(mismatch.isValid, false);
    assert.equal(mismatch.rules.passwordsMatch, false);
    assert.equal(mismatch.errors.confirm, 'Пароли не совпадают');
  });

  it('validates a complete and strong password change payload', () => {
    const valid = evaluateChangePassword({
      currentPassword: 'Password123',
      newPassword: 'NewPassword99',
      confirmPassword: 'NewPassword99',
    });
    assert.equal(valid.isValid, true);
    assert.equal(valid.rules.hasMinLength, true);
    assert.equal(valid.rules.hasLettersAndDigits, true);
    assert.equal(valid.rules.passwordsMatch, true);
    assert.equal(valid.rules.allSatisfied, true);
  });
});
