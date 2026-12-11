import {
  FormField,
  getControlBoxClassName,
  getDescribedBy,
  useFieldIds,
} from './FormField';
import styles from './FormField.module.css';

export function Textarea({
  id,
  name,
  label,
  value = '',
  onChange,
  onFocus,
  onBlur,
  placeholder = '',
  rows = 3,
  maxLength,
  showCount = false,
  hint,
  error,
  required = false,
  disabled = false,
  readOnly = false,
  className = '',
}) {
  const { fieldId, hintId, errorId } = useFieldIds(id);
  const describedBy = getDescribedBy({ hintId, errorId, hint, error });

  const counterText =
    showCount && typeof maxLength === 'number'
      ? `${String(value).length} / ${maxLength}`
      : undefined;

  const isCompact = rows <= 2;

  return (
    <FormField
      fieldId={fieldId}
      hintId={hintId}
      errorId={errorId}
      label={label}
      hint={hint}
      error={error}
      meta={counterText}
      required={required}
      disabled={disabled}
      className={className}
    >
      <div
        className={getControlBoxClassName({
          error,
          disabled,
          readOnly,
          extraClass: isCompact ? styles.textareaBoxCompact : styles.textareaBox,
        })}
      >
        <textarea
          id={fieldId}
          name={name}
          value={value}
          onChange={onChange}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder={placeholder}
          rows={rows}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          className={`${styles.nativeControl} ${styles.textareaControl} ${
            isCompact ? styles.textareaControlCompact : ''
          }`.trim()}
        />
      </div>
    </FormField>
  );
}
