/**
 * Transparent, data-driven MoneyWise Money Coach & Savings Badges engine.
 * Generates practical next steps, interactive coaching answers, and earned
 * achievement badges purely from the student's stored fictional records.
 */

import type {
  ExpenseCategory,
  MonthlyBudget,
  SavingsGoal,
  Transaction,
} from '../types/moneywise';
import {
  calculateBudgetMetrics,
  calculateCategoryBreakdown,
  calculateGoalMetrics,
  calculateNoSpendStreak,
  calculateSummary,
} from './calculations';
import { formatINR, formatPercent } from './currency';
import { formatDisplayDate } from './date';

export type CoachTopicId = 'goal' | 'spending' | 'budget' | 'habit';

export interface CoachActionStep {
  id: string;
  priority: 'high' | 'medium' | 'positive';
  title: string;
  detail: string;
  impactLabel: string;
}

export interface CoachTopicAnswer {
  id: CoachTopicId;
  question: string;
  headline: string;
  answer: string;
  keyNumbers: string[];
}

export interface MoneyCoachPlan {
  hasData: boolean;
  summaryLine: string;
  actionSteps: CoachActionStep[];
  topics: CoachTopicAnswer[];
}

export interface SavingsBadge {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  progressText: string;
}

const DISCRETIONARY_CATEGORIES: ReadonlySet<ExpenseCategory> = new Set([
  'Food & Snacks',
  'Entertainment',
  'Shopping',
]);

/**
 * Generates a prioritized, practical coaching plan and interactive Q&A answers
 * directly from the user's recorded transactions, goal, and monthly budget.
 */
