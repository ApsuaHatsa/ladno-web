import { useEffect, useState } from 'react';
import {
  buildDebtFormInitialState,
  buildDebtPayload,
  getDebtOpeningDate,
  validateDebtForm,
} from '../utils/debtForm';
import { formatRemindScheduleSubtitle } from '../utils/notificationSettings';
import { Button, Input, TabSwitch, Textarea, Toggle } from './ui';
import styles from './DebtForm.module.css';

export function DebtForm({
  initialDirection = 'i_owe',
  initialValues = null,
  settings,
  submitLabel = 'Сохранить долг',
  submitting = false,
  serverError = '',
  footerNote = '',
  onSubmit,
  onCancel,
}) {
  const [formState, setFormState] = useState(() =>
    buildDebtFormInitialState(initialValues, initialDirection),
  );
  const [touched, setTouched] = useState({});

  useEffect(() => {
    setFormState(buildDebtFormInitialState(initialValues, initialDirection));
    setTouched({});
  }, [initialValues, initialDirection]);

  const { direction, counterparty, amount, dueDate, comment, remindEnabled } =
    formState;

  function updateField(field, value) {
    setFormState((prev) => ({ ...prev, [field]: value }));
  }

  const timeZone = settings?.timezone;
  const openingDate = getDebtOpeningDate(initialValues?.created_at, timeZone);
  const validation = validateDebtForm(formState, openingDate);
  const nameError =
    touched.name || touched.submit ? validation.counterpartyError : '';
  const amountError =
    touched.amount || touched.submit ? validation.amountError : '';

  function reminderDescription() {
    if (!dueDate) return 'Для бессрочного долга напоминания не создаются';
    if (!settings) return 'По расписанию из настроек';
    if (!settings.due_reminders_enabled) return 'Напоминания отключены в настройках';
    return formatRemindScheduleSubtitle(
      initialValues?.remind_days_before ?? settings.remind_days_before,
      initialValues?.remind_time ?? settings.remind_time,
    );
  }

  const nameLabel =
    direction === 'i_owe' ? 'Кому я должен' : 'Кто мне должен';
  const namePlaceholder =
    direction === 'i_owe' ? 'Мария Волкова' : 'Денис Орлов';

  function handleSubmit(e) {
    e.preventDefault();
    setTouched({ name: true, amount: true, submit: true });
    const currentOpeningDate = getDebtOpeningDate(initialValues?.created_at, timeZone);
    if (!validateDebtForm(formState, currentOpeningDate).isValid) return;

    onSubmit(buildDebtPayload(formState));
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <TabSwitch
        ariaLabel="Направление долга"
        value={direction}
        onChange={(nextDir) => updateField('direction', nextDir)}
        options={[
          { value: 'i_owe', label: 'Я беру' },
          { value: 'owed_to_me', label: 'Я даю' },
        ]}
      />

      <Input
        name="counterparty_name"
        label={nameLabel}
        value={counterparty}
        onChange={(e) => updateField('counterparty', e.target.value)}
        onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
        placeholder={namePlaceholder}
        maxLength={120}
        enterKeyHint="next"
        error={nameError}
        required
      />

      <Input
        name="amount"
        label="Сумма, ₽"
        value={amount}
        onChange={(e) => updateField('amount', e.target.value)}
        onBlur={() => setTouched((prev) => ({ ...prev, amount: true }))}
        placeholder="2 500"
        inputMode="decimal"
        enterKeyHint="next"
        error={amountError}
        required
      />

      <div className={styles.dateBlock}>
        <Input
          name="due_date"
          label="Дата возврата"
          type="date"
          min={openingDate}
          error={validation.dueDateError}
          value={dueDate}
          onChange={(e) => updateField('dueDate', e.target.value)}
          hint="Оставьте пустым для бессрочного долга"
        />
        {dueDate && (
          <button
            type="button"
            className={styles.clearBtn}
            onClick={() => updateField('dueDate', '')}
          >
            Сделать бессрочным
          </button>
        )}
      </div>

      <Textarea
        name="comment"
        label="Комментарий"
        value={comment}
        onChange={(e) => updateField('comment', e.target.value)}
        placeholder="За билеты на концерт"
        rows={1}
        maxLength={240}
        showCount
      />

      <div className={styles.card}>
        <Toggle
          label="Напомнить о возврате"
          description={reminderDescription()}
          checked={Boolean(dueDate) && remindEnabled}
          disabled={!dueDate}
          onChange={(next) => updateField('remindEnabled', next)}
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
