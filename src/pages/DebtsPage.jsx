import { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { Button, Icon, Modal, TabSwitch } from '../components/ui';
import styles from './ShellPages.module.css';

export function DebtsPage() {
  const [direction, setDirection] = useState('i_owe');
  const [modalOpen, setModalOpen] = useState(false);

  const searchBtn = (
    <button
      type="button"
      className={styles.iconBtn}
      aria-label="Поиск"
      onClick={() => setModalOpen(true)}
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
            <div className={styles.heroMeta}>Раздел в разработке</div>
          </div>

          <button
            type="button"
            className={styles.addBtn}
            aria-label="Добавить долг"
            onClick={() => setModalOpen(true)}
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
          <button type="button" className={styles.toolBtn} onClick={() => setModalOpen(true)}>
            <Icon name="filter" size={16} />
            <span>Фильтры</span>
          </button>
          <button type="button" className={styles.toolBtn} onClick={() => setModalOpen(true)}>
            <Icon name="sort" size={16} />
            <span>Сортировка</span>
          </button>
        </div>

        <div className={styles.card}>
          <span className={styles.settingTitle}>Оболочка раздела «Долги»</span>
          <span className={styles.muted}>
            Выбрана вкладка: {direction === 'i_owe' ? 'Я должен' : 'Мне должны'}.
            Список записей и формы будут подключены на следующих этапах.
          </span>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title="Модальное окно"
        description="Пример кастомного модального окна интерфейса вместо системного alert/confirm."
        onClose={() => setModalOpen(false)}
      >
        <Button type="button" variant="primary" onClick={() => setModalOpen(false)}>
          Понятно
        </Button>
      </Modal>
    </AppShell>
  );
}
