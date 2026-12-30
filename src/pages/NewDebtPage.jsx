import { useEffect, useState } from 'react';
import { debtsApi } from '../api';
import { AppShell } from '../components/AppShell';
import { DebtForm } from '../components/DebtForm';
import { Icon } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import styles from './ShellPages.module.css';

export function NewDebtPage({ settings }) {
  const { search, navigate } = useRouter();
  const params = new URLSearchParams(search);
  const initialDirection =
    params.get('direction') === 'owed_to_me' ? 'owed_to_me' : 'i_owe';

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function handleCreate(payload) {
    setSubmitting(true);
    setServerError('');
    try {
      await debtsApi.create(payload);
      navigate(`/debts?direction=${payload.direction}`, { replace: true });
    } catch (err) {
      setServerError(err?.message || 'Не удалось сохранить долг');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      headerTitle="Новый долг"
      onBack={() => navigate(`/debts?direction=${initialDirection}`)}
    >
      <div className={styles.stack}>
        <div className={`${styles.subHeader} ${styles.desktopOnlyHeader}`}>
          <button
            type="button"
            className={styles.iconBtn}
            aria-label="Назад к списку долгов"
            onClick={() => navigate(`/debts?direction=${initialDirection}`)}
          >
            <Icon name="arrow-left" size={20} />
          </button>
          <h1 className={styles.pageTitle}>Новый долг</h1>
        </div>

        <DebtForm
          settings={settings}
          initialDirection={initialDirection}
          submitLabel="Сохранить долг"
          submitting={submitting}
          serverError={serverError}
          footerNote="Запись будет доступна только вам."
          onSubmit={handleCreate}
        />
      </div>
    </AppShell>
  );
}
