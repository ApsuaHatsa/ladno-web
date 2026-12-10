import {
  FormField,
  getControlBoxClassName,
  getDescribedBy,
  useFieldIds,
} from './FormField';
import styles from './FormField.module.css';

export function Input({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  onFocus,
  onBlur,
  placeholder = '',
  autoComplete,
  hint,
  error,
  required = false,
  disabled = false,
  readOnly = false,
  min,
  max,
  step,
  minLength,
  maxLength,
  inputMode,
  enterKeyHint,
  prefix,
  suffix,
  rightAction,
  spellCheck,
  autoCapitalize,
  autoCorrect,
  className = '',
}) {
  const { fieldId, hintId, errorId } = useFieldIds(id);
  const describedBy = getDescribedBy({ hintId, errorId, hint, error });

  const inputClassName = [
    styles.nativeControl,
    prefix ? styles.withPrefix : '',
    suffix ? styles.withSuffix : '',
    rightAction ? styles.withAction : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <FormField
      fieldId={fieldId}
      hintId={hintId}
      errorId={errorId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      disabled={disabled}
      className={className}
    >
      <div className={getControlBoxClassName({ error, disabled, readOnly })}>
        {prefix && (
          <span className={`${styles.affix} ${styles.prefix}`} aria-hidden="true">
            {prefix}
          </span>
        )}

        <input
          id={fieldId}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          min={min}
          max={max}
          step={step}
          minLength={minLength}
          maxLength={maxLength}
          inputMode={inputMode}
          enterKeyHint={enterKeyHint}
          spellCheck={spellCheck}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          className={inputClassName}
        />

        {suffix && !rightAction && (
          <span className={`${styles.affix} ${styles.suffix}`} aria-hidden="true">
            {suffix}
          </span>
        )}

        {rightAction && <div className={styles.actionSlot}>{rightAction}</div>}
      </div>
    </FormField>
  );
}
