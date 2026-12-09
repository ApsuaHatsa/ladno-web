import { useState } from 'react';
import { Logo } from '../components/Logo';
import { Button, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import styles from './AuthShell.module.css';

export function LoginPage() {
  const { signInStub } = useAuth();
  const { navigate } = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim()) {
      setEmailError('Введите электронную почту');
      return;
    }
    setEmailError('');
    signInStub(email.trim());
    navigate('/debts', { replace: true });
  }

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <Logo />

        <div className={styles.titleBlock}>
          <h1 className={styles.title}>Вход</h1>
          <p className={styles.subtitle}>Войдите, чтобы увидеть свои записи.</p>
        </div>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <Input
            name="email"
            label="Электронная почта"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError('');
            }}
            placeholder="alex@example.com"
            autoComplete="username"
            error={emailError}
            required
          />

          <Input
            name="password"
            label="Пароль"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••"
            autoComplete="current-password"
            allowPasswordToggle
            required
          />

          <Button type="submit" variant="primary">
            Войти
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/register')}
          >
            Создать аккаунт
          </Button>
        </form>
      </div>

      <footer className={styles.footer}>ladno · личный учет долгов</footer>
    </div>
  );
}
