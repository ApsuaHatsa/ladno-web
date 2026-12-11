import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatQuietHoursSubtitle,
  formatRemindScheduleSubtitle,
  isValidTimeString,
  normalizeRemindDays,
} from './notificationSettings.js';

describe('notification settings helpers (ID=87)', () => {
  it('validates HH:MM time strings and normalizes remind days', () => {
    assert.equal(isValidTimeString('09:00'), true);
    assert.equal(isValidTimeString('23:59'), true);
    assert.equal(isValidTimeString('24:00'), false);
    assert.equal(isValidTimeString('9:00'), false);

    assert.deepEqual(normalizeRemindDays([0, 7, 1, 99, 1]), [7, 1, 0]);
    assert.deepEqual(normalizeRemindDays([]), []);
  });

  it('formats remind schedule and quiet hours subtitles', () => {
    assert.equal(
      formatRemindScheduleSubtitle([1, 0], '09:00'),
      'За 1 день · в день возврата · 09:00',
    );
    assert.equal(
      formatRemindScheduleSubtitle([], '09:00'),
      'Дни напоминаний не выбраны',
    );
    assert.equal(
      formatQuietHoursSubtitle(true, '22:00', '09:00'),
      'С 22:00 до 09:00',
    );
    assert.equal(formatQuietHoursSubtitle(false, '22:00', '09:00'), 'Отключены');
  });
});
