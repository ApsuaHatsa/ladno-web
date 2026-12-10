import { useId } from 'react';
import styles from './FormField.module.css';

export function useFieldIds(explicitId) {
  const generatedId = useId();
  const fieldId = explicitId || generatedId;
  return {
    fieldId,
    hintId: `${fieldId}-hint`,
    errorId: `${fieldId}-error`,
  };
}

export function getDescribedBy({ hintId, errorId, hint, error }) {
  if (error) return errorId;
  if (hint) return hintId;
  return undefined;
}

export function getControlBoxClassName({
  error,
  disabled,
  readOnly,
  extraClass = '',
}) {
  return [
    styles.controlBox,
    extraClass,
    error ? styles.controlError : '',
    disabled ? styles.controlDisabled : '',
    !disabled && readOnly ? styles.controlReadOnly : '',
  ]
    .filter(Boolean)
    .join(' ');
}

export function FormField({
  fieldId,
  hintId,
  errorId,
  label,
  hint,
  error,
  meta,
  required = false,
  disabled = false,
  className = '',
  children,
}) {
  return (
    <div
      className={`${styles.field} ${disabled ? styles.fieldDisabled : ''} ${className}`.trim()}
    >
      {label && (
        <label className={styles.label} htmlFor={fieldId}>
          <span>{label}</span>
          {required && (
            <span className={styles.required} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      {children}

      {(error || hint || meta) && (
        <div className={styles.footer}>
          {error ? (
            <span id={errorId} className={styles.error} role="alert">
              {error}
            </span>
          ) : hint ? (
            <span id={hintId} className={styles.hint}>
              {hint}
            </span>
          ) : (
            <span />
          )}

          {meta && <span className={styles.meta}>{meta}</span>}
        </div>
      )}
    </div>
  );
}
