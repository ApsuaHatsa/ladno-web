import { useEffect, useState } from 'react';
import { debtsApi } from '../api';
import { AppShell } from '../components/AppShell';
import { Button, Icon } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import { formatDebtDate, formatMoney } from '../utils/format';
import styles from './DebtClosedPage.module.css';

export function DebtClosedPage({ debtId, timeZone }) {
  const { navigate } = useRouter();
  const [debt, setDebt] = useState(null);
  const [lastPayment, setLastPayment] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      const current = await debtsApi.getById(debtId, { signal });
      if (signal.aborted) return;
      if (current.status !== 'closed') {
        navigate(`/debts/${debtId}`, { replace: true });
        return;
      }
      const history = await debtsApi.getHistory(debtId, { signal });
      if (signal.aborted) return;
      setLastPayment(history.items.find((item) => item.kind === 'repayment'));
      setDebt(current);
    }

    load().catch((err) => {
      if (!signal.aborted) {
        setError(err.status === 404 ? 'Долг не найден' : 'Не удалось проверить закрытие долга');
      }
    });
    return () => controller.abort();
  }, [debtId, navigate]);

  if (!debt) {
    return (
      <AppShell headerTitle="Возврат долга">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <Button onClick={() => navigate('/debts')}>К списку долгов</Button>
          </>
        ) : (
          <p role="status">Загрузка долга...</p>
        )}
      </AppShell>
    );
  }

  const returnedAmount = lastPayment?.amount ?? debt.repaid_amount;
  const closedDate = lastPayment?.event_date ?? debt.closed_at;
  const direction = debt.direction === 'owed_to_me' ? 'owed_to_me' : 'i_owe';

  const metaParts = [
    debt.comment,
    formatDebtDate(closedDate, timeZone, { year: 'numeric' }),
  ].filter(Boolean);

  return (
    <AppShell headerTitle="Всё в ладу">
      <div className={styles.page}>
        <div className={styles.desktopHeader}>
          <h1 className={styles.pageTitle}>Всё в ладу</h1>
        </div>

        <section className={styles.heroSuccess} aria-label="Долг закрыт">
          <div className={styles.heroIcon} aria-hidden="true">
            <Icon name="check" size={44} />
          </div>
          <h2 className={styles.heroTitle}>Долг закрыт</h2>
          <p className={styles.heroSub}>
            {debt.counterparty_name
              ? `Все расчёты завершены (${debt.counterparty_name})`
              : 'Все расчёты завершены'}
          </p>
        </section>

        <div className={styles.summaryBlock}>
          <p className={styles.amountLine}>
            {formatMoney(returnedAmount)} возвращены
          </p>
          {metaParts.length > 0 && (
            <p className={styles.metaLine}>{metaParts.join(' · ')}</p>
          )}
        </div>

        <button
          type="button"
          className={styles.historyRow}
          onClick={() => navigate(`/debts/${debtId}`)}
        >
          <span>
            <span className={styles.rowTitle}>Запись сохранена в истории</span>
            <span className={styles.rowSub}>
              Долг можно найти в разделе «Закрытые»
            </span>
          </span>
          <Icon name="chevron-right" size={20} className={styles.chevron} />
        </button>

        <div className={styles.actions}>
          <Button
            type="button"
            variant="primary"
            onClick={() => navigate(`/debts?direction=${direction}`)}
          >
            К списку долгов
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate(`/debts/${debtId}`)}
          >
            Посмотреть историю
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
