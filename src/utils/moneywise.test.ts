import test from 'node:test';
import assert from 'node:assert/strict';

import {
  STORAGE_KEY,
  STORAGE_SCHEMA_VERSION,
  type MoneyWiseStoredData,
  type SavingsGoal,
  type Transaction,
} from '../types/moneywise';
import {
  addCalendarDays,
  calendarDayDiff,
  getCurrentMonthRange,
  getLastSevenDaysRange,
  isValidCalendarDate,
} from './date';
import { formatINR, parseRupeesToPaise } from './currency';
import {
  validateDateRangeFilter,
  validateGoalDraft,
  validateTransactionDraft,
} from './validation';
import {
  calculateBudgetMetrics,
  calculateCategoryBreakdown,
  calculateGoalMetrics,
  calculateLastSevenDaysSeries,
  calculateNoSpendStreak,
  calculateSummary,
  calculateWhatIfScenario,
  filterTransactions,
  sortTransactions,
} from './calculations';
import { generateSmartAlerts } from './alerts';
import { calculateSavingsBadges, generateMoneyCoachPlan } from './coach';
import {
  clearMoneyWiseStorage,
  loadAppData,
  saveAppData,
  type StorageAdapter,
} from './storage';

function makeTx(partial: Partial<Transaction> & Pick<Transaction, 'id' | 'date' | 'type' | 'category' | 'amountPaise'>): Transaction {
  return {
    note: '',
    createdAt: `${partial.date}T10:00:00.000Z`,
    updatedAt: `${partial.date}T10:00:00.000Z`,
    ...partial,
  };
}

function createMemoryStorage(initial: Record<string, string> = {}): StorageAdapter & {
  store: Map<string, string>;
} {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    store,
    getItem: (k) => (store.has(k) ? store.get(k)! : null),
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
  };
}

