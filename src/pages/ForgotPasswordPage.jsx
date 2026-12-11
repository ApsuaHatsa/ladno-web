import { useState } from 'react';
import { authApi } from '../api';
import { Button, Icon, Input } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import { getEmailError } from '../utils/validation';
import styles from './AuthShell.module.css';

export function ForgotPasswordPage() {
  const { search, navigate } = useRouter();
  const initialEmail = new URLSearchParams(search).get('email') || '';

  const [email, setEmail] = useState(initialEmail);
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const trimmedEmail = email.trim();
  const rawEmailError = getEmailError(email);
  const emailError = touched.email || touched.submit ? rawEmailError : '';

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ email: true, submit: true });
    setServerError('');

    if (rawEmailError) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.requestPasswordReset(trimmedEmail);
      const retryAfter = Number(res?.retry_after_seconds || 60);
      navigate(
        `/forgot-password/sent?email=${encodeURIComponent(trimmedEmail)}&retry=${retryAfter}`,
      );
    } catch (err) {
      setServerError(err?.message || 'Не удалось отправить запрос на восстановление');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <div className={styles.titleBlock}>
          <div className={styles.headerRow}>
            <button
              type="button"
              className={styles.backBtn}
              aria-label="Назад ко входу"
              onClick={() => navigate('/login')}
            >
              <Icon name="arrow-left" size={24} />
            </button>
            <h1 className={styles.title}>Забыли пароль?</h1>
          </div>
          <p className={styles.subtitle}>
            Ничего страшного, давайте попробуем восстановить доступ.
          </p>
        </div>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <Input
            name="email"
            label="Электронная почта"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
            placeholder="alex@example.com"
            autoComplete="username"
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect="off"
            enterKeyHint="done"
            error={emailError}
            required
          />

          {serverError && (
            <div className={styles.errorCard} role="alert">
              <span className={styles.errorTitle}>Не удалось отправить письмо</span>
              <span className={styles.errorText}>{serverError}</span>
            </div>
          )}

          <Button type="submit" variant="primary" loading={submitting}>
            Восстановить доступ
          </Button>
        </form>
      </div>

      <footer className={styles.footer}>ladno · личный учёт долгов</footer>
    </div>
  );
}
