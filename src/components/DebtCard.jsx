import { formatDueDate, formatMoney, getDebtStatusMeta } from '../utils/format';
import styles from './DebtCard.module.css';

export function DebtCard({ debt, onClick, timeZone }) {
  const statusMeta = getDebtStatusMeta(debt, new Date(), timeZone);
  const Tag = onClick ? 'button' : 'article';
  const showInitialHint =
    statusMeta.hasPartial && debt.initial_amount !== debt.remaining_amount;

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={`${styles.card} ${onClick ? styles.interactive : ''}`.trim()}
      onClick={onClick ? () => onClick(debt) : undefined}
    >
      <div className={styles.top}>
        <span className={styles.person}>{debt.counterparty_name}</span>
        <span className={styles.amounts}>
          <span className={styles.remaining}>
            {formatMoney(debt.remaining_amount)}
          </span>
          {showInitialHint && (
            <span className={styles.initial}>
              из {formatMoney(debt.initial_amount)}
            </span>
          )}
        </span>
      </div>

      {debt.comment && <span className={styles.comment}>{debt.comment}</span>}

      <div className={styles.bottom}>
        <span className={styles.due}>{formatDueDate(debt.due_date)}</span>
        <span className={`${styles.status} ${styles[statusMeta.tone]}`}>
          {statusMeta.text}
        </span>
      </div>
    </Tag>
  );
}
