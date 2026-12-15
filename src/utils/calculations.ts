/**
 * Core financial calculations for MoneyWise.
 * Every metric is computed directly from stored transactions using integer paise.
 */

import {
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type MonthlyBudget,
  type SavingsGoal,
  type Transaction,
  type TransactionFilters,
  type WhatIfPeriod,
} from '../types/moneywise';
import {
  addCalendarDays,
  calendarDayDiff,
  compareDateStrings,
  formatShortAxisDate,
  getCurrentMonthRange,
  getLastSevenDaysRange,
  getPreviousSevenDaysRange,
} from './date';
import { validateDateRangeFilter } from './validation';

export interface FinancialSummary {
  totalIncomePaise: number;
  totalExpensePaise: number;
  currentBalancePaise: number;
  /** Percentage of recorded income remaining, or null when totalIncomePaise === 0 */
  savingsRatePercent: number | null;
  incomeCount: number;
  expenseCount: number;
}

export interface CategorySpendItem {
  category: ExpenseCategory;
  amountPaise: number;
  /** Exact percentage of total expenses (0–100) */
  sharePercent: number;
  color: string;
  count: number;
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  incomePaise: number;
  expensePaise: number;
  incomeRupees: number;
  expenseRupees: number;
}

export type GoalStatus = 'achieved' | 'due_today' | 'expired' | 'active';

export interface GoalMilestone {
  percent: 25 | 50 | 75 | 100;
  reached: boolean;
}

export interface GoalMetrics {
  goal: SavingsGoal;
  availableSavingsPaise: number;
  remainingPaise: number;
  /** Uncapped progress percentage based on available savings */
  rawProgressPercent: number;
  /** Visual progress bar percentage capped at 100 */
  cappedProgressPercent: number;
  /** Surplus above target amount when savings exceed goal */
  surplusPaise: number;
  daysRemaining: number;
  status: GoalStatus;
  /** Rounded UP to nearest paisa; null when expired, 0 when achieved */
  requiredDailyPaise: number | null;
  isBalanceNegative: boolean;
  milestones: GoalMilestone[];
}

export type BudgetStatus = 'under' | 'warning_80' | 'reached_100' | 'exceeded';

export interface BudgetMetrics {
  budget: MonthlyBudget;
  monthLabel: string;
  spentThisMonthPaise: number;
  remainingPaise: number;
  excessPaise: number;
  percentUsed: number;
  cappedPercentUsed: number;
  status: BudgetStatus;
  transactionCount: number;
}

export interface WhatIfResult {
  category: ExpenseCategory;
  period: WhatIfPeriod;
  periodLabel: string;
  reductionPercent: number;
  originalCategoryPaise: number;
  hypotheticalCategoryPaise: number;
  potentialSavingsPaise: number;
  originalTotalExpensePaise: number;
  hypotheticalTotalExpensePaise: number;
  originalBalancePaise: number;
  hypotheticalBalancePaise: number;
  originalGoalProgressPercent: number | null;
  hypotheticalGoalProgressPercent: number | null;
  originalRemainingGoalPaise: number | null;
  hypotheticalRemainingGoalPaise: number | null;
}

export interface NoSpendStreakMetrics {
  hasActivity: boolean;
  /** Consecutive calendar days ending today with ₹0 Money Out (since earliest recorded activity) */
  currentStreakDays: number;
  /** Longest consecutive calendar-day run with ₹0 Money Out between earliest activity and today */
  longestStreakDays: number;
  /** Number of days with ₹0 Money Out in the last 7 calendar days (today and 6 preceding days) */
  noSpendDaysLast7: number;
  /** Most recent Money Out date, or null if no expenses recorded */
  lastExpenseDate: string | null;
  /** Earliest recorded transaction date used as the tracking window start */
  trackingStartDate: string | null;
}

/**
 * Sorts transactions newest-date first, using creation timestamp (descending)
 * as a deterministic secondary sort for entries sharing the same date.
 */
