import { Button, Icon } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import styles from './AuthShell.module.css';

export function ResetPasswordPage() {
  const { search, navigate } = useRouter();
  const params = new URLSearchParams(search);
  const email = (params.get('email') || '').trim();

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
            <Icon name="arrow-left" size={24} />
          </button>
        </div>

        <div className={styles.titleBlock}>
          <h1 className={styles.title}>Новый пароль</h1>
          <p className={styles.subtitle}>
            {email
              ? `Сброс пароля для ${email}. Форма смены пароля будет добавлена в задаче ID=54.`
              : 'Форма установки нового пароля будет добавлена в задаче ID=54.'}
          </p>
        </div>

        <Button type="button" variant="primary" onClick={() => navigate('/login')}>
          Вернуться ко входу
        </Button>
      </div>

      <footer className={styles.footer}>ladno · личный учёт долгов</footer>
    </div>
  );
}
