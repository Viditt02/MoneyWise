import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Trash2, Wallet } from 'lucide-react';
import type { MonthlyBudget } from '../types/moneywise';
import type { BudgetMetrics } from '../utils/calculations';
import { formatINR, formatPercent, paiseToInputString } from '../utils/currency';
import { getCurrentMonthRange } from '../utils/date';
import { validateBudgetInput } from '../utils/validation';

interface BudgetPlannerViewProps {
  budget: MonthlyBudget | null;
  budgetMetrics: BudgetMetrics | null;
  todayStr: string;
  onSaveBudget: (limitPaise: number) => void;
  onRequestRemoveBudget: () => void;
}

export function BudgetPlannerView({
  budget,
  budgetMetrics,
  todayStr,
  onSaveBudget,
  onRequestRemoveBudget,
}: BudgetPlannerViewProps) {
  const [limitInput, setLimitInput] = useState(
    budget ? paiseToInputString(budget.limitPaise) : ''
  );
  const [error, setError] = useState<string | null>(null);
  const { monthLabel } = getCurrentMonthRange(todayStr);

  useEffect(() => {
    setLimitInput(budget ? paiseToInputString(budget.limitPaise) : '');
    setError(null);
  }, [budget]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const res = validateBudgetInput(limitInput);
    if (!res.valid || res.limitPaise === undefined) {
      setError(res.error);
      return;
    }
    setError(null);
    onSaveBudget(res.limitPaise);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Budget Planner
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Set an optional fictional monthly spending limit for {monthLabel}. Uses Money Out
            transactions from the current calendar month only.
          </p>
        </div>
        {budget && (
          <button
            type="button"
            onClick={onRequestRemoveBudget}
            className="inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-[#DC2626] hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/50 sm:self-auto whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Remove Budget</span>
          </button>
        )}
      </div>

      {/* Budget Status Card */}
      {budgetMetrics ? (
        <section
          aria-label="Current month budget status"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          {/* Threshold alert banner */}
          {budgetMetrics.status === 'exceeded' && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-950 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626] dark:text-red-400" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Monthly budget exceeded by {formatINR(budgetMetrics.excessPaise)}
                </p>
                <p className="mt-0.5 text-xs">
                  You have recorded {formatINR(budgetMetrics.spentThisMonthPaise)} in expenses
                  during {budgetMetrics.monthLabel} against a{' '}
                  {formatINR(budgetMetrics.budget.limitPaise)} limit. You can continue recording
                  transactions normally.
                </p>
              </div>
            </div>
          )}

          {budgetMetrics.status === 'reached_100' && (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706] dark:text-amber-400" aria-hidden="true" />
              <div>
                <p className="font-semibold">100% of monthly budget used</p>
                <p className="mt-0.5 text-xs">
                  Your {budgetMetrics.monthLabel} expenses exactly match your{' '}
                  {formatINR(budgetMetrics.budget.limitPaise)} limit.
                </p>
              </div>
            </div>
          )}

          {budgetMetrics.status === 'warning_80' && (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706] dark:text-amber-400" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  {formatPercent(budgetMetrics.percentUsed)} of monthly budget used
                </p>
                <p className="mt-0.5 text-xs">
                  You have passed the 80% threshold for {budgetMetrics.monthLabel}, with{' '}
                  <strong className="tabular-nums">{formatINR(budgetMetrics.remainingPaise)}</strong>{' '}
                  remaining.
                </p>
              </div>
            </div>
          )}

          {budgetMetrics.status === 'under' && (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A] dark:text-emerald-400" aria-hidden="true" />
              <div>
                <p className="font-semibold">Within monthly budget for {budgetMetrics.monthLabel}</p>
                <p className="mt-0.5 text-xs">
                  You have used {formatPercent(budgetMetrics.percentUsed)} of your fictional monthly
                  limit, leaving {formatINR(budgetMetrics.remainingPaise)} remaining.
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {budgetMetrics.monthLabel} Spending vs. Budget
              </h2>
            </div>
            <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {formatPercent(budgetMetrics.percentUsed)} used
            </span>
          </div>

          <div
            className="mt-3 h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            role="progressbar"
            aria-valuenow={Math.round(budgetMetrics.cappedPercentUsed)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Monthly budget used for ${budgetMetrics.monthLabel}`}
          >
            <div
              className={`h-full rounded-full transition-all ${
                budgetMetrics.status === 'exceeded'
                  ? 'bg-[#DC2626]'
                  : budgetMetrics.status === 'warning_80' || budgetMetrics.status === 'reached_100'
                    ? 'bg-[#D97706]'
                    : 'bg-[#047857] dark:bg-emerald-500'
              }`}
              style={{ width: `${budgetMetrics.cappedPercentUsed}%` }}
            />
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Monthly Budget</dt>
              <dd className="mt-1 text-lg font-bold text-slate-900 tabular-nums dark:text-slate-100">
                {formatINR(budgetMetrics.budget.limitPaise)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                Spent in {budgetMetrics.monthLabel}
              </dt>
              <dd className="mt-1 text-lg font-bold text-[#DC2626] tabular-nums dark:text-red-400">
                {formatINR(budgetMetrics.spentThisMonthPaise)}
              </dd>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {budgetMetrics.transactionCount}{' '}
                {budgetMetrics.transactionCount === 1 ? 'Money Out entry' : 'Money Out entries'}
              </p>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">Remaining Budget</dt>
              <dd className="mt-1 text-lg font-bold text-[#16A34A] tabular-nums dark:text-emerald-400">
                {formatINR(budgetMetrics.remainingPaise)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                {budgetMetrics.excessPaise > 0 ? 'Amount Over Budget' : 'Budget Status'}
              </dt>
              <dd
                className={`mt-1 text-lg font-bold tabular-nums ${
                  budgetMetrics.excessPaise > 0
                    ? 'text-[#DC2626] dark:text-red-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {budgetMetrics.excessPaise > 0
                  ? formatINR(budgetMetrics.excessPaise)
                  : 'Within limit'}
              </dd>
            </div>
          </dl>
        </section>
      ) : (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No monthly budget set yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Enter a fictional monthly spending limit below to track your {monthLabel} expenses
            against a monthly threshold.
          </p>
        </section>
      )}

      {/* Set / Update Budget Form */}
      <section
        aria-label="Set monthly budget"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {budget ? 'Update Monthly Spending Limit' : 'Set Monthly Spending Limit'}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Exceeding a budget triggers an alert for awareness, but never blocks you from recording
          transactions.
        </p>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start"
        >
          <div className="flex-1">
            <label htmlFor="monthly-budget-input" className="sr-only">
              Monthly budget in rupees
            </label>
            <div className="relative">
              <span
                className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-medium text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              >
                ₹
              </span>
              <input
                id="monthly-budget-input"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 1200"
                value={limitInput}
                onChange={(e) => {
                  setLimitInput(e.target.value);
                  setError(null);
                }}
                aria-invalid={Boolean(error)}
                className="block min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-7 text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626] dark:text-red-400">
                {error}
              </p>
            )}
          </div>
          <button
            type="submit"
            className="min-h-[44px] shrink-0 rounded-lg bg-[#047857] px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
          >
            {budget ? 'Save Budget' : 'Set Monthly Budget'}
          </button>
        </form>
      </section>
    </div>
  );
}