export function sortTransactions(transactions: readonly Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    const dateCompare = compareDateStrings(b.date, a.date);
    if (dateCompare !== 0) return dateCompare;
    if (b.createdAt !== a.createdAt) {
      return b.createdAt < a.createdAt ? -1 : 1;
    }
    return b.id < a.id ? -1 : b.id > a.id ? 1 : 0;
  });
}

/**
 * Computes Total Money Received, Total Money Spent, Current Balance, and Savings Rate.
 * Negative balances are preserved accurately and never clamped to zero.
 */
export function calculateSummary(transactions: readonly Transaction[]): FinancialSummary {
  let totalIncomePaise = 0;
  let totalExpensePaise = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const tx of transactions) {
    if (tx.type === 'money_in') {
      totalIncomePaise += tx.amountPaise;
      incomeCount += 1;
    } else if (tx.type === 'money_out') {
      totalExpensePaise += tx.amountPaise;
      expenseCount += 1;
    }
  }

  const currentBalancePaise = totalIncomePaise - totalExpensePaise;
  const savingsRatePercent =
    totalIncomePaise === 0 ? null : (currentBalancePaise * 100) / totalIncomePaise;

  return {
    totalIncomePaise,
    totalExpensePaise,
    currentBalancePaise,
    savingsRatePercent,
    incomeCount,
    expenseCount,
  };
}

/**
 * Breaks down Money Out transactions by category. Income transactions are excluded.
 */
export function calculateCategoryBreakdown(
  transactions: readonly Transaction[]
): CategorySpendItem[] {
  const totals = new Map<ExpenseCategory, { amountPaise: number; count: number }>();
  let totalExpensePaise = 0;

  for (const tx of transactions) {
    if (tx.type !== 'money_out') continue;
    const category = tx.category as ExpenseCategory;
    if (!EXPENSE_CATEGORIES.includes(category)) continue;

    const current = totals.get(category) ?? { amountPaise: 0, count: 0 };
    current.amountPaise += tx.amountPaise;
    current.count += 1;
    totals.set(category, current);
    totalExpensePaise += tx.amountPaise;
  }

  if (totalExpensePaise === 0) return [];

  const items: CategorySpendItem[] = [];
  for (const [category, entry] of totals.entries()) {
    items.push({
      category,
      amountPaise: entry.amountPaise,
      sharePercent: (entry.amountPaise * 100) / totalExpensePaise,
      color: CATEGORY_COLORS[category],
      count: entry.count,
    });
  }

  // Sort by highest amount first, then alphabetically for deterministic display
  return items.sort((a, b) => {
    if (b.amountPaise !== a.amountPaise) return b.amountPaise - a.amountPaise;
    return a.category.localeCompare(b.category);
  });
}

/**
 * Builds the last 7 calendar days series (today and 6 preceding days)
 * for the Income vs Expenses bar chart.
 */
export function calculateLastSevenDaysSeries(
  transactions: readonly Transaction[],
  todayStr: string
): DailySeriesPoint[] {
  const { dates } = getLastSevenDaysRange(todayStr);
  const byDate = new Map<string, { incomePaise: number; expensePaise: number }>();

  for (const date of dates) {
    byDate.set(date, { incomePaise: 0, expensePaise: 0 });
  }

  for (const tx of transactions) {
    const bucket = byDate.get(tx.date);
    if (!bucket) continue;
    if (tx.type === 'money_in') {
      bucket.incomePaise += tx.amountPaise;
    } else {
      bucket.expensePaise += tx.amountPaise;
    }
  }

  return dates.map((date) => {
    const bucket = byDate.get(date)!;
    return {
      date,
      label: formatShortAxisDate(date),
      incomePaise: bucket.incomePaise,
      expensePaise: bucket.expensePaise,
      incomeRupees: bucket.incomePaise / 100,
      expenseRupees: bucket.expensePaise / 100,
    };
  });
}

/**
 * Compares Money Out total in the last 7 calendar days vs the previous 7 calendar days.
 */
