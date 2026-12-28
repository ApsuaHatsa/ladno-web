import { formatMoney } from '../utils/format';
import styles from './HeroAmount.module.css';

export function HeroAmount({ amount }) {
  const text = formatMoney(amount);
  return (
    <div className={styles.amount}>
      <span style={{ '--length': text.length }}>{text}</span>
    </div>
  );
}
