/**
 * Core domain types and constants for MoneyWise.
 * All monetary amounts are stored as integer paise (1 rupee = 100 paise)
 * to avoid floating-point rounding inaccuracies.
 */

export type TransactionType = 'money_in' | 'money_out';

export const INCOME_CATEGORIES = [
  'Pocket Money',
  'Gifts',
  'Rewards',
  'Other Income',
] as const;

export const EXPENSE_CATEGORIES = [
  'Food & Snacks',
  'Travel',
  'Books & Stationery',
  'Entertainment',
  'Shopping',
  'School Supplies',
  'Other Expenses',
] as const;

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type TransactionCategory = IncomeCategory | ExpenseCategory;

export const ALL_CATEGORIES: readonly TransactionCategory[] = [
  ...INCOME_CATEGORIES,
  ...EXPENSE_CATEGORIES,
];

export interface Transaction {
  id: string;
  /** Local calendar date in YYYY-MM-DD format */
  date: string;
  type: TransactionType;
  category: TransactionCategory;
  /** Positive integer amount in paise (e.g. ₹150.50 -> 15050) */
  amountPaise: number;
  /** Optional trimmed note, max 150 characters */
  note: string;
  /** ISO timestamp when first created (preserved across edits) */
  createdAt: string;
  /** ISO timestamp when last modified */
  updatedAt: string;
}

export interface SavingsGoal {
  name: string;
  /** Positive integer target in paise */
  targetAmountPaise: number;
  /** Local calendar date in YYYY-MM-DD format */
  targetDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyBudget {
  /** Positive integer monthly limit in paise */
  limitPaise: number;
  updatedAt: string;
}

export type ThemePreference = 'light' | 'dark';

export const STORAGE_SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'moneywise_app_data_v1';

export interface MoneyWiseStoredData {
  version: number;
  transactions: Transaction[];
  savingsGoal: SavingsGoal | null;
  monthlyBudget: MonthlyBudget | null;
  theme: ThemePreference;
  isDemoData: boolean;
}

export type DatePreset = 'all' | 'today' | 'last_7_days' | 'this_month' | 'custom';

export interface TransactionFilters {
  searchQuery: string;
  type: 'all' | TransactionType;
  category: 'all' | TransactionCategory;
  datePreset: DatePreset;
  startDate: string;
  endDate: string;
}

export type WhatIfPeriod = 'all' | 'this_month' | 'last_7_days';

export type NavigationSection =
  | 'dashboard'
  | 'transactions'
  | 'goal'
  | 'insights'
  | 'budget'
  | 'help';

export type AlertSeverity = 'info' | 'positive' | 'warning' | 'danger';

export interface SmartAlert {
  id: string;
  /** Mandatory alerts are always shown (F6 requirements); conditional alerts appear only when supported by data */
  mandatory: boolean;
  categoryLabel: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  /** Plain-language formula and exact values used to compute this alert */
  formula: string;
  calculationSteps: string[];
}

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  'Food & Snacks': '#047857',
  Travel: '#0284C7',
  'Books & Stationery': '#7C3AED',
  Entertainment: '#D97706',
  Shopping: '#DB2777',
  'School Supplies': '#0D9488',
  'Other Expenses': '#64748B',
};

export const EDUCATIONAL_DISCLAIMER =
  'MoneyWise is an educational demonstration of financial literacy. Use fictional data only. Calculations and insights are for learning purposes and do not constitute financial advice.';
