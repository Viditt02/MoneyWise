/**
 * Versioned localStorage persistence for MoneyWise.
 *
 * Strictly uses MoneyWise's own storage key (`moneywise_app_data_v1`),
 * validates every field on load, never crashes on malformed JSON or unsupported
 * schema versions, never silently overwrites corrupted data, and surfaces write
 * errors clearly when browser storage is restricted or full.
 */

import {
  STORAGE_KEY,
  STORAGE_SCHEMA_VERSION,
  type MoneyWiseStoredData,
  type MonthlyBudget,
  type SavingsGoal,
  type ThemePreference,
  type Transaction,
  type TransactionCategory,
  type TransactionType,
} from '../types/moneywise';
import { MAX_AMOUNT_PAISE } from './currency';
import { isValidCalendarDate } from './date';
import { isCategoryValidForType, MAX_GOAL_NAME_LENGTH, MAX_NOTE_LENGTH } from './validation';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StorageLoadResult {
  data: MoneyWiseStoredData;
  /** Non-null when stored data was corrupted or had an unsupported schema version */
  corruptionWarning: string | null;
  /** True when localStorage itself could not be read due to browser restrictions */
  storageUnavailable: boolean;
  /** Number of malformed individual transaction records skipped during recovery */
  skippedRecordsCount: number;
}

export interface StorageSaveResult {
  ok: boolean;
  error: string | null;
}

export function createEmptyStoredData(theme: ThemePreference = 'light'): MoneyWiseStoredData {
  return {
    version: STORAGE_SCHEMA_VERSION,
    transactions: [],
    savingsGoal: null,
    monthlyBudget: null,
    theme,
    isDemoData: false,
  };
}

function getBrowserStorage(): StorageAdapter | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidStoredTransaction(item: unknown): item is Transaction {
  if (!item || typeof item !== 'object') return false;
  const record = item as Record<string, unknown>;

  if (typeof record.id !== 'string' || record.id.trim().length === 0) return false;
  if (typeof record.date !== 'string' || !isValidCalendarDate(record.date)) return false;
  if (record.type !== 'money_in' && record.type !== 'money_out') return false;
  if (
    typeof record.category !== 'string' ||
    !isCategoryValidForType(record.type as TransactionType, record.category)
  ) {
    return false;
  }
  if (
    typeof record.amountPaise !== 'number' ||
    !Number.isInteger(record.amountPaise) ||
    record.amountPaise <= 0 ||
    record.amountPaise > MAX_AMOUNT_PAISE
  ) {
    return false;
  }
  if (typeof record.note !== 'string' || record.note.length > MAX_NOTE_LENGTH) return false;
  if (typeof record.createdAt !== 'string' || record.createdAt.length === 0) return false;
  if (typeof record.updatedAt !== 'string' || record.updatedAt.length === 0) return false;

  return true;
}

function isValidStoredGoal(item: unknown): item is SavingsGoal {
  if (!item || typeof item !== 'object') return false;
  const record = item as Record<string, unknown>;
  if (
    typeof record.name !== 'string' ||
    record.name.trim().length === 0 ||
    record.name.trim().length > MAX_GOAL_NAME_LENGTH
  ) {
    return false;
  }
  if (
    typeof record.targetAmountPaise !== 'number' ||
    !Number.isInteger(record.targetAmountPaise) ||
    record.targetAmountPaise <= 0 ||
    record.targetAmountPaise > MAX_AMOUNT_PAISE
  ) {
    return false;
  }
  if (typeof record.targetDate !== 'string' || !isValidCalendarDate(record.targetDate)) {
    return false;
  }
  if (typeof record.createdAt !== 'string' || typeof record.updatedAt !== 'string') {
    return false;
  }
  return true;
}

function isValidStoredBudget(item: unknown): item is MonthlyBudget {
  if (!item || typeof item !== 'object') return false;
  const record = item as Record<string, unknown>;
  if (
    typeof record.limitPaise !== 'number' ||
    !Number.isInteger(record.limitPaise) ||
    record.limitPaise <= 0 ||
    record.limitPaise > MAX_AMOUNT_PAISE
  ) {
    return false;
  }
  if (typeof record.updatedAt !== 'string') return false;
  return true;
}

/**
 * Loads and validates MoneyWise data from localStorage.
 * If stored data is malformed or has an unsupported version, returns an empty
 * in-memory dataset alongside a clear corruptionWarning without overwriting
 * the existing raw localStorage value.
 */
