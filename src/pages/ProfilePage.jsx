import { useEffect } from 'react';
import { AppShell } from '../components/AppShell';
import { Button, Icon } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import styles from './SettingsPage.module.css';

export function ProfilePage() {
  const { user: profile, isReady } = useAuth();
  const { navigate } = useRouter();

  const title = 'Личные данные';
  const goBack = () => navigate('/settings');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <AppShell headerTitle={title} onBack={goBack}>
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
          <h1 className={styles.pageTitle}>{title}</h1>
        </div>

        <div className={styles.sectionCard}>
          <div className={styles.fieldRow}>
            <span className={styles.fieldLabel}>Имя</span>
            <span className={styles.fieldValue}>
              {!isReady && !profile?.name ? 'Загрузка...' : profile?.name || 'Пользователь'}
            </span>
          </div>
          <div className={styles.fieldRow}>
            <span className={styles.fieldLabel}>Электронная почта</span>
            <span className={styles.fieldValue}>
              {!isReady && !profile?.email ? 'Загрузка...' : profile?.email || 'Не указана'}
            </span>
          </div>
        </div>

        <Button type="button" variant="secondary" onClick={goBack}>
          Вернуться в настройки
        </Button>
      </div>
    </AppShell>
  );
}
