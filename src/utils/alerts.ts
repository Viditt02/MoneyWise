/**
 * Transparent, rule-based Dynamic Smart Alert Engine (F6).
 * Computes all insights purely from stored fictional data with no external APIs.
 * Every alert exposes its exact formula and step-by-step arithmetic.
 */

import type {
  MonthlyBudget,
  SavingsGoal,
  SmartAlert,
  Transaction,
} from '../types/moneywise';
import {
  calculateBudgetMetrics,
  calculateCategoryBreakdown,
  calculateGoalMetrics,
  calculateNoSpendStreak,
  calculateSevenDayExpenseComparison,
  calculateSummary,
} from './calculations';
import { formatINR, formatPercent } from './currency';
import { formatDisplayDate } from './date';

export function generateSmartAlerts(
  transactions: readonly Transaction[],
  savingsGoal: SavingsGoal | null,
  monthlyBudget: MonthlyBudget | null,
  todayStr: string
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const summary = calculateSummary(transactions);
  const breakdown = calculateCategoryBreakdown(transactions);
  const goalMetrics = calculateGoalMetrics(savingsGoal, summary.currentBalancePaise, todayStr);
  const budgetMetrics = calculateBudgetMetrics(monthlyBudget, transactions, todayStr);
  const weekComparison = calculateSevenDayExpenseComparison(transactions, todayStr);
  const streakMetrics = calculateNoSpendStreak(transactions, todayStr);

  // ---------------------------------------------------------------------------
  // MANDATORY ALERT 1: Daily savings requirement (F6)
  // ---------------------------------------------------------------------------
  if (!goalMetrics) {
    alerts.push({
      id: 'mandatory-daily-savings',
      mandatory: true,
      categoryLabel: 'Savings Goal Estimate',
      title: 'No savings goal set yet',
      message:
        'Create a fictional savings goal with a target amount and date to calculate how much you would need to save each day.',
      severity: 'info',
      formula: 'Required Daily Savings = Remaining Savings ÷ Days Remaining',
      calculationSteps: [
        'No active savings goal is currently stored.',
        `Current balance available for savings: ${formatINR(Math.max(summary.currentBalancePaise, 0))}.`,
      ],
    });
  } else if (goalMetrics.status === 'achieved') {
    const surplusNote =
      goalMetrics.surplusPaise > 0
        ? ` You have ${formatINR(goalMetrics.surplusPaise)} above your target.`
        : '';
    alerts.push({
      id: 'mandatory-daily-savings',
      mandatory: true,
      categoryLabel: 'Savings Goal Estimate',
      title: `Goal achieved: ${goalMetrics.goal.name}`,
      message: `Your recorded balance covers the full ${formatINR(goalMetrics.goal.targetAmountPaise)} target for "${goalMetrics.goal.name}".${surplusNote} No additional daily savings are required.`,
      severity: 'positive',
      formula: 'Remaining Savings = max(Target Amount − Available Savings, 0)',
      calculationSteps: [
        `Target amount: ${formatINR(goalMetrics.goal.targetAmountPaise)}`,
        `Available savings (max(Current Balance, ₹0)): ${formatINR(goalMetrics.availableSavingsPaise)}`,
        `Remaining savings: ₹0 (${formatPercent(goalMetrics.rawProgressPercent)} of goal reached)`,
      ],
    });
  } else if (goalMetrics.status === 'due_today') {
    alerts.push({
      id: 'mandatory-daily-savings',
      mandatory: true,
      categoryLabel: 'Savings Goal Estimate',
      title: 'Target date is today',
      message: `Mathematical estimate for "${goalMetrics.goal.name}": You still need ${formatINR(goalMetrics.remainingPaise)} today to reach your ${formatINR(goalMetrics.goal.targetAmountPaise)} fictional goal.`,
      severity: 'warning',
      formula: 'Remaining Today = max(Target Amount − Available Savings, 0)',
      calculationSteps: [
        `Target date: ${formatDisplayDate(goalMetrics.goal.targetDate)} (0 days remaining)`,
        `Target amount: ${formatINR(goalMetrics.goal.targetAmountPaise)}`,
        `Available savings: ${formatINR(goalMetrics.availableSavingsPaise)}`,
        `Amount still needed today: ${formatINR(goalMetrics.remainingPaise)}`,
      ],
    });
  } else if (goalMetrics.status === 'expired') {
    const daysOverdue = Math.abs(goalMetrics.daysRemaining);
    alerts.push({
      id: 'mandatory-daily-savings',
      mandatory: true,
      categoryLabel: 'Savings Goal Estimate',
      title: 'Savings target date has passed',
      message: `The target date (${formatDisplayDate(goalMetrics.goal.targetDate)}) for "${goalMetrics.goal.name}" passed ${daysOverdue} ${daysOverdue === 1 ? 'day' : 'days'} ago. ${formatINR(goalMetrics.remainingPaise)} remains to reach the fictional goal—update the target date to recalculate a daily estimate.`,
      severity: 'warning',
      formula: 'Days Remaining = Target Date − Today',
      calculationSteps: [
        `Today: ${formatDisplayDate(todayStr)}`,
        `Target date: ${formatDisplayDate(goalMetrics.goal.targetDate)} (${daysOverdue} ${daysOverdue === 1 ? 'day' : 'days'} ago)`,
        `Available savings: ${formatINR(goalMetrics.availableSavingsPaise)} of ${formatINR(goalMetrics.goal.targetAmountPaise)}`,
        `Remaining amount: ${formatINR(goalMetrics.remainingPaise)}`,
      ],
    });
  } else {
    const daily = goalMetrics.requiredDailyPaise ?? 0;
    const dayWord = goalMetrics.daysRemaining === 1 ? 'day' : 'days';
    alerts.push({
      id: 'mandatory-daily-savings',
      mandatory: true,
      categoryLabel: 'Savings Goal Estimate',
      title: `Daily savings needed for ${goalMetrics.goal.name}`,
      message: `Save ${formatINR(daily)} a day to reach your goal in ${goalMetrics.daysRemaining} ${dayWord}. (Mathematical estimate for your fictional goal.)`,
      severity: goalMetrics.daysRemaining <= 7 ? 'warning' : 'info',
      formula: 'Required Daily Savings = ceil(Remaining Savings ÷ Days Remaining)',
      calculationSteps: [
        `Target amount: ${formatINR(goalMetrics.goal.targetAmountPaise)}`,
        `Available savings (max(Current Balance, ₹0)): ${formatINR(goalMetrics.availableSavingsPaise)}`,
        `Remaining savings: ${formatINR(goalMetrics.remainingPaise)}`,
        `Days remaining (${formatDisplayDate(todayStr)} to ${formatDisplayDate(goalMetrics.goal.targetDate)}): ${goalMetrics.daysRemaining} ${dayWord}`,
        `Daily estimate (rounded up to nearest paisa): ${formatINR(goalMetrics.remainingPaise)} ÷ ${goalMetrics.daysRemaining} = ${formatINR(daily)}/day`,
      ],
    });
  }

  // ---------------------------------------------------------------------------
  // MANDATORY ALERT 2: Highest spending category share (F6)
  // ---------------------------------------------------------------------------
  if (breakdown.length === 0) {
    alerts.push({
      id: 'mandatory-spending-share',
      mandatory: true,
      categoryLabel: 'Spending Breakdown',
      title: 'No expenses recorded yet',
      message:
        'Add Money Out transactions to see which spending category takes the largest share of your fictional expenses.',
      severity: 'info',
      formula: 'Category Spending Share = (Category Expenses ÷ Total Expenses) × 100',
      calculationSteps: [
        'Total recorded Money Out transactions: ₹0.',
        'Income transactions (Money In) are excluded from spending shares.',
      ],
    });
  } else {
    const highestAmount = breakdown[0].amountPaise;
    const topCategories = breakdown.filter((item) => item.amountPaise === highestAmount);
    const shareText = formatPercent(breakdown[0].sharePercent);

    if (topCategories.length === 1) {
      const top = topCategories[0];
      const pluralCategories = new Set(['Food & Snacks', 'Books & Stationery', 'School Supplies', 'Other Expenses']);
      const verb = pluralCategories.has(top.category) ? 'are' : 'is';
      alerts.push({
        id: 'mandatory-spending-share',
        mandatory: true,
        categoryLabel: 'Spending Breakdown',
        title: `Highest spending: ${top.category}`,
        message: `${top.category} ${verb} ${shareText} of your spending (${formatINR(top.amountPaise)} out of ${formatINR(summary.totalExpensePaise)}).`,
        severity: top.sharePercent >= 50 ? 'warning' : 'info',
        formula: 'Category Spending Share = (Category Expenses ÷ Total Expenses) × 100',
        calculationSteps: [
          `${top.category} expenses (Money Out only): ${formatINR(top.amountPaise)}`,
          `Total expenses across ${breakdown.length} ${breakdown.length === 1 ? 'category' : 'categories'}: ${formatINR(summary.totalExpensePaise)}`,
          `Share: (${formatINR(top.amountPaise)} ÷ ${formatINR(summary.totalExpensePaise)}) × 100 = ${shareText}`,
        ],
      });
    } else {
      const names = topCategories.map((c) => c.category);
      const formattedNames =
        names.length === 2
          ? `${names[0]} and ${names[1]}`
          : `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
      alerts.push({
        id: 'mandatory-spending-share',
        mandatory: true,
        categoryLabel: 'Spending Breakdown',
        title: 'Tied highest spending categories',
        message: `${formattedNames} are tied as your highest spending categories at ${shareText} each (${formatINR(highestAmount)} each out of ${formatINR(summary.totalExpensePaise)}).`,
        severity: 'info',
        formula: 'Category Spending Share = (Category Expenses ÷ Total Expenses) × 100',
        calculationSteps: [
          `Tied categories (${names.join(', ')}): ${formatINR(highestAmount)} each`,
          `Total recorded expenses (Money Out only): ${formatINR(summary.totalExpensePaise)}`,
          `Share each: (${formatINR(highestAmount)} ÷ ${formatINR(summary.totalExpensePaise)}) × 100 = ${shareText}`,
        ],
      });
    }
  }

  // ---------------------------------------------------------------------------
  // CONDITIONAL INSIGHTS (only displayed when supported by recorded data)
  // ---------------------------------------------------------------------------

  // 1. Expenses exceed recorded income (negative balance)
  if (summary.currentBalancePaise < 0) {
    const deficit = Math.abs(summary.currentBalancePaise);
    alerts.push({
      id: 'conditional-negative-balance',
      mandatory: false,
      categoryLabel: 'Balance Alert',
      title: 'Recorded expenses exceed income',
      message: `Your recorded spending (${formatINR(summary.totalExpensePaise)}) exceeds recorded income (${formatINR(summary.totalIncomePaise)}) by ${formatINR(deficit)}, leaving a current balance of ${formatINR(summary.currentBalancePaise)}.`,
      severity: 'danger',
      formula: 'Current Balance = Total Money Received − Total Money Spent',
      calculationSteps: [
        `Total Money Received: ${formatINR(summary.totalIncomePaise)}`,
        `Total Money Spent: ${formatINR(summary.totalExpensePaise)}`,
        `Current Balance: ${formatINR(summary.totalIncomePaise)} − ${formatINR(summary.totalExpensePaise)} = ${formatINR(summary.currentBalancePaise)}`,
      ],
    });
  }

  // 2. Monthly budget thresholds (80%, 100%, exceeded)
  if (budgetMetrics && budgetMetrics.status !== 'under') {
    if (budgetMetrics.status === 'exceeded') {
      alerts.push({
        id: 'conditional-budget-exceeded',
        mandatory: false,
        categoryLabel: 'Monthly Budget',
        title: `Monthly budget exceeded (${budgetMetrics.monthLabel})`,
        message: `Your fictional spending in ${budgetMetrics.monthLabel} (${formatINR(budgetMetrics.spentThisMonthPaise)}) has exceeded your ${formatINR(budgetMetrics.budget.limitPaise)} monthly budget by ${formatINR(budgetMetrics.excessPaise)} (${formatPercent(budgetMetrics.percentUsed)} used).`,
        severity: 'danger',
        formula: 'Budget Used = (Current Month Expenses ÷ Monthly Budget) × 100',
        calculationSteps: [
          `Expenses in ${budgetMetrics.monthLabel}: ${formatINR(budgetMetrics.spentThisMonthPaise)}`,
          `Monthly budget limit: ${formatINR(budgetMetrics.budget.limitPaise)}`,
          `Amount over budget: ${formatINR(budgetMetrics.excessPaise)} (${formatPercent(budgetMetrics.percentUsed)} used)`,
        ],
      });
    } else if (budgetMetrics.status === 'reached_100') {
      alerts.push({
        id: 'conditional-budget-reached',
        mandatory: false,
        categoryLabel: 'Monthly Budget',
        title: `Monthly budget reached (${budgetMetrics.monthLabel})`,
        message: `You have used 100% of your ${formatINR(budgetMetrics.budget.limitPaise)} fictional monthly budget for ${budgetMetrics.monthLabel}, with ₹0 remaining.`,
        severity: 'warning',
        formula: 'Budget Used = (Current Month Expenses ÷ Monthly Budget) × 100',
        calculationSteps: [
          `Expenses in ${budgetMetrics.monthLabel}: ${formatINR(budgetMetrics.spentThisMonthPaise)}`,
          `Monthly budget limit: ${formatINR(budgetMetrics.budget.limitPaise)}`,
          `Remaining budget: ₹0 (100% used)`,
        ],
      });
    } else {
      alerts.push({
        id: 'conditional-budget-warning',
        mandatory: false,
        categoryLabel: 'Monthly Budget',
        title: `Approaching monthly budget (${formatPercent(budgetMetrics.percentUsed)})`,
        message: `You have used ${formatPercent(budgetMetrics.percentUsed)} of your ${formatINR(budgetMetrics.budget.limitPaise)} budget for ${budgetMetrics.monthLabel}. ${formatINR(budgetMetrics.remainingPaise)} remains.`,
        severity: 'warning',
        formula: 'Budget Used = (Current Month Expenses ÷ Monthly Budget) × 100',
        calculationSteps: [
          `Expenses in ${budgetMetrics.monthLabel}: ${formatINR(budgetMetrics.spentThisMonthPaise)}`,
          `Monthly budget limit: ${formatINR(budgetMetrics.budget.limitPaise)}`,
          `Remaining budget: ${formatINR(budgetMetrics.remainingPaise)} (${formatPercent(budgetMetrics.percentUsed)} used)`,
        ],
      });
    }
  }

  // 3. Savings milestone reached (highest milestone achieved: 25%, 50%, 75%, or 100% — skip 100% duplicate if already covered cleanly, or highlight 25/50/75)
  if (goalMetrics && goalMetrics.rawProgressPercent >= 25 && goalMetrics.status !== 'achieved') {
    const highestMilestone = goalMetrics.milestones
      .filter((m) => m.reached)
      .reduce((max, m) => Math.max(max, m.percent), 0);
    if (highestMilestone >= 25) {
      alerts.push({
        id: 'conditional-milestone',
        mandatory: false,
        categoryLabel: 'Savings Milestone',
        title: `${highestMilestone}% savings milestone reached`,
        message: `You have reached ${formatPercent(goalMetrics.rawProgressPercent)} of your "${goalMetrics.goal.name}" goal (${formatINR(goalMetrics.availableSavingsPaise)} saved toward ${formatINR(goalMetrics.goal.targetAmountPaise)}).`,
        severity: 'positive',
        formula: 'Savings Progress = (Available Savings ÷ Target Amount) × 100',
        calculationSteps: [
          `Available savings: ${formatINR(goalMetrics.availableSavingsPaise)}`,
          `Target amount: ${formatINR(goalMetrics.goal.targetAmountPaise)}`,
          `Progress: ${formatPercent(goalMetrics.rawProgressPercent)} (crossed the ${highestMilestone}% milestone)`,
        ],
      });
    }
  }

  // 4. Last 7 days vs previous 7 days spending comparison (only when previous 7 days had spending)
  if (
    weekComparison.previousSevenDaysPaise > 0 &&
    weekComparison.percentChange !== null &&
    weekComparison.differencePaise !== 0
  ) {
    const isHigher = weekComparison.differencePaise > 0;
    const absDiff = Math.abs(weekComparison.differencePaise);
    const absPct = Math.abs(weekComparison.percentChange);
    alerts.push({
      id: 'conditional-7day-comparison',
      mandatory: false,
      categoryLabel: '7-Day Comparison',
      title: isHigher
        ? 'Spending increased vs previous 7 days'
        : 'Spending decreased vs previous 7 days',
      message: `Your expenses in the last 7 calendar days (${formatINR(weekComparison.currentSevenDaysPaise)}) are ${formatINR(absDiff)} (${formatPercent(absPct)}) ${isHigher ? 'higher' : 'lower'} than the preceding 7-day period (${formatINR(weekComparison.previousSevenDaysPaise)}).`,
      severity: isHigher ? 'warning' : 'positive',
      formula: 'Change (%) = ((Last 7 Days − Previous 7 Days) ÷ Previous 7 Days) × 100',
      calculationSteps: [
        `Last 7 calendar days (${formatDisplayDate(weekComparison.currentRange.start)} – ${formatDisplayDate(weekComparison.currentRange.end)}): ${formatINR(weekComparison.currentSevenDaysPaise)}`,
        `Previous 7 calendar days (${formatDisplayDate(weekComparison.previousRange.start)} – ${formatDisplayDate(weekComparison.previousRange.end)}): ${formatINR(weekComparison.previousSevenDaysPaise)}`,
        `Difference: ${isHigher ? '+' : '-'}${formatINR(absDiff)} (${isHigher ? '+' : '-'}${formatPercent(absPct)})`,
      ],
    });
  }

  // 5. Entertainment is the single largest expense category
  if (breakdown.length > 0) {
    const highestAmount = breakdown[0].amountPaise;
    const topCategories = breakdown.filter((item) => item.amountPaise === highestAmount);
    const entertainmentIsTop = topCategories.some((item) => item.category === 'Entertainment');
    if (entertainmentIsTop) {
      const ent = topCategories.find((item) => item.category === 'Entertainment')!;
      alerts.push({
        id: 'conditional-entertainment-top',
        mandatory: false,
        categoryLabel: 'Discretionary Spending',
        title: 'Entertainment is a top expense category',
        message: `Entertainment represents ${formatPercent(ent.sharePercent)} (${formatINR(ent.amountPaise)}) of your recorded spending. You can test how adjusting discretionary spending affects your goal in the What-If Lab.`,
        severity: 'info',
        formula: 'Entertainment Share = (Entertainment Expenses ÷ Total Expenses) × 100',
        calculationSteps: [
          `Entertainment expenses: ${formatINR(ent.amountPaise)}`,
          `Total recorded expenses: ${formatINR(summary.totalExpensePaise)}`,
          `Share: ${formatPercent(ent.sharePercent)}`,
        ],
      });
    }
  }

  // 6. Savings deadline approaching (1–7 calendar days remaining and incomplete)
  if (
    goalMetrics &&
    goalMetrics.status === 'active' &&
    goalMetrics.daysRemaining >= 1 &&
    goalMetrics.daysRemaining <= 7
  ) {
    alerts.push({
      id: 'conditional-deadline-approaching',
      mandatory: false,
      categoryLabel: 'Goal Deadline',
      title: `Goal deadline in ${goalMetrics.daysRemaining} ${goalMetrics.daysRemaining === 1 ? 'day' : 'days'}`,
      message: `Your target date for "${goalMetrics.goal.name}" (${formatDisplayDate(goalMetrics.goal.targetDate)}) is approaching, with ${formatINR(goalMetrics.remainingPaise)} still remaining.`,
      severity: 'warning',
      formula: 'Days Remaining = Target Date − Today',
      calculationSteps: [
        `Today: ${formatDisplayDate(todayStr)}`,
        `Target date: ${formatDisplayDate(goalMetrics.goal.targetDate)}`,
        `Days remaining: ${goalMetrics.daysRemaining}`,
        `Remaining amount: ${formatINR(goalMetrics.remainingPaise)}`,
      ],
    });
  }

  // 7. Active No-Spend Streak (>= 2 consecutive calendar days without recorded expenses)
  if (streakMetrics.hasActivity && streakMetrics.currentStreakDays >= 2) {
    alerts.push({
      id: 'conditional-no-spend-streak',
      mandatory: false,
      categoryLabel: 'No-Spend Streak',
      title: `${streakMetrics.currentStreakDays}-day no-spend streak active`,
      message: `You have recorded ₹0 in expenses for ${streakMetrics.currentStreakDays} consecutive calendar days (including today), with ${streakMetrics.noSpendDaysLast7} no-spend days in the last 7 calendar days.`,
      severity: 'positive',
      formula: 'Current No-Spend Streak = consecutive calendar days ending today with ₹0 Money Out',
      calculationSteps: [
        `Today: ${formatDisplayDate(todayStr)}`,
        streakMetrics.lastExpenseDate
          ? `Most recent recorded expense: ${formatDisplayDate(streakMetrics.lastExpenseDate)}`
          : `Earliest recorded activity: ${formatDisplayDate(streakMetrics.trackingStartDate ?? todayStr)} (no expenses recorded yet)`,
        `Current consecutive no-spend days: ${streakMetrics.currentStreakDays} (longest streak: ${streakMetrics.longestStreakDays})`,
        `No-spend days in the last 7 calendar days: ${streakMetrics.noSpendDaysLast7} of 7`,
      ],
    });
  }

  return alerts;
}
