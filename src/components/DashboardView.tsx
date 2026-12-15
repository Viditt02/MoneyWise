import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Pencil,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import type {
  NavigationSection,
  SmartAlert,
  Transaction,
} from '../types/moneywise';
import type {
  CategorySpendItem,
  DailySeriesPoint,
  FinancialSummary,
  GoalMetrics,
} from '../utils/calculations';
import { formatINR, formatPercent } from '../utils/currency';
import { formatDisplayDate } from '../utils/date';
import { SevenDayBarChart, SpendingDoughnutChart } from './Charts';
import { SmartAlertCard } from './SmartAlertCard';

interface DashboardViewProps {
  summary: FinancialSummary;
  breakdown: CategorySpendItem[];
  sevenDaySeries: DailySeriesPoint[];
  goalMetrics: GoalMetrics | null;
  recentTransactions: Transaction[];
  totalTransactionCount: number;
  alerts: SmartAlert[];
  isDark: boolean;
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onLoadSampleData: () => void;
  onNavigate: (section: NavigationSection) => void;
}

export function DashboardView({
  summary,
  breakdown,
  sevenDaySeries,
  goalMetrics,
  recentTransactions,
  totalTransactionCount,
  alerts,
  isDark,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onLoadSampleData,
  onNavigate,
}: DashboardViewProps) {
  const isEmpty = totalTransactionCount === 0 && !goalMetrics;
  const sevenDayRangeLabel =
    sevenDaySeries.length === 7
      ? `${formatDisplayDate(sevenDaySeries[0].date)} – ${formatDisplayDate(sevenDaySeries[6].date)}`
      : 'Last 7 calendar days';

  return (
    <div className="space-y-6">
      {/* Page header & primary action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Overview of all recorded fictional pocket money, expenses, and savings progress.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onAddTransaction}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* Helpful first-time empty prompt when no data exists yet */}
      {isEmpty && (
        <section
          aria-label="Getting started"
          className="rounded-xl border border-emerald-200 bg-[#D1FAE5]/40 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Start exploring with fictional entries
              </h2>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                Record your first fictional pocket money entry, or load our ready-made sample
                student dataset to inspect charts, smart alerts, and savings goal calculations
                immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white whitespace-nowrap"
            >
              <span>Load Sample Dataset</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* Four Primary Summary Cards */}
      <section aria-label="Financial summary (All recorded transactions)">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Card 1: Total Money Received */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Money Received
              </p>
              <ArrowDownLeft
                className="h-4 w-4 shrink-0 text-[#16A34A] dark:text-emerald-400"
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-[#16A34A] tabular-nums dark:text-emerald-400">
              {formatINR(summary.totalIncomePaise)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              All time · {summary.incomeCount}{' '}
              {summary.incomeCount === 1 ? 'Money In entry' : 'Money In entries'}
            </p>
          </div>

          {/* Card 2: Total Money Spent */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Money Spent
              </p>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-[#DC2626] dark:text-red-400"
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-[#DC2626] tabular-nums dark:text-red-400">
              {formatINR(summary.totalExpensePaise)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              All time · {summary.expenseCount}{' '}
              {summary.expenseCount === 1 ? 'Money Out entry' : 'Money Out entries'}
            </p>
          </div>

          {/* Card 3: Current Balance (preserves negative balance accurately) */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Current Balance
            </p>
            <p
              className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${
                summary.currentBalancePaise < 0
                  ? 'text-[#DC2626] dark:text-red-400'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {formatINR(summary.currentBalancePaise)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {summary.currentBalancePaise < 0
                ? 'Deficit · Spending exceeds received income'
                : 'Received minus spent (all time)'}
            </p>
          </div>

          {/* Card 4: Savings Rate */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Savings Rate
            </p>
            <p
              className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${
                summary.savingsRatePercent === null
                  ? 'text-slate-500 dark:text-slate-400'
                  : summary.savingsRatePercent < 0
                    ? 'text-[#DC2626] dark:text-red-400'
                    : 'text-[#047857] dark:text-emerald-400'
              }`}
            >
              {summary.savingsRatePercent === null
                ? 'Not available'
                : formatPercent(summary.savingsRatePercent)}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {summary.savingsRatePercent === null
                ? 'Record Money In to calculate % of income remaining'
                : 'Percentage of recorded income remaining'}
            </p>
          </div>
        </div>
      </section>

      {/* Savings Goal Progress Snapshot */}
      <section
        aria-label="Savings goal progress"
        className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <Target
              className="h-5 w-5 shrink-0 text-[#047857] dark:text-emerald-400"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {goalMetrics ? `Savings Goal: ${goalMetrics.goal.name}` : 'Savings Goal'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Uses your positive remaining balance as available savings (no double-counting).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('goal')}
            className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:self-auto whitespace-nowrap"
          >
            <span>{goalMetrics ? 'Manage Goal' : 'Set a Savings Goal'}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {!goalMetrics ? (
          <div className="mt-4 rounded-lg border border-dashed border-slate-200 p-4 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
            No active savings goal yet. Set a fictional target (like Headphones, Books, or a
            Bicycle) to track progress and calculate required daily savings.
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span className="font-medium text-slate-900 tabular-nums dark:text-slate-100">
                {formatINR(goalMetrics.availableSavingsPaise)} saved of{' '}
                {formatINR(goalMetrics.goal.targetAmountPaise)}
              </span>
              <span className="font-semibold text-[#047857] tabular-nums dark:text-emerald-400">
                {formatPercent(goalMetrics.rawProgressPercent)} completed
              </span>
            </div>

            <div
              className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
              role="progressbar"
              aria-valuenow={Math.round(goalMetrics.cappedProgressPercent)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Savings goal progress for ${goalMetrics.goal.name}`}
            >
              <div
                className="h-full rounded-full bg-[#047857] transition-all dark:bg-emerald-500"
                style={{ width: `${goalMetrics.cappedProgressPercent}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-sm dark:border-slate-800 sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Remaining Required</p>
                <p className="mt-0.5 font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {goalMetrics.status === 'achieved'
                    ? '₹0 (Goal achieved)'
                    : formatINR(goalMetrics.remainingPaise)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Days Until {formatDisplayDate(goalMetrics.goal.targetDate)}
                </p>
                <p className="mt-0.5 font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {goalMetrics.status === 'achieved'
                    ? 'Completed'
                    : goalMetrics.status === 'due_today'
                      ? '0 days (Target is today)'
                      : goalMetrics.status === 'expired'
                        ? `Passed ${Math.abs(goalMetrics.daysRemaining)} ${
                            Math.abs(goalMetrics.daysRemaining) === 1 ? 'day' : 'days'
                          } ago`
                        : `${goalMetrics.daysRemaining} ${
                            goalMetrics.daysRemaining === 1 ? 'day' : 'days'
                          } remaining`}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Estimated Daily Savings
                </p>
                <p className="mt-0.5 font-semibold text-[#047857] tabular-nums dark:text-emerald-400">
                  {goalMetrics.status === 'achieved'
                    ? '₹0 / day'
                    : goalMetrics.status === 'due_today'
                      ? `${formatINR(goalMetrics.remainingPaise)} needed today`
                      : goalMetrics.status === 'expired'
                        ? 'Update target date'
                        : `${formatINR(goalMetrics.requiredDailyPaise ?? 0)} / day`}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          aria-label="Spending by category chart"
          className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Spending by Category
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              All recorded Money Out expenses (excludes income).
            </p>
          </div>
          <SpendingDoughnutChart
            breakdown={breakdown}
            totalExpensePaise={summary.totalExpensePaise}
            isDark={isDark}
          />
        </section>

        <section
          aria-label="Income versus expenses bar chart"
          className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Income vs. Expenses — This Week
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Last 7 calendar days ({sevenDayRangeLabel}).
            </p>
          </div>
          <SevenDayBarChart series={sevenDaySeries} isDark={isDark} />
        </section>
      </div>

      {/* Dynamic Smart Alerts & Recent Transactions */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Smart Alerts column */}
        <section aria-label="Dynamic smart alerts" className="space-y-3 xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Dynamic Smart Alerts
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Rule-based calculations from your recorded data.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#047857] hover:underline dark:text-emerald-400 whitespace-nowrap"
            >
              <span>All Insights</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="space-y-3">
            {alerts.slice(0, 3).map((alert) => (
              <SmartAlertCard key={alert.id} alert={alert} />
            ))}
          </div>
        </section>

        {/* Recent Transactions column */}
        <section
          aria-label="Recent transactions"
          className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 xl:col-span-7"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Recent Transactions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing up to 5 newest entries ({totalTransactionCount} total saved).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#047857] hover:underline dark:text-emerald-400 whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No transactions recorded yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Add a fictional pocket money or expense entry to see it listed here.
              </p>
              <button
                type="button"
                onClick={onAddTransaction}
                className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add First Transaction</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentTransactions.map((tx) => {
                const isIncome = tx.type === 'money_in';
                return (
                  <li
                    key={tx.id}
                    className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          isIncome
                            ? 'bg-emerald-50 text-[#16A34A] dark:bg-emerald-950/60 dark:text-emerald-400'
                            : 'bg-red-50 text-[#DC2626] dark:bg-red-950/50 dark:text-red-400'
                        }`}
                        aria-hidden="true"
                      >
                        {isIncome ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {tx.category}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="tabular-nums">{formatDisplayDate(tx.date)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{isIncome ? 'Money In' : 'Money Out'}</span>
                          {tx.note && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-[220px]">{tx.note}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pl-11 sm:justify-end sm:pl-0">
                      <span
                        className={`text-sm font-semibold tabular-nums whitespace-nowrap ${
                          isIncome
                            ? 'text-[#16A34A] dark:text-emerald-400'
                            : 'text-[#DC2626] dark:text-red-400'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatINR(tx.amountPaise)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditTransaction(tx)}
                          aria-label={`Edit ${tx.category} transaction of ${formatINR(tx.amountPaise)} on ${formatDisplayDate(tx.date)}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx)}
                          aria-label={`Delete ${tx.category} transaction of ${formatINR(tx.amountPaise)} on ${formatDisplayDate(tx.date)}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-[#DC2626] dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
