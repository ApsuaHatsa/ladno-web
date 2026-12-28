import { useEffect } from 'react';
import { AppShell } from '../components/AppShell';
import { Button, Icon } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import styles from './SettingsPage.module.css';

const SECTION_TITLES = {
  profile: 'Личные данные',
  data: 'Данные и резервная копия',
};

export function SettingsSectionPage({ section }) {
  const { user: profile, isReady } = useAuth();
  const { navigate } = useRouter();

  const title = SECTION_TITLES[section] || 'Настройки';
  const goBack = () => navigate('/settings');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [section]);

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

        {section === 'profile' && (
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
        )}

        {section === 'data' && (
          <div className={styles.sectionCard}>
            <p className={styles.helperText}>
              Экспорт и импорт долгов в формате CSV будут добавлены после согласования формата.
            </p>
          </div>
        )}

        <Button type="button" variant="secondary" onClick={goBack}>
          Вернуться в настройки
        </Button>
      </div>
    </AppShell>
  );
}
