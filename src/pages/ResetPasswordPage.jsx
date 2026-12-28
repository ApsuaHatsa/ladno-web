import { useState } from 'react';
import { authApi } from '../api';
import { Button, Icon, PasswordField } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import { checkPasswordRules } from '../utils/validation';
import styles from './AuthShell.module.css';

export function ResetPasswordPage() {
  const { search, navigate } = useRouter();
  const params = new URLSearchParams(search);
  const token = (params.get('token') || '').trim();
  const email = (params.get('email') || '').trim();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [tokenExpired, setTokenExpired] = useState(false);

  const pwRules = checkPasswordRules(password);
  const passwordRawError = !pwRules.isValid
    ? 'Минимум 8 символов, буквы и цифры'
    : '';
  const confirmRawError =
    !confirmPassword || password !== confirmPassword
      ? 'Пароли не совпадают'
      : '';

  const passwordError =
    touched.password || touched.submit ? passwordRawError : '';
  const confirmError = touched.confirm || touched.submit ? confirmRawError : '';

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ password: true, confirm: true, submit: true });
    setServerError('');
    setTokenExpired(false);

    if (passwordRawError || confirmRawError) {
      return;
    }

    setSubmitting(true);
    try {
      await authApi.confirmPasswordReset({ token, new_password: password });
      const query = new URLSearchParams({ reset: '1' });
      if (email) query.set('email', email);
      navigate(`/login?${query.toString()}`, { replace: true });
    } catch (err) {
      if (err?.status === 401 || err?.code === 'invalid_or_expired_token') {
        setTokenExpired(true);
      }
      setServerError(err?.message || 'Не удалось обновить пароль');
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
              aria-label="Назад"
              onClick={() => navigate('/login')}
            >
              <Icon name="arrow-left" size={24} />
            </button>
            <h1 className={styles.title}>Новый пароль</h1>
          </div>
          <p className={styles.subtitle}>
            Придумайте надёжный пароль, который вы не забудете.
          </p>
        </div>

        {!token && (
          <div className={styles.errorCard} role="alert">
            <span className={styles.errorTitle}>Недействительная ссылка</span>
            <span className={styles.errorText}>
              В ссылке отсутствует одноразовый токен. Запросите новое письмо для сброса пароля.
            </span>
          </div>
        )}

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <PasswordField
            name="password"
            label="Новый пароль"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (serverError) setServerError('');
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
            placeholder="••••••••••••"
            autoComplete="new-password"
            enterKeyHint="next"
            error={passwordError}
            required
          />

          <PasswordField
            name="confirmPassword"
            label="Повторите пароль"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (serverError) setServerError('');
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, confirm: true }))}
            placeholder="••••••••••••"
            autoComplete="new-password"
            enterKeyHint="done"
            error={confirmError}
            required
          />

          <div className={styles.rules} aria-live="polite">
            <span className={pwRules.hasMinLength ? styles.ruleOk : ''}>
              {pwRules.hasMinLength ? '✓' : '·'} Не менее 8 символов
            </span>
            <span className={pwRules.hasLettersAndDigits ? styles.ruleOk : ''}>
              {pwRules.hasLettersAndDigits ? '✓' : '·'} Есть буквы и цифры
            </span>
          </div>

          {serverError && (
            <div className={styles.errorCard} role="alert">
              <span className={styles.errorTitle}>Не удалось сохранить пароль</span>
              <span className={styles.errorText}>{serverError}</span>
            </div>
          )}

          <Button type="submit" variant="primary" loading={submitting}>
            Сохранить и войти
          </Button>

          {(tokenExpired || !token) && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/forgot-password')}
            >
              Запросить новую ссылку
            </Button>
          )}
        </form>
      </div>

      <footer className={styles.footer}>ladno · личный учёт долгов</footer>
    </div>
  );
}