export function calculateSevenDayExpenseComparison(
  transactions: readonly Transaction[],
  todayStr: string
): {
  currentSevenDaysPaise: number;
  previousSevenDaysPaise: number;
  differencePaise: number;
  percentChange: number | null;
  currentRange: { start: string; end: string };
  previousRange: { start: string; end: string };
} {
  const currentRange = getLastSevenDaysRange(todayStr);
  const previousRange = getPreviousSevenDaysRange(todayStr);

  let currentSevenDaysPaise = 0;
  let previousSevenDaysPaise = 0;

  for (const tx of transactions) {
    if (tx.type !== 'money_out') continue;
    if (tx.date >= currentRange.start && tx.date <= currentRange.end) {
      currentSevenDaysPaise += tx.amountPaise;
    } else if (tx.date >= previousRange.start && tx.date <= previousRange.end) {
      previousSevenDaysPaise += tx.amountPaise;
    }
  }

  const differencePaise = currentSevenDaysPaise - previousSevenDaysPaise;
  const percentChange =
    previousSevenDaysPaise > 0
      ? (differencePaise * 100) / previousSevenDaysPaise
      : null;

  return {
    currentSevenDaysPaise,
    previousSevenDaysPaise,
    differencePaise,
    percentChange,
    currentRange: { start: currentRange.start, end: currentRange.end },
    previousRange,
  };
}

/**
 * Computes all Savings Goal metrics (F5).
 * Available Savings = max(Current Balance, 0) so money is never double-counted.
 * Required Daily Savings is rounded UP to the nearest paisa.
 */
export function calculateGoalMetrics(
  goal: SavingsGoal | null,
  currentBalancePaise: number,
  todayStr: string
): GoalMetrics | null {
  if (!goal) return null;

  const availableSavingsPaise = Math.max(currentBalancePaise, 0);
  const remainingPaise = Math.max(goal.targetAmountPaise - availableSavingsPaise, 0);
  const surplusPaise = Math.max(availableSavingsPaise - goal.targetAmountPaise, 0);
  const rawProgressPercent =
    goal.targetAmountPaise > 0
      ? (availableSavingsPaise * 100) / goal.targetAmountPaise
      : 0;
  const cappedProgressPercent = Math.min(rawProgressPercent, 100);
  const daysRemaining = calendarDayDiff(todayStr, goal.targetDate);

  let status: GoalStatus;
  let requiredDailyPaise: number | null;

  if (remainingPaise === 0) {
    status = 'achieved';
    requiredDailyPaise = 0;
  } else if (daysRemaining === 0) {
    status = 'due_today';
    requiredDailyPaise = remainingPaise;
  } else if (daysRemaining < 0) {
    status = 'expired';
    requiredDailyPaise = null;
  } else {
    status = 'active';
    requiredDailyPaise = Math.ceil(remainingPaise / daysRemaining);
  }

  const milestones: GoalMilestone[] = ([25, 50, 75, 100] as const).map((percent) => ({
    percent,
    reached: rawProgressPercent >= percent,
  }));

  return {
    goal,
    availableSavingsPaise,
    remainingPaise,
    rawProgressPercent,
    cappedProgressPercent,
    surplusPaise,
    daysRemaining,
    status,
    requiredDailyPaise,
    isBalanceNegative: currentBalancePaise < 0,
    milestones,
  };
}

/**
 * Computes Monthly Budget metrics using Money Out transactions recorded in the
 * current calendar month only.
 */
export function calculateBudgetMetrics(
  budget: MonthlyBudget | null,
  transactions: readonly Transaction[],
  todayStr: string
): BudgetMetrics | null {
  if (!budget) return null;

  const { start, end, monthLabel } = getCurrentMonthRange(todayStr);
  let spentThisMonthPaise = 0;
  let transactionCount = 0;

  for (const tx of transactions) {
    if (tx.type !== 'money_out') continue;
    if (tx.date >= start && tx.date <= end) {
      spentThisMonthPaise += tx.amountPaise;
      transactionCount += 1;
    }
  }

  const remainingPaise = Math.max(budget.limitPaise - spentThisMonthPaise, 0);
  const excessPaise = Math.max(spentThisMonthPaise - budget.limitPaise, 0);
  const percentUsed =
    budget.limitPaise > 0 ? (spentThisMonthPaise * 100) / budget.limitPaise : 0;
  const cappedPercentUsed = Math.min(percentUsed, 100);

  let status: BudgetStatus = 'under';
  if (spentThisMonthPaise > budget.limitPaise) {
    status = 'exceeded';
  } else if (spentThisMonthPaise === budget.limitPaise) {
    status = 'reached_100';
  } else if (percentUsed >= 80) {
    status = 'warning_80';
  }

  return {
    budget,
    monthLabel,
    spentThisMonthPaise,
    remainingPaise,
    excessPaise,
    percentUsed,
    cappedPercentUsed,
    status,
    transactionCount,
  };
}

