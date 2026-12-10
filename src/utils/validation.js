export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email) {
  return EMAIL_RE.test(String(email || '').trim());
}

export function getEmailError(email) {
  const trimmed = String(email || '').trim();
  if (!trimmed) return 'Введите электронную почту';
  if (!EMAIL_RE.test(trimmed)) return 'Проверьте формат: name@example.com';
  return '';
}

export function checkPasswordRules(password) {
  const value = String(password || '');
  const hasMinLength = value.length >= 8;
  const hasLetters = /[A-Za-zА-Яа-яЁё]/.test(value);
  const hasDigits = /\d/.test(value);
  return {
    hasMinLength,
    hasLettersAndDigits: hasLetters && hasDigits,
    isValid: hasMinLength && hasLetters && hasDigits,
  };
}