// -----------------------------------------------------------------------------
// 1. MANDATORY KNOWN-ANSWER TEST CASE (Section 20 of Specification)
// -----------------------------------------------------------------------------
test('Known-answer test case: initial state, edit Food & Snacks, delete Entertainment', () => {
  const TEST_DATE = '2026-12-15';
  const TARGET_DATE = addCalendarDays(TEST_DATE, 20); // 2027-01-04 (crosses year boundary too!)
  assert.equal(calendarDayDiff(TEST_DATE, TARGET_DATE), 20);

  const goal: SavingsGoal = {
    name: 'Headphones',
    targetAmountPaise: 200_000, // ₹2,000
    targetDate: TARGET_DATE,
    createdAt: '2026-12-15T09:00:00.000Z',
    updatedAt: '2026-12-15T09:00:00.000Z',
  };

  let txs: Transaction[] = [
    makeTx({ id: 'in-1', date: TEST_DATE, type: 'money_in', category: 'Pocket Money', amountPaise: 150_000 }),
    makeTx({ id: 'in-2', date: TEST_DATE, type: 'money_in', category: 'Gifts', amountPaise: 40_000 }),
    makeTx({ id: 'out-food', date: TEST_DATE, type: 'money_out', category: 'Food & Snacks', amountPaise: 45_000 }),
    makeTx({ id: 'out-travel', date: TEST_DATE, type: 'money_out', category: 'Travel', amountPaise: 25_000 }),
    makeTx({ id: 'out-books', date: TEST_DATE, type: 'money_out', category: 'Books & Stationery', amountPaise: 20_000 }),
    makeTx({ id: 'out-ent', date: TEST_DATE, type: 'money_out', category: 'Entertainment', amountPaise: 10_000 }),
  ];

  // Step A: Initial expected results
  const summary1 = calculateSummary(txs);
  assert.equal(summary1.totalIncomePaise, 190_000); // ₹1,900
  assert.equal(summary1.totalExpensePaise, 100_000); // ₹1,000
  assert.equal(summary1.currentBalancePaise, 90_000); // ₹900

  const goal1 = calculateGoalMetrics(goal, summary1.currentBalancePaise, TEST_DATE)!;
  assert.equal(goal1.rawProgressPercent, 45);
  assert.equal(goal1.remainingPaise, 110_000); // ₹1,100
  assert.equal(goal1.requiredDailyPaise, 5_500); // ₹55

  const breakdown1 = calculateCategoryBreakdown(txs);
  const shareByCat = Object.fromEntries(breakdown1.map((b) => [b.category, b.sharePercent]));
  assert.equal(shareByCat['Food & Snacks'], 45);
  assert.equal(shareByCat['Travel'], 25);
  assert.equal(shareByCat['Books & Stationery'], 20);
  assert.equal(shareByCat['Entertainment'], 10);

  const alerts1 = generateSmartAlerts(txs, goal, null, TEST_DATE);
  const alertDaily1 = alerts1.find((a) => a.id === 'mandatory-daily-savings')!;
  const alertShare1 = alerts1.find((a) => a.id === 'mandatory-spending-share')!;
  assert.match(alertDaily1.message, /Save ₹55 a day to reach your goal in 20 days/);
  assert.match(alertShare1.message, /Food & Snacks are 45% of your spending/);

  // Step B: Edit Food & Snacks from ₹450 to ₹350
  txs = txs.map((t) => (t.id === 'out-food' ? { ...t, amountPaise: 35_000 } : t));
  const summary2 = calculateSummary(txs);
  assert.equal(summary2.totalExpensePaise, 90_000); // ₹900
  assert.equal(summary2.currentBalancePaise, 100_000); // ₹1,000
  const goal2 = calculateGoalMetrics(goal, summary2.currentBalancePaise, TEST_DATE)!;
  assert.equal(goal2.rawProgressPercent, 50);
  assert.equal(goal2.remainingPaise, 100_000); // ₹1,000
  assert.equal(goal2.requiredDailyPaise, 5_000); // ₹50

  // Step C: Delete ₹100 Entertainment expense
  txs = txs.filter((t) => t.id !== 'out-ent');
  const summary3 = calculateSummary(txs);
  assert.equal(summary3.totalExpensePaise, 80_000); // ₹800
  assert.equal(summary3.currentBalancePaise, 110_000); // ₹1,100
  const goal3 = calculateGoalMetrics(goal, summary3.currentBalancePaise, TEST_DATE)!;
  assert.equal(goal3.rawProgressPercent, 55);
  assert.equal(goal3.remainingPaise, 90_000); // ₹900
  assert.equal(goal3.requiredDailyPaise, 4_500); // ₹45
});

// -----------------------------------------------------------------------------
// 2. Date validation, leap years, 7-day range & month/year boundaries
// -----------------------------------------------------------------------------
test('Date utilities handle leap years, invalid dates, and exact 7-day windows across boundaries', () => {
  assert.equal(isValidCalendarDate('2024-02-29'), true); // leap year
  assert.equal(isValidCalendarDate('2028-02-29'), true); // leap year
  assert.equal(isValidCalendarDate('2025-02-29'), false); // non-leap year
  assert.equal(isValidCalendarDate('2026-04-31'), false); // April has 30 days
  assert.equal(isValidCalendarDate('2026-13-01'), false); // invalid month
  assert.equal(isValidCalendarDate(''), false);
  assert.equal(isValidCalendarDate('not-a-date'), false);

  // Across year boundary: 2027-01-03 -> last 7 days are 2026-12-28 through 2027-01-03 (7 days inclusive)
  const range = getLastSevenDaysRange('2027-01-03');
  assert.equal(range.start, '2026-12-28');
  assert.equal(range.end, '2027-01-03');
  assert.equal(range.dates.length, 7);

  // Month boundary in leap year February
  const febLeap = getCurrentMonthRange('2024-02-15');
  assert.equal(febLeap.start, '2024-02-01');
  assert.equal(febLeap.end, '2024-02-29');
});

