import { useState } from 'react';
import { Logo } from '../components/Logo';
import { Button, Icon, Input, PasswordField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { checkPasswordRules, getEmailError } from '../utils/validation';
import styles from './AuthShell.module.css';

export function RegisterPage() {
  const { register } = useAuth();
  const { navigate } = useRouter();

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const trimmedEmail = email.trim();
  const trimmedName = name.trim();
  const rawEmailError = getEmailError(email);
  const nameRawError = !trimmedName ? 'Укажите ваше имя' : '';
  const pwRules = checkPasswordRules(password);
  const passwordRawError = !pwRules.isValid
    ? 'Минимум 8 символов, буквы и цифры'
    : '';
  const confirmRawError =
    !confirmPassword || password !== confirmPassword
      ? 'Пароли не совпадают'
      : '';

  const emailError = touched.email || touched.submit ? rawEmailError : '';
  const nameError = touched.name || touched.submit ? nameRawError : '';
  const passwordError =
    touched.password || touched.submit ? passwordRawError : '';
  const confirmError = touched.confirm || touched.submit ? confirmRawError : '';

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({
      email: true,
      name: true,
      password: true,
      confirm: true,
      submit: true,
    });
    setServerError('');

    if (rawEmailError || nameRawError || passwordRawError || confirmRawError) {
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });
      navigate('/debts', { replace: true });
    } catch (err) {
      setServerError(err?.message || 'Не удалось создать аккаунт');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <div className={styles.headerRow}>
          <button
            type="button"
            className={styles.backBtn}
            aria-label="Назад ко входу"
            onClick={() => navigate('/login')}
          >
            <Icon name="arrow-left" size={22} />
          </button>
          <Logo />
        </div>

        <div className={styles.titleBlock}>
          <h1 className={styles.title}>Регистрация</h1>
          <p className={styles.subtitle}>Один аккаунт - все долги под рукой.</p>
        </div>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <Input
            name="name"
            label="Ваше имя"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
            placeholder="Александр"
            autoComplete="name"
            enterKeyHint="next"
            error={nameError}
            required
          />

          <Input
            name="email"
            label="Электронная почта"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (serverError) setServerError('');
            }}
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
            placeholder="Придумайте пароль"
            autoComplete="new-password"
            enterKeyHint="next"
            error={passwordError}
            required
          />

          <PasswordField
            name="confirmPassword"
            label="Подтверждение пароля"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            onBlur={() => setTouched((prev) => ({ ...prev, confirm: true }))}
            placeholder="Подтвердите пароль"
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
              <span className={styles.errorTitle}>Ошибка регистрации</span>
              <span className={styles.errorText}>{serverError}</span>
            </div>
          )}

          <Button type="submit" variant="primary" loading={submitting}>
            Зарегистрироваться
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/login')}
          >
            Уже есть аккаунт
          </Button>
        </form>

        <p className={styles.legal}>
          Продолжая, вы принимаете условия сервиса и политику конфиденциальности.
        </p>
      </div>

      <footer className={styles.footer}>ladno · личный учёт долгов</footer>
    </div>
  );
}
