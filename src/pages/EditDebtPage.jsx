import { useEffect, useState } from 'react';
import { debtsApi } from '../api/client';
import { AppShell } from '../components/AppShell';
import { DebtForm } from '../components/DebtForm';
import { Button, Icon } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import styles from './ShellPages.module.css';

export function EditDebtPage({ debtId, settings }) {
  const { navigate } = useRouter();
  const [debt, setDebt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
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
        setLoadError(err.message || 'Не удалось загрузить долг');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debtId]);

  async function handleUpdate(payload) {
    setServerError('');
    setSubmitting(true);
    try {
      await debtsApi.update(debtId, {
        direction: payload.direction,
        counterparty_name: payload.counterparty_name,
        initial_amount: payload.amount,
        due_date: payload.due_date,
        comment: payload.comment,
        remind_enabled: payload.remind_enabled,
      });
      navigate(`/debts/${debtId}`, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Не удалось сохранить изменения');
    } finally {
      setSubmitting(false);
    }
  }

  const goBackToDetail = () => navigate(`/debts/${debtId}`);

  return (
    <AppShell
      headerTitle="Редактирование долга"
      onBack={goBackToDetail}
    >
      <div className={styles.stack}>
        <div className={`${styles.subHeader} ${styles.desktopOnlyHeader}`}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={goBackToDetail}
            aria-label="Назад к карточке долга"
          >
            <Icon name="arrow-left" size={20} />
          </button>
          <h1 className={styles.pageTitle}>Редактирование долга</h1>
        </div>

        {loading ? (
          <div className={styles.card}>
            <div className={styles.muted}>Загрузка данных долга...</div>
          </div>
        ) : loadError ? (
          <div className={styles.card}>
            <div className={styles.errorText}>{loadError}</div>
            <Button variant="secondary" onClick={goBackToDetail}>
              Вернуться к карточке
            </Button>
          </div>
        ) : debt?.status === 'closed' ? (
          <div className={styles.card}>
            <div className={styles.errorText}>Закрытый долг нельзя редактировать</div>
            <Button variant="secondary" onClick={goBackToDetail}>
              Вернуться к карточке
            </Button>
          </div>
        ) : (
          <DebtForm
            settings={settings}
            initialValues={debt}
            submitLabel="Сохранить изменения"
            submitting={submitting}
            serverError={serverError}
            footerNote="Запись будет доступна только вам."
            onSubmit={handleUpdate}
          />
        )}
      </div>
    </AppShell>
  );
}