// -----------------------------------------------------------------------------
// 3. Currency parsing & integer-paise decimal precision
// -----------------------------------------------------------------------------
test('Currency parser rejects invalid/negative/zero/>2-decimal values and preserves exact paise', () => {
  assert.equal(parseRupeesToPaise('1500').paise, 150_000);
  assert.equal(parseRupeesToPaise('45.50').paise, 4_550);
  assert.equal(parseRupeesToPaise('0.01').paise, 1);
  assert.equal(parseRupeesToPaise(' 120.5 ').paise, 12_050);

  // Rejections
  assert.equal(parseRupeesToPaise('').paise, null);
  assert.equal(parseRupeesToPaise('0').paise, null);
  assert.equal(parseRupeesToPaise('0.00').paise, null);
  assert.equal(parseRupeesToPaise('-50').paise, null);
  assert.equal(parseRupeesToPaise('12.345').paise, null);
  assert.equal(parseRupeesToPaise('1e4').paise, null);
  assert.equal(parseRupeesToPaise('abc').paise, null);

  // Integer arithmetic avoids 0.1 + 0.2 floating-point drift
  const p1 = parseRupeesToPaise('0.10').paise!;
  const p2 = parseRupeesToPaise('0.20').paise!;
  assert.equal(p1 + p2, 30);
  assert.equal(formatINR(p1 + p2), '₹0.30');
  assert.equal(formatINR(-25_000), '-₹250');
  assert.equal(formatINR(125_000_00), '₹1,25,000');
});

// -----------------------------------------------------------------------------
// 4. Transaction & Goal validation edge cases
// -----------------------------------------------------------------------------
test('Validation rejects future dates, mismatched categories, missing fields, and past goal dates', () => {
  const today = '2026-12-15';

  const futureTx = validateTransactionDraft(
    { date: '2026-12-16', type: 'money_out', category: 'Food & Snacks', amount: '50', note: '' },
    today
  );
  assert.equal(futureTx.valid, false);
  assert.ok(futureTx.errors.date);

  const mismatchedCat = validateTransactionDraft(
    { date: '2026-12-15', type: 'money_in', category: 'Food & Snacks', amount: '50', note: '' },
    today
  );
  assert.equal(mismatchedCat.valid, false);
  assert.ok(mismatchedCat.errors.category);

  const missingFields = validateTransactionDraft(
    { date: '', type: 'money_out', category: '', amount: '', note: '' },
    today
  );
  assert.equal(missingFields.valid, false);
  assert.ok(missingFields.errors.date && missingFields.errors.category && missingFields.errors.amount);

  const pastGoal = validateGoalDraft(
    { name: 'Cycle', targetAmount: '3000', targetDate: '2026-12-14' },
    today
  );
  assert.equal(pastGoal.valid, false);
  assert.ok(pastGoal.errors.targetDate);

  const sameDayGoal = validateGoalDraft(
    { name: 'Book Set', targetAmount: '500', targetDate: '2026-12-15' },
    today
  );
  assert.equal(sameDayGoal.valid, true);

  const badDateRange = validateDateRangeFilter('2026-12-20', '2026-12-10');
  assert.equal(badDateRange.valid, false);
});

