import { useState } from 'react';
import { Button, Input, TabSwitch, Textarea, Toggle } from './ui';
import styles from './DebtForm.module.css';

function parseAmountError(rawAmount) {
  const normalized = String(rawAmount || '').trim().replace(',', '.');
  if (!normalized) return 'Укажите сумму';
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return 'Введите положительное число, например 1500 или 1500.50';
  }
  if (Number(normalized) <= 0) {
    return 'Сумма должна быть больше 0';
  }
  return '';
}

export function DebtForm({
  initialDirection = 'i_owe',
  initialValues = null,
  submitLabel = 'Сохранить долг',
  submitting = false,
  serverError = '',
  footerNote = '',
  onSubmit,
  onCancel,
}) {
  const [direction, setDirection] = useState(
    initialValues?.direction || initialDirection,
  );
  const [counterparty, setCounterparty] = useState(
    initialValues?.counterparty_name || '',
  );
  const [amount, setAmount] = useState(
    initialValues?.initial_amount ? String(Number(initialValues.initial_amount)) : '',
  );
  const [dueDate, setDueDate] = useState(initialValues?.due_date || '');
  const [comment, setComment] = useState(initialValues?.comment || '');
  const [remindEnabled, setRemindEnabled] = useState(
    initialValues?.remind_enabled ?? true,
  );
  const [touched, setTouched] = useState({});

  const rawNameError = !counterparty.trim() ? 'Укажите имя человека' : '';
  const rawAmountError = parseAmountError(amount);

  const nameError = touched.name || touched.submit ? rawNameError : '';
  const amountError = touched.amount || touched.submit ? rawAmountError : '';

  const nameLabel = direction === 'i_owe' ? 'У кого берете' : 'Кому даете';
  const namePlaceholder =
    direction === 'i_owe' ? 'Например, Артур' : 'Например, Денис';

  function handleSubmit(e) {
    e.preventDefault();
    setTouched({ name: true, amount: true, submit: true });
    if (rawNameError || rawAmountError) return;

    const normalizedAmount = Number(amount.trim().replace(',', '.')).toFixed(2);
    onSubmit({
      direction,
      counterparty_name: counterparty.trim(),
      amount: normalizedAmount,
      due_date: dueDate || null,
      comment: comment.trim() ? comment.trim() : null,
      remind_enabled: dueDate ? remindEnabled : false,
    });
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <TabSwitch
        ariaLabel="Направление долга"
        value={direction}
        onChange={setDirection}
        options={[
          { value: 'i_owe', label: 'Я беру' },
          { value: 'owed_to_me', label: 'Я даю' },
        ]}
      />

      <Input
        name="counterparty_name"
        label={nameLabel}
        value={counterparty}
        onChange={(e) => setCounterparty(e.target.value)}
        onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
        placeholder={namePlaceholder}
        maxLength={120}
        enterKeyHint="next"
        error={nameError}
        required
      />

      <Input
        name="amount"
        label="Сумма"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        onBlur={() => setTouched((prev) => ({ ...prev, amount: true }))}
        placeholder="2500"
        inputMode="decimal"
        suffix="₽"
        enterKeyHint="next"
        error={amountError}
        required
      />

      <div className={styles.dateBlock}>
        <Input
          name="due_date"
          label="Срок возврата"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          hint="Оставьте пустым для бессрочного долга"
        />
        {dueDate && (
          <button
            type="button"
            className={styles.clearBtn}
            onClick={() => setDueDate('')}
          >
            Сделать бессрочным
          </button>
        )}
      </div>

      <Textarea
        name="comment"
        label="Комментарий"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Например, за билеты на концерт"
        rows={3}
        maxLength={240}
        showCount
      />

      <div className={styles.card}>
        <Toggle
          label="Напоминания о сроке"
          description={
            dueDate
              ? 'Уведомления до даты возврата и в день срока'
              : 'Для бессрочного долга напоминания не создаются'
          }
          checked={Boolean(dueDate) && remindEnabled}
          disabled={!dueDate}
          onChange={setRemindEnabled}
        />
      </div>

      {serverError && (
        <div className={styles.errorBanner} role="alert">
          {serverError}
        </div>
      )}

      <div className={styles.actions}>
        <Button type="submit" variant="primary" loading={submitting}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Отмена
          </Button>
        )}
        {footerNote && <p className={styles.footerNote}>{footerNote}</p>}
      </div>
    </form>
  );
}
