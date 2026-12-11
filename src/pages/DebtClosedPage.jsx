import { useEffect, useState } from 'react';
import { debtsApi } from '../api';
import { AppShell } from '../components/AppShell';
import { Button, Icon } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import { formatDateDayMonth, formatMoney } from '../utils/format';
import styles from './DebtClosedPage.module.css';

function formatFullRuDate(isoDate) {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoDate));
  if (!match) return formatDateDayMonth(isoDate);
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return dt
    .toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    .replace(/\s*г\.$/, '');
}

export function DebtClosedPage({ debtId }) {
  const { search, navigate } = useRouter();
  const params = new URLSearchParams(search);
  const paramAmount = params.get('amount') || '';
  const paramDate = params.get('date') || '';

  const [debt, setDebt] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [debtId]);

  useEffect(() => {
    const controller = new AbortController();
    debtsApi
      .getById(debtId, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) setDebt(res);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [debtId]);

  const returnedAmount = paramAmount || debt?.initial_amount || '0';
  const closedDate = paramDate || debt?.closed_at || '';
  const direction = debt?.direction === 'owed_to_me' ? 'owed_to_me' : 'i_owe';

  const metaParts = [debt?.comment, formatFullRuDate(closedDate)].filter(Boolean);

  return (
    <AppShell unreadCount={2} headerTitle="Всё в ладу">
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
            {debt?.counterparty_name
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