// -----------------------------------------------------------------------------
// 5. Financial edge cases: empty, zero income, negative balance, goal states, ties
// -----------------------------------------------------------------------------
test('Edge cases: zero income, negative balance, achieved/expired/same-day goals, ceiling daily savings, ties', () => {
  const today = '2026-12-15';

  // Empty app
  const emptySummary = calculateSummary([]);
  assert.equal(emptySummary.totalIncomePaise, 0);
  assert.equal(emptySummary.totalExpensePaise, 0);
  assert.equal(emptySummary.currentBalancePaise, 0);
  assert.equal(emptySummary.savingsRatePercent, null); // displays "Not available"

  // Zero income + expenses => negative balance, savingsRate null
  const onlyExpenses = [
    makeTx({ id: 'e1', date: today, type: 'money_out', category: 'Food & Snacks', amountPaise: 30_000 }),
    makeTx({ id: 'e2', date: today, type: 'money_out', category: 'Travel', amountPaise: 30_000 }),
  ];
  const negSummary = calculateSummary(onlyExpenses);
  assert.equal(negSummary.currentBalancePaise, -60_000);
  assert.equal(negSummary.savingsRatePercent, null);

  // Tie detection in Alert 2
  const tieAlerts = generateSmartAlerts(onlyExpenses, null, null, today);
  const shareAlert = tieAlerts.find((a) => a.id === 'mandatory-spending-share')!;
  assert.match(shareAlert.message, /Food & Snacks and Travel are tied/);
  assert.match(shareAlert.message, /50%/);

  // Negative balance alert present
  assert.ok(tieAlerts.some((a) => a.id === 'conditional-negative-balance'));

  // Rounding UP daily savings to nearest paisa: ₹100 (10000 paise) over 3 days => ceil(10000/3) = 3334 paise = ₹33.34
  const goalActive: SavingsGoal = {
    name: 'Calculator',
    targetAmountPaise: 10_000,
    targetDate: addCalendarDays(today, 3),
    createdAt: today,
    updatedAt: today,
  };
  const metricsRoundUp = calculateGoalMetrics(goalActive, 0, today)!;
  assert.equal(metricsRoundUp.requiredDailyPaise, 3_334);
  assert.equal(formatINR(metricsRoundUp.requiredDailyPaise!), '₹33.34');

  // Negative current balance treats available savings as 0 (not negative)
  const metricsNeg = calculateGoalMetrics(goalActive, -50_000, today)!;
  assert.equal(metricsNeg.availableSavingsPaise, 0);
  assert.equal(metricsNeg.remainingPaise, 10_000);
  assert.equal(metricsNeg.isBalanceNegative, true);

  // Achieved & exceeded goal: progress bar capped at 100%, remaining = 0, surplus accurate
  const metricsAchieved = calculateGoalMetrics(goalActive, 15_000, today)!;
  assert.equal(metricsAchieved.status, 'achieved');
  assert.equal(metricsAchieved.remainingPaise, 0);
  assert.equal(metricsAchieved.cappedProgressPercent, 100);
  assert.equal(metricsAchieved.rawProgressPercent, 150);
  assert.equal(metricsAchieved.surplusPaise, 5_000);
  assert.equal(metricsAchieved.requiredDailyPaise, 0);

  // Same-day deadline incomplete
  const goalToday: SavingsGoal = { ...goalActive, targetDate: today };
  const metricsToday = calculateGoalMetrics(goalToday, 4_000, today)!;
  assert.equal(metricsToday.status, 'due_today');
  assert.equal(metricsToday.remainingPaise, 6_000);
  assert.equal(metricsToday.requiredDailyPaise, 6_000);

  // Expired goal
  const goalExpired: SavingsGoal = { ...goalActive, targetDate: '2026-12-10' };
  const metricsExpired = calculateGoalMetrics(goalExpired, 4_000, today)!;
  assert.equal(metricsExpired.status, 'expired');
  assert.equal(metricsExpired.daysRemaining, -5);
  assert.equal(metricsExpired.requiredDailyPaise, null);
});

