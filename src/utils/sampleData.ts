/**
 * Fictional demonstration dataset generator for MoneyWise.
 * Dates are generated relative to the current local calendar date so the
 * 7-day bar chart, monthly budget, and goal deadline always stay relevant.
 * Contains zero real personal information.
 */

import {
  STORAGE_SCHEMA_VERSION,
  type MoneyWiseStoredData,
  type ThemePreference,
  type Transaction,
} from '../types/moneywise';
import { addCalendarDays } from './date';

export function createSampleDataset(
  todayStr: string,
  theme: ThemePreference = 'light'
): MoneyWiseStoredData {
  const nowIso = new Date().toISOString();

  // Deterministic fictional entries spanning both the last 7 days and the
  // preceding 7 days so weekly comparisons, charts, and alerts all illuminate.
  const entries: Array<{
    id: string;
    dayOffset: number;
    type: Transaction['type'];
    category: Transaction['category'];
    amountPaise: number;
    note: string;
    orderMinute: number;
  }> = [
    {
      id: 'demo-tx-01',
      dayOffset: -10,
      type: 'money_in',
      category: 'Pocket Money',
      amountPaise: 150_000, // ₹1,500
      note: 'Monthly pocket money allowance (fictional)',
      orderMinute: 1,
    },
    {
      id: 'demo-tx-02',
      dayOffset: -9,
      type: 'money_out',
      category: 'Food & Snacks',
      amountPaise: 12_000, // ₹120
      note: 'School canteen lunch and fruit juice',
      orderMinute: 2,
    },
    {
      id: 'demo-tx-03',
      dayOffset: -8,
      type: 'money_out',
      category: 'Travel',
      amountPaise: 8_000, // ₹80
      note: 'Bus fare for weekend science museum visit',
      orderMinute: 3,
    },
    {
      id: 'demo-tx-04',
      dayOffset: -5,
      type: 'money_in',
      category: 'Gifts',
      amountPaise: 50_000, // ₹500
      note: 'Festival gift from relatives (fictional)',
      orderMinute: 4,
    },
    {
      id: 'demo-tx-05',
      dayOffset: -4,
      type: 'money_out',
      category: 'Books & Stationery',
      amountPaise: 24_000, // ₹240
      note: 'Mathematics workbook and graph sheets',
      orderMinute: 5,
    },
    {
      id: 'demo-tx-06',
      dayOffset: -3,
      type: 'money_out',
      category: 'Food & Snacks',
      amountPaise: 18_500, // ₹185
      note: 'Evening snacks after coaching class',
      orderMinute: 6,
    },
    {
      id: 'demo-tx-07',
      dayOffset: -2,
      type: 'money_out',
      category: 'Travel',
      amountPaise: 11_000, // ₹110
      note: 'Metro card recharge for school commute',
      orderMinute: 7,
    },
    {
      id: 'demo-tx-08',
      dayOffset: -1,
      type: 'money_out',
      category: 'Entertainment',
      amountPaise: 16_000, // ₹160
      note: 'Weekend matinee movie ticket',
      orderMinute: 8,
    },
    {
      id: 'demo-tx-09',
      dayOffset: 0,
      type: 'money_out',
      category: 'Food & Snacks',
      amountPaise: 9_500, // ₹95
      note: 'Sandwich and lemonade with classmates',
      orderMinute: 9,
    },
    {
      id: 'demo-tx-10',
      dayOffset: 0,
      type: 'money_in',
      category: 'Rewards',
      amountPaise: 20_000, // ₹200
      note: 'Inter-school quiz prize voucher (fictional)',
      orderMinute: 10,
    },
  ];

  const transactions: Transaction[] = entries.map((entry) => {
    const date = addCalendarDays(todayStr, entry.dayOffset);
    const createdAt = `${date}T10:${String(entry.orderMinute).padStart(2, '0')}:00.000Z`;
    return {
      id: entry.id,
      date,
      type: entry.type,
      category: entry.category,
      amountPaise: entry.amountPaise,
      note: entry.note,
      createdAt,
      updatedAt: createdAt,
    };
  });

  // Total Income: ₹2,200 | Total Expenses: ₹990 | Current Balance: ₹1,210
  // Target: ₹2,500 in 20 days -> Remaining: ₹1,290 -> Required Daily: ₹64.50/day
  return {
    version: STORAGE_SCHEMA_VERSION,
    transactions,
    savingsGoal: {
      name: 'Study Headphones',
      targetAmountPaise: 250_000, // ₹2,500
      targetDate: addCalendarDays(todayStr, 20),
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    monthlyBudget: {
      limitPaise: 120_000, // ₹1,200
      updatedAt: nowIso,
    },
    theme,
    isDemoData: true,
  };
}
