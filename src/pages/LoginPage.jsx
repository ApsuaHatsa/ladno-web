import { useState } from 'react';
import { USE_MOCKS } from '../api';
import { Logo } from '../components/Logo';
import { Button, Input, PasswordField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import styles from './AuthShell.module.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { login } = useAuth();
  const { navigate } = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const trimmedEmail = email.trim();
  const isEmailValid = EMAIL_RE.test(trimmedEmail);
  const showEmailError = (touched.email || touched.submit) && !isEmailValid;
  const emailError = showEmailError
    ? trimmedEmail
      ? 'Проверьте формат: name@example.com'
      : 'Введите электронную почту'
    : '';

  const passwordError =
    (touched.password || touched.submit) && !password ? 'Введите пароль' : '';

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ email: true, password: true, submit: true });
    setAuthError('');

    if (!isEmailValid || !password) {
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: trimmedEmail, password });
      navigate('/debts', { replace: true });
    } catch (err) {
      setAuthError(
        err?.message || 'Проверьте почту и пароль или восстановите доступ.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <Logo />

        <div className={styles.titleBlock}>
          <h1 className={styles.title}>
            {authError ? 'С возвращением' : 'Вход'}
          </h1>
          <p className={styles.subtitle}>Войдите, чтобы увидеть свои записи.</p>
        </div>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <Input
            name="email"
            label="Электронная почта"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
            placeholder="name@example.com"
            autoComplete="username"
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect="off"
            enterKeyHint="next"
            error={emailError}
            required
          />

          <PasswordField
            name="password"
            label="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
            autoComplete="current-password"
            enterKeyHint="done"
            error={passwordError}
            required
          />

          <div className={styles.forgotRow}>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={() => navigate('/forgot-password')}
            >
              Забыли пароль?
            </button>
          </div>

          {authError && (
            <div className={styles.errorCard} role="alert">
              <span className={styles.errorTitle}>Не удалось войти</span>
              <span className={styles.errorText}>{authError}</span>
            </div>
          )}

          <Button type="submit" variant="primary" loading={submitting}>
            {authError ? 'Попробовать снова' : 'Войти'}
          </Button>

          {authError ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/forgot-password')}
            >
              Восстановить пароль
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/register')}
            >
              Создать аккаунт
            </Button>
          )}
        </form>

        {authError && (
          <p className={styles.legal}>Ваши записи никуда не пропали.</p>
        )}

        {USE_MOCKS && (
          <div className={styles.demoNote}>
            Мок-режим: вход <b>alex@example.com</b> / <b>Password123</b> (ошибка: пароль <b>error123</b>)
          </div>
        )}
      </div>

      <footer className={styles.footer}>ladno · личный учет долгов</footer>
    </div>
  );
}