// -----------------------------------------------------------------------------
// 6. Sorting same-day entries, combined search & filters, 7-day series, budget
// -----------------------------------------------------------------------------
test('Sorting, combined search & filters, 7-day series, and monthly budget work accurately', () => {
  const today = '2026-12-15';
  const txs: Transaction[] = [
    makeTx({
      id: 't1',
      date: '2026-12-15',
      type: 'money_out',
      category: 'Food & Snacks',
      amountPaise: 10_000,
      note: 'Canteen samosa',
      createdAt: '2026-12-15T08:00:00.000Z',
    }),
    makeTx({
      id: 't2',
      date: '2026-12-15',
      type: 'money_out',
      category: 'Food & Snacks',
      amountPaise: 15_000,
      note: 'Evening Fruit Juice',
      createdAt: '2026-12-15T16:00:00.000Z',
    }),
    makeTx({
      id: 't3',
      date: '2026-11-30', // Previous month!
      type: 'money_out',
      category: 'Books & Stationery',
      amountPaise: 50_000,
      note: 'Physics textbook',
      createdAt: '2026-11-30T10:00:00.000Z',
    }),
  ];

  // Secondary sort on same date uses createdAt descending
  const sorted = sortTransactions(txs);
  assert.deepEqual(
    sorted.map((t) => t.id),
    ['t2', 't1', 't3']
  );

  // Combined case-insensitive search + type + preset filter
  const filtered = filterTransactions(
    txs,
    {
      searchQuery: 'FRUIT',
      type: 'money_out',
      category: 'Food & Snacks',
      datePreset: 'last_7_days',
      startDate: '',
      endDate: '',
    },
    today
  );
  assert.equal(filtered.dateRangeError, null);
  assert.deepEqual(
    filtered.results.map((t) => t.id),
    ['t2']
  );

  // Monthly budget counts current calendar month Money Out ONLY (excludes Nov 30)
  const budget = calculateBudgetMetrics(
    { limitPaise: 20_000, updatedAt: today },
    txs,
    today
  )!;
  assert.equal(budget.spentThisMonthPaise, 25_000); // ₹100 + ₹150 = ₹250
  assert.equal(budget.excessPaise, 5_000); // ₹50 over ₹200 budget
  assert.equal(budget.status, 'exceeded');

  // Last 7 days bar series has exactly 7 entries
  const series = calculateLastSevenDaysSeries(txs, today);
  assert.equal(series.length, 7);
  assert.equal(series[6].date, today);
  assert.equal(series[6].expensePaise, 25_000);
});

// -----------------------------------------------------------------------------
// 7. What-If Lab mathematical accuracy & immutability
// -----------------------------------------------------------------------------
test('What-If Lab computes exact hypothetical reduction without mutating original records', () => {
  const today = '2026-12-15';
  const txs: Transaction[] = [
    makeTx({ id: 'in-1', date: today, type: 'money_in', category: 'Pocket Money', amountPaise: 100_000 }),
    makeTx({ id: 'out-1', date: today, type: 'money_out', category: 'Food & Snacks', amountPaise: 40_000 }),
  ];
  const snapshotBefore = JSON.stringify(txs);

  const result = calculateWhatIfScenario(
    txs,
    'Food & Snacks',
    25,
    'all',
    {
      name: 'Books',
      targetAmountPaise: 100_000,
      targetDate: addCalendarDays(today, 10),
      createdAt: today,
      updatedAt: today,
    },
    60_000,
    today
  );

  // ₹400 reduced by 25% => ₹100 saved, ₹300 remaining spend, balance ₹600 -> ₹700
  assert.equal(result.originalCategoryPaise, 40_000);
  assert.equal(result.potentialSavingsPaise, 10_000);
  assert.equal(result.hypotheticalCategoryPaise, 30_000);
  assert.equal(result.hypotheticalBalancePaise, 70_000);
  assert.equal(result.originalGoalProgressPercent, 60);
  assert.equal(result.hypotheticalGoalProgressPercent, 70);
  assert.equal(JSON.stringify(txs), snapshotBefore);
});

