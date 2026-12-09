import { useId, useState } from 'react';
import { Icon } from './Icon';
import styles from './Input.module.css';

export function Input({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder = '',
  autoComplete,
  hint,
  error,
  required = false,
  minLength,
  maxLength,
  inputMode,
  enterKeyHint,
  allowPasswordToggle = false,
  spellCheck,
  autoCapitalize,
  autoCorrect,
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password' && allowPasswordToggle;
  const effectiveType = isPassword && revealed ? 'text' : type;

  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className={styles.field}>
      {label && (
        <label className={styles.label} htmlFor={inputId}>
          {label}
        </label>
      )}
      <div className={styles.controlWrap}>
        <input
          id={inputId}
          name={name}
          type={effectiveType}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          maxLength={maxLength}
          inputMode={inputMode}
          enterKeyHint={enterKeyHint}
          spellCheck={spellCheck}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          className={`${styles.input} ${isPassword ? styles.inputWithToggle : ''} ${error ? styles.inputError : ''}`.trim()}
        />
        {isPassword && (
          <button
            type="button"
            className={styles.toggleBtn}
            aria-pressed={revealed}
            aria-label={revealed ? 'Скрыть пароль' : 'Показать пароль'}
            onClick={() => setRevealed((v) => !v)}
          >
            <Icon name={revealed ? 'eye-off' : 'eye'} size={18} />
          </button>
        )}
      </div>
      {hint && !error && (
        <span id={hintId} className={styles.hint}>
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className={styles.error}>
          {error}
        </span>
      )}
    </div>
  );
}