export function generateMoneyCoachPlan(
  transactions: readonly Transaction[],
  savingsGoal: SavingsGoal | null,
  monthlyBudget: MonthlyBudget | null,
  todayStr: string
): MoneyCoachPlan {
  const summary = calculateSummary(transactions);
  const breakdown = calculateCategoryBreakdown(transactions);
  const goalMetrics = calculateGoalMetrics(savingsGoal, summary.currentBalancePaise, todayStr);
  const budgetMetrics = calculateBudgetMetrics(monthlyBudget, transactions, todayStr);
  const streakMetrics = calculateNoSpendStreak(transactions, todayStr);

  const hasData = transactions.length > 0 || savingsGoal !== null || monthlyBudget !== null;

  if (!hasData) {
    return {
      hasData: false,
      summaryLine:
        'Add your first pocket money or expense entry to unlock personalized, numbers-based coaching steps.',
      actionSteps: [],
      topics: [
        {
          id: 'goal',
          question: 'How can I reach my goal faster?',
          headline: 'Set a clear savings target first',
          answer:
            'Start by recording your fictional pocket money and creating one savings goal with a target amount and date. MoneyWise will calculate the exact daily saving pace needed.',
          keyNumbers: ['Active goal: None yet', 'Recorded balance: ₹0'],
        },
        {
          id: 'spending',
          question: 'Where can I trim spending?',
          headline: 'No expenses logged yet',
          answer:
            'Once you record a few Money Out transactions, the coach will identify your highest discretionary spending categories and calculate how much trimming them saves.',
          keyNumbers: ['Total Money Out: ₹0'],
        },
        {
          id: 'budget',
          question: 'Am I on track with my monthly budget?',
          headline: 'No monthly limit set',
          answer:
            'Visit Budget Planner to set an optional monthly spending limit. You will see how much room remains for the current month and get early warnings at 80% usage.',
          keyNumbers: ['Monthly budget: Not set'],
        },
        {
          id: 'habit',
          question: 'How can I build a stronger saving habit?',
          headline: 'Try a simple 2-step routine',
          answer:
            'Log every pocket money receipt and small expense on the same day, then aim for 2–3 no-spend days each week to build momentum toward your goal.',
          keyNumbers: ['Current no-spend streak: 0 days'],
        },
      ],
    };
  }

  const actionSteps: CoachActionStep[] = [];

  // Identify top discretionary spending category (or overall top expense)
  const topDiscretionary =
    breakdown.find((item) => DISCRETIONARY_CATEGORIES.has(item.category)) ?? breakdown[0] ?? null;

  // Step 1: Negative balance / Deficit recovery (highest urgency)
  if (summary.currentBalancePaise < 0) {
    const deficit = Math.abs(summary.currentBalancePaise);
    actionSteps.push({
      id: 'coach-fix-deficit',
      priority: 'high',
      title: 'Close your spending deficit first',
      detail: `Your recorded expenses (${formatINR(summary.totalExpensePaise)}) exceed recorded income (${formatINR(summary.totalIncomePaise)}) by ${formatINR(deficit)}. Pause non-essential purchases until your balance returns to ₹0 or above.`,
      impactLabel: `Need ${formatINR(deficit)} to break even`,
    });
  }

  // Step 2: Goal acceleration using top discretionary spend
  if (goalMetrics && goalMetrics.status === 'active' && goalMetrics.requiredDailyPaise !== null) {
    if (topDiscretionary && topDiscretionary.amountPaise >= 2000) {
      const cut25Paise = Math.round(topDiscretionary.amountPaise * 0.25);
      const newRemaining = Math.max(goalMetrics.remainingPaise - cut25Paise, 0);
      const newDaily =
        newRemaining === 0 ? 0 : Math.ceil(newRemaining / goalMetrics.daysRemaining);
      const dailyDrop = Math.max(goalMetrics.requiredDailyPaise - newDaily, 0);
      actionSteps.push({
        id: 'coach-trim-for-goal',
        priority: 'high',
        title: `Trim ${topDiscretionary.category} by 25% to boost "${goalMetrics.goal.name}"`,
        detail: `${topDiscretionary.category} is ${formatPercent(topDiscretionary.sharePercent)} of your spending (${formatINR(topDiscretionary.amountPaise)}). Cutting it by 25% frees ${formatINR(cut25Paise)}, lowering your required daily savings from ${formatINR(goalMetrics.requiredDailyPaise)} to ${formatINR(newDaily)}/day over the next ${goalMetrics.daysRemaining} ${goalMetrics.daysRemaining === 1 ? 'day' : 'days'}.`,
        impactLabel:
          dailyDrop > 0
            ? `Saves ${formatINR(cut25Paise)} · -${formatINR(dailyDrop)}/day`
            : `Frees ${formatINR(cut25Paise)} toward goal`,
      });
    } else {
      actionSteps.push({
        id: 'coach-daily-pace',
        priority: 'medium',
        title: `Set aside ${formatINR(goalMetrics.requiredDailyPaise)} per day for "${goalMetrics.goal.name}"`,
        detail: `You have ${formatINR(goalMetrics.availableSavingsPaise)} toward your ${formatINR(goalMetrics.goal.targetAmountPaise)} target with ${goalMetrics.daysRemaining} ${goalMetrics.daysRemaining === 1 ? 'day' : 'days'} left until ${formatDisplayDate(goalMetrics.goal.targetDate)}.`,
        impactLabel: `${formatINR(goalMetrics.remainingPaise)} remaining`,
      });
    }
  } else if (goalMetrics && goalMetrics.status === 'achieved') {
    actionSteps.push({
      id: 'coach-goal-achieved',
      priority: 'positive',
      title: `Goal "${goalMetrics.goal.name}" is fully covered`,
      detail: `Your current balance (${formatINR(summary.currentBalancePaise)}) meets your ${formatINR(goalMetrics.goal.targetAmountPaise)} target. Consider setting a new savings milestone or keeping an emergency buffer.`,
      impactLabel: '100% funded',
    });
  } else if (!goalMetrics && summary.totalIncomePaise > 0) {
    actionSteps.push({
      id: 'coach-set-goal',
      priority: 'medium',
      title: 'Create a dated savings goal',
      detail: `You currently have ${formatINR(Math.max(summary.currentBalancePaise, 0))} in remaining balance. Adding a target item and date unlocks a daily saving target and progress milestones.`,
      impactLabel: 'Unlock daily saving pace',
    });
  }

  // Step 3: Monthly budget pacing
  if (budgetMetrics) {
    if (budgetMetrics.status === 'exceeded') {
      actionSteps.push({
        id: 'coach-budget-over',
        priority: 'high',
        title: `Hold discretionary spending for the rest of ${budgetMetrics.monthLabel}`,
        detail: `You have spent ${formatINR(budgetMetrics.spentThisMonthPaise)} against your ${formatINR(budgetMetrics.budget.limitPaise)} budget (${formatINR(budgetMetrics.excessPaise)} over). Aim for consecutive no-spend days to prevent further overspending.`,
        impactLabel: `${formatPercent(budgetMetrics.percentUsed)} of budget used`,
      });
    } else if (budgetMetrics.status === 'warning_80' || budgetMetrics.status === 'reached_100') {
      actionSteps.push({
        id: 'coach-budget-tight',
        priority: 'medium',
        title: `Keep ${budgetMetrics.monthLabel} spending under ${formatINR(budgetMetrics.remainingPaise)}`,
        detail: `You have already used ${formatPercent(budgetMetrics.percentUsed)} of your ${formatINR(budgetMetrics.budget.limitPaise)} monthly budget. Plan remaining snacks and outings carefully.`,
        impactLabel: `${formatINR(budgetMetrics.remainingPaise)} left this month`,
      });
    } else {
      actionSteps.push({
        id: 'coach-budget-healthy',
        priority: 'positive',
        title: `Stay within your ${budgetMetrics.monthLabel} budget cushion`,
        detail: `You have used ${formatPercent(budgetMetrics.percentUsed)} of your ${formatINR(budgetMetrics.budget.limitPaise)} budget, leaving ${formatINR(budgetMetrics.remainingPaise)} available for the rest of the month.`,
        impactLabel: `${formatINR(budgetMetrics.remainingPaise)} cushion`,
      });
    }
  } else if (summary.totalExpensePaise > 0) {
    const suggestedLimitPaise = Math.max(Math.ceil(summary.totalExpensePaise / 10000) * 10000, 50000);
    actionSteps.push({
      id: 'coach-add-budget',
      priority: 'medium',
      title: 'Add a monthly spending cap in Budget Planner',
      detail: `Setting a realistic monthly limit (for example around ${formatINR(suggestedLimitPaise)}) helps catch small frequent expenses before they eat into your savings.`,
      impactLabel: 'Early 80% warning alerts',
    });
  }

  // Step 4: No-spend streak habit step
  if (streakMetrics.hasActivity) {
    if (streakMetrics.currentStreakDays >= 2) {
      actionSteps.push({
        id: 'coach-keep-streak',
        priority: 'positive',
        title: `Protect your ${streakMetrics.currentStreakDays}-day no-spend streak`,
        detail: `You have had ${streakMetrics.noSpendDaysLast7} no-spend days out of the last 7 calendar days. Keeping today at ₹0 spending extends your streak to ${streakMetrics.currentStreakDays + 1} days.`,
        impactLabel: `${streakMetrics.currentStreakDays}-day streak`,
      });
    } else if (summary.totalExpensePaise > 0) {
      actionSteps.push({
        id: 'coach-start-streak',
        priority: 'medium',
        title: 'Challenge yourself to 2 no-spend days this week',
        detail: `You recorded ${streakMetrics.noSpendDaysLast7} no-spend days in the last 7 days. Planning two ₹0-expense days (bringing snacks from home or skipping impulse buys) steadily boosts your savings rate.`,
        impactLabel: `${streakMetrics.noSpendDaysLast7}/7 no-spend days`,
      });
    }
  }

  // Build interactive coaching Q&A topics from live data
  const goalTopic: CoachTopicAnswer = (() => {
    if (!goalMetrics) {
      return {
        id: 'goal',
        question: 'How can I reach my goal faster?',
        headline: 'No active savings goal yet',
        answer:
          'Open the Savings Goal tab to set a fictional target amount and target date. Once set, the coach will calculate your exact daily saving target and show how trimming your top expense speeds it up.',
        keyNumbers: [
          `Available savings: ${formatINR(Math.max(summary.currentBalancePaise, 0))}`,
        ],
      };
    }
    if (goalMetrics.status === 'achieved') {
      return {
        id: 'goal',
        question: 'How can I reach my goal faster?',
        headline: `You already reached "${goalMetrics.goal.name}"!`,
        answer: `Your balance (${formatINR(summary.currentBalancePaise)}) covers 100% of your ${formatINR(goalMetrics.goal.targetAmountPaise)} goal${goalMetrics.surplusPaise > 0 ? ` with ${formatINR(goalMetrics.surplusPaise)} to spare` : ''}. You can now set a new goal or save the surplus.`,
        keyNumbers: [
          `Target: ${formatINR(goalMetrics.goal.targetAmountPaise)}`,
          `Available savings: ${formatINR(goalMetrics.availableSavingsPaise)}`,
          `Progress: ${formatPercent(goalMetrics.rawProgressPercent)}`,
        ],
      };
    }
    if (goalMetrics.status === 'expired' || goalMetrics.status === 'due_today') {
      return {
        id: 'goal',
        question: 'How can I reach my goal faster?',
        headline:
          goalMetrics.status === 'due_today'
            ? `Goal "${goalMetrics.goal.name}" is due today`
            : `Update the target date for "${goalMetrics.goal.name}"`,
        answer: `You still need ${formatINR(goalMetrics.remainingPaise)} to reach ${formatINR(goalMetrics.goal.targetAmountPaise)}. Edit your target date in Savings Goal to spread the remaining amount into a realistic daily plan.`,
        keyNumbers: [
          `Remaining needed: ${formatINR(goalMetrics.remainingPaise)}`,
          `Progress: ${formatPercent(goalMetrics.rawProgressPercent)}`,
        ],
      };
    }
    const daily = goalMetrics.requiredDailyPaise ?? 0;
    const cutAdvice = topDiscretionary
      ? ` Trimming ${topDiscretionary.category} by 25% (${formatINR(Math.round(topDiscretionary.amountPaise * 0.25))}) directly shrinks the gap—try testing exact percentages in the What-If Lab below.`
      : ' Recording upcoming pocket money or avoiding small impulse expenses will lower your daily target.';
    return {
      id: 'goal',
      question: 'How can I reach my goal faster?',
      headline: `Save ${formatINR(daily)}/day for the next ${goalMetrics.daysRemaining} ${goalMetrics.daysRemaining === 1 ? 'day' : 'days'}`,
      answer: `You have ${formatINR(goalMetrics.availableSavingsPaise)} saved toward ${formatINR(goalMetrics.goal.targetAmountPaise)} (${formatPercent(goalMetrics.rawProgressPercent)}), leaving ${formatINR(goalMetrics.remainingPaise)} to go by ${formatDisplayDate(goalMetrics.goal.targetDate)}.${cutAdvice}`,
      keyNumbers: [
        `Remaining: ${formatINR(goalMetrics.remainingPaise)}`,
        `Days left: ${goalMetrics.daysRemaining}`,
        `Daily pace: ${formatINR(daily)}/day`,
      ],
    };
  })();

  const spendingTopic: CoachTopicAnswer = (() => {
    if (breakdown.length === 0) {
      return {
        id: 'spending',
        question: 'Where can I trim spending?',
        headline: 'No Money Out expenses recorded yet',
        answer:
          'You have not recorded any expenses yet. As you add fictional purchases, the coach will highlight your largest spending categories and suggest practical savings.',
        keyNumbers: ['Total expenses: ₹0'],
      };
    }
    const top = breakdown[0];
    const second = breakdown[1];
    const cut20 = Math.round(top.amountPaise * 0.2);
    return {
      id: 'spending',
      question: 'Where can I trim spending?',
      headline: `${top.category} leads at ${formatPercent(top.sharePercent)} of spending`,
      answer: `You have spent ${formatINR(top.amountPaise)} on ${top.category} out of ${formatINR(summary.totalExpensePaise)} total${second ? `, followed by ${second.category} at ${formatPercent(second.sharePercent)} (${formatINR(second.amountPaise)})` : ''}. Reducing ${top.category} by just 20% would keep an extra ${formatINR(cut20)} in your balance.`,
      keyNumbers: [
        `Top category: ${top.category} (${formatINR(top.amountPaise)})`,
        `20% trim saves: ${formatINR(cut20)}`,
        `Total spent: ${formatINR(summary.totalExpensePaise)}`,
      ],
    };
  })();

  const budgetTopic: CoachTopicAnswer = (() => {
    if (!budgetMetrics) {
      return {
        id: 'budget',
        question: 'Am I on track with my monthly budget?',
        headline: 'No monthly spending budget set',
        answer:
          'You have not set a monthly budget yet. Open Budget Planner to pick a monthly spending limit for this month—MoneyWise will track your usage automatically and alert you at 80% and 100%.',
        keyNumbers: [`Total recorded expenses: ${formatINR(summary.totalExpensePaise)}`],
      };
    }
    return {
      id: 'budget',
      question: 'Am I on track with my monthly budget?',
      headline:
        budgetMetrics.status === 'exceeded'
          ? `Over budget by ${formatINR(budgetMetrics.excessPaise)} in ${budgetMetrics.monthLabel}`
          : `${formatPercent(budgetMetrics.percentUsed)} of ${budgetMetrics.monthLabel} budget used`,
      answer:
        budgetMetrics.status === 'exceeded'
          ? `Your ${budgetMetrics.monthLabel} spending (${formatINR(budgetMetrics.spentThisMonthPaise)}) has passed your ${formatINR(budgetMetrics.budget.limitPaise)} limit. Pause optional expenses for the rest of the month.`
          : `You have spent ${formatINR(budgetMetrics.spentThisMonthPaise)} of your ${formatINR(budgetMetrics.budget.limitPaise)} limit for ${budgetMetrics.monthLabel}, leaving ${formatINR(budgetMetrics.remainingPaise)} remaining.`,
      keyNumbers: [
        `Spent (${budgetMetrics.monthLabel}): ${formatINR(budgetMetrics.spentThisMonthPaise)}`,
        `Budget limit: ${formatINR(budgetMetrics.budget.limitPaise)}`,
        budgetMetrics.status === 'exceeded'
          ? `Over by: ${formatINR(budgetMetrics.excessPaise)}`
          : `Remaining: ${formatINR(budgetMetrics.remainingPaise)}`,
      ],
    };
  })();

  const habitTopic: CoachTopicAnswer = (() => {
    const rateText =
      summary.savingsRatePercent === null
        ? 'Not available yet'
        : formatPercent(summary.savingsRatePercent);
    const rateGuidance =
      summary.savingsRatePercent === null
        ? 'Record your pocket money (Money In) so MoneyWise can track what percentage of your income you keep.'
        : summary.savingsRatePercent >= 30
          ? `Keeping ${rateText} of your recorded income is a strong student saving habit. Stay consistent by continuing to log small daily expenses.`
          : summary.savingsRatePercent >= 0
            ? `Your savings rate is ${rateText}. Aiming for at least 30%—by spacing out snack or entertainment spending—will help your savings grow noticeably faster.`
            : `Your spending currently exceeds recorded income (${rateText}). Focus on getting back to a positive balance before taking on new purchases.`;

    return {
      id: 'habit',
      question: 'How can I build a stronger saving habit?',
      headline:
        streakMetrics.currentStreakDays > 0
          ? `${streakMetrics.currentStreakDays}-day no-spend streak · Savings rate ${rateText}`
          : `Savings rate: ${rateText}`,
      answer: `${rateGuidance} Over the last 7 calendar days you had ${streakMetrics.noSpendDaysLast7} no-spend ${streakMetrics.noSpendDaysLast7 === 1 ? 'day' : 'days'}.`,
      keyNumbers: [
        `Savings rate: ${rateText}`,
        `Current no-spend streak: ${streakMetrics.currentStreakDays}d`,
        `No-spend days (last 7d): ${streakMetrics.noSpendDaysLast7}/7`,
      ],
    };
  })();

  const summaryLine =
    summary.currentBalancePaise < 0
      ? `Spending is currently ahead of income by ${formatINR(Math.abs(summary.currentBalancePaise))}. Focus on the high-priority steps below first.`
      : goalMetrics?.status === 'achieved'
        ? `Strong work—your balance covers "${goalMetrics.goal.name}" in full. Review your next-step ideas below.`
        : `Based on ${transactions.length} recorded ${transactions.length === 1 ? 'entry' : 'entries'} (${formatINR(summary.currentBalancePaise)} balance), here are practical next steps tailored to your numbers.`;

  return {
    hasData: true,
    summaryLine,
    actionSteps: actionSteps.slice(0, 4),
    topics: [goalTopic, spendingTopic, budgetTopic, habitTopic],
  };
}