export function loadAppData(adapter?: StorageAdapter | null): StorageLoadResult {
  const storage = adapter !== undefined ? adapter : getBrowserStorage();
  if (!storage) {
    return {
      data: createEmptyStoredData(),
      corruptionWarning: null,
      storageUnavailable: true,
      skippedRecordsCount: 0,
    };
  }

  let raw: string | null = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return {
      data: createEmptyStoredData(),
      corruptionWarning: null,
      storageUnavailable: true,
      skippedRecordsCount: 0,
    };
  }

  if (raw === null) {
    return {
      data: createEmptyStoredData(),
      corruptionWarning: null,
      storageUnavailable: false,
      skippedRecordsCount: 0,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      data: createEmptyStoredData(),
      corruptionWarning:
        'Saved MoneyWise data in this browser appears to be corrupted (invalid JSON). Your raw browser data has not been overwritten. You can reset MoneyWise storage to start fresh.',
      storageUnavailable: false,
      skippedRecordsCount: 0,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      data: createEmptyStoredData(),
      corruptionWarning:
        'Saved MoneyWise data has an unexpected format. Your raw browser data has not been overwritten. Reset MoneyWise storage if you wish to start fresh.',
      storageUnavailable: false,
      skippedRecordsCount: 0,
    };
  }

  const envelope = parsed as Record<string, unknown>;
  if (envelope.version !== STORAGE_SCHEMA_VERSION) {
    return {
      data: createEmptyStoredData(),
      corruptionWarning: `Saved MoneyWise data uses an unsupported storage schema version (${String(
        envelope.version ?? 'unknown'
      )}). Existing data was left untouched so nothing is silently overwritten.`,
      storageUnavailable: false,
      skippedRecordsCount: 0,
    };
  }

  if (!Array.isArray(envelope.transactions)) {
    return {
      data: createEmptyStoredData(),
      corruptionWarning:
        'Saved transaction list is invalid. Existing browser data was preserved untouched. Reset MoneyWise storage to start fresh.',
      storageUnavailable: false,
      skippedRecordsCount: 0,
    };
  }

  const validTransactions: Transaction[] = [];
  const seenIds = new Set<string>();
  let skippedRecordsCount = 0;

  for (const item of envelope.transactions) {
    if (isValidStoredTransaction(item) && !seenIds.has(item.id)) {
      seenIds.add(item.id);
      validTransactions.push({
        id: item.id,
        date: item.date,
        type: item.type,
        category: item.category as TransactionCategory,
        amountPaise: item.amountPaise,
        note: item.note.trim(),
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      });
    } else {
      skippedRecordsCount += 1;
    }
  }

  let savingsGoal: SavingsGoal | null = null;
  let goalInvalid = false;
  if (envelope.savingsGoal !== null && envelope.savingsGoal !== undefined) {
    if (isValidStoredGoal(envelope.savingsGoal)) {
      savingsGoal = {
        ...envelope.savingsGoal,
        name: envelope.savingsGoal.name.trim(),
      };
    } else {
      goalInvalid = true;
    }
  }

  let monthlyBudget: MonthlyBudget | null = null;
  let budgetInvalid = false;
  if (envelope.monthlyBudget !== null && envelope.monthlyBudget !== undefined) {
    if (isValidStoredBudget(envelope.monthlyBudget)) {
      monthlyBudget = envelope.monthlyBudget;
    } else {
      budgetInvalid = true;
    }
  }

  const theme: ThemePreference = envelope.theme === 'dark' ? 'dark' : 'light';
  const isDemoData = Boolean(envelope.isDemoData);

  let corruptionWarning: string | null = null;
  if (skippedRecordsCount > 0 || goalInvalid || budgetInvalid) {
    const parts: string[] = [];
    if (skippedRecordsCount > 0) {
      parts.push(
        `${skippedRecordsCount} invalid transaction ${
          skippedRecordsCount === 1 ? 'record was' : 'records were'
        } skipped`
      );
    }
    if (goalInvalid) parts.push('the saved savings goal could not be read');
    if (budgetInvalid) parts.push('the saved monthly budget could not be read');
    corruptionWarning = `Some stored MoneyWise data was invalid (${parts.join(', ')}). Valid records were loaded safely.`;
  }

  return {
    data: {
      version: STORAGE_SCHEMA_VERSION,
      transactions: validTransactions,
      savingsGoal,
      monthlyBudget,
      theme,
      isDemoData,
    },
    corruptionWarning,
    storageUnavailable: false,
    skippedRecordsCount,
  };
}

/**
 * Persists MoneyWise data to localStorage with explicit error handling
 * (including quota errors and private-mode restrictions).
 */
export function saveAppData(
  data: MoneyWiseStoredData,
  adapter?: StorageAdapter | null
): StorageSaveResult {
  const storage = adapter !== undefined ? adapter : getBrowserStorage();
  if (!storage) {
    return {
      ok: false,
      error:
        'Browser storage is unavailable. Your change is visible for this session, but it could not be saved locally.',
    };
  }

  try {
    const serialized = JSON.stringify({
      ...data,
      version: STORAGE_SCHEMA_VERSION,
    });
    storage.setItem(STORAGE_KEY, serialized);
    return { ok: true, error: null };
  } catch (err) {
    const isQuotaError =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      error: isQuotaError
        ? 'Browser storage quota is full. Your latest change was not saved locally.'
        : 'Unable to save data to browser storage. Your latest change has not been persisted.',
    };
  }
}

/**
 * Removes ONLY MoneyWise's own localStorage key, never unrelated browser data.
 */
export function clearMoneyWiseStorage(adapter?: StorageAdapter | null): StorageSaveResult {
  const storage = adapter !== undefined ? adapter : getBrowserStorage();
  if (!storage) {
    return {
      ok: false,
      error: 'Browser storage is unavailable.',
    };
  }

  try {
    storage.removeItem(STORAGE_KEY);
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Could not clear MoneyWise data from browser storage.',
    };
  }
}
