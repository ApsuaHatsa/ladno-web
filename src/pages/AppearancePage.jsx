import { useEffect, useState } from 'react';
import { meApi } from '../api';
import { AppShell } from '../components/AppShell';
import { Icon } from '../components/ui';
import { useRouter } from '../context/RouterContext';
import { useTheme } from '../context/ThemeContext';
import {
  buildThemeOptions,
  getThemeLeadText,
  isValidThemeMode,
} from '../utils/appearance';
import styles from './AppearancePage.module.css';

export function AppearancePage() {
  const { theme, setTheme } = useTheme();
  const { navigate } = useRouter();

  const [savingTheme, setSavingTheme] = useState('');
  const [error, setError] = useState('');

  const goBack = () => navigate('/settings');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    meApi
      .getSettings({ signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted && isValidThemeMode(res?.theme)) {
          setTheme(res.theme);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setError(err?.message || 'Не удалось загрузить настройки оформления');
        }
      });

    return () => controller.abort();
  }, [setTheme]);

  async function handleSelectTheme(nextTheme) {
    if (savingTheme || nextTheme === theme) return;

    const prevTheme = theme;
    setError('');
    setSavingTheme(nextTheme);
    setTheme(nextTheme);

    try {
      const updated = await meApi.updateSettings({ theme: nextTheme });
      if (isValidThemeMode(updated?.theme)) {
        setTheme(updated.theme);
      }
    } catch (err) {
      setTheme(prevTheme);
      setError(err?.message || 'Не удалось сохранить тему на сервере');
    } finally {
      setSavingTheme('');
    }
  }

  const options = buildThemeOptions(theme);

  return (
    <AppShell headerTitle="Оформление" onBack={goBack}>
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
          <h1 className={styles.pageTitle}>Оформление</h1>
        </div>

        <p className={styles.lead}>{getThemeLeadText(theme)}</p>

        {error && (
          <div className={styles.noticeCard} role="alert">
            {error}
          </div>
        )}

        <div className={styles.optionsList} role="radiogroup" aria-label="Выбор темы оформления">
          {options.map((option) => {
            const active = theme === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={Boolean(savingTheme)}
                className={`${styles.optionCard} ${active ? styles.optionCardActive : ''}`.trim()}
                onClick={() => handleSelectTheme(option.value)}
              >
                <span className={styles.optionText}>
                  <span className={styles.optionTitleRow}>
                    <span
                      className={`${styles.radioDot} ${active ? styles.radioDotActive : ''}`.trim()}
                      aria-hidden="true"
                    />
                    <span className={styles.optionTitle}>{option.label}</span>
                  </span>
                  <span className={styles.optionSub}>{option.description}</span>
                </span>
                <Icon name="chevron-right" size={24} className={styles.chevron} />
              </button>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
