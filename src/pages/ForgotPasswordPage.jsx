import { Logo } from '../components/Logo';
import { Button, Icon } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import styles from './AuthShell.module.css';

export function ForgotPasswordPage() {
  const { navigate } = useRouter();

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
          <h1 className={styles.title}>Восстановление пароля</h1>
          <p className={styles.subtitle}>
            Форма сброса доступа будет подключена на следующем этапе.
          </p>
        </div>

        <div className={styles.infoCard}>
          <p className={styles.infoText}>
            В текущем мок-режиме для проверки входа используйте аккаунт{' '}
            <b>alex@example.com</b> и пароль <b>Password123</b>.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={() => navigate('/login')}
        >
          Вернуться ко входу
        </Button>
      </div>

      <footer className={styles.footer}>ladno · личный учёт долгов</footer>
    </div>
  );
}
