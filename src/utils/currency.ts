/**
 * Integer-paise currency parsing and Indian Rupee (₹) formatting utilities.
 * Storing money as integer paise prevents floating-point errors like 0.1 + 0.2 !== 0.3.
 */

/** Maximum allowed single amount: ₹1,00,00,000 (1 crore rupees) in paise */
export const MAX_AMOUNT_PAISE = 1_000_000_000;

const VALID_RUPEE_PATTERN = /^\d+(\.\d{1,2})?$/;

const inrIntegerFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export interface ParseAmountResult {
  paise: number | null;
  error: string | null;
}

/**
 * Strictly parses a rupee string into positive integer paise.
 * Rejects blank strings, negative values, zero, >2 decimal places,
 * scientific notation, non-numeric characters, and excessively large amounts.
 */
export function parseRupeesToPaise(rawInput: string): ParseAmountResult {
  if (typeof rawInput !== 'string') {
    return { paise: null, error: 'Please enter an amount in rupees.' };
  }

  const trimmed = rawInput.trim().replace(/,/g, '');
  if (trimmed.length === 0) {
    return { paise: null, error: 'Amount is required.' };
  }

  if (trimmed.startsWith('-')) {
    return { paise: null, error: 'Amount must be greater than ₹0.' };
  }

  if (trimmed.includes('e') || trimmed.includes('E') || trimmed.startsWith('+')) {
    return { paise: null, error: 'Enter a valid numeric amount (for example, 150 or 45.50).' };
  }

  // Check decimal precision explicitly for a clear user message
  if (/^\d+\.\d{3,}$/.test(trimmed)) {
    return { paise: null, error: 'Amount cannot have more than two decimal places.' };
  }

  if (!VALID_RUPEE_PATTERN.test(trimmed)) {
    return { paise: null, error: 'Enter a valid numeric amount (for example, 150 or 45.50).' };
  }

  const [wholePart, fractionalPart = ''] = trimmed.split('.');
  const paddedFraction = fractionalPart.padEnd(2, '0');
  const wholeNumber = Number(wholePart);
  const fractionNumber = Number(paddedFraction);

  if (!Number.isFinite(wholeNumber) || !Number.isSafeInteger(wholeNumber)) {
    return { paise: null, error: 'Amount is too large to process safely.' };
  }

  const totalPaise = wholeNumber * 100 + fractionNumber;

  if (!Number.isSafeInteger(totalPaise) || totalPaise > MAX_AMOUNT_PAISE) {
    return { paise: null, error: 'Amount cannot exceed ₹1,00,00,000.' };
  }

  if (totalPaise <= 0) {
    return { paise: null, error: 'Amount must be greater than ₹0.' };
  }

  return { paise: totalPaise, error: null };
}

/**
 * Formats integer paise into Indian Rupee notation (₹1,500 or ₹1,250.50).
 * Negative values are formatted cleanly as -₹250.
 */
export function formatINR(
  paise: number,
  options: { showZeroDecimals?: boolean; signed?: boolean } = {}
): string {
  const { showZeroDecimals = false, signed = false } = options;
  if (!Number.isFinite(paise)) {
    return '₹0';
  }

  const roundedPaise = Math.round(paise);
  const isNegative = roundedPaise < 0;
  const absPaise = Math.abs(roundedPaise);
  const rupees = absPaise / 100;
  const hasRemainder = absPaise % 100 !== 0;

  const formattedNumber =
    hasRemainder || showZeroDecimals
      ? inrDecimalFormatter.format(rupees)
      : inrIntegerFormatter.format(rupees);

  if (isNegative) {
    return `-₹${formattedNumber}`;
  }
  if (signed && roundedPaise > 0) {
    return `+₹${formattedNumber}`;
  }
  return `₹${formattedNumber}`;
}

/**
 * Converts integer paise back to an editable plain rupee string (e.g. "450" or "45.50").
 */
export function paiseToInputString(paise: number): string {
  const absPaise = Math.abs(Math.round(paise));
  const whole = Math.floor(absPaise / 100);
  const frac = absPaise % 100;
  if (frac === 0) return String(whole);
  return `${whole}.${String(frac).padStart(2, '0')}`;
}

/**
 * Formats a percentage cleanly (e.g., 45% for whole numbers, 45.5% for fractional).
 */
export function formatPercent(value: number, maxDecimals: number = 1): string {
  if (!Number.isFinite(value)) return '0%';
  const rounded = Number(value.toFixed(maxDecimals));
  return `${rounded}%`;
}
