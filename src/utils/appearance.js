export const VALID_THEME_MODES = ['light', 'dark', 'system'];

export function isValidThemeMode(value) {
  return VALID_THEME_MODES.includes(value);
}

export function getThemeLeadText(theme) {
  if (theme === 'dark') return 'Тёмная тема бережёт глаза вечером.';
  if (theme === 'light') return 'Светлая тема с чистым фоном и яркими деталями.';
  return 'Оформление автоматически подстраивается под тему устройства.';
}

export function buildThemeOptions(activeTheme) {
  return [
    {
      value: 'light',
      label: 'Светлая',
      description:
        activeTheme === 'light'
          ? 'Выбрана сейчас'
          : 'Чистый фон и яркие детали',
    },
    {
      value: 'dark',
      label: 'Тёмная',
      description:
        activeTheme === 'dark'
          ? 'Выбрана сейчас'
          : 'Бережёт глаза в тёмное время',
    },
    {
      value: 'system',
      label: 'Как на устройстве',
      description:
        activeTheme === 'system'
          ? 'Выбрана сейчас'
          : 'Автоматически по системной теме',
    },
  ];
}
