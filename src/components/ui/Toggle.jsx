import { useId } from 'react';
import styles from './Toggle.module.css';

export function Toggle({ id, label, description, checked, onChange, disabled = false }) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <label className={styles.row} htmlFor={inputId}>
      <span className={styles.text}>
        <span className={styles.title}>{label}</span>
        {description && <span className={styles.description}>{description}</span>}
      </span>
      <input
        id={inputId}
        type="checkbox"
        role="switch"
        className={`${styles.input} visually-hidden`}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
    </label>
  );
}
