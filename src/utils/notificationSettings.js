export const ALLOWED_REMIND_DAYS = [0, 1, 2, 3, 7, 14, 30];

export const REMIND_DAY_OPTIONS = [
  { value: 0, label: 'В день возврата', shortLabel: 'в день возврата' },
  { value: 1, label: 'За 1 день', shortLabel: 'За 1 день' },
  { value: 2, label: 'За 2 дня', shortLabel: 'За 2 дня' },
  { value: 3, label: 'За 3 дня', shortLabel: 'За 3 дня' },
  { value: 7, label: 'За 7 дней', shortLabel: 'За 7 дней' },
  { value: 14, label: 'За 14 дней', shortLabel: 'За 14 дней' },
  { value: 30, label: 'За 30 дней', shortLabel: 'За 30 дней' },
];

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidTimeString(value) {
  return TIME_RE.test(String(value || '').trim());
}

export function normalizeRemindDays(days) {
  if (!Array.isArray(days)) return [1, 0];
  const unique = Array.from(
    new Set(
      days
        .map((n) => Number(n))
        .filter((n) => Number.isInteger(n) && ALLOWED_REMIND_DAYS.includes(n)),
    ),
  );
  return unique.sort((a, b) => b - a);
}

export function formatRemindScheduleSubtitle(days, time = '09:00') {
  const normalized = normalizeRemindDays(days);
  if (normalized.length === 0) {
    return 'Дни напоминаний не выбраны';
  }
  const labels = normalized.map((day) => {
    const found = REMIND_DAY_OPTIONS.find((item) => item.value === day);
    return found ? found.shortLabel : `За ${day} дн.`;
  });
  const base = labels.join(' · ');
  return time ? `${base} · ${time}` : base;
}

export function formatQuietHoursSubtitle(enabled, start = '22:00', end = '09:00') {
  if (!enabled) return 'Отключены';
  return `С ${start || '22:00'} до ${end || '09:00'}`;
}
