import { calendarDate, formatDateDayMonth, pluralizeRu } from './format.js';

const EVENT_TYPE_LABELS = {
  overdue: 'просроченный долг',
  reminder_before: 'напоминание',
  reminder_due: 'срок сегодня',
  repayment_recorded: 'возврат записан',
};

function getRelativeDayKeys(referenceDate, timeZone) {
  const todayKey = calendarDate(referenceDate, timeZone);
  const yesterday = new Date(todayKey);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  return { todayKey, yesterdayKey: yesterday.toISOString().slice(0, 10) };
}

function pluralizeNewEvents(count) {
  const n = Math.abs(Number(count) || 0);
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} новое`;
  return pluralizeRu(n, 'новое', 'новых', 'новых');
}

export function formatNotificationMeta(item, referenceDate = new Date(), timeZone) {
  const dt = new Date(item?.created_at || '');
  const { todayKey } = getRelativeDayKeys(referenceDate, timeZone);

  if (Number.isNaN(dt.getTime())) {
    return EVENT_TYPE_LABELS[item?.event_type] || '';
  }

  const dateKey = calendarDate(dt, timeZone);
  const options = { hour: '2-digit', minute: '2-digit' };
  let timeText;
  try {
    timeText = dt.toLocaleTimeString('ru-RU', { ...options, timeZone });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    timeText = dt.toLocaleTimeString('ru-RU', options);
  }

  if (dateKey === todayKey) {
    const label = EVENT_TYPE_LABELS[item?.event_type];
    return label ? `${timeText} · ${label}` : timeText;
  }

  return `${formatDateDayMonth(dateKey)}, ${timeText}`;
}

export function groupNotificationsByDate(items, referenceDate = new Date(), timeZone) {
  const { todayKey, yesterdayKey } = getRelativeDayKeys(referenceDate, timeZone);
  const groups = [];
  const byKey = new Map();

  for (const item of items || []) {
    const date = new Date(item?.created_at || '');
    const dateKey = Number.isNaN(date.getTime()) ? 'unknown' : calendarDate(date, timeZone);
    let group = byKey.get(dateKey);
    if (!group) {
      group = { dateKey, items: [], unreadCount: 0 };
      byKey.set(dateKey, group);
      groups.push(group);
    }
    group.items.push(item);
    if (!item.is_read) {
      group.unreadCount += 1;
    }
  }

  return groups.map((group) => {
    let baseLabel = 'Ранее';
    if (group.dateKey === todayKey) {
      baseLabel = 'Сегодня';
    } else if (group.dateKey === yesterdayKey) {
      baseLabel = 'Вчера';
    } else if (group.dateKey !== 'unknown') {
      baseLabel = formatDateDayMonth(group.dateKey);
    }

    const label =
      group.dateKey === todayKey && group.unreadCount > 0
        ? `${baseLabel} · ${pluralizeNewEvents(group.unreadCount)}`
        : baseLabel;

    return {
      dateKey: group.dateKey,
      label,
      items: group.items,
    };
  });
}
