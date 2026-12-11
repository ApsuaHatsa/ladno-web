import { useEffect, useState } from 'react';
import { meApi } from '../api';
import { AppShell } from '../components/AppShell';
import { Icon, Modal } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { hasStoredThemePreference, useTheme } from '../context/ThemeContext';
import { buildSettingsSections } from '../utils/settings';
import styles from './SettingsPage.module.css';

export function SettingsPage() {
  const { logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { navigate } = useRouter();

  const [settings, setSettings] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [logoutModal, setLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoadError('');

    meApi
      .getSettings({ signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        setSettings(res);
        if (res?.theme && !hasStoredThemePreference()) {
          setTheme(res.theme);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setLoadError(err?.message || 'Не удалось загрузить настройки');
        }
      });

    return () => controller.abort();
  }, [reloadKey, setTheme]);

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
              onClick={() => setReloadKey((k) => k + 1)}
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
            <Icon name="chevron-right" size={20} className={styles.chevron} />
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
