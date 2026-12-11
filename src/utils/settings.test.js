import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildSettingsSections,
  formatNotificationSubtitle,
  formatThemeSubtitle,
} from './settings.js';

describe('settings helpers (ID=84)', () => {
  it('formats active theme and notification subtitles', () => {
    assert.equal(formatThemeSubtitle('light'), 'Светлая тема');
    assert.equal(formatThemeSubtitle('dark'), 'Тёмная тема');
    assert.equal(formatThemeSubtitle('system'), 'Как на устройстве');

    assert.equal(formatNotificationSubtitle(null), 'Сроки возврата и события');
    assert.equal(
      formatNotificationSubtitle({ due_reminders_enabled: true }),
      'Сроки возврата и события',
    );
    assert.equal(
      formatNotificationSubtitle({ due_reminders_enabled: false }),
      'Напоминания отключены',
    );
  });

  it('builds the five settings navigation sections matching layout 12', () => {
    const sections = buildSettingsSections({
      theme: 'light',
      settings: { due_reminders_enabled: true },
    });

    assert.deepEqual(
      sections.map((item) => [item.id, item.path, item.title]),
      [
        ['profile', '/settings/profile', 'Личные данные'],
        ['password', '/settings/password', 'Изменить пароль'],
        ['notifications', '/settings/notifications', 'Уведомления'],
        ['appearance', '/settings/appearance', 'Оформление'],
        ['data', '/settings/data', 'Данные и резервная копия'],
      ],
    );
    assert.equal(sections[3].subtitle, 'Светлая тема');
    assert.equal(sections[4].subtitle, 'Экспорт / импорт записей · CSV');
  });
});