// -----------------------------------------------------------------------------
// 8. Browser storage reliability: corruption, unsupported version, write failure, isolated reset
// -----------------------------------------------------------------------------
test('Storage preserves corrupted data untouched, handles unsupported versions, and isolates reset', () => {
  // Corrupted JSON
  const corruptStore = createMemoryStorage({ [STORAGE_KEY]: '{not valid json', unrelated_key: 'keep-me' });
  const loadedCorrupt = loadAppData(corruptStore);
  assert.ok(loadedCorrupt.corruptionWarning);
  assert.equal(corruptStore.getItem(STORAGE_KEY), '{not valid json'); // NOT overwritten!

  // Unsupported version
  const oldVerStore = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify({ version: 99, transactions: [] }),
  });
  const loadedOldVer = loadAppData(oldVerStore);
  assert.ok(loadedOldVer.corruptionWarning?.includes('99'));

  // Valid round-trip & isolated clear
  const validStore = createMemoryStorage({ other_app_setting: 'must-remain' });
  const storedPayload: MoneyWiseStoredData = {
    version: STORAGE_SCHEMA_VERSION,
    transactions: [
      makeTx({
        id: 'store-tx-1',
        date: '2026-12-15',
        type: 'money_in',
        category: 'Pocket Money',
        amountPaise: 150000,
        note: 'Monthly pocket money',
      }),
      makeTx({
        id: 'store-tx-2',
        date: '2026-12-15',
        type: 'money_out',
        category: 'Food & Snacks',
        amountPaise: 25000,
        note: 'Canteen lunch',
      }),
    ],
    savingsGoal: {
      name: 'Headphones',
      targetAmountPaise: 200000,
      targetDate: '2027-01-04',
      createdAt: '2026-12-15T10:00:00.000Z',
      updatedAt: '2026-12-15T10:00:00.000Z',
    },
    monthlyBudget: {
      limitPaise: 150000,
      updatedAt: '2026-12-15T10:00:00.000Z',
    },
    theme: 'dark',
  };
  const saveRes = saveAppData(storedPayload, validStore);
  assert.equal(saveRes.ok, true);

  const loadedValid = loadAppData(validStore);
  assert.equal(loadedValid.corruptionWarning, null);
  assert.equal(loadedValid.data.version, STORAGE_SCHEMA_VERSION);
  assert.equal(loadedValid.data.transactions.length, storedPayload.transactions.length);
  assert.equal(loadedValid.data.theme, 'dark');

  clearMoneyWiseStorage(validStore);
  assert.equal(validStore.getItem(STORAGE_KEY), null);
  assert.equal(validStore.getItem('other_app_setting'), 'must-remain');

  // Simulated quota error on save
  const failingStorage: StorageAdapter = {
    getItem: () => null,
    setItem: () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    },
    removeItem: () => {},
  };
  const failRes = saveAppData(storedPayload, failingStorage);
  assert.equal(failRes.ok, false);
  assert.match(failRes.error ?? '', /quota/i);
});

// -----------------------------------------------------------------------------
// 9. No-Spend Streak calculation & date-based conditional alert
// -----------------------------------------------------------------------------
test('No-Spend Streak calculates current streak, longest streak, and 7-day count accurately', () => {
  const today = '2026-12-15';

  // Empty app -> zero streak, hasActivity = false
  const emptyStreak = calculateNoSpendStreak([], today);
  assert.equal(emptyStreak.hasActivity, false);
  assert.equal(emptyStreak.currentStreakDays, 0);

  // Activity from Dec 10 to Dec 15; expenses on Dec 10 and Dec 12 only
  // Current streak: Dec 13, Dec 14, Dec 15 = 3 days
  // Longest streak: 3 days (Dec 13–15)
  // Last 7 calendar days (Dec 9–15): expenses on Dec 10 & Dec 12 => 5 no-spend days
  const txs: Transaction[] = [
    makeTx({ id: 'n1', date: '2026-12-10', type: 'money_in', category: 'Pocket Money', amountPaise: 50_000 }),
    makeTx({ id: 'n2', date: '2026-12-10', type: 'money_out', category: 'Food & Snacks', amountPaise: 5_000 }),
    makeTx({ id: 'n3', date: '2026-12-12', type: 'money_out', category: 'Travel', amountPaise: 4_000 }),
  ];

  const streak = calculateNoSpendStreak(txs, today);
  assert.equal(streak.hasActivity, true);
  assert.equal(streak.currentStreakDays, 3);
  assert.equal(streak.longestStreakDays, 3);
  assert.equal(streak.noSpendDaysLast7, 5);
  assert.equal(streak.lastExpenseDate, '2026-12-12');

  // Conditional alert fires when currentStreakDays >= 2
  const alerts = generateSmartAlerts(txs, null, null, today);
  const streakAlert = alerts.find((a) => a.id === 'conditional-no-spend-streak');
  assert.ok(streakAlert);
  assert.match(streakAlert.title, /3-day no-spend streak active/);

  // Adding an expense today resets current streak to 0
  const withTodaySpend = [
    ...txs,
    makeTx({ id: 'n4', date: today, type: 'money_out', category: 'Food & Snacks', amountPaise: 2_000 }),
  ];
  const resetStreak = calculateNoSpendStreak(withTodaySpend, today);
  assert.equal(resetStreak.currentStreakDays, 0);
  assert.equal(resetStreak.longestStreakDays, 2); // Dec 13–14
});

