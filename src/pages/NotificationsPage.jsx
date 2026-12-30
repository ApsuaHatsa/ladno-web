import { useEffect, useState } from 'react';
import { notificationsApi } from '../api';
import { LoadMore } from '../components/LoadMore';
import { AppShell } from '../components/AppShell';
import { Icon, TabSwitch } from '../components/ui';
import { useNotifications } from '../context/NotificationsContext';
import { useRouter } from '../context/RouterContext';
import {
  formatNotificationMeta,
  groupNotificationsByDate,
} from '../utils/notifications';
import styles from './NotificationsPage.module.css';

export function NotificationsPage({ timeZone }) {
  const { navigate } = useRouter();
  const { unreadCount, setUnreadCount } = useNotifications();

  const [tab, setTab] = useState('all');
  const [items, setItems] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    notificationsApi
      .getList(
        { unread_only: tab === 'unread', limit: 100 },
        { signal: controller.signal },
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        setItems(res.items || []);
        setHasMore(res.items.length === 100);
        setUnreadCount(Number(res.unread_count || 0));
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setError(err?.message || 'Не удалось загрузить уведомления');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [tab, setUnreadCount]);

  async function handleOpenNotification(item) {
    if (!item.is_read) {
      try {
        const res = await notificationsApi.markRead({
          mark_all: false,
          notification_ids: [item.id],
        });
        setUnreadCount(Number(res?.unread_count || 0));
      } catch {
        // still navigate to debt card even if read sync fails
      }
    }
    navigate(`/debts/${item.debt_id}`);
  }

  async function handleMarkAllRead() {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      const res = await notificationsApi.markRead({ mark_all: true });
      setUnreadCount(Number(res?.unread_count || 0));
      if (tab === 'unread') setHasMore(false);
      setItems((prev) =>
        tab === 'unread'
          ? []
          : prev.map((n) => ({
              ...n,
              is_read: true,
              read_at: n.read_at || new Date().toISOString(),
            })),
      );
    } catch (err) {
      setError(err?.message || 'Не удалось отметить уведомления прочитанными');
    } finally {
      setMarkingAll(false);
    }
  }

  const now = new Date();
  const groups = groupNotificationsByDate(items, now, timeZone);

  return (
    <AppShell headerTitle="Уведомления">
      <div className={styles.page}>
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

        {loading && <div className={styles.stateCard}>Загрузка уведомлений...</div>}

        {error && !loading && (
          <div className={styles.stateCard} role="alert">
            <span className={styles.errorText}>{error}</span>
          </div>
        )}

        {!loading && !error && groups.length === 0 && (
          <div className={styles.emptyBox}>
            <div className={styles.emptyIcon} aria-hidden="true">
              <Icon name="bell" size={24} />
            </div>
            <h2 className={styles.emptyTitle}>
              {tab === 'unread' ? 'Все уведомления прочитаны' : 'Событий пока нет'}
            </h2>
            <p className={styles.muted}>
              {tab === 'unread'
                ? 'Новые напоминания и события по долгам появятся здесь.'
                : 'Напоминания о сроках и записи о возвратах отобразятся в этой ленте.'}
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          groups.map((group) => (
            <section
              key={group.dateKey}
              className={styles.group}
              aria-label={group.label}
            >
              <h2 className={styles.groupTitle}>{group.label}</h2>

              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={styles.itemCard}
                  onClick={() => handleOpenNotification(item)}
                >
                  <div className={styles.itemHeader}>
                    <span className={styles.itemTitle}>{item.title}</span>
                    {!item.is_read && (
                      <span className={styles.unreadDot} aria-label="Непрочитанное" />
                    )}
                  </div>
                  <p className={styles.itemBody}>{item.body}</p>
                  <span className={styles.itemMeta}>
                    {formatNotificationMeta(item, now, timeZone)}
                  </span>
                </button>
              ))}
            </section>
          ))}

        {!loading && !error && hasMore && !markingAll && (
          <LoadMore
            load={(signal) => notificationsApi.getList(
              { unread_only: tab === 'unread', offset: items.length, limit: 100 },
              { signal },
            )}
            onPage={(page) => {
              setItems((prev) => [...prev, ...page.items]);
              setHasMore(page.items.length === 100);
              setUnreadCount(page.unread_count);
            }}
          />
        )}

        {!loading && !error && unreadCount > 0 && (
          <button
            type="button"
            className={styles.markAllBtn}
            disabled={markingAll}
            onClick={handleMarkAllRead}
          >
            {markingAll ? 'Отмечаем...' : 'Отметить всё как прочитанное'}
          </button>
        )}
      </div>
    </AppShell>
  );
}
