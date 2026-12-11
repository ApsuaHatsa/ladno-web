import { Button, Icon } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import styles from './AuthShell.module.css';

export function PasswordResetSentPage() {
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
            aria-label="Назад к вводу почты"
            onClick={() => navigate('/forgot-password')}
          >
            <Icon name="arrow-left" size={24} />
          </button>
        </div>

        <div className={styles.titleBlock}>
          <h1 className={styles.title}>Письмо отправлено</h1>
          <p className={styles.subtitle}>
            {email
              ? `Мы отправили ссылку для восстановления доступа на ${email}.`
              : 'Мы отправили ссылку для восстановления доступа на вашу почту.'}
          </p>
        </div>

        <div className={styles.infoCard}>
          <p className={styles.infoText}>
            Проверьте входящие и папку «Спам». Повторная отправка с таймером и
            переход к установке нового пароля будут подключены в задаче ID=53.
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
