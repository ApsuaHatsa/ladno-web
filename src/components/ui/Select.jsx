import {
  FormField,
  getControlBoxClassName,
  getDescribedBy,
  useFieldIds,
} from './FormField';
import { Icon } from './Icon';
import styles from './FormField.module.css';

export function Select({
  id,
  name,
  label,
  value,
  onChange,
  onFocus,
  onBlur,
  options = [],
  placeholder,
  hint,
  error,
  required = false,
  disabled = false,
  className = '',
}) {
  const { fieldId, hintId, errorId } = useFieldIds(id);
  const describedBy = getDescribedBy({ hintId, errorId, hint, error });

  const isPlaceholderSelected = Boolean(placeholder) && value === '';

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
      <div className={getControlBoxClassName({ error, disabled })}>
        <select
          id={fieldId}
          name={name}
          value={value}
          onChange={onChange}
          onFocus={onFocus}
          onBlur={onBlur}
          required={required}
          disabled={disabled}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          className={`${styles.nativeControl} ${styles.selectControl} ${
            isPlaceholderSelected ? styles.selectPlaceholder : ''
          }`.trim()}
        >
          {placeholder && (
            <option value="" disabled={required}>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>

        <Icon name="chevron-right" size={18} className={styles.selectArrow} />
      </div>
    </FormField>
  );
}
