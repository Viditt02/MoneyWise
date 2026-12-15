import { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type DatePreset,
  type Transaction,
  type TransactionCategory,
  type TransactionFilters,
} from '../types/moneywise';
import { calculateSummary, filterTransactions } from '../utils/calculations';
import { formatINR } from '../utils/currency';
import { formatDisplayDate } from '../utils/date';

interface TransactionsViewProps {
  transactions: Transaction[];
  filters: TransactionFilters;
  todayStr: string;
  onFiltersChange: (next: TransactionFilters) => void;
  onClearFilters: () => void;
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
}

const DATE_PRESETS: Array<{ value: DatePreset; label: string }> = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'last_7_days', label: 'Last 7 Days' },
  { value: 'this_month', label: 'This Month' },
  { value: 'custom', label: 'Custom Range' },
];

export function TransactionsView({
  transactions,
  filters,
  todayStr,
  onFiltersChange,
  onClearFilters,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: TransactionsViewProps) {
  const { results: filteredTransactions, dateRangeError } = useMemo(
    () => filterTransactions(transactions, filters, todayStr),
    [transactions, filters, todayStr]
  );

  const filteredSummary = useMemo(
    () => calculateSummary(filteredTransactions),
    [filteredTransactions]
  );

  const hasActiveFilters =
    filters.searchQuery.trim().length > 0 ||
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    filters.datePreset !== 'all' ||
    filters.startDate.length > 0 ||
    filters.endDate.length > 0;

  const categoryOptions: readonly TransactionCategory[] =
    filters.type === 'money_in'
      ? INCOME_CATEGORIES
      : filters.type === 'money_out'
        ? EXPENSE_CATEGORIES
        : ALL_CATEGORIES;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Search, filter, edit, or delete saved pocket money and expense entries.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddTransaction}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 self-start rounded-lg bg-[#047857] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 sm:self-auto whitespace-nowrap"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Add Transaction</span>
        </button>
      </div>

      {/* Search & Filter Controls (F4) */}
      <section
        aria-label="Search and filter transactions"
        className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search input */}
          <div className="md:col-span-5">
            <label
              htmlFor="tx-search"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Search category or note
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="tx-search"
                type="search"
                placeholder="Search e.g. canteen, books, bus..."
                value={filters.searchQuery}
                onChange={(e) =>
                  onFiltersChange({ ...filters, searchQuery: e.target.value })
                }
                className="block min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Type filter */}
          <div className="md:col-span-3">
            <label
              htmlFor="tx-filter-type"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Transaction type
            </label>
            <select
              id="tx-filter-type"
              value={filters.type}
              onChange={(e) => {
                const nextType = e.target.value as TransactionFilters['type'];
                const nextAllowed =
                  nextType === 'money_in'
                    ? INCOME_CATEGORIES
                    : nextType === 'money_out'
                      ? EXPENSE_CATEGORIES
                      : ALL_CATEGORIES;
                const keepCategory =
                  filters.category === 'all' ||
                  (nextAllowed as readonly string[]).includes(filters.category);
                onFiltersChange({
                  ...filters,
                  type: nextType,
                  category: keepCategory ? filters.category : 'all',
                });
              }}
              className="mt-1.5 block min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All Types</option>
              <option value="money_in">Money In</option>
              <option value="money_out">Money Out</option>
            </select>
          </div>

          {/* Category filter */}
          <div className="md:col-span-4">
            <label
              htmlFor="tx-filter-category"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Category
            </label>
            <select
              id="tx-filter-category"
              value={filters.category}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  category: e.target.value as TransactionFilters['category'],
                })
              }
              className="mt-1.5 block min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date Preset segmented buttons & Clear All */}
        <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Date range presets"
          >
            {DATE_PRESETS.map((preset) => {
              const active = filters.datePreset === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() =>
                    onFiltersChange({
                      ...filters,
                      datePreset: preset.value,
                      startDate: preset.value === 'custom' ? filters.startDate : '',
                      endDate: preset.value === 'custom' ? filters.endDate : '',
                    })
                  }
                  aria-pressed={active}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#047857] text-white dark:bg-emerald-600'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 sm:self-auto whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear All Filters</span>
            </button>
          )}
        </div>

        {/* Custom Date Range inputs */}
        {filters.datePreset === 'custom' && (
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-2">
            <div>
              <label
                htmlFor="filter-start-date"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Start date (inclusive)
              </label>
              <input
                id="filter-start-date"
                type="date"
                max={todayStr}
                value={filters.startDate}
                onChange={(e) =>
                  onFiltersChange({ ...filters, startDate: e.target.value })
                }
                className="mt-1.5 block min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="filter-end-date"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                End date (inclusive)
              </label>
              <input
                id="filter-end-date"
                type="date"
                max={todayStr}
                value={filters.endDate}
                onChange={(e) =>
                  onFiltersChange({ ...filters, endDate: e.target.value })
                }
                className="mt-1.5 block min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            {dateRangeError && (
              <p
                role="alert"
                className="text-xs font-medium text-[#DC2626] dark:text-red-400 sm:col-span-2"
              >
                {dateRangeError}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Filtered Summary Strip (clearly distinguished from overall Dashboard totals) */}
      <section
        aria-label="Matching transactions summary"
        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3.5 text-sm dark:border-slate-800 dark:bg-slate-900/60 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="text-slate-700 dark:text-slate-300">
          <span className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {filteredTransactions.length}
          </span>{' '}
          of{' '}
          <span className="tabular-nums">{transactions.length}</span>{' '}
          {transactions.length === 1 ? 'transaction' : 'transactions'} shown
          {hasActiveFilters && (
            <span className="ml-1.5 text-xs text-slate-500 dark:text-slate-400">
              (Filtered totals only — overall Dashboard totals remain unchanged)
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
          <span className="text-slate-600 dark:text-slate-400">
            Filtered In:{' '}
            <strong className="font-semibold text-[#16A34A] dark:text-emerald-400">
              {formatINR(filteredSummary.totalIncomePaise)}
            </strong>
          </span>
          <span className="text-slate-600 dark:text-slate-400">
            Filtered Out:{' '}
            <strong className="font-semibold text-[#DC2626] dark:text-red-400">
              {formatINR(filteredSummary.totalExpensePaise)}
            </strong>
          </span>
          <span className="text-slate-600 dark:text-slate-400">
            Filtered Net:{' '}
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {formatINR(filteredSummary.currentBalancePaise)}
            </strong>
          </span>
        </div>
      </section>

      {/* Empty States or Transaction List */}
      {transactions.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            No saved transactions yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Your saved pocket money and expense history will appear here, sorted newest first.
            All entries stay saved in this browser.
          </p>
          <button
            type="button"
            onClick={onAddTransaction}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Your First Transaction</span>
          </button>
        </section>
      ) : filteredTransactions.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {dateRangeError ? 'Adjust your date filter' : 'No matching transactions found'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {dateRangeError
              ? dateRangeError
              : 'None of your saved records match the active search and filter criteria. Your stored data has not been modified.'}
          </p>
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Clear All Filters</span>
          </button>
        </section>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                    <th scope="col" className="px-4 py-3">Date</th>
                    <th scope="col" className="px-4 py-3">Type</th>
                    <th scope="col" className="px-4 py-3">Category</th>
                    <th scope="col" className="px-4 py-3">Note</th>
                    <th scope="col" className="px-4 py-3 text-right">Amount</th>
                    <th scope="col" className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredTransactions.map((tx) => {
                    const isIncome = tx.type === 'money_in';
                    return (
                      <tr
                        key={tx.id}
                        className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-3.5 text-slate-700 tabular-nums whitespace-nowrap dark:text-slate-300">
                          {formatDisplayDate(tx.date)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                              isIncome
                                ? 'text-[#16A34A] dark:text-emerald-400'
                                : 'text-[#DC2626] dark:text-red-400'
                            }`}
                          >
                            {isIncome ? (
                              <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{isIncome ? 'Money In' : 'Money Out'}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-slate-900 whitespace-nowrap dark:text-slate-100">
                          {tx.category}
                        </td>
                        <td className="max-w-xs truncate px-4 py-3.5 text-slate-600 dark:text-slate-400">
                          {tx.note || <span className="text-slate-400 dark:text-slate-600">—</span>}
                        </td>
                        <td
                          className={`px-4 py-3.5 text-right font-semibold tabular-nums whitespace-nowrap ${
                            isIncome
                              ? 'text-[#16A34A] dark:text-emerald-400'
                              : 'text-[#DC2626] dark:text-red-400'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {formatINR(tx.amountPaise)}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onEditTransaction(tx)}
                              aria-label={`Edit ${tx.category} transaction of ${formatINR(tx.amountPaise)} on ${formatDisplayDate(tx.date)}`}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTransaction(tx)}
                              aria-label={`Delete ${tx.category} transaction of ${formatINR(tx.amountPaise)} on ${formatDisplayDate(tx.date)}`}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-[#DC2626] hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card Layout (< 768px) */}
          <ul className="space-y-3 md:hidden" aria-label="Transaction history">
            {filteredTransactions.map((tx) => {
              const isIncome = tx.type === 'money_in';
              return (
                <li
                  key={tx.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {tx.category}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="tabular-nums">{formatDisplayDate(tx.date)}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            isIncome
                              ? 'text-[#16A34A] dark:text-emerald-400'
                              : 'text-[#DC2626] dark:text-red-400'
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>{isIncome ? 'Money In' : 'Money Out'}</span>
                        </span>
                      </div>
                    </div>
                    <p
                      className={`shrink-0 text-base font-bold tabular-nums ${
                        isIncome
                          ? 'text-[#16A34A] dark:text-emerald-400'
                          : 'text-[#DC2626] dark:text-red-400'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatINR(tx.amountPaise)}
                    </p>
                  </div>

                  {tx.note && (
                    <p className="mt-2 break-words text-sm text-slate-600 dark:text-slate-300">
                      {tx.note}
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => onEditTransaction(tx)}
                      aria-label={`Edit ${tx.category} transaction of ${formatINR(tx.amountPaise)}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTransaction(tx)}
                      aria-label={`Delete ${tx.category} transaction of ${formatINR(tx.amountPaise)}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
