export function normalizeAmountInput(rawAmount) {
  return String(rawAmount ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(',', '.');
}

export function parseDebtAmountError(rawAmount) {
  const normalized = normalizeAmountInput(rawAmount);
  if (!normalized) return 'Укажите сумму';
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return 'Введите положительное число, например 2500 или 1500.50';
  }
  if (Number(normalized) <= 0) {
    return 'Сумма должна быть больше 0';
  }
  return '';
}

export function buildDebtFormInitialState(initialValues = null, initialDirection = 'i_owe') {
  const rawAmount = initialValues?.initial_amount ?? initialValues?.amount;
  const formattedAmount =
    rawAmount !== undefined && rawAmount !== null && rawAmount !== ''
      ? String(Number(rawAmount))
      : '';

  return {
    direction: initialValues?.direction || initialDirection,
    counterparty: initialValues?.counterparty_name || '',
    amount: formattedAmount,
    dueDate: initialValues?.due_date || '',
    comment: initialValues?.comment || '',
    remindEnabled: initialValues?.remind_enabled ?? true,
  };
}

export function validateDebtForm(fields) {
  const counterpartyError = !String(fields.counterparty || '').trim()
    ? 'Укажите имя человека'
    : '';
  const amountError = parseDebtAmountError(fields.amount);

  return {
    counterpartyError,
    amountError,
    isValid: !counterpartyError && !amountError,
  };
}

export function buildDebtPayload(fields) {
  const normalizedAmount = Number(normalizeAmountInput(fields.amount)).toFixed(2);
  const dueDate = fields.dueDate ? String(fields.dueDate) : null;
  const comment = String(fields.comment || '').trim();

  return {
    direction: fields.direction,
    counterparty_name: String(fields.counterparty || '').trim(),
    amount: normalizedAmount,
    due_date: dueDate,
    comment: comment || null,
    remind_enabled: dueDate ? Boolean(fields.remindEnabled) : false,
  };
}
