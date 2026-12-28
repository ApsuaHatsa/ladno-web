import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatNotificationMeta,
  groupNotificationsByDate,
} from './notifications.js';

describe('notifications helpers (ID=42)', () => {
  it('uses the owner calendar for the day and time at midnight', () => {
    const now = new Date('2026-12-27T21:15:00Z');
    const event = { created_at: '2026-12-27T20:45:00Z', is_read: true };
    const zone = 'Europe/Moscow';
    assert.equal(groupNotificationsByDate([event], now, zone)[0].label, 'Вчера');
    assert.equal(formatNotificationMeta(event, now, zone), '27 декабря, 23:45');
  });

  it('groups notifications by Today, Yesterday and older dates with unread count', () => {
    const ref = new Date(2026, 11, 11, 15, 0);
    const items = [
      {
        id: 1,
        event_type: 'overdue',
        is_read: false,
        created_at: new Date(2026, 11, 11, 9, 0).toISOString(),
      },
      {
        id: 2,
        event_type: 'reminder_before',
        is_read: false,
        created_at: new Date(2026, 11, 11, 8, 30).toISOString(),
      },
      {
        id: 3,
        event_type: 'repayment_recorded',
        is_read: true,
        created_at: new Date(2026, 11, 10, 18, 42).toISOString(),
      },
      {
        id: 4,
        event_type: 'repayment_recorded',
        is_read: true,
        created_at: new Date(2026, 10, 30, 14, 15).toISOString(),
      },
    ];

    const groups = groupNotificationsByDate(items, ref);
    assert.equal(groups.length, 3);
    assert.equal(groups[0].label, 'Сегодня · 2 новых');
    assert.equal(groups[0].items.length, 2);
    assert.equal(groups[1].label, 'Вчера');
    assert.equal(groups[2].label, '30 ноября');

    assert.equal(formatNotificationMeta(items[0], ref), '09:00 · просроченный долг');
    assert.equal(formatNotificationMeta(items[1], ref), '08:30 · напоминание');
    assert.equal(formatNotificationMeta(items[3], ref), '30 ноября, 14:15');
  });
});
