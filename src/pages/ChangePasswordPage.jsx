import { useEffect, useState } from 'react';
import { authApi } from '../api';
import { AppShell } from '../components/AppShell';
import { Button, Icon, PasswordField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { evaluateChangePassword } from '../utils/passwordForm';
import styles from './ChangePasswordPage.module.css';

export function ChangePasswordPage() {
  const { user, applySession, logout } = useAuth();
  const { navigate } = useRouter();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const validation = evaluateChangePassword({
    currentPassword,
    newPassword,
    confirmPassword,
  });

  const currentError =
    touched.current || touched.submit ? validation.errors.current : '';
  const newError =
    touched.newPassword || touched.submit ? validation.errors.newPassword : '';
  const confirmError =
    touched.confirm || touched.submit ? validation.errors.confirm : '';

  const goBack = () => navigate('/settings');

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ current: true, newPassword: true, confirm: true, submit: true });
    setServerError('');

    if (!validation.isValid || submitting) {
      return;
    }

    setSubmitting(true);
    try {
      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });

      const email = user?.email ? String(user.email).trim() : '';
      const query = new URLSearchParams({ reset: '1' });
      if (email) query.set('email', email);

      applySession(null);
      navigate(`/login?${query.toString()}`, { replace: true });
    } catch (err) {
      setServerError(err?.message || 'Не удалось изменить пароль');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotCurrent() {
    if (submitting || recovering) return;
    setRecovering(true);
    const email = user?.email ? String(user.email).trim() : '';
    try {
      await logout();
    } finally {
      const target = email
        ? `/forgot-password?email=${encodeURIComponent(email)}`
        : '/forgot-password';
      navigate(target, { replace: true });
      setRecovering(false);
    }
  }

  const ruleItems = [
    { ok: validation.rules.hasMinLength, label: 'Не менее 8 символов' },
    { ok: validation.rules.hasLettersAndDigits, label: 'Буквы и цифры' },
    { ok: validation.rules.passwordsMatch, label: 'Пароли совпадают' },
  ];

  return (
    <AppShell headerTitle="Изменить пароль" onBack={goBack}>
      <div className={styles.page}>
        <div className={`${styles.desktopSubHeader} ${styles.desktopOnlyHeader}`}>
          <button
            type="button"
            className={styles.backBtn}
            aria-label="Назад к настройкам"
            onClick={goBack}
          >
            <Icon name="arrow-left" size={22} />
          </button>
          <h1 className={styles.pageTitle}>Изменить пароль</h1>
        </div>

        <h2 className={styles.leadHeading}>Защитите свой аккаунт</h2>
        <p className={styles.leadSub}>
          После смены пароля потребуется снова войти.
        </p>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <PasswordField
            name="currentPassword"
            label="Текущий пароль"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              if (serverError) setServerError('');
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, current: true }))}
            placeholder="••••••••••••"
            autoComplete="current-password"
            enterKeyHint="next"
            error={currentError}
            disabled={submitting}
            required
          />

          <PasswordField
            name="newPassword"
            label="Новый пароль"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (serverError) setServerError('');
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, newPassword: true }))}
            placeholder="••••••••••••"
            autoComplete="new-password"
            enterKeyHint="next"
            error={newError}
            disabled={submitting}
            required
          />

          <PasswordField
            name="confirmPassword"
            label="Повторите новый пароль"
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
            disabled={submitting}
            required
          />

          <div
            className={`${styles.rulesBox} ${
              validation.rules.allSatisfied ? styles.rulesBoxDone : ''
            }`.trim()}
            aria-live="polite"
          >
            {ruleItems.map((rule) => (
              <span
                key={rule.label}
                className={`${styles.ruleRow} ${rule.ok ? styles.ruleDone : ''}`.trim()}
              >
                <span className={styles.ruleIcon}>{rule.ok ? '✓' : '·'}</span>
                <span>{rule.label}</span>
              </span>
            ))}
          </div>

          {serverError && (
            <div className={styles.errorCard} role="alert">
              <span className={styles.errorTitle}>Не удалось изменить пароль</span>
              <span className={styles.errorText}>{serverError}</span>
            </div>
          )}

          <Button type="submit" variant="primary" loading={submitting}>
            Сохранить пароль
          </Button>

          <button
            type="button"
            className={styles.forgotBtn}
            disabled={submitting || recovering}
            onClick={handleForgotCurrent}
          >
            Не помните текущий? Восстановить
          </button>
        </form>
      </div>
    </AppShell>
  );
}
