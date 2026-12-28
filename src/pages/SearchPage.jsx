import { useEffect, useRef, useState } from 'react';
import { debtsApi } from '../api';
import { LoadMore } from '../components/LoadMore';
import { AppShell } from '../components/AppShell';
import { DebtCard } from '../components/DebtCard';
import { Button, Icon, Input, Modal, TabSwitch } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import { formatFoundDebtsCount, pluralizeRu } from '../utils/format';
import styles from './SearchPage.module.css';

const DEFAULT_FILTERS = {
  state: 'active',
  status: '',
  sort: 'due_date_asc',
};

const STATUS_OPTIONS = [
  { value: '', label: 'Все долги', description: 'Все открытые записи' },
  { value: 'overdue', label: 'Просроченные', description: 'Срок возврата уже прошел' },
  { value: 'due_soon', label: 'Скоро возврат', description: 'Срок в ближайшие 3 дня' },
  { value: 'in_time', label: 'В срок', description: 'До срока больше 3 дней' },
  { value: 'no_due_date', label: 'Бессрочные', description: 'Без указанной даты возврата' },
];

const SORT_OPTIONS = [
  {
    value: 'due_date_asc',
    label: 'Ближайший срок',
    description: 'Сначала ранние даты, бессрочные в конце',
  },
  {
    value: 'due_date_desc',
    label: 'Дальний срок',
    description: 'Сначала поздние даты возврата',
  },
  {
    value: 'amount_desc',
    label: 'Сначала крупные',
    description: 'По убыванию остатка суммы',
  },
  {
    value: 'created_desc',
    label: 'Недавно добавленные',
    description: 'Сначала новые записи',
  },
];

function getOptionLabel(options, value, fallback) {
  return options.find((opt) => opt.value === value)?.label || fallback;
}

function buildListQuery(filters, search) {
  const trimmed = search.trim();
  return {
    state: filters.state,
    status: filters.state === 'active' && filters.status ? filters.status : undefined,
    sort: filters.sort,
    search: trimmed || undefined,
    limit: 100,
  };
}

