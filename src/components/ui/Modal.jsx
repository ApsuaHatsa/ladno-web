import { useEffect, useId, useRef } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import styles from './Modal.module.css';

export function Modal({
  open,
  title,
  description,
  children,
  confirmLabel,
  cancelLabel = 'Отмена',
  danger = false,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Закрыть окно"
          onClick={onClose}
        >
          <Icon name="close" size={18} />
        </button>
      </div>

      {description && <p className={styles.description}>{description}</p>}
      {children}

      {onConfirm && (
        <div className={styles.actions}>
          <Button type="button" variant="secondary" autoFocus onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={danger ? 'danger' : 'primary'}
            onClick={onConfirm}
          >
            {confirmLabel || 'Подтвердить'}
          </Button>
        </div>
      )}
    </dialog>
  );
}
