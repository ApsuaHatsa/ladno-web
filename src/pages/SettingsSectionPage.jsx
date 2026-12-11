import { useEffect, useState } from 'react';
import { meApi } from '../api';
import { AppShell } from '../components/AppShell';
import { Button, Icon, TabSwitch } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { useTheme } from '../context/ThemeContext';
import styles from './SettingsPage.module.css';

const SECTION_TITLES = {
  profile: 'Личные данные',
  password: 'Изменить пароль',
  notifications: 'Уведомления',
  appearance: 'Оформление',
  data: 'Данные и резервная копия',
};

export function SettingsSectionPage({ section }) {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { navigate } = useRouter();

  const [profile, setProfile] = useState(user);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(
    section === 'profile' || section === 'notifications',
  );
  const [error, setError] = useState('');

  const title = SECTION_TITLES[section] || 'Настройки';
  const goBack = () => navigate('/settings');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [section]);

  useEffect(() => {
    if (section !== 'profile' && section !== 'notifications') {
      setLoading(false);
      setError('');
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    setError('');

    const request =
      section === 'profile'
        ? meApi.getProfile({ signal: controller.signal })
        : meApi.getSettings({ signal: controller.signal });

    request
      .then((res) => {
        if (controller.signal.aborted) return;
        if (section === 'profile') setProfile(res);
        else setSettings(res);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setError(err?.message || 'Не удалось загрузить данные раздела');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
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

        {error && (
          <div className={styles.noticeCard} role="alert">
            <span>{error}</span>
          </div>
        )}

        {section === 'profile' && (
          <div className={styles.sectionCard}>
            <div className={styles.fieldRow}>
              <span className={styles.fieldLabel}>Имя</span>
              <span className={styles.fieldValue}>
                {loading && !profile?.name ? 'Загрузка...' : profile?.name || 'Пользователь'}
              </span>
            </div>
            <div className={styles.fieldRow}>
              <span className={styles.fieldLabel}>Электронная почта</span>
              <span className={styles.fieldValue}>
                {loading && !profile?.email ? 'Загрузка...' : profile?.email || 'Не указана'}
              </span>
            </div>
          </div>
        )}

        {section === 'appearance' && (
          <div className={styles.sectionCard}>
            <span className={styles.menuTitle}>Тема приложения</span>
            <TabSwitch
              ariaLabel="Выбор темы"
              value={theme}
              onChange={setTheme}
              options={[
                { value: 'light', label: 'Светлая' },
                { value: 'dark', label: 'Тёмная' },
                { value: 'system', label: 'Системная' },
              ]}
            />
            <p className={styles.helperText}>
              Выбранная тема применяется сразу ко всем экранам.
            </p>
          </div>
        )}

        {section === 'notifications' && (
          <div className={styles.sectionCard}>
            {loading ? (
              <p className={styles.helperText}>Загружаем настройки уведомлений...</p>
            ) : settings ? (
              <>
                <div className={styles.summaryRow}>
                  <span className={styles.summaryKey}>Напоминания о сроках</span>
                  <span className={styles.summaryVal}>
                    {settings.due_reminders_enabled ? 'Включены' : 'Выключены'}
                  </span>
                </div>
                <div className={styles.summaryRow}>
                  <span className={styles.summaryKey}>Время отправки</span>
                  <span className={styles.summaryVal}>{settings.remind_time || '09:00'}</span>
                </div>
                <div className={styles.summaryRow}>
                  <span className={styles.summaryKey}>Тихие часы</span>
                  <span className={styles.summaryVal}>
                    {settings.quiet_hours_enabled
                      ? `${settings.quiet_hours_start} - ${settings.quiet_hours_end}`
                      : 'Выключены'}
                  </span>
                </div>
                <p className={styles.helperText}>
                  Управление переключателями уведомлений появится в следующем обновлении.
                </p>
              </>
            ) : (
              <p className={styles.helperText}>Параметры уведомлений загружаются с сервера.</p>
            )}
          </div>
        )}

        {section === 'password' && (
          <div className={styles.sectionCard}>
            <p className={styles.helperText}>
              Форма смены пароля для авторизованного аккаунта появится в следующем обновлении.
            </p>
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