/**
 * Filters transactions non-destructively (F4). All active filters apply together.
 */
export function filterTransactions(
  transactions: readonly Transaction[],
  filters: TransactionFilters,
  todayStr: string
): {
  results: Transaction[];
  dateRangeError: string | null;
} {
  let effectiveStart = '';
  let effectiveEnd = '';
  let dateRangeError: string | null = null;

  if (filters.datePreset === 'today') {
    effectiveStart = todayStr;
    effectiveEnd = todayStr;
  } else if (filters.datePreset === 'last_7_days') {
    const range = getLastSevenDaysRange(todayStr);
    effectiveStart = range.start;
    effectiveEnd = range.end;
  } else if (filters.datePreset === 'this_month') {
    const range = getCurrentMonthRange(todayStr);
    effectiveStart = range.start;
    effectiveEnd = range.end;
  } else if (filters.datePreset === 'custom') {
    const validation = validateDateRangeFilter(filters.startDate, filters.endDate);
    if (!validation.valid) {
      dateRangeError = validation.error;
    } else {
      effectiveStart = filters.startDate.trim();
      effectiveEnd = filters.endDate.trim();
    }
  }

  if (dateRangeError) {
    return { results: [], dateRangeError };
  }

  const normalizedQuery = filters.searchQuery.trim().toLowerCase();

  const filtered = transactions.filter((tx) => {
    if (filters.type !== 'all' && tx.type !== filters.type) {
      return false;
    }
    if (filters.category !== 'all' && tx.category !== filters.category) {
      return false;
    }
    if (effectiveStart && tx.date < effectiveStart) {
      return false;
    }
    if (effectiveEnd && tx.date > effectiveEnd) {
      return false;
    }
    if (normalizedQuery) {
      const inCategory = tx.category.toLowerCase().includes(normalizedQuery);
      const inNote = tx.note.toLowerCase().includes(normalizedQuery);
      if (!inCategory && !inNote) {
        return false;
      }
    }
    return true;
  });

  return { results: sortTransactions(filtered), dateRangeError: null };
}

/**
 * Pure What-If Lab calculation. Never modifies stored transactions or goals.
 */
