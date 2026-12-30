const RU_MONEY_FORMATTER = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const DUE_SOON_DAYS = 3;

export function formatMoney(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return '0 ₽';
  return `${RU_MONEY_FORMATTER.format(num)} ₽`;
}

export function calendarDate(date, timeZone) {
  try {
    return date.toLocaleDateString('sv-SE', { timeZone });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return date.toLocaleDateString('sv-SE');
  }
}

function parseIsoDateLocal(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function formatDateDayMonth(isoDate) {
  if (!isoDate) return '';
  const dt = parseIsoDateLocal(String(isoDate).slice(0, 10));
  if (!dt) return String(isoDate);
  return dt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}

export function formatDebtDate(value, timeZone, { year } = {}) {
  if (!value) return '';
  const calendarDate = parseIsoDateLocal(value);
  const date = calendarDate || new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  const format = { day: 'numeric', month: 'long', year };
  let formatted;
  try {
    formatted = date.toLocaleDateString('ru-RU', {
      ...format,
      timeZone: calendarDate ? undefined : timeZone,
    });
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    formatted = date.toLocaleDateString('ru-RU', format);
  }
  return formatted.replace(/\s*г\.$/, '');
}

export function formatDebtCreationDate(createdAt, history) {
  const creation = history.find((item) => item.kind === 'debt_created');
  return formatDateDayMonth(creation?.event_date || createdAt);
}

export function formatDueDate(isoDate) {
  if (!isoDate) return 'Без срока';
  return `До ${formatDateDayMonth(isoDate)}`;
}

export function getDaysUntilDue(isoDate, referenceDate = new Date(), timeZone) {
  const due = parseIsoDateLocal(isoDate);
  if (!due) return null;
  const today = parseIsoDateLocal(calendarDate(referenceDate, timeZone));
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}

export function pluralizeDays(count) {
  const n = Math.abs(Number(count) || 0);
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} день`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${n} дня`;
  }
  return `${n} дней`;
}

export function pluralizeRu(count, one, few, many) {
  const n = Math.abs(Number(count) || 0);
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} ${one}`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${n} ${few}`;
  }
  return `${n} ${many}`;
}

export function formatSummaryMeta(summary) {
  if (!summary) return '';
  const activeCount = Number(summary.active_count || 0);
  const overdueCount = Number(summary.overdue_count || 0);
  const activeText = pluralizeRu(activeCount, 'открытый', 'открытых', 'открытых');
  if (overdueCount > 0) {
    const overdue = pluralizeRu(overdueCount, 'просрочен', 'просрочены', 'просрочены');
    return `${activeText} · ${overdue}`;
  }
  return activeText;
}

export function getDebtStatusMeta(debt, referenceDate = new Date(), timeZone) {
  const repaid = Number(debt?.repaid_amount || 0);
  const hasPartial = repaid > 0 && debt?.status !== 'closed';

  if (debt?.status === 'overdue') {
    const days = Math.max(1, Number(debt.overdue_days || 1));
    return {
      tone: 'danger',
      text: `Просрочен · ${pluralizeDays(days)}`,
      hasPartial,
    };
  }

  if (debt?.status === 'closed') {
    return {
      tone: 'muted',
      text: 'Закрыт',
      hasPartial: false,
    };
  }

  const daysLeft = getDaysUntilDue(debt?.due_date, referenceDate, timeZone);
  if (daysLeft !== null && daysLeft >= 0 && daysLeft <= DUE_SOON_DAYS) {
    const when =
      daysLeft === 0
        ? 'сегодня'
        : daysLeft === 1
          ? 'завтра'
          : `через ${pluralizeDays(daysLeft)}`;
    return {
      tone: 'info',
      text: `Скоро возврат · ${when}`,
      hasPartial,
    };
  }

  if (hasPartial) {
    return {
      tone: 'info',
      text: `Возвращено ${formatMoney(repaid)}`,
      hasPartial: true,
    };
  }

  if (!debt?.due_date) {
    return {
      tone: 'muted',
      text: 'Бессрочный',
      hasPartial: false,
    };
  }

  return {
    tone: 'success',
    text: 'В срок',
    hasPartial: false,
  };
}

export function formatFoundDebtsCount(count) {
  const n = Math.max(0, Number(count) || 0);
  if (n === 0) return 'Ничего не найдено';
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `Найден ${n} долг`;
  return `Найдено ${pluralizeRu(n, 'долг', 'долга', 'долгов')}`;
}
