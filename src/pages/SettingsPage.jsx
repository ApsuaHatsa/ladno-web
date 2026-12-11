import { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { Button, Icon, Modal, TabSwitch, Toggle } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { useTheme } from '../context/ThemeContext';
import styles from './ShellPages.module.css';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { navigate } = useRouter();
  const [pushDemo, setPushDemo] = useState(true);
  const [logoutModal, setLogoutModal] = useState(false);

  async function handleLogout() {
    setLogoutModal(false);
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <AppShell unreadCount={2} headerTitle="Настройки">
      <div className={styles.stack}>
        <h1 className={`${styles.pageTitle} ${styles.desktopOnlyHeader}`}>
          Настройки
        </h1>

        <div className={styles.card}>
          <span className={styles.settingTitle}>{user?.name || 'Пользователь'}</span>
          <span className={styles.settingSub}>{user?.email}</span>
        </div>

        <div className={styles.card}>
          <span className={styles.settingTitle}>Оформление</span>
          <span className={styles.settingSub}>
            Светлая, темная или как на устройстве
          </span>
          <TabSwitch
            ariaLabel="Выбор темы"
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: 'Светлая' },
              { value: 'dark', label: 'Темная' },
              { value: 'system', label: 'Как на устройстве' },
            ]}
          />
        </div>

        <div className={styles.card}>
          <Toggle
            label="Уведомления о сроках"
            description="Напоминания до даты возврата"
            checked={pushDemo}
            onChange={setPushDemo}
          />
        </div>

        <button type="button" className={styles.settingItem}>
          <span>
            <span className={styles.settingTitle}>Редактирование профиля</span>
            <span className={styles.settingSub}>Будет добавлено позже</span>
          </span>
          <Icon name="chevron-right" size={18} />
        </button>

        <Button type="button" variant="danger" onClick={() => setLogoutModal(true)}>
          <Icon name="logout" size={18} />
          <span>Выйти из аккаунта</span>
        </Button>
      </div>

      <Modal
        open={logoutModal}
        title="Выйти из аккаунта?"
        description="При выходе защищенные маршруты снова закроются до повторного входа."
        confirmLabel="Выйти"
        cancelLabel="Отмена"
        danger
        onClose={() => setLogoutModal(false)}
        onConfirm={handleLogout}
      />
    </AppShell>
  );
}
