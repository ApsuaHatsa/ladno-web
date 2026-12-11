import { useNotifications } from '../context/NotificationsContext';
import { useRouter } from '../context/RouterContext';
import { Logo } from './Logo';
import { BottomNav, Icon } from './ui';
import styles from './AppShell.module.css';

export function AppShell({
  children,
  unreadCount,
  headerAction = null,
  headerTitle = '',
  onBack = null,
}) {
  const { pathname, navigate } = useRouter();
  const { unreadCount: liveUnreadCount } = useNotifications();
  const effectiveUnreadCount = unreadCount ?? liveUnreadCount;

  const navItems = [
    { id: 'debts', path: '/debts', label: 'Долги', icon: 'wallet', badge: 0 },
    {
      id: 'notifications',
      path: '/notifications',
      label: 'События',
      icon: 'bell',
      badge: effectiveUnreadCount,
    },
    { id: 'settings', path: '/settings', label: 'Настройки', icon: 'settings', badge: 0 },
  ];

  const isTabActive = (tabPath) =>
    pathname === tabPath || pathname.startsWith(`${tabPath}/`);

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          {headerTitle ? (
            <>
              <div className={styles.mobileHeader}>
                {onBack && (
                  <button
                    type="button"
                    className={styles.mobileBackBtn}
                    aria-label="Назад"
                    onClick={onBack}
                  >
                    <Icon name="arrow-left" size={24} />
                  </button>
                )}
                <h1
                  className={
                    onBack ? styles.mobileSubTitle : styles.mobilePageTitle
                  }
                >
                  {headerTitle}
                </h1>
              </div>
              <div className={styles.desktopBrand}>
                <Logo />
              </div>
            </>
          ) : (
            <Logo />
          )}

          <nav className={styles.desktopNav} aria-label="Основная навигация">
            {navItems.map((tab) => {
              const active = isTabActive(tab.path);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigate(tab.path)}
                  className={`${styles.desktopNavBtn} ${active ? styles.desktopNavBtnActive : ''}`.trim()}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon name={tab.icon} size={18} />
                  <span>{tab.label}</span>
                  {tab.badge > 0 && <span className={styles.badgeInline}>{tab.badge}</span>}
                </button>
              );
            })}
          </nav>

          <div className={styles.headerActionSlot}>
            {headerAction && (
              <div className={headerTitle ? styles.mobileOnlyAction : undefined}>
                {headerAction}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className={styles.main}>{children}</main>

      <BottomNav items={navItems} currentPath={pathname} onNavigate={navigate} />
    </div>
  );
}
