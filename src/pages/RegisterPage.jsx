import { useState } from 'react';
import { Logo } from '../components/Logo';
import { Button, Icon, Input, PasswordField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import styles from './AuthShell.module.css';

export function RegisterPage() {
  const { signInStub } = useAuth();
  const { navigate } = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmError, setConfirmError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setConfirmError('Пароли не совпадают');
      return;
    }
    setConfirmError('');
    signInStub(email.trim() || 'alex@example.com', name.trim() || 'Александр');
    navigate('/debts', { replace: true });
  }

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <div className={styles.topBar}>
          <button
            type="button"
            className={styles.backBtn}
            aria-label="Назад ко входу"
            onClick={() => navigate('/login')}
          >
            <Icon name="arrow-left" size={20} />
          </button>
        </div>

        <Logo />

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
            placeholder="Александр"
            autoComplete="name"
            enterKeyHint="next"
            required
          />

          <Input
            name="email"
            label="Электронная почта"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@example.com"
            autoComplete="username"
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect="off"
            enterKeyHint="next"
            required
          />

          <PasswordField
            name="password"
            label="Пароль"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (confirmError) setConfirmError('');
            }}
            placeholder="Придумайте пароль"
            hint="Минимум 8 символов, буквы и цифры"
            autoComplete="new-password"
            enterKeyHint="next"
            required
          />

          <PasswordField
            name="confirmPassword"
            label="Повтор пароля"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (confirmError) setConfirmError('');
            }}
            placeholder="Повторите пароль"
            autoComplete="new-password"
            enterKeyHint="done"
            error={confirmError}
            required
          />

          <Button type="submit" variant="primary">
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
      </div>

      <footer className={styles.footer}>ladno · личный учет долгов</footer>
    </div>
  );
}
