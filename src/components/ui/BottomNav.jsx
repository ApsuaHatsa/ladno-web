import { Icon } from './Icon';
import styles from './BottomNav.module.css';

export function BottomNav({ items, currentPath, onNavigate }) {
  return (
    <nav className={styles.bottomNav} aria-label="Мобильная навигация">
      {items.map((item) => {
        const active =
          currentPath === item.path || currentPath.startsWith(`${item.path}/`);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.path)}
            className={`${styles.tabBtn} ${active ? styles.tabBtnActive : ''}`.trim()}
            aria-current={active ? 'page' : undefined}
          >
            <Icon name={item.icon} size={20} />
            <span>{item.label}</span>
            {item.badge > 0 && <span className={styles.badge}>{item.badge}</span>}
          </button>
        );
      })}
    </nav>
  );
}