export function calculateWhatIfScenario(
  transactions: readonly Transaction[],
  category: ExpenseCategory,
  reductionPercent: number,
  period: WhatIfPeriod,
  goal: SavingsGoal | null,
  overallBalancePaise: number,
  todayStr: string
): WhatIfResult {
  const clampedPercent = Math.min(100, Math.max(0, Math.round(reductionPercent)));

  let start = '';
  let end = '';
  let periodLabel = 'All recorded transactions';

  if (period === 'this_month') {
    const range = getCurrentMonthRange(todayStr);
    start = range.start;
    end = range.end;
    periodLabel = `Current month (${range.monthLabel})`;
  } else if (period === 'last_7_days') {
    const range = getLastSevenDaysRange(todayStr);
    start = range.start;
    end = range.end;
    periodLabel = 'Last 7 calendar days';
  }

  let originalCategoryPaise = 0;
  let originalTotalExpensePaise = 0;

  for (const tx of transactions) {
    if (tx.type !== 'money_out') continue;
    if (start && tx.date < start) continue;
    if (end && tx.date > end) continue;
    originalTotalExpensePaise += tx.amountPaise;
    if (tx.category === category) {
      originalCategoryPaise += tx.amountPaise;
    }
  }

  const potentialSavingsPaise = Math.round((originalCategoryPaise * clampedPercent) / 100);
  const hypotheticalCategoryPaise = originalCategoryPaise - potentialSavingsPaise;
  const hypotheticalTotalExpensePaise = originalTotalExpensePaise - potentialSavingsPaise;
  const hypotheticalBalancePaise = overallBalancePaise + potentialSavingsPaise;

  let originalGoalProgressPercent: number | null = null;
  let hypotheticalGoalProgressPercent: number | null = null;
  let originalRemainingGoalPaise: number | null = null;
  let hypotheticalRemainingGoalPaise: number | null = null;

  if (goal && goal.targetAmountPaise > 0) {
    const origAvail = Math.max(overallBalancePaise, 0);
    const hypoAvail = Math.max(hypotheticalBalancePaise, 0);
    originalGoalProgressPercent = (origAvail * 100) / goal.targetAmountPaise;
    hypotheticalGoalProgressPercent = (hypoAvail * 100) / goal.targetAmountPaise;
    originalRemainingGoalPaise = Math.max(goal.targetAmountPaise - origAvail, 0);
    hypotheticalRemainingGoalPaise = Math.max(goal.targetAmountPaise - hypoAvail, 0);
  }

  return {
    category,
    period,
    periodLabel,
    reductionPercent: clampedPercent,
    originalCategoryPaise,
    hypotheticalCategoryPaise,
    potentialSavingsPaise,
    originalTotalExpensePaise,
    hypotheticalTotalExpensePaise,
    originalBalancePaise: overallBalancePaise,
    hypotheticalBalancePaise,
    originalGoalProgressPercent,
    hypotheticalGoalProgressPercent,
    originalRemainingGoalPaise,
    hypotheticalRemainingGoalPaise,
  };
}

/**
 * Computes No-Spend Streak metrics strictly from stored transaction dates.
 * Only counts calendar days between the earliest recorded activity and today
 * so streaks are never invented for an empty tracker.
 */
export function calculateNoSpendStreak(
  transactions: readonly Transaction[],
  todayStr: string
): NoSpendStreakMetrics {
  const validTxs = transactions.filter((tx) => tx.date <= todayStr);
  if (validTxs.length === 0) {
    return {
      hasActivity: false,
      currentStreakDays: 0,
      longestStreakDays: 0,
      noSpendDaysLast7: 0,
      lastExpenseDate: null,
      trackingStartDate: null,
    };
  }

  let earliestDate = validTxs[0].date;
  let lastExpenseDate: string | null = null;
  const expenseDates = new Set<string>();

  for (const tx of validTxs) {
    if (tx.date < earliestDate) earliestDate = tx.date;
    if (tx.type === 'money_out') {
      expenseDates.add(tx.date);
      if (lastExpenseDate === null || tx.date > lastExpenseDate) {
        lastExpenseDate = tx.date;
      }
    }
  }

  // Current streak: consecutive days ending on todayStr with zero expenses
  let currentStreakDays = 0;
  let cursor = todayStr;
  while (cursor >= earliestDate) {
    if (expenseDates.has(cursor)) break;
    currentStreakDays += 1;
    cursor = addCalendarDays(cursor, -1);
  }

  // Longest streak across the recorded tracking window (capped at 3660 days for safety)
  const totalWindowDays = Math.min(calendarDayDiff(earliestDate, todayStr) + 1, 3660);
  const scanStart = addCalendarDays(todayStr, -(totalWindowDays - 1));
  let longestStreakDays = 0;
  let running = 0;
  for (let i = 0; i < totalWindowDays; i += 1) {
    const day = addCalendarDays(scanStart, i);
    if (expenseDates.has(day)) {
      running = 0;
    } else {
      running += 1;
      if (running > longestStreakDays) longestStreakDays = running;
    }
  }

  // Last 7 calendar days no-spend count (only counting days within [today - 6, today])
  const { dates: last7Dates } = getLastSevenDaysRange(todayStr);
  const noSpendDaysLast7 = last7Dates.filter((d) => !expenseDates.has(d)).length;

  return {
    hasActivity: true,
    currentStreakDays,
    longestStreakDays,
    noSpendDaysLast7,
    lastExpenseDate,
    trackingStartDate: earliestDate,
  };
}

