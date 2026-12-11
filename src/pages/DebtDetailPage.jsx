import { useEffect, useState } from 'react';
import { debtsApi } from '../api';
import { AppShell } from '../components/AppShell';
import { Button, Icon, Modal, Toggle } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import {
  formatDateDayMonth,
  formatMoney,
  getDebtStatusMeta,
  pluralizeDays,
} from '../utils/format';
import styles from './DebtDetailPage.module.css';

function getHeroStatusText(debt) {
  if (debt.status === 'overdue') {
    const days = Math.max(1, Number(debt.overdue_days || 1));
    return `Просрочен на ${pluralizeDays(days)}`;
  }
  if (debt.status === 'closed') {
    return 'Долг закрыт';
  }
  return getDebtStatusMeta(debt).text;
}

function formatHistorySubtitle(item) {
  const datePart = formatDateDayMonth(item.event_date || item.created_at);
  const amountPart = item.amount ? formatMoney(item.amount) : '';
  const base = [datePart, amountPart].filter(Boolean).join(' · ');
  if (item.note && item.kind === 'repayment') {
    return `${base} · ${item.note}`;
  }
  return base;
}

export function DebtDetailPage({ debtId }) {
  const { navigate } = useRouter();

  const [debt, setDebt] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [infoModal, setInfoModal] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [remindModalOpen, setRemindModalOpen] = useState(false);
  const [remindDraft, setRemindDraft] = useState(true);
  const [remindSaving, setRemindSaving] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [debtId]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    Promise.all([
      debtsApi.getById(debtId, { signal: controller.signal }),
      debtsApi.getHistory(debtId, { signal: controller.signal }),
    ])
      .then(([debtRes, historyRes]) => {
        setDebt(debtRes);
        setHistory(historyRes.items || []);
        setRemindDraft(Boolean(debtRes.remind_enabled));
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setError(err?.message || 'Не удалось загрузить данные долга');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debtId]);

  function handleBack() {
    const dir = debt?.direction === 'owed_to_me' ? 'owed_to_me' : 'i_owe';
    navigate(`/debts?direction=${dir}`);
  }

  async function handleSaveReminder() {
    if (!debt) return;
    setRemindSaving(true);
    try {
      const updated = await debtsApi.update(debt.id, {
        remind_enabled: debt.due_date ? remindDraft : false,
      });
      setDebt(updated);
      setRemindModalOpen(false);
    } catch (err) {
      setInfoModal({
        title: 'Ошибка сохранения',
        description: err?.message || 'Не удалось обновить настройку напоминания.',
      });
      setRemindModalOpen(false);
    } finally {
      setRemindSaving(false);
    }
  }

  async function handleDelete() {
    if (!debt) return;
    setDeleting(true);
    setDeleteError('');
    try {
      const dir = debt.direction === 'owed_to_me' ? 'owed_to_me' : 'i_owe';
      await debtsApi.remove(debt.id);
      setDeleteModalOpen(false);
      navigate(`/debts?direction=${dir}`, { replace: true });
    } catch (err) {
      setDeleteError(err?.message || 'Не удалось удалить запись');
    } finally {
      setDeleting(false);
    }
  }

  const editAction =
    debt && debt.status !== 'closed' ? (
      <button
        type="button"
        className={styles.headerIconBtn}
        aria-label="Редактировать долг"
        onClick={() =>
          setInfoModal({
            title: 'Редактирование долга',
            description: 'Экран редактирования будет подключен в задаче ID=75.',
          })
        }
      >
        <Icon name="edit" size={24} />
      </button>
    ) : null;

  const isClosed = debt?.status === 'closed';
  const showInitialHint =
    debt &&
    Number(debt.repaid_amount || 0) > 0 &&
    debt.initial_amount !== debt.remaining_amount;

  const directionPrefix =
    debt?.direction === 'owed_to_me' ? 'Мне должен' : 'Я должен';

  return (
    <AppShell
      unreadCount={2}
      headerTitle="Детали долга"
      onBack={handleBack}
      headerAction={editAction}
    >
      <div className={styles.page}>
        <div className={styles.desktopHeader}>
          <div className={styles.desktopLeft}>
            <button
              type="button"
              className={styles.headerIconBtn}
              aria-label="Назад к списку долгов"
              onClick={handleBack}
            >
              <Icon name="arrow-left" size={20} />
            </button>
            <h1 className={styles.pageTitle}>Детали долга</h1>
          </div>
          {editAction}
        </div>

        {loading && <div className={styles.card}>Загрузка деталей долга...</div>}

        {error && !loading && (
          <div className={styles.card} role="alert">
            <span className={styles.errorText}>{error}</span>
            <Button type="button" variant="secondary" onClick={handleBack}>
              Вернуться к списку
            </Button>
          </div>
        )}

        {!loading && !error && debt && (
          <>
            <section className={styles.hero} aria-label="Остаток долга">
              <div className={styles.heroLabel}>
                {directionPrefix} · {debt.counterparty_name}
              </div>

              <div className={styles.heroAmountWrap}>
                <div className={styles.heroAmount}>
                  {formatMoney(debt.remaining_amount)}
                </div>
                {showInitialHint && (
                  <div className={styles.heroInitial}>
                    из {formatMoney(debt.initial_amount)}
                  </div>
                )}
              </div>

              <div className={styles.heroStatus}>{getHeroStatusText(debt)}</div>
            </section>

            <div className={styles.metaBlock}>
              <h2
                className={`${styles.commentTitle} ${
                  debt.comment ? '' : styles.commentMuted
                }`.trim()}
              >
                {debt.comment || 'Без комментария'}
              </h2>
              <p className={styles.datesLine}>
                Создан {formatDateDayMonth(debt.created_at)}
                {debt.due_date
                  ? ` · вернуть до ${formatDateDayMonth(debt.due_date)}`
                  : ' · без срока'}
              </p>
            </div>

            {!isClosed && (
              <div className={styles.actions}>
                <Button
                  type="button"
                  variant="primary"
                  onClick={() =>
                    setInfoModal({
                      title: 'Запись возврата',
                      description:
                        'Экран частичного и полного возврата будет подключен в задаче ID=83.',
                    })
                  }
                >
                  Записать возврат
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setRemindDraft(Boolean(debt.remind_enabled));
                    setRemindModalOpen(true);
                  }}
                >
                  Напомнить себе
                </Button>
              </div>
            )}

            <section className={styles.historySection} aria-label="История долга">
              <h2 className={styles.sectionTitle}>История долга</h2>

              {history.length === 0 ? (
                <div className={styles.card}>
                  <span className={styles.datesLine}>Событий пока нет</span>
                </div>
              ) : (
                history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={styles.historyItem}
                    onClick={() => setSelectedEvent(item)}
                  >
                    <span>
                      <span className={styles.historyTitle}>{item.title}</span>
                      <span className={styles.historySub}>
                        {formatHistorySubtitle(item)}
                      </span>
                    </span>
                    <Icon name="chevron-right" size={20} className={styles.chevron} />
                  </button>
                ))
              )}
            </section>

            <button
              type="button"
              className={styles.deleteLink}
              onClick={() => {
                setDeleteError('');
                setDeleteModalOpen(true);
              }}
            >
              Удалить запись
            </button>
          </>
        )}
      </div>

      <Modal
        open={remindModalOpen}
        title="Напоминание о долге"
        confirmLabel={remindSaving ? 'Сохранение...' : 'Сохранить'}
        onClose={() => !remindSaving && setRemindModalOpen(false)}
        onConfirm={handleSaveReminder}
      >
        <div className={styles.remindBox}>
          <Toggle
            label="Напомнить о возврате"
            description={
              debt?.due_date
                ? 'Уведомления за день до срока и в день возврата'
                : 'Для бессрочного долга напоминания не создаются'
            }
            checked={Boolean(debt?.due_date) && remindDraft}
            disabled={!debt?.due_date || remindSaving}
            onChange={setRemindDraft}
          />
        </div>
      </Modal>

      <Modal
        open={deleteModalOpen}
        title="Удалить запись?"
        description={
          debt
            ? `Долг «${debt.counterparty_name}» (${formatMoney(
                debt.remaining_amount,
              )}) и его история будут удалены без возможности восстановления.`
            : ''
        }
        confirmLabel={deleting ? 'Удаление...' : 'Удалить'}
        danger
        onClose={() => !deleting && setDeleteModalOpen(false)}
        onConfirm={handleDelete}
      >
        {deleteError && <p className={styles.errorText}>{deleteError}</p>}
      </Modal>

      <Modal
        open={Boolean(selectedEvent)}
        title={selectedEvent?.title || ''}
        onClose={() => setSelectedEvent(null)}
      >
        {selectedEvent && (
          <div className={styles.eventDetails}>
            <div className={styles.eventMetaRow}>
              Дата: {formatDateDayMonth(selectedEvent.event_date || selectedEvent.created_at)}
            </div>
            {selectedEvent.amount && (
              <div>Сумма: {formatMoney(selectedEvent.amount)}</div>
            )}
            {selectedEvent.note && (
              <div className={styles.eventMetaRow}>
                Комментарий: {selectedEvent.note}
              </div>
            )}
          </div>
        )}
        <Button type="button" variant="primary" onClick={() => setSelectedEvent(null)}>
          Закрыть
        </Button>
      </Modal>

      <Modal
        open={Boolean(infoModal)}
        title={infoModal?.title || ''}
        description={infoModal?.description || ''}
        onClose={() => setInfoModal(null)}
      >
        <Button type="button" variant="primary" onClick={() => setInfoModal(null)}>
          Понятно
        </Button>
      </Modal>
    </AppShell>
  );
}
