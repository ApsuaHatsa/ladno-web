const RU_MONEY_FORMATTER = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatMoney(value) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return '0 ₽';
  return `${RU_MONEY_FORMATTER.format(num)} ₽`;
}

export function formatDueDate(isoDate) {
  if (!isoDate) return 'Без срока';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate));
  if (!match) return String(isoDate);
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return `До ${dt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}`;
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

export function getDebtStatusMeta(debt) {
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
