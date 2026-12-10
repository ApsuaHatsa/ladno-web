import { useEffect, useState } from 'react';
import { debtsApi } from '../api';
import { AppShell } from '../components/AppShell';
import { DebtCard } from '../components/DebtCard';
import { Button, Icon, Modal, TabSwitch } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import { formatMoney, formatSummaryMeta } from '../utils/format';
import styles from './ShellPages.module.css';

function readDirection(search) {
  const params = new URLSearchParams(search);
  return params.get('direction') === 'owed_to_me' ? 'owed_to_me' : 'i_owe';
}

export function DebtsPage() {
  const { search, navigate } = useRouter();
  const direction = readDirection(search);

  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [closedItems, setClosedItems] = useState([]);
  const [closedOpen, setClosedOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [closedLoading, setClosedLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedDebt, setSelectedDebt] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setClosedOpen(false);
    setClosedItems([]);

    Promise.all([
      debtsApi.getSummary(direction, { signal: controller.signal }),
      debtsApi.getList({ direction, state: 'active' }, { signal: controller.signal }),
    ])
      .then(([sumRes, listRes]) => {
        setSummary(sumRes);
        setItems(listRes.items || []);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setError(err?.message || 'Не удалось загрузить долги');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [direction]);

  useEffect(() => {
    if (!closedOpen) return;
    const controller = new AbortController();
    setClosedLoading(true);

    debtsApi
      .getList({ direction, state: 'closed' }, { signal: controller.signal })
      .then((res) => {
        setClosedItems(res.items || []);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') setClosedItems([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setClosedLoading(false);
      });

    return () => controller.abort();
  }, [closedOpen, direction]);

  function handleDirectionChange(nextDir) {
    navigate(`/debts?direction=${nextDir}`, { replace: true });
  }

  function openNewDebt() {
    navigate(`/debts/new?direction=${direction}`);
  }

  const searchBtn = (
    <button
      type="button"
      className={styles.iconBtn}
      aria-label="Поиск"
      onClick={() => {
        setSelectedDebt(null);
        setModalOpen(true);
      }}
    >
      <Icon name="search" size={20} />
    </button>
  );

  return (
    <AppShell unreadCount={2} headerAction={searchBtn}>
      <div className={styles.stack}>
        <section className={styles.hero} aria-label="Сводка">
          <div>
            <div className={styles.heroLabel}>
              {direction === 'i_owe' ? 'Всего я должен' : 'Всего мне должны'}
            </div>
            <div className={styles.heroAmount}>
              {summary ? formatMoney(summary.total_remaining) : '...'}
            </div>
            <div className={styles.heroMeta}>
              {summary ? formatSummaryMeta(summary) : 'Загрузка...'}
            </div>
          </div>

          <button
            type="button"
            className={styles.addBtn}
            aria-label="Добавить долг"
            onClick={openNewDebt}
          >
            <Icon name="plus" size={22} />
          </button>
        </section>

        <TabSwitch
          ariaLabel="Направление долгов"
          value={direction}
          onChange={handleDirectionChange}
          options={[
            { value: 'i_owe', label: 'Я должен' },
            { value: 'owed_to_me', label: 'Мне должны' },
          ]}
        />

        <div className={styles.toolbar}>
          <button
            type="button"
            className={styles.toolBtn}
            onClick={() => {
              setSelectedDebt(null);
              setModalOpen(true);
            }}
          >
            <Icon name="filter" size={16} />
            <span>Фильтры</span>
          </button>
          <button
            type="button"
            className={styles.toolBtn}
            onClick={() => {
              setSelectedDebt(null);
              setModalOpen(true);
            }}
          >
            <Icon name="sort" size={16} />
            <span>Сортировка</span>
          </button>
        </div>

        {loading && <div className={styles.card}>Загрузка списка...</div>}

        {error && !loading && (
          <div className={styles.card} role="alert">
            <span className={styles.errorText}>{error}</span>
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className={styles.emptyBox}>
            <div className={styles.emptyIcon} aria-hidden="true">
              <Icon name="wallet" size={26} />
            </div>
            <h2 className={styles.emptyTitle}>Долгов пока нет</h2>
            <p className={styles.muted}>
              Приятное чувство. Когда появится запись, она отобразится здесь.
            </p>
            <Button type="button" variant="primary" onClick={openNewDebt}>
              Добавить первый долг
            </Button>
          </div>
        )}

        {!loading &&
          !error &&
          items.map((debt) => (
            <DebtCard
              key={debt.id}
              debt={debt}
              onClick={(item) => {
                setSelectedDebt(item);
                setModalOpen(true);
              }}
            />
          ))}

        {summary && (
          <section className={styles.accordion} aria-label="Закрытые долги">
            <button
              type="button"
              className={styles.accordionTrigger}
              aria-expanded={closedOpen}
              onClick={() => setClosedOpen((prev) => !prev)}
            >
              <span className={styles.accordionLabel}>
                <span>Закрытые долги</span>
                <span className={styles.countBadge}>{summary.closed_count}</span>
              </span>
              <Icon
                name="chevron-right"
                size={18}
                className={`${styles.accordionChevron} ${
                  closedOpen ? styles.accordionChevronOpen : ''
                }`.trim()}
              />
            </button>

            {closedOpen && (
              <div className={styles.accordionBody}>
                {closedLoading && (
                  <div className={styles.card}>Загрузка закрытых долгов...</div>
                )}
                {!closedLoading && closedItems.length === 0 && (
                  <div className={styles.card}>
                    <span className={styles.muted}>
                      Закрытых долгов по этому направлению пока нет.
                    </span>
                  </div>
                )}
                {!closedLoading &&
                  closedItems.map((debt) => (
                    <DebtCard
                      key={debt.id}
                      debt={debt}
                      onClick={(item) => {
                        setSelectedDebt(item);
                        setModalOpen(true);
                      }}
                    />
                  ))}
              </div>
            )}
          </section>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={selectedDebt ? selectedDebt.counterparty_name : 'Раздел в разработке'}
        description={
          selectedDebt
            ? 'Детали долга, история и возвраты будут подключены в задаче ID=41.'
            : 'Поиск и фильтры будут подключены в задаче ID=76.'
        }
        onClose={() => setModalOpen(false)}
      >
        <Button type="button" variant="primary" onClick={() => setModalOpen(false)}>
          Понятно
        </Button>
      </Modal>
    </AppShell>
  );
}