// -----------------------------------------------------------------------------
// 10. MoneyWise Money Coach, Savings Badges & Category Alert Grammar
// -----------------------------------------------------------------------------
test('Money Coach produces practical numbers-based next steps and Savings Badges track earned criteria', () => {
  const today = '2026-12-15';
  const emptyCoach = generateMoneyCoachPlan([], null, null, today);
  assert.equal(emptyCoach.hasData, false);
  assert.equal(emptyCoach.topics.length, 4);

  const txs: Transaction[] = [
    makeTx({ id: 'k1', date: '2026-12-10', type: 'money_in', category: 'Pocket Money', amountPaise: 150000 }),
    makeTx({ id: 'k2', date: '2026-12-11', type: 'money_in', category: 'Gifts', amountPaise: 40000 }),
    makeTx({ id: 'k3', date: '2026-12-11', type: 'money_out', category: 'Food & Snacks', amountPaise: 45000 }),
    makeTx({ id: 'k4', date: '2026-12-12', type: 'money_out', category: 'Travel', amountPaise: 25000 }),
    makeTx({ id: 'k5', date: '2026-12-12', type: 'money_out', category: 'Books & Stationery', amountPaise: 20000 }),
    makeTx({ id: 'k6', date: '2026-12-12', type: 'money_out', category: 'Entertainment', amountPaise: 10000 }),
  ];
  const goal: SavingsGoal = {
    name: 'Headphones',
    targetAmountPaise: 200000,
    targetDate: '2027-01-04',
    createdAt: '2026-12-15T08:00:00.000Z',
    updatedAt: '2026-12-15T08:00:00.000Z',
  };
  const budget = { limitPaise: 120000, updatedAt: '2026-12-15T08:00:00.000Z' };

  // Verify natural plural verb in category share alert
  const alerts = generateSmartAlerts(txs, goal, budget, today);
  const shareAlert = alerts.find((a) => a.id === 'mandatory-spending-share');
  assert.ok(shareAlert?.message.startsWith('Food & Snacks are 45% of your spending'));

  const coach = generateMoneyCoachPlan(txs, goal, budget, today);
  assert.equal(coach.hasData, true);
  assert.ok(coach.actionSteps.length >= 2);
  assert.ok(coach.actionSteps.some((s) => s.title.includes('Food & Snacks')));
  const goalTopic = coach.topics.find((t) => t.id === 'goal');
  assert.ok(goalTopic?.headline.includes('₹55/day'));

  const badges = calculateSavingsBadges(txs, goal, budget, today);
  assert.equal(badges.length, 5);
  assert.equal(badges.find((b) => b.id === 'badge-first-step')?.earned, true);
  assert.equal(badges.find((b) => b.id === 'badge-no-spend-3')?.earned, true); // Dec 13, 14, 15 = 3 days
  assert.equal(badges.find((b) => b.id === 'badge-budget-keeper')?.earned, true); // ₹1,000 <= ₹1,200
  assert.equal(badges.find((b) => b.id === 'badge-halfway')?.earned, false); // 45% < 50%
  assert.equal(badges.find((b) => b.id === 'badge-goal-achiever')?.earned, false);
});


