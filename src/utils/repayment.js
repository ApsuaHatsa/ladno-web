export function getTodayIsoDate(refDate = new Date()) {
  const year = refDate.getFullYear();
  const month = String(refDate.getMonth() + 1).padStart(2, '0');
  const day = String(refDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseAmountCents(raw) {
  const normalized = String(raw ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const cents = Math.round(Number(normalized) * 100);
  return Number.isFinite(cents) ? cents : null;
}

export function formatCentsToApi(cents) {
  return (Math.max(0, Number(cents || 0)) / 100).toFixed(2);
}

export function formatCentsForInput(cents) {
  const safe = Math.max(0, Number(cents || 0));
  if (safe % 100 === 0) return String(safe / 100);
  return (safe / 100).toFixed(2).replace(/\.?0+$/, '');
}

export function calculateRepaymentPreview({ mode, amountInput, remainingAmount }) {
  const remainingCents = parseAmountCents(remainingAmount) ?? 0;

  if (mode === 'full') {
    return {
      isValid: remainingCents > 0,
      amountCents: remainingCents,
      remainingCents,
      futureRemainingCents: 0,
      exceedsRemaining: false,
      error: remainingCents > 0 ? '' : 'Долг уже закрыт',
    };
  }

  const trimmed = String(amountInput ?? '').trim();
  if (!trimmed) {
    return {
      isValid: false,
      amountCents: 0,
      remainingCents,
      futureRemainingCents: remainingCents,
      exceedsRemaining: false,
      error: 'Введите сумму возврата',
    };
  }

  const parsedCents = parseAmountCents(trimmed);
  if (parsedCents === null || parsedCents <= 0) {
    return {
      isValid: false,
      amountCents: 0,
      remainingCents,
      futureRemainingCents: remainingCents,
      exceedsRemaining: false,
      error: 'Сумма должна быть больше 0',
    };
  }

  if (parsedCents > remainingCents) {
    return {
      isValid: false,
      amountCents: parsedCents,
      remainingCents,
      futureRemainingCents: 0,
      exceedsRemaining: true,
      error: 'Сумма не может превышать остаток долга',
    };
  }

  return {
    isValid: true,
    amountCents: parsedCents,
    remainingCents,
    futureRemainingCents: remainingCents - parsedCents,
    exceedsRemaining: false,
    error: '',
  };
}
