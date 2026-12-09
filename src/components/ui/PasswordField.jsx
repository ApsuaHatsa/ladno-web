import { useState } from 'react';
import { Icon } from './Icon';
import { Input } from './Input';
import styles from './FormField.module.css';

export function PasswordField({
  label = 'Пароль',
  name = 'password',
  placeholder = '••••••••••',
  autoComplete = 'current-password',
  enterKeyHint = 'done',
  disabled = false,
  ...props
}) {
  const [revealed, setRevealed] = useState(false);

  return (
    <Input
      {...props}
      name={name}
      label={label}
      type={revealed ? 'text' : 'password'}
      placeholder={placeholder}
      autoComplete={autoComplete}
      enterKeyHint={enterKeyHint}
      disabled={disabled}
      spellCheck={false}
      autoCapitalize="none"
      autoCorrect="off"
      rightAction={
        <button
          type="button"
          className={styles.toggleBtn}
          disabled={disabled}
          aria-pressed={revealed}
          aria-label={revealed ? 'Скрыть пароль' : 'Показать пароль'}
          onClick={() => setRevealed((prev) => !prev)}
        >
          <Icon name={revealed ? 'eye-off' : 'eye'} size={18} />
        </button>
      }
    />
  );
}
