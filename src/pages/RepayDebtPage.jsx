import { useEffect, useId, useState } from 'react';
import { debtsApi } from '../api';
import { AppShell } from '../components/AppShell';
import { Button, Icon, Input, TabSwitch } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import { calendarDate, formatMoney } from '../utils/format';
import {
  calculateRepaymentPreview,
  formatCentsForInput,
  formatCentsToApi,
  parseAmountCents,
} from '../utils/repayment';
import styles from './RepayDebtPage.module.css';

export function RepayDebtPage({ debtId, timeZone }) {
  const { navigate } = useRouter();
  const amountInputId = useId();

  const [debt, setDebt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [mode, setMode] = useState('partial');
  const [partialAmount, setPartialAmount] = useState('');
  const [selectedDate, setRepaymentDate] = useState(null);
  const repaymentDate = selectedDate ?? calendarDate(new Date(), timeZone);
  const [note, setNote] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [debtId]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    setServerError('');

    debtsApi
      .getById(debtId, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        setDebt(res);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setLoadError(err?.message || 'Не удалось загрузить долг');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debtId]);

  const goBackToDetail = () => navigate(`/debts/${debtId}`);

  const remainingCents = debt ? parseAmountCents(debt.remaining_amount) ?? 0 : 0;
  const displayAmount =
    mode === 'full' ? formatCentsForInput(remainingCents) : partialAmount;

  const preview = calculateRepaymentPreview({
    mode,
    amountInput: partialAmount,
    remainingAmount: debt?.remaining_amount,
  });

  const showAmountError = touched && !preview.isValid;
  const amountError = showAmountError ? preview.error : '';

  const contextTitle = debt
    ? debt.direction === 'owed_to_me'
      ? `${debt.counterparty_name} возвращает вам`
      : `Возврат для ${debt.counterparty_name}`
    : '';
  const contextSub = debt
    ? debt.direction === 'owed_to_me'
      ? `Осталось получить ${formatMoney(debt.remaining_amount)}`
      : `Осталось вернуть ${formatMoney(debt.remaining_amount)}`
    : '';

  function handleModeChange(nextMode) {
    setMode(nextMode);
    setServerError('');
  }

  function handleAmountChange(e) {
    const nextValue = e.target.value;
    if (mode === 'full') {
      setMode('partial');
    }
    setPartialAmount(nextValue);
    if (serverError) setServerError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched(true);
    setServerError('');

    if (!preview.isValid || !repaymentDate) {
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        mode,
        repayment_date: repaymentDate,
        note: note.trim() || null,
      };
      if (mode === 'partial') {
        payload.amount = formatCentsToApi(preview.amountCents);
      }

      const res = await debtsApi.recordRepayment(debtId, payload);
      if (res?.debt?.status === 'closed') {
        const closedParams = new URLSearchParams({
          amount: String(res.repayment?.amount || formatCentsToApi(preview.amountCents)),
          date: String(res.repayment?.repayment_date || repaymentDate),
        });
        navigate(`/debts/${debtId}/closed?${closedParams.toString()}`, {
          replace: true,
        });
      } else {
        navigate(`/debts/${debtId}`, { replace: true });
      }
    } catch (err) {
      setServerError(err?.message || 'Не удалось записать возврат');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell headerTitle="Возврат долга" onBack={goBackToDetail}>
      <div className={styles.page}>
        <div className={styles.desktopHeader}>
          <button
            type="button"
            className={styles.backBtn}
            aria-label="Назад к карточке долга"
            onClick={goBackToDetail}
          >
            <Icon name="arrow-left" size={20} />
          </button>
          <h1 className={styles.pageTitle}>Возврат долга</h1>
        </div>

        {loading ? (
          <div className={styles.card}>Загрузка данных долга...</div>
        ) : loadError ? (
          <div className={styles.card} role="alert">
            <span className={styles.errorText}>{loadError}</span>
            <Button type="button" variant="secondary" onClick={goBackToDetail}>
              Вернуться к карточке
            </Button>
          </div>
        ) : debt?.status === 'closed' ? (
          <div className={styles.card}>
            <span className={styles.errorText}>Долг уже закрыт</span>
            <Button type="button" variant="secondary" onClick={goBackToDetail}>
              Вернуться к карточке
            </Button>
          </div>
        ) : (
          <>
            <div className={styles.contextBlock}>
              <h2 className={styles.contextTitle}>{contextTitle}</h2>
              <p className={styles.contextSub}>{contextSub}</p>
            </div>

            <form className={styles.form} onSubmit={handleSubmit} noValidate>
              <label
                htmlFor={amountInputId}
                className={`${styles.amountCard} ${
                  amountError ? styles.amountCardError : ''
                }`.trim()}
              >
                <span className={styles.amountLabel}>Сумма, ₽</span>
                <input
                  id={amountInputId}
                  name="amount"
                  type="text"
                  inputMode="decimal"
                  className={styles.amountInput}
                  value={displayAmount}
                  onChange={handleAmountChange}
                  onBlur={() => setTouched(true)}
                  placeholder="0"
                  aria-invalid={amountError ? 'true' : undefined}
                />
              </label>

              {amountError && (
                <p className={styles.fieldError} role="alert">
                  {amountError}
                </p>
              )}

              <TabSwitch
                ariaLabel="Режим возврата"
                value={mode}
                onChange={handleModeChange}
                options={[
                  { value: 'partial', label: 'Часть долга' },
                  { value: 'full', label: 'Весь долг' },
                ]}
              />

              <Input
                name="repayment_date"
                label="Дата возврата"
                type="date"
                value={repaymentDate}
                onChange={(e) => setRepaymentDate(e.target.value)}
                required
              />

              <Input
                name="note"
                label="Заметка"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Перевёл на карту"
                maxLength={240}
                enterKeyHint="done"
              />

              <div
                className={`${styles.previewCard} ${
                  preview.exceedsRemaining ? styles.previewCardDanger : ''
                }`.trim()}
                aria-live="polite"
              >
                {preview.exceedsRemaining ? (
                  <>
                    <span className={styles.previewLabel}>
                      Превышает текущий остаток
                    </span>
                    <span className={styles.previewAmount}>
                      Максимум {formatMoney(debt.remaining_amount)}
                    </span>
                  </>
                ) : (
                  <>
                    <span className={styles.previewLabel}>
                      После возврата останется
                    </span>
                    <span className={styles.previewAmount}>
                      {formatMoney(preview.futureRemainingCents / 100)}
                    </span>
                  </>
                )}
              </div>

              {serverError && (
                <div className={styles.errorBanner} role="alert">
                  {serverError}
                </div>
              )}

              <Button type="submit" variant="primary" loading={submitting}>
                Записать
              </Button>

              <p className={styles.footerNote}>
                Это запись в учёте, а не перевод денег.
              </p>
            </form>
          </>
        )}
      </div>
    </AppShell>
  );
}
