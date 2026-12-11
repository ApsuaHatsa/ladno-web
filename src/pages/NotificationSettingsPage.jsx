import { useEffect, useState } from 'react';
import { meApi } from '../api';
import { AppShell } from '../components/AppShell';
import { Button, Icon, Input, Toggle } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import {
  REMIND_DAY_OPTIONS,
  formatQuietHoursSubtitle,
  formatRemindScheduleSubtitle,
  isValidTimeString,
  normalizeRemindDays,
} from '../utils/notificationSettings';
import styles from './NotificationSettingsPage.module.css';

export function NotificationSettingsPage() {
  const { navigate } = useRouter();

  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [savingKey, setSavingKey] = useState('');

  const [openEditor, setOpenEditor] = useState('');
  const [draftDays, setDraftDays] = useState([1, 0]);
  const [draftRemindTime, setDraftRemindTime] = useState('09:00');
  const [draftQuietEnabled, setDraftQuietEnabled] = useState(true);
  const [draftQuietStart, setDraftQuietStart] = useState('22:00');
  const [draftQuietEnd, setDraftQuietEnd] = useState('09:00');
  const [editorError, setEditorError] = useState('');

  const goBack = () => navigate('/settings');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');

    meApi
      .getSettings({ signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        setSettings(res);
        setDraftDays(normalizeRemindDays(res?.remind_days_before));
        setDraftRemindTime(res?.remind_time || '09:00');
        setDraftQuietEnabled(Boolean(res?.quiet_hours_enabled));
        setDraftQuietStart(res?.quiet_hours_start || '22:00');
        setDraftQuietEnd(res?.quiet_hours_end || '09:00');
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setLoadError(err?.message || 'Не удалось загрузить настройки уведомлений');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  async function patchSettings(patch, key) {
    if (!settings || savingKey) return null;
    const prev = settings;
    setSaveError('');
    setSavingKey(key);
    setSettings({ ...prev, ...patch });

    try {
      const updated = await meApi.updateSettings(patch);
      setSettings(updated);
      return updated;
    } catch (err) {
      setSettings(prev);
      setSaveError(err?.message || 'Не удалось сохранить настройки');
      return null;
    } finally {
      setSavingKey('');
    }
  }

  function handleOpenScheduleEditor() {
    if (!settings) return;
    setEditorError('');
    if (openEditor === 'schedule') {
      setOpenEditor('');
      return;
    }
    setDraftDays(normalizeRemindDays(settings.remind_days_before));
    setDraftRemindTime(settings.remind_time || '09:00');
    setOpenEditor('schedule');
  }

  function handleOpenQuietEditor() {
    if (!settings) return;
    setEditorError('');
    if (openEditor === 'quiet') {
      setOpenEditor('');
      return;
    }
    setDraftQuietEnabled(Boolean(settings.quiet_hours_enabled));
    setDraftQuietStart(settings.quiet_hours_start || '22:00');
    setDraftQuietEnd(settings.quiet_hours_end || '09:00');
    setOpenEditor('quiet');
  }

  function toggleDay(dayValue) {
    setEditorError('');
    setDraftDays((prev) => {
      const exists = prev.includes(dayValue);
      const next = exists
        ? prev.filter((d) => d !== dayValue)
        : [...prev, dayValue];
      return normalizeRemindDays(next);
    });
  }

  async function handleSaveSchedule(e) {
    e.preventDefault();
    if (draftDays.length === 0) {
      setEditorError('Выберите хотя бы один вариант времени напоминания');
      return;
    }
    if (!isValidTimeString(draftRemindTime)) {
      setEditorError('Укажите корректное время в формате ЧЧ:ММ');
      return;
    }
    const updated = await patchSettings(
      {
        remind_days_before: draftDays,
        remind_time: draftRemindTime,
      },
      'schedule',
    );
    if (updated) {
      setOpenEditor('');
    }
  }

  async function handleSaveQuietHours(e) {
    e.preventDefault();
    if (
      draftQuietEnabled &&
      (!isValidTimeString(draftQuietStart) || !isValidTimeString(draftQuietEnd))
    ) {
      setEditorError('Укажите корректное время начала и окончания');
      return;
    }
    const updated = await patchSettings(
      {
        quiet_hours_enabled: draftQuietEnabled,
        quiet_hours_start: draftQuietStart,
        quiet_hours_end: draftQuietEnd,
      },
      'quiet',
    );
    if (updated) {
      setOpenEditor('');
    }
  }

  return (
    <AppShell headerTitle="Уведомления" onBack={goBack}>
      <div className={styles.page}>
        <div className={`${styles.desktopSubHeader} ${styles.desktopOnlyHeader}`}>
          <button
            type="button"
            className={styles.backBtn}
            aria-label="Назад к настройкам"
            onClick={goBack}
          >
            <Icon name="arrow-left" size={22} />
          </button>
          <h1 className={styles.pageTitle}>Уведомления</h1>
        </div>

        <div className={styles.headingBlock}>
          <h2 className={styles.leadHeading}>Только важное</h2>
          <p className={styles.leadSub}>Когда напоминать о долгах?</p>
        </div>

        {loadError && (
          <div className={styles.noticeCard} role="alert">
            <span>{loadError}</span>
            <button
              type="button"
              className={styles.retryBtn}
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Повторить
            </button>
          </div>
        )}

        {saveError && (
          <div className={styles.noticeCard} role="alert">
            <span>{saveError}</span>
          </div>
        )}

        {loading && !settings ? (
          <p className={styles.loadingText}>Загружаем настройки...</p>
        ) : (
          settings && (
            <>
              <div className={styles.toggleCard}>
                <Toggle
                  label="Push-уведомления"
                  description="Получать на этом устройстве"
                  checked={Boolean(settings.push_enabled)}
                  disabled={Boolean(savingKey)}
                  onChange={(next) => patchSettings({ push_enabled: next }, 'push')}
                />
              </div>

              <div className={styles.toggleCard}>
                <Toggle
                  label="Сроки возврата"
                  description="Не пропускать даты"
                  checked={Boolean(settings.due_reminders_enabled)}
                  disabled={Boolean(savingKey)}
                  onChange={(next) =>
                    patchSettings({ due_reminders_enabled: next }, 'due')
                  }
                />
              </div>

              <div className={styles.toggleCard}>
                <Toggle
                  label="Письма на почту"
                  description="Копии напоминаний"
                  checked={Boolean(settings.email_enabled)}
                  disabled={Boolean(savingKey)}
                  onChange={(next) => patchSettings({ email_enabled: next }, 'email')}
                />
              </div>

              <div className={styles.groupWrap}>
                <button
                  type="button"
                  className={`${styles.menuRow} ${
                    openEditor === 'schedule' ? styles.menuRowOpen : ''
                  }`.trim()}
                  aria-expanded={openEditor === 'schedule'}
                  onClick={handleOpenScheduleEditor}
                >
                  <span className={styles.menuText}>
                    <span className={styles.menuTitle}>Когда напоминать</span>
                    <span className={styles.menuSubtitle}>
                      {formatRemindScheduleSubtitle(
                        settings.remind_days_before,
                        settings.remind_time,
                      )}
                    </span>
                  </span>
                  <Icon
                    name="chevron-right"
                    size={20}
                    className={`${styles.chevron} ${
                      openEditor === 'schedule' ? styles.chevronOpen : ''
                    }`.trim()}
                  />
                </button>

                {openEditor === 'schedule' && (
                  <form className={styles.editorCard} onSubmit={handleSaveSchedule}>
                    <span className={styles.fieldLabel}>Дни до срока возврата</span>
                    <div className={styles.chipsGrid}>
                      {REMIND_DAY_OPTIONS.map((opt) => {
                        const selected = draftDays.includes(opt.value);
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={selected}
                            className={`${styles.chip} ${
                              selected ? styles.chipActive : ''
                            }`.trim()}
                            onClick={() => toggleDay(opt.value)}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    <Input
                      name="remindTime"
                      label="Время отправки"
                      type="time"
                      value={draftRemindTime}
                      onChange={(e) => {
                        setEditorError('');
                        setDraftRemindTime(e.target.value);
                      }}
                    />

                    {editorError && (
                      <p className={styles.fieldError} role="alert">
                        {editorError}
                      </p>
                    )}

                    <div className={styles.editorActions}>
                      <Button
                        type="submit"
                        variant="primary"
                        loading={savingKey === 'schedule'}
                      >
                        Сохранить
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setOpenEditor('')}
                      >
                        Отмена
                      </Button>
                    </div>
                  </form>
                )}
              </div>

              <div className={styles.groupWrap}>
                <button
                  type="button"
                  className={`${styles.menuRow} ${
                    openEditor === 'quiet' ? styles.menuRowOpen : ''
                  }`.trim()}
                  aria-expanded={openEditor === 'quiet'}
                  onClick={handleOpenQuietEditor}
                >
                  <span className={styles.menuText}>
                    <span className={styles.menuTitle}>Тихие часы</span>
                    <span className={styles.menuSubtitle}>
                      {formatQuietHoursSubtitle(
                        settings.quiet_hours_enabled,
                        settings.quiet_hours_start,
                        settings.quiet_hours_end,
                      )}
                    </span>
                  </span>
                  <Icon
                    name="chevron-right"
                    size={20}
                    className={`${styles.chevron} ${
                      openEditor === 'quiet' ? styles.chevronOpen : ''
                    }`.trim()}
                  />
                </button>

                {openEditor === 'quiet' && (
                  <form className={styles.editorCard} onSubmit={handleSaveQuietHours}>
                    <Toggle
                      label="Не беспокоить в это время"
                      description="Уведомления придут после окончания тихих часов"
                      checked={draftQuietEnabled}
                      onChange={(next) => {
                        setEditorError('');
                        setDraftQuietEnabled(next);
                      }}
                    />

                    {draftQuietEnabled && (
                      <div className={styles.timePair}>
                        <Input
                          name="quietStart"
                          label="Начало"
                          type="time"
                          value={draftQuietStart}
                          onChange={(e) => {
                            setEditorError('');
                            setDraftQuietStart(e.target.value);
                          }}
                        />
                        <Input
                          name="quietEnd"
                          label="Конец"
                          type="time"
                          value={draftQuietEnd}
                          onChange={(e) => {
                            setEditorError('');
                            setDraftQuietEnd(e.target.value);
                          }}
                        />
                      </div>
                    )}

                    {editorError && (
                      <p className={styles.fieldError} role="alert">
                        {editorError}
                      </p>
                    )}

                    <div className={styles.editorActions}>
                      <Button
                        type="submit"
                        variant="primary"
                        loading={savingKey === 'quiet'}
                      >
                        Сохранить
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setOpenEditor('')}
                      >
                        Отмена
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </>
          )
        )}
      </div>
    </AppShell>
  );
}
