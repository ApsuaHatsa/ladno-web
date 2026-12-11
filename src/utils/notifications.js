import { formatDateDayMonth, pluralizeRu } from './format.js';

const EVENT_TYPE_LABELS = {
  overdue: 'просроченный долг',
  reminder_before: 'напоминание',
  reminder_due: 'срок сегодня',
  repayment_recorded: 'возврат записан',
};

function toLocalDateKey(isoTimestamp) {
  if (!isoTimestamp) return '';
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return String(isoTimestamp).slice(0, 10);
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getRelativeDayKeys(referenceDate = new Date()) {
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const yesterday = new Date(today.getTime() - 86_400_000);
  const fmt = (dt) => {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };
  return { todayKey: fmt(today), yesterdayKey: fmt(yesterday) };
}

function pluralizeNewEvents(count) {
  const n = Math.abs(Number(count) || 0);
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} новое`;
  return pluralizeRu(n, 'новое', 'новых', 'новых');
}

export function formatNotificationMeta(item, referenceDate = new Date()) {
  const dt = new Date(item?.created_at || '');
  const { todayKey } = getRelativeDayKeys(referenceDate);
  const dateKey = toLocalDateKey(item?.created_at);

  if (Number.isNaN(dt.getTime())) {
    return EVENT_TYPE_LABELS[item?.event_type] || '';
  }

  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  const timeText = `${hh}:${mm}`;

  if (dateKey === todayKey) {
    const label = EVENT_TYPE_LABELS[item?.event_type];
    return label ? `${timeText} · ${label}` : timeText;
  }

  return `${formatDateDayMonth(dateKey)}, ${timeText}`;
}

export function groupNotificationsByDate(items, referenceDate = new Date()) {
  const { todayKey, yesterdayKey } = getRelativeDayKeys(referenceDate);
  const groups = [];
  const byKey = new Map();

  for (const item of items || []) {
    const dateKey = toLocalDateKey(item?.created_at) || 'unknown';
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
