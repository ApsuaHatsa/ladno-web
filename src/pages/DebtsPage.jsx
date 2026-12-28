import { useEffect, useState } from 'react';
import { debtsApi } from '../api';
import { LoadMore } from '../components/LoadMore';
import { HeroAmount } from '../components/HeroAmount';
import { AppShell } from '../components/AppShell';
import { DebtCard } from '../components/DebtCard';
import { Button, Icon, TabSwitch } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import { formatDebtDate, formatMoney, formatSummaryMeta } from '../utils/format';
import styles from './ShellPages.module.css';

function readDirection(search) {
  const params = new URLSearchParams(search);
  return params.get('direction') === 'owed_to_me' ? 'owed_to_me' : 'i_owe';
}

export function DebtsPage({ timeZone }) {
  const { search, navigate } = useRouter();
  const direction = readDirection(search);

  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [closedTotal, setClosedTotal] = useState(0);
  const [closedError, setClosedError] = useState('');
  const [closedItems, setClosedItems] = useState([]);
  const [latestClosed, setLatestClosed] = useState(null);
  const [closedOpen, setClosedOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [closedLoading, setClosedLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setClosedOpen(false);
    setClosedItems([]);
    setLatestClosed(null);

    Promise.all([
      debtsApi.getSummary(direction, { signal: controller.signal }),
      debtsApi.getList({ direction, state: 'active' }, { signal: controller.signal }),
    ])
      .then(([sumRes, listRes]) => {
        if (controller.signal.aborted) return;
        setSummary(sumRes);
        const activeItems = listRes.items || [];
        setItems(activeItems);
        setTotal(listRes.total);

        if (activeItems.length === 0 && (sumRes?.closed_count || 0) > 0) {
          debtsApi
            .getList(
              { direction, state: 'closed', limit: 1 },
              { signal: controller.signal },
            )
            .then((closedRes) => {
              if (!controller.signal.aborted) {
                setLatestClosed(closedRes.items?.[0] || null);
              }
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted && err?.name !== 'AbortError') {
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
    setClosedError('');

    debtsApi
      .getList({ direction, state: 'closed' }, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        setClosedItems(res.items || []);
        setClosedTotal(res.total);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setClosedError(err.message || 'Не удалось загрузить закрытые долги');
        }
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
      onClick={() => navigate(`/debts/search?from=${direction}`)}
    >
      <Icon name="search" size={24} />
    </button>
  );

  const pending = loading || (!error && summary?.direction !== direction);
  const showSummary = !pending && !error && (items.length > 0 || closedOpen);
  const isEmptyState = summary && !error && items.length === 0 && !closedOpen;

  return (
    <AppShell headerAction={searchBtn}>
      <div className={styles.stack}>
        {showSummary && (
          <section className={styles.hero} aria-label="Сводка">
            <div className={styles.heroContent}>
              <div className={styles.heroLabel}>
                {direction === 'i_owe' ? 'Всего я должен' : 'Всего мне должны'}
              </div>
              <div className={styles.heroAmount}>
                <HeroAmount amount={summary.total_remaining} />
              </div>
              <div className={styles.heroMeta}>
                {formatSummaryMeta(summary)}
              </div>
            </div>

            <button
              type="button"
              className={styles.addBtn}
              aria-label="Добавить долг"
              onClick={openNewDebt}
            >
              <Icon name="plus" size={24} />
            </button>
          </section>
        )}

        <TabSwitch
          ariaLabel="Направление долгов"
          value={direction}
          onChange={handleDirectionChange}
          options={[
            { value: 'i_owe', label: 'Я должен' },
            { value: 'owed_to_me', label: 'Мне должны' },
          ]}
        />

        {pending && !isEmptyState && (
          <div className={styles.card} role="status">Загрузка списка...</div>
        )}

        {error && !loading && (
          <div className={styles.card} role="alert">
            <span className={styles.errorText}>{error}</span>
          </div>
        )}

        {isEmptyState && (
          <>
            <div className={styles.emptyBox} aria-busy={pending}>
              <Icon name="check" size={48} className={styles.emptyCheck} />
              <h2 key={summary.direction} className={styles.emptyTitle}>
                {summary.direction === 'i_owe' ? 'Никому не должны' : 'Вам никто не должен'}
              </h2>
              <p className={styles.emptySub}>Приятное чувство, правда?</p>
            </div>

            <h3 className={styles.emptyInviteTitle}>Новая договорённость?</h3>
            <p className={styles.emptyInviteText}>
              Добавьте долг, укажите сумму и дату. Ладно напомнит о возврате вовремя.
            </p>

            <Button type="button" variant="primary" onClick={openNewDebt}>
              Добавить первый долг
            </Button>

            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() => setClosedOpen(true)}
            >
              Посмотреть закрытые
            </Button>

            {!pending && latestClosed && (
              <button
                type="button"
                className={styles.settingItem}
                onClick={() => navigate(`/debts/${latestClosed.id}`)}
              >
                <span>
                  <span className={styles.settingTitle}>Последний долг закрыт</span>
                  <span className={styles.settingSub}>
                    {latestClosed.counterparty_name} ·{' '}
                    {formatMoney(latestClosed.initial_amount)} ·{' '}
                    {formatDebtDate(
                      latestClosed.closed_at || latestClosed.updated_at,
                      timeZone,
                    )}
                  </span>
                </span>
                <Icon name="chevron-right" size={24} />
              </button>
            )}
          </>
        )}

        {!pending &&
          !error &&
          items.map((debt) => (
            <DebtCard
              timeZone={timeZone}
              key={debt.id}
              debt={debt}
              onClick={(item) => navigate(`/debts/${item.id}`)}
            />
          ))}

        {showSummary && items.length < total && (
          <LoadMore
            load={(signal) => debtsApi.getList(
              { direction, state: 'active', offset: items.length }, { signal },
            )}
            onPage={(page) => {
              setItems((prev) => [...prev, ...page.items]);
              setTotal(page.total);
            }}
          />
        )}

        {showSummary && (
          <section className={styles.accordion} aria-label="Закрытые долги">
            <div className={styles.accordionRow}>
              <span>Закрытые долги · {summary.closed_count}</span>
              <button
                type="button"
                className={styles.accordionToggle}
                aria-expanded={closedOpen}
                onClick={() => setClosedOpen((prev) => !prev)}
              >
                {closedOpen ? 'Скрыть' : 'Показать'}
              </button>
            </div>

            {closedOpen && (
              <div className={styles.accordionBody}>
                {closedLoading && (
                  <div className={styles.card}>Загрузка закрытых долгов...</div>
                )}
                {closedError && <span role="alert">{closedError}</span>}
                {!closedLoading && !closedError && closedItems.length === 0 && (
                  <div className={styles.card}>
                    <span className={styles.muted}>
                      Закрытых долгов по этому направлению пока нет.
                    </span>
                  </div>
                )}
                {!closedLoading && !closedError &&
                  closedItems.map((debt) => (
                    <DebtCard
                      timeZone={timeZone}
                      key={debt.id}
                      debt={debt}
                      onClick={(item) => navigate(`/debts/${item.id}`)}
                    />
                  ))}
                {!closedLoading && !closedError && closedItems.length < closedTotal && (
                  <LoadMore
                    load={(signal) => debtsApi.getList(
                      { direction, state: 'closed', offset: closedItems.length }, { signal },
                    )}
                    onPage={(page) => {
                      setClosedItems((prev) => [...prev, ...page.items]);
                      setClosedTotal(page.total);
                    }}
                  />
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </AppShell>
  );
}
