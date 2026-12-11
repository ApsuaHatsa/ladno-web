export function formatThemeSubtitle(theme) {
  if (theme === 'light') return 'Светлая тема';
  if (theme === 'dark') return 'Тёмная тема';
  return 'Как на устройстве';
}

export function formatNotificationSubtitle(settings) {
  if (settings && settings.due_reminders_enabled === false) {
    return 'Напоминания отключены';
  }
  return 'Сроки возврата и события';
}

export function buildSettingsSections({ theme, settings = null } = {}) {
  return [
    {
      id: 'profile',
      path: '/settings/profile',
      title: 'Личные данные',
      subtitle: 'Имя и электронная почта',
    },
    {
      id: 'password',
      path: '/settings/password',
      title: 'Изменить пароль',
      subtitle: 'Пароль и защита аккаунта',
    },
    {
      id: 'notifications',
      path: '/settings/notifications',
      title: 'Уведомления',
      subtitle: formatNotificationSubtitle(settings),
    },
    {
      id: 'appearance',
      path: '/settings/appearance',
      title: 'Оформление',
      subtitle: formatThemeSubtitle(theme),
    },
    {
      id: 'data',
      path: '/settings/data',
      title: 'Данные и резервная копия',
      subtitle: 'Экспорт / импорт записей · CSV',
    },
  ];
}
