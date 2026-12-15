import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle2,
  Flame,
  Pencil,
  Target,
  Trash2,
} from 'lucide-react';
import type { SavingsGoal } from '../types/moneywise';
import type { GoalMetrics, NoSpendStreakMetrics } from '../utils/calculations';
import type { SavingsBadge } from '../utils/coach';
import { formatINR, formatPercent, paiseToInputString } from '../utils/currency';
import { addCalendarDays, formatDisplayDate } from '../utils/date';
import { validateGoalDraft, type GoalDraft } from '../utils/validation';
import { SavingsJar } from './SavingsJar';

interface SavingsGoalViewProps {
  goal: SavingsGoal | null;
  goalMetrics: GoalMetrics | null;
  streakMetrics: NoSpendStreakMetrics;
  badges: SavingsBadge[];
  currentBalancePaise: number;
  todayStr: string;
  onSaveGoal: (payload: { name: string; targetAmountPaise: number; targetDate: string }) => void;
  onRequestRemoveGoal: () => void;
}

export function SavingsGoalView({
  goal,
  goalMetrics,
  streakMetrics,
  badges,
  currentBalancePaise,
  todayStr,
  onSaveGoal,
  onRequestRemoveGoal,
}: SavingsGoalViewProps) {
  const [isEditing, setIsEditing] = useState(!goal);
  const [name, setName] = useState(goal?.name ?? '');
  const [targetAmount, setTargetAmount] = useState(
    goal ? paiseToInputString(goal.targetAmountPaise) : ''
  );
  const [targetDate, setTargetDate] = useState(
    goal?.targetDate ?? addCalendarDays(todayStr, 30)
  );
  const [errors, setErrors] = useState<Partial<Record<keyof GoalDraft, string>>>({});

  useEffect(() => {
    if (!goal) {
      setIsEditing(true);
      setName('');
      setTargetAmount('');
      setTargetDate(addCalendarDays(todayStr, 30));
      setErrors({});
    } else {
      setName(goal.name);
      setTargetAmount(paiseToInputString(goal.targetAmountPaise));
      setTargetDate(goal.targetDate);
    }
  }, [goal, todayStr]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const result = validateGoalDraft({ name, targetAmount, targetDate }, todayStr);
    if (!result.valid || !result.sanitized) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSaveGoal(result.sanitized);
    setIsEditing(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Savings Goal
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Set one clear fictional target and see how your balance and daily saving pace align.
          </p>
        </div>
        {goal && !isEditing && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setName(goal.name);
                setTargetAmount(paiseToInputString(goal.targetAmountPaise));
                setTargetDate(goal.targetDate);
                setErrors({});
                setIsEditing(true);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              <span>Edit Goal</span>
            </button>
            <button
              type="button"
              onClick={onRequestRemoveGoal}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-[#DC2626] hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/50 whitespace-nowrap"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Remove Goal</span>
            </button>
          </div>
        )}
      </div>

      {/* Clear accounting note: no double counting */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
        <strong className="font-semibold text-slate-900 dark:text-slate-100">
          How Available Savings work:
        </strong>{' '}
        MoneyWise treats your positive remaining balance (
        <span className="tabular-nums font-medium">
          max({formatINR(currentBalancePaise)}, ₹0) ={' '}
          {formatINR(Math.max(currentBalancePaise, 0))}
        </span>
        ) as your available savings so money is never double-counted across separate accounts.
      </div>

      {/* Active Goal Progress Card */}
      {goalMetrics && (
        <section
          aria-label="Active savings goal progress"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          {/* Edge-case status banners */}
          {goalMetrics.status === 'achieved' && (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A] dark:text-emerald-400" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Congratulations! You reached your "{goalMetrics.goal.name}" goal.
                </p>
                <p className="mt-0.5 text-xs text-emerald-800 dark:text-emerald-300">
                  Your recorded balance of {formatINR(currentBalancePaise)} meets the{' '}
                  {formatINR(goalMetrics.goal.targetAmountPaise)} target
                  {goalMetrics.surplusPaise > 0
                    ? ` with ${formatINR(goalMetrics.surplusPaise)} extra saved above the goal.`
                    : '.'}{' '}
                  No remaining daily savings are required.
                </p>
              </div>
            </div>
          )}

          {goalMetrics.status === 'due_today' && (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706] dark:text-amber-400" aria-hidden="true" />
              <div>
                <p className="font-semibold">Target date is today ({formatDisplayDate(todayStr)})</p>
                <p className="mt-0.5 text-xs">
                  You still need{' '}
                  <strong className="tabular-nums">{formatINR(goalMetrics.remainingPaise)}</strong>{' '}
                  today to reach your {formatINR(goalMetrics.goal.targetAmountPaise)} fictional goal.
                </p>
              </div>
            </div>
          )}

          {goalMetrics.status === 'expired' && (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706] dark:text-amber-400" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Target date has passed ({formatDisplayDate(goalMetrics.goal.targetDate)})
                </p>
                <p className="mt-0.5 text-xs">
                  Your target date passed {Math.abs(goalMetrics.daysRemaining)}{' '}
                  {Math.abs(goalMetrics.daysRemaining) === 1 ? 'day' : 'days'} ago, with{' '}
                  <strong className="tabular-nums">{formatINR(goalMetrics.remainingPaise)}</strong>{' '}
                  still remaining. Edit your goal with a new target date to calculate an updated
                  daily savings estimate.
                </p>
              </div>
            </div>
          )}

          {goalMetrics.isBalanceNegative && (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-950 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626] dark:text-red-400" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Current balance is negative ({formatINR(currentBalancePaise)})
                </p>
                <p className="mt-0.5 text-xs">
                  Available savings toward your goal is shown as ₹0 until recorded income exceeds
                  expenses. Your actual negative balance remains visible on the Dashboard.
                </p>
              </div>
            </div>
          )}

          {/* Goal title, Visual Savings Jar & progress metrics */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
            <div className="md:col-span-4 lg:col-span-3">
              <SavingsJar
                goalName={goalMetrics.goal.name}
                availableSavingsPaise={goalMetrics.availableSavingsPaise}
                targetAmountPaise={goalMetrics.goal.targetAmountPaise}
                cappedProgressPercent={goalMetrics.cappedProgressPercent}
                rawProgressPercent={goalMetrics.rawProgressPercent}
              />
            </div>

            <div className="md:col-span-8 lg:col-span-9">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <Target className="h-5 w-5 shrink-0 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {goalMetrics.goal.name}
                  </h2>
                </div>
                <p className="text-sm font-semibold text-[#047857] tabular-nums dark:text-emerald-400">
                  {formatPercent(goalMetrics.rawProgressPercent)} of target
                  {goalMetrics.rawProgressPercent > 100 && ' (progress bar capped at 100%)'}
                </p>
              </div>

              {/* Visual progress bar (capped at 100%) */}
              <div
                className="mt-4 h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                role="progressbar"
                aria-valuenow={Math.round(goalMetrics.cappedProgressPercent)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Progress towards ${goalMetrics.goal.name}`}
              >
                <div
                  className="h-full rounded-full bg-[#047857] transition-all dark:bg-emerald-500"
                  style={{ width: `${goalMetrics.cappedProgressPercent}%` }}
                />
              </div>

              {/* Milestones at 25%, 50%, 75%, 100% */}
              <div
                className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
                aria-label="Savings goal milestones"
              >
                {goalMetrics.milestones.map((m) => (
                  <div
                    key={m.percent}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                      m.reached
                        ? 'border-emerald-200 bg-emerald-50/70 text-[#047857] dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        m.reached ? 'text-[#16A34A] dark:text-emerald-400' : 'text-slate-300 dark:text-slate-700'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-medium tabular-nums">
                      {m.percent}% {m.reached ? 'Reached' : 'Milestone'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Structured metrics grid */}
          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Target Amount</dt>
              <dd className="mt-1 text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {formatINR(goalMetrics.goal.targetAmountPaise)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Available Savings</dt>
              <dd className="mt-1 text-lg font-bold text-[#16A34A] tabular-nums dark:text-emerald-400">
                {formatINR(goalMetrics.availableSavingsPaise)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Remaining Amount</dt>
              <dd className="mt-1 text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {formatINR(goalMetrics.remainingPaise)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Target Date</dt>
              <dd className="mt-1 text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {formatDisplayDate(goalMetrics.goal.targetDate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Days Remaining</dt>
              <dd className="mt-1 text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {goalMetrics.daysRemaining > 0
                  ? `${goalMetrics.daysRemaining} ${
                      goalMetrics.daysRemaining === 1 ? 'day' : 'days'
                    }`
                  : goalMetrics.daysRemaining === 0
                    ? '0 days (Today)'
                    : `Expired (${Math.abs(goalMetrics.daysRemaining)} ${
                        Math.abs(goalMetrics.daysRemaining) === 1 ? 'day' : 'days'
                      } past)`}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                Estimated Daily Savings Needed
              </dt>
              <dd className="mt-1 text-base font-semibold text-[#047857] tabular-nums dark:text-emerald-400">
                {goalMetrics.status === 'achieved'
                  ? '₹0 (Goal achieved)'
                  : goalMetrics.status === 'due_today'
                    ? `${formatINR(goalMetrics.remainingPaise)} today`
                    : goalMetrics.status === 'expired'
                      ? 'Not applicable (date passed)'
                      : `${formatINR(goalMetrics.requiredDailyPaise ?? 0)} / day`}
              </dd>
            </div>
          </dl>
        </section>
      )}

      {/* No-Spend Streak Tracker */}
      <section
        aria-label="No-spend streak tracker"
        className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2.5">
          <Flame className="h-5 w-5 shrink-0 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              No-Spend Streak
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tracks consecutive calendar days with ₹0 recorded Money Out expenses.
            </p>
          </div>
        </div>

        {!streakMetrics.hasActivity ? (
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            Record your first transaction to begin tracking no-spend days.
          </p>
        ) : (
          <dl className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Current Streak</dt>
              <dd className="mt-1 text-lg font-bold text-[#047857] tabular-nums dark:text-emerald-400">
                {streakMetrics.currentStreakDays}{' '}
                {streakMetrics.currentStreakDays === 1 ? 'day' : 'days'}
              </dd>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {streakMetrics.lastExpenseDate === todayStr
                  ? 'Expense recorded today'
                  : streakMetrics.lastExpenseDate
                    ? `Last expense: ${formatDisplayDate(streakMetrics.lastExpenseDate)}`
                    : 'No expenses recorded yet'}
              </p>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Longest Streak</dt>
              <dd className="mt-1 text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {streakMetrics.longestStreakDays}{' '}
                {streakMetrics.longestStreakDays === 1 ? 'day' : 'days'}
              </dd>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Since {formatDisplayDate(streakMetrics.trackingStartDate ?? todayStr)}
              </p>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                No-Spend Days (Last 7 Days)
              </dt>
              <dd className="mt-1 text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {streakMetrics.noSpendDaysLast7} / 7 days
              </dd>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Calendar days with ₹0 Money Out
              </p>
            </div>
          </dl>
        )}
      </section>

      {/* Savings Badges */}
      <section
        aria-label="Savings achievement badges"
        className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 shrink-0 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Savings Badges
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Unlock badges automatically as you build consistent tracking and saving habits.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#047857] tabular-nums dark:text-emerald-400">
            {badges.filter((b) => b.earned).length} / {badges.length} Earned
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-lg border p-3.5 transition-colors ${
                badge.earned
                  ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/40'
                  : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-xs font-semibold ${
                    badge.earned
                      ? 'text-[#047857] dark:text-emerald-300'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {badge.title}
                </span>
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    badge.earned
                      ? 'text-[#16A34A] dark:text-emerald-400'
                      : 'text-slate-300 dark:text-slate-700'
                  }`}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                {badge.description}
              </p>
              <p
                className={`mt-2 text-[11px] font-medium tabular-nums ${
                  badge.earned
                    ? 'text-[#047857] dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {badge.progressText}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Create / Edit Goal Form */}
      {isEditing && (
        <section
          aria-label={goal ? 'Edit savings goal form' : 'Create savings goal form'}
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {goal ? 'Edit Active Savings Goal' : 'Create a Fictional Savings Goal'}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            MoneyWise supports one active goal at a time to keep savings progress clear and
            mathematically consistent.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="goal-name"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Goal name <span className="text-[#DC2626]" aria-hidden="true">*</span>
              </label>
              <input
                id="goal-name"
                type="text"
                maxLength={60}
                placeholder="e.g. Study Headphones, Science Books, Bicycle"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                required
                aria-invalid={Boolean(errors.name)}
                className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              {errors.name && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626] dark:text-red-400">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="goal-target-amount"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Target amount (₹) <span className="text-[#DC2626]" aria-hidden="true">*</span>
                </label>
                <div className="relative mt-1.5">
                  <span
                    className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-slate-500 dark:text-slate-400"
                    aria-hidden="true"
                  >
                    ₹
                  </span>
                  <input
                    id="goal-target-amount"
                    type="text"
                    inputMode="decimal"
                    placeholder="e.g. 2000"
                    value={targetAmount}
                    onChange={(e) => {
                      setTargetAmount(e.target.value);
                      setErrors((prev) => ({ ...prev, targetAmount: undefined }));
                    }}
                    required
                    aria-invalid={Boolean(errors.targetAmount)}
                    className="block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-7 text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                {errors.targetAmount && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626] dark:text-red-400">
                    {errors.targetAmount}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="goal-target-date"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Target date <span className="text-[#DC2626]" aria-hidden="true">*</span>
                </label>
                <input
                  id="goal-target-date"
                  type="date"
                  min={todayStr}
                  value={targetDate}
                  onChange={(e) => {
                    setTargetDate(e.target.value);
                    setErrors((prev) => ({ ...prev, targetDate: undefined }));
                  }}
                  required
                  aria-invalid={Boolean(errors.targetDate)}
                  className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {errors.targetDate && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626] dark:text-red-400">
                    {errors.targetDate}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
              {goal && (
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setErrors({});
                  }}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="min-h-[44px] rounded-lg bg-[#047857] px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
              >
                {goal ? 'Update Savings Goal' : 'Create Savings Goal'}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
