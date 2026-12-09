import styles from './Button.module.css';

export function Button({
  children,
  variant = 'primary',
  type = 'button',
  loading = false,
  disabled = false,
  className = '',
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${styles.button} ${styles[variant] || styles.primary} ${className}`.trim()}
      {...rest}
    >
      {loading ? 'Загрузка...' : children}
    </button>
  );
}
