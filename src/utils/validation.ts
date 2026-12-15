/**
 * Strict validation functions for transactions, savings goals, monthly budgets,
 * and date range filters.
 */

import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type TransactionCategory,
  type TransactionType,
} from '../types/moneywise';
import { parseRupeesToPaise } from './currency';
import { compareDateStrings, isValidCalendarDate } from './date';

export const MAX_NOTE_LENGTH = 150;
export const MAX_GOAL_NAME_LENGTH = 60;

export interface TransactionDraft {
  date: string;
  type: TransactionType;
  category: string;
  amount: string;
  note: string;
}

export interface TransactionValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof TransactionDraft, string>>;
  sanitized?: {
    date: string;
    type: TransactionType;
    category: TransactionCategory;
    amountPaise: number;
    note: string;
  };
}

export function getCategoriesForType(type: TransactionType): readonly TransactionCategory[] {
  return type === 'money_in' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export function isCategoryValidForType(type: TransactionType, category: string): boolean {
  const allowed = getCategoriesForType(type) as readonly string[];
  return allowed.includes(category);
}

/**
 * Validates a transaction entry against all F1 rules.
 */
export function validateTransactionDraft(
  draft: TransactionDraft,
  todayStr: string
): TransactionValidationResult {
  const errors: Partial<Record<keyof TransactionDraft, string>> = {};

  // 1. Validate type
  if (draft.type !== 'money_in' && draft.type !== 'money_out') {
    errors.type = 'Please select Money In or Money Out.';
  }

  // 2. Validate date (required, real calendar date, today or earlier)
  const trimmedDate = draft.date.trim();
  if (!trimmedDate) {
    errors.date = 'Transaction date is required.';
  } else if (!isValidCalendarDate(trimmedDate)) {
    errors.date = 'Please enter a valid calendar date.';
  } else if (compareDateStrings(trimmedDate, todayStr) > 0) {
    errors.date = 'Future dates are not allowed. Record completed transactions up to today.';
  }

  // 3. Validate category matches selected type
  const trimmedCategory = draft.category.trim();
  if (!trimmedCategory) {
    errors.category = 'Please choose a category.';
  } else if (!isCategoryValidForType(draft.type, trimmedCategory)) {
    errors.category = 'Selected category does not match the transaction type.';
  }

  // 4. Validate amount
  const amountResult = parseRupeesToPaise(draft.amount);
  if (amountResult.error || amountResult.paise === null) {
    errors.amount = amountResult.error ?? 'Please enter a valid amount.';
  }

  // 5. Validate note (optional, trimmed, max 150 chars)
  const trimmedNote = draft.note.trim();
  if (trimmedNote.length > MAX_NOTE_LENGTH) {
    errors.note = `Note cannot exceed ${MAX_NOTE_LENGTH} characters.`;
  }

  const hasErrors = Object.keys(errors).length > 0;
  if (hasErrors || amountResult.paise === null) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    sanitized: {
      date: trimmedDate,
      type: draft.type,
      category: trimmedCategory as TransactionCategory,
      amountPaise: amountResult.paise,
      note: trimmedNote,
    },
  };
}

export interface GoalDraft {
  name: string;
  targetAmount: string;
  targetDate: string;
}

export interface GoalValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof GoalDraft, string>>;
  sanitized?: {
    name: string;
    targetAmountPaise: number;
    targetDate: string;
  };
}

/**
 * Validates a savings goal (F5 rules): positive target amount, valid date >= today.
 */
export function validateGoalDraft(
  draft: GoalDraft,
  todayStr: string
): GoalValidationResult {
  const errors: Partial<Record<keyof GoalDraft, string>> = {};

  const trimmedName = draft.name.trim();
  if (!trimmedName) {
    errors.name = 'Goal name is required (for example, Headphones or Bicycle).';
  } else if (trimmedName.length > MAX_GOAL_NAME_LENGTH) {
    errors.name = `Goal name cannot exceed ${MAX_GOAL_NAME_LENGTH} characters.`;
  }

  const amountResult = parseRupeesToPaise(draft.targetAmount);
  if (amountResult.error || amountResult.paise === null) {
    errors.targetAmount = amountResult.error ?? 'Target amount must be greater than ₹0.';
  }

  const trimmedDate = draft.targetDate.trim();
  if (!trimmedDate) {
    errors.targetDate = 'Target date is required.';
  } else if (!isValidCalendarDate(trimmedDate)) {
    errors.targetDate = 'Please enter a valid calendar date.';
  } else if (compareDateStrings(trimmedDate, todayStr) < 0) {
    errors.targetDate = 'Target date cannot be earlier than today.';
  }

  const hasErrors = Object.keys(errors).length > 0;
  if (hasErrors || amountResult.paise === null) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    sanitized: {
      name: trimmedName,
      targetAmountPaise: amountResult.paise,
      targetDate: trimmedDate,
    },
  };
}

export interface BudgetValidationResult {
  valid: boolean;
  error: string | null;
  limitPaise?: number;
}

export function validateBudgetInput(rawLimit: string): BudgetValidationResult {
  const parsed = parseRupeesToPaise(rawLimit);
  if (parsed.error || parsed.paise === null) {
    return { valid: false, error: parsed.error ?? 'Monthly budget must be greater than ₹0.' };
  }
  return { valid: true, error: null, limitPaise: parsed.paise };
}

export interface DateRangeValidationResult {
  valid: boolean;
  error: string | null;
}

/**
 * Validates custom date filters so end date cannot be earlier than start date.
 */
export function validateDateRangeFilter(
  startDate: string,
  endDate: string
): DateRangeValidationResult {
  const start = startDate.trim();
  const end = endDate.trim();

  if (start && !isValidCalendarDate(start)) {
    return { valid: false, error: 'Start date is not a valid calendar date.' };
  }
  if (end && !isValidCalendarDate(end)) {
    return { valid: false, error: 'End date is not a valid calendar date.' };
  }
  if (start && end && compareDateStrings(end, start) < 0) {
    return { valid: false, error: 'End date cannot be earlier than start date.' };
  }

  return { valid: true, error: null };
}
