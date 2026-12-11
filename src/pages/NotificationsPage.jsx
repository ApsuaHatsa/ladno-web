import { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { Icon, TabSwitch } from '../components/ui';
import styles from './ShellPages.module.css';

export function NotificationsPage() {
  const [tab, setTab] = useState('all');

  return (
    <AppShell unreadCount={2} headerTitle="Уведомления">
      <div className={styles.stack}>
        <h1 className={`${styles.pageTitle} ${styles.desktopOnlyHeader}`}>
          Уведомления
        </h1>

        <TabSwitch
          ariaLabel="Фильтр уведомлений"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'all', label: 'Все' },
            { value: 'unread', label: 'Непрочитанные' },
          ]}
        />

        <div className={styles.card}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon name="check" size={18} />
            <span className={styles.settingTitle}>
              {tab === 'all' ? 'Все события' : 'Непрочитанные события'}
            </span>
          </div>
          <span className={styles.muted}>
            Лента событий и уведомлений будет подключена после интеграции API.
          </span>
        </div>
      </div>
    </AppShell>
  );
}