export function SearchPage({ timeZone }) {
  const { search: urlSearch, navigate } = useRouter();
  const params = new URLSearchParams(urlSearch);
  const returnDirection =
    params.get('from') === 'owed_to_me' ? 'owed_to_me' : 'i_owe';

  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [draftFilters, setDraftFilters] = useState(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS);

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [previewTotal, setPreviewTotal] = useState(null);
  const needsPreview = draftFilters.state !== appliedFilters.state ||
    draftFilters.status !== appliedFilters.status;
  const filtersRef = useRef(null);
  const [pickerModal, setPickerModal] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText);
    }, 180);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    debtsApi
      .getList(buildListQuery(appliedFilters, debouncedSearch), {
        signal: controller.signal,
      })
      .then((res) => {
        if (controller.signal.aborted) return;
        setItems(res.items || []);
        setTotal(Number(res.total || 0));
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setError(err?.message || 'Не удалось выполнить поиск');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [appliedFilters, debouncedSearch]);

  useEffect(() => {
    setPreviewTotal(null);
    if (!needsPreview) return;
    const controller = new AbortController();
    debtsApi
      .getList({ ...buildListQuery(draftFilters, debouncedSearch), limit: 1 }, {
        signal: controller.signal,
      })
      .then((res) => {
        if (!controller.signal.aborted) setPreviewTotal(Number(res.total || 0));
      })
      .catch(() => {});

    return () => controller.abort();
  }, [needsPreview, draftFilters, debouncedSearch]);

  function handleBack() {
    navigate(`/debts?direction=${returnDirection}`);
  }

  function handleDraftStateChange(nextState) {
    setDraftFilters((prev) => ({
      ...prev,
      state: nextState,
      status: nextState === 'closed' ? '' : prev.status,
    }));
  }

  function handleApplyFilters() {
    setAppliedFilters({ ...draftFilters });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleResetFilters() {
    window.scrollTo(0, 0);
    setSearchText('');
    setDebouncedSearch('');
    setDraftFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
  }

  const matchCount = needsPreview ? previewTotal : total;
  const statusValueLabel =
    draftFilters.state === 'closed'
      ? 'Закрытые долги'
      : getOptionLabel(STATUS_OPTIONS, draftFilters.status, 'Все долги');

  const sortValueLabel = getOptionLabel(
    SORT_OPTIONS,
    draftFilters.sort,
    'Ближайший срок',
  );

  return (
    <AppShell
      headerTitle="Поиск и фильтры"
      onBack={handleBack}
    >
      <div className={styles.page}>
        <div className={styles.desktopHeader}>
          <button
            type="button"
            className={styles.backBtn}
            aria-label="Назад к списку долгов"
            onClick={handleBack}
          >
            <Icon name="arrow-left" size={20} />
          </button>
          <h1 className={styles.pageTitle}>Поиск и фильтры</h1>
        </div>

        <Input
          name="search"
          label="Поиск по имени или заметке"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Андрей"
          enterKeyHint="search"
          rightAction={
            searchText ? (
              <button
                type="button"
                className={styles.clearInputBtn}
                aria-label="Очистить поиск"
                onClick={() => setSearchText('')}
              >
                <Icon name="close" size={18} />
              </button>
            ) : null
          }
        />

        <div className={styles.countText} aria-live="polite">
          {loading ? 'Поиск...' : formatFoundDebtsCount(total)}
          {!loading && !error && items.length > 2 && (
            <button
              type="button"
              className={styles.resetLink}
              onClick={() => filtersRef.current?.scrollIntoView()}
            >
              К фильтрам
            </button>
          )}
        </div>

        <div className={styles.results}>
          {error && !loading && (
            <div className={styles.emptyCard} role="alert">
              <span className={styles.errorText}>{error}</span>
            </div>
          )}

          {!loading && !error && items.length === 0 && (
            <div className={styles.emptyCard}>
              <h2 className={styles.emptyTitle}>Ничего не найдено</h2>
              <p className={styles.emptyText}>
                Попробуйте изменить запрос или сбросить выбранные фильтры.
              </p>
            </div>
          )}

          {!loading &&
            !error &&
            items.map((debt) => (
              <DebtCard
                timeZone={timeZone}
                key={debt.id}
                debt={debt}
                onClick={(item) => navigate(`/debts/${item.id}`)}
              />
            ))}
          {!loading && !error && items.length < total && (
            <LoadMore
              load={(signal) => debtsApi.getList(
                { ...buildListQuery(appliedFilters, debouncedSearch), offset: items.length },
                { signal },
              )}
              onPage={(page) => {
                setItems((prev) => [...prev, ...page.items]);
                setTotal(page.total);
              }}
            />
          )}
        </div>

        <section ref={filtersRef} className={styles.filtersSection} aria-label="Фильтры">
          <h2 className={styles.sectionTitle}>Фильтры</h2>

          <TabSwitch
            ariaLabel="Состояние долгов"
            value={draftFilters.state}
            onChange={handleDraftStateChange}
            options={[
              { value: 'active', label: 'Активные' },
              { value: 'closed', label: 'Закрытые' },
            ]}
          />

          <button
            type="button"
            className={styles.filterItem}
            disabled={draftFilters.state === 'closed'}
            onClick={() => setPickerModal('status')}
          >
            <span>
              <span className={styles.filterTitle}>Статус</span>
              <span className={styles.filterValue}>{statusValueLabel}</span>
            </span>
            <Icon name="chevron-right" size={24} className={styles.chevron} />
          </button>

          <button
            type="button"
            className={styles.filterItem}
            onClick={() => setPickerModal('sort')}
          >
            <span>
              <span className={styles.filterTitle}>Сортировка</span>
              <span className={styles.filterValue}>{sortValueLabel}</span>
            </span>
            <Icon name="chevron-right" size={24} className={styles.chevron} />
          </button>

          <Button type="button" variant="primary" onClick={handleApplyFilters}>
            Показать {matchCount === null ? 'результаты' : pluralizeRu(matchCount, 'долг', 'долга', 'долгов')}
          </Button>

          <button
            type="button"
            className={styles.resetLink}
            onClick={handleResetFilters}
          >
            Сбросить фильтры
          </button>
        </section>
      </div>

      <Modal
        open={pickerModal === 'status'}
        title="Статус долга"
        onClose={() => setPickerModal(null)}
      >
        <div className={styles.optionList}>
          {STATUS_OPTIONS.map((opt) => {
            const active = draftFilters.status === opt.value;
            return (
              <button
                key={opt.value || 'all'}
                type="button"
                className={`${styles.optionBtn} ${
                  active ? styles.optionBtnActive : ''
                }`.trim()}
                onClick={() => {
                  setDraftFilters((prev) => ({ ...prev, status: opt.value }));
                  setPickerModal(null);
                }}
              >
                <span>
                  <span className={styles.optionTitle}>{opt.label}</span>
                  <span className={styles.optionSub}>{opt.description}</span>
                </span>
                {active && (
                  <Icon name="check" size={18} className={styles.optionCheck} />
                )}
              </button>
            );
          })}
        </div>
      </Modal>

      <Modal
        open={pickerModal === 'sort'}
        title="Сортировка"
        onClose={() => setPickerModal(null)}
      >
        <div className={styles.optionList}>
          {SORT_OPTIONS.map((opt) => {
            const active = draftFilters.sort === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`${styles.optionBtn} ${
                  active ? styles.optionBtnActive : ''
                }`.trim()}
                onClick={() => {
                  setDraftFilters((prev) => ({ ...prev, sort: opt.value }));
                  setPickerModal(null);
                }}
              >
                <span>
                  <span className={styles.optionTitle}>{opt.label}</span>
                  <span className={styles.optionSub}>{opt.description}</span>
                </span>
                {active && (
                  <Icon name="check" size={18} className={styles.optionCheck} />
                )}
              </button>
            );
          })}
        </div>
      </Modal>
    </AppShell>
  );
}
