import { useEffect, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { Icon, Modal } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { useTheme } from '../context/ThemeContext';
import { buildSettingsSections } from '../utils/settings';
import styles from './SettingsPage.module.css';

export function SettingsPage({ settings, loadError, reload }) {
  const { logout } = useAuth();
  const { theme } = useTheme();
  const { navigate } = useRouter();

  const [logoutModal, setLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      setLogoutModal(false);
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  const sections = buildSettingsSections({ theme, settings });

  return (
    <AppShell headerTitle="Настройки">
      <div className={styles.page}>
        <h1 className={`${styles.pageTitle} ${styles.desktopOnlyHeader}`}>
          Настройки
        </h1>

        <p className={styles.sectionLabel}>Аккаунт и приложение</p>

        {loadError && (
          <div className={styles.noticeCard} role="alert">
            <span>{loadError}</span>
            <button
              type="button"
              className={styles.retryBtn}
              onClick={reload}
            >
              Повторить
            </button>
          </div>
        )}

        {sections.map((section) => (
          <button
            key={section.id}
            type="button"
            className={styles.menuItem}
            onClick={() => navigate(section.path)}
          >
            <span className={styles.menuText}>
              <span className={styles.menuTitle}>{section.title}</span>
              <span className={styles.menuSubtitle}>{section.subtitle}</span>
            </span>
            <Icon name="chevron-right" size={24} className={styles.chevron} />
          </button>
        ))}

        <button
          type="button"
          className={styles.logoutBtn}
          disabled={loggingOut}
          onClick={() => setLogoutModal(true)}
        >
          Выйти из аккаунта
        </button>
      </div>

      <Modal
        open={logoutModal}
        title="Выйти из аккаунта?"
        description="При выходе защищенные маршруты снова закроются до повторного входа."
        confirmLabel={loggingOut ? 'Выход...' : 'Выйти'}
        cancelLabel="Отмена"
        danger
        onClose={() => {
          if (!loggingOut) setLogoutModal(false);
        }}
        onConfirm={handleLogout}
      />
    </AppShell>
  );
}
