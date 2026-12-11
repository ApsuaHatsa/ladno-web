import { checkPasswordRules } from './validation.js';

export function evaluateChangePassword({
  currentPassword = '',
  newPassword = '',
  confirmPassword = '',
} = {}) {
  const pwRules = checkPasswordRules(newPassword);
  const passwordsMatch =
    Boolean(newPassword) && String(newPassword) === String(confirmPassword);

  const currentError = !currentPassword ? 'Введите текущий пароль' : '';
  const newError = !pwRules.isValid
    ? 'Минимум 8 символов, буквы и цифры'
    : currentPassword && newPassword === currentPassword
      ? 'Новый пароль должен отличаться от текущего'
      : '';
  const confirmError = !confirmPassword
    ? 'Повторите новый пароль'
    : !passwordsMatch
      ? 'Пароли не совпадают'
      : '';

  return {
    rules: {
      hasMinLength: pwRules.hasMinLength,
      hasLettersAndDigits: pwRules.hasLettersAndDigits,
      passwordsMatch,
      allSatisfied:
        pwRules.hasMinLength && pwRules.hasLettersAndDigits && passwordsMatch,
    },
    errors: {
      current: currentError,
      newPassword: newError,
      confirm: confirmError,
    },
    isValid: !currentError && !newError && !confirmError,
  };
}