/**
 * Calculates data-driven Savings Badges for the student's progress.
 */
export function calculateSavingsBadges(
  transactions: readonly Transaction[],
  savingsGoal: SavingsGoal | null,
  monthlyBudget: MonthlyBudget | null,
  todayStr: string
): SavingsBadge[] {
  const summary = calculateSummary(transactions);
  const goalMetrics = calculateGoalMetrics(savingsGoal, summary.currentBalancePaise, todayStr);
  const budgetMetrics = calculateBudgetMetrics(monthlyBudget, transactions, todayStr);
  const streakMetrics = calculateNoSpendStreak(transactions, todayStr);

  const hasFirstEntry = transactions.length > 0;
  const hasStreak3 = streakMetrics.longestStreakDays >= 3;
  const hasBudgetKeeper = Boolean(
    budgetMetrics &&
      budgetMetrics.spentThisMonthPaise > 0 &&
      budgetMetrics.status !== 'exceeded'
  );
  const hasHalfway = Boolean(goalMetrics && goalMetrics.rawProgressPercent >= 50);
  const hasGoalAchieved = Boolean(goalMetrics && goalMetrics.status === 'achieved');

  return [
    {
      id: 'badge-first-step',
      title: 'Money Tracker',
      description: 'Log your first transaction',
      earned: hasFirstEntry,
      progressText: hasFirstEntry
        ? `${transactions.length} ${transactions.length === 1 ? 'entry' : 'entries'} logged`
        : '0 entries yet',
    },
    {
      id: 'badge-no-spend-3',
      title: 'Streak Builder',
      description: 'Reach a 3-day no-spend streak',
      earned: hasStreak3,
      progressText: hasStreak3
        ? `Best: ${streakMetrics.longestStreakDays} days`
        : `Best: ${streakMetrics.longestStreakDays}/3 days`,
    },
    {
      id: 'badge-budget-keeper',
      title: 'Budget Keeper',
      description: 'Stay within your monthly budget',
      earned: hasBudgetKeeper,
      progressText: !budgetMetrics
        ? 'Set a budget first'
        : budgetMetrics.status === 'exceeded'
          ? 'Over monthly limit'
          : budgetMetrics.spentThisMonthPaise === 0
            ? 'Log monthly expenses'
            : `${formatPercent(budgetMetrics.percentUsed)} used`,
    },
    {
      id: 'badge-halfway',
      title: 'Halfway Saver',
      description: 'Reach 50% of your savings goal',
      earned: hasHalfway,
      progressText: goalMetrics
        ? `${formatPercent(goalMetrics.rawProgressPercent)} reached`
        : 'Set a goal first',
    },
    {
      id: 'badge-goal-achiever',
      title: 'Goal Achiever',
      description: 'Reach 100% of your savings goal',
      earned: hasGoalAchieved,
      progressText: goalMetrics
        ? hasGoalAchieved
          ? 'Target reached!'
          : `${formatINR(goalMetrics.remainingPaise)} to go`
        : 'Set a goal first',
    },
  ];
}
