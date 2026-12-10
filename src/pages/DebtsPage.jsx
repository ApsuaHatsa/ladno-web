import { useEffect, useState } from 'react';
import { debtsApi } from '../api';
import { AppShell } from '../components/AppShell';
import { DebtCard } from '../components/DebtCard';
import { Button, Icon, Modal, TabSwitch } from '../components/ui';
import styles from './ShellPages.module.css';

export function DebtsPage() {
  const [direction, setDirection] = useState('i_owe');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDebt, setSelectedDebt] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    debtsApi
      .getList({ direction }, { signal: controller.signal })
      .then((res) => {
        setItems(res.items || []);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') setItems([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [direction]);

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
            <div className={styles.heroAmount}>0 ₽</div>
            <div className={styles.heroMeta}>Сводка подключится в задаче главного экрана</div>
          </div>

          <button
            type="button"
            className={styles.addBtn}
            aria-label="Добавить долг"
            onClick={() => {
              setSelectedDebt(null);
              setModalOpen(true);
            }}
          >
            <Icon name="plus" size={22} />
          </button>
        </section>

        <TabSwitch
          ariaLabel="Направление долгов"
          value={direction}
          onChange={setDirection}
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

        {loading && <div className={styles.card}>Загрузка карточек...</div>}

        {!loading &&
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
      </div>

      <Modal
        open={modalOpen}
        title={selectedDebt ? selectedDebt.counterparty_name : 'Раздел в разработке'}
        description={
          selectedDebt
            ? 'Экран деталей долга и возвратов будет подключен на следующих задачах.'
            : 'Создание, поиск и фильтры будут подключены на следующих задачах Недели 2.'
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
