import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  HelpCircle,
  LayoutDashboard,
  Lightbulb,
  Moon,
  Plus,
  Receipt,
  RotateCcw,
  Sparkles,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import {
  EDUCATIONAL_DISCLAIMER,
  type MoneyWiseStoredData,
  type NavigationSection,
  type ThemePreference,
  type Transaction,
  type TransactionFilters,
  type TransactionType,
} from './types/moneywise';
import {
  calculateBudgetMetrics,
  calculateCategoryBreakdown,
  calculateGoalMetrics,
  calculateLastSevenDaysSeries,
  calculateNoSpendStreak,
  calculateSummary,
  sortTransactions,
} from './utils/calculations';
import { generateSmartAlerts } from './utils/alerts';
import { formatINR } from './utils/currency';
import { formatDisplayDate, getTodayDateString } from './utils/date';
import { createSampleDataset } from './utils/sampleData';
import {
  clearMoneyWiseStorage,
  createEmptyStoredData,
  loadAppData,
  saveAppData,
} from './utils/storage';
import { MoneyWiseLogo } from './components/MoneyWiseLogo';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { SavingsGoalView } from './components/SavingsGoalView';
import { MoneyInsightsView } from './components/MoneyInsightsView';
import { BudgetPlannerView } from './components/BudgetPlannerView';
import { HelpAboutView } from './components/HelpAboutView';
import { TransactionModal } from './components/TransactionModal';
import { ConfirmDialog } from './components/ConfirmDialog';

const DEFAULT_FILTERS: TransactionFilters = {
  searchQuery: '',
  type: 'all',
  category: 'all',
  datePreset: 'all',
  startDate: '',
  endDate: '',
};

const NAV_ITEMS: Array<{
  id: NavigationSection;
  label: string;
  mobileLabel: string;
  Icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', Icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', mobileLabel: 'History', Icon: Receipt },
  { id: 'goal', label: 'Savings Goal', mobileLabel: 'Goal', Icon: Target },
  { id: 'insights', label: 'Money Insights', mobileLabel: 'Insights', Icon: Lightbulb },
  { id: 'budget', label: 'Budget Planner', mobileLabel: 'Budget', Icon: Wallet },
  { id: 'help', label: 'Help & About', mobileLabel: 'Help', Icon: HelpCircle },
];

type PendingConfirm =
  | { kind: 'delete_tx'; transaction: Transaction }
  | { kind: 'load_sample' }
  | { kind: 'reset_app' }
  | { kind: 'remove_goal' }
  | { kind: 'remove_budget' }
  | null;

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

function generateTransactionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `tx-${crypto.randomUUID()}`;
  }
  return `tx-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function App() {
  const initialLoad = useMemo(() => loadAppData(), []);

  const [appData, setAppData] = useState<MoneyWiseStoredData>(initialLoad.data);
  const appDataRef = useRef<MoneyWiseStoredData>(initialLoad.data);
  const [corruptionWarning, setCorruptionWarning] = useState<string | null>(
    initialLoad.corruptionWarning
  );
  const [storageError, setStorageError] = useState<string | null>(
    initialLoad.storageUnavailable
      ? 'Browser localStorage is restricted or unavailable. Changes will work during this session but may not persist.'
      : null
  );
  const [activeSection, setActiveSection] = useState<NavigationSection>('dashboard');
  const [filters, setFilters] = useState<TransactionFilters>(DEFAULT_FILTERS);
  const [todayStr, setTodayStr] = useState<string>(() => getTodayDateString());

  // Modals & notifications
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4000);
  }, []);

  // Cleanup toast timer
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Synchronize light/dark class on <html>
  const isDark = appData.theme === 'dark';
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Automatically detect calendar-date rollovers (updates 7-day charts & alerts)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = getTodayDateString();
      setTodayStr((prev) => (prev === current ? prev : current));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  // Persist helper: computes next state synchronously from ref, updates React state,
  // and writes to localStorage immediately with accurate error reporting.
  const commitState = useCallback(
    (updater: (prev: MoneyWiseStoredData) => MoneyWiseStoredData): boolean => {
      const nextState = updater(appDataRef.current);
      appDataRef.current = nextState;
      setAppData(nextState);
      const result = saveAppData(nextState);
      if (!result.ok) {
        setStorageError(result.error);
        return false;
      }
      setStorageError(null);
      setCorruptionWarning(null);
      return true;
    },
    []
  );

  // Derived financial calculations (always live from stored transactions)
  const sortedTransactions = useMemo(
    () => sortTransactions(appData.transactions),
    [appData.transactions]
  );

  const summary = useMemo(
    () => calculateSummary(appData.transactions),
    [appData.transactions]
  );

  const breakdown = useMemo(
    () => calculateCategoryBreakdown(appData.transactions),
    [appData.transactions]
  );

  const sevenDaySeries = useMemo(
    () => calculateLastSevenDaysSeries(appData.transactions, todayStr),
    [appData.transactions, todayStr]
  );

  const goalMetrics = useMemo(
    () =>
      calculateGoalMetrics(appData.savingsGoal, summary.currentBalancePaise, todayStr),
    [appData.savingsGoal, summary.currentBalancePaise, todayStr]
  );

  const budgetMetrics = useMemo(
    () =>
      calculateBudgetMetrics(appData.monthlyBudget, appData.transactions, todayStr),
    [appData.monthlyBudget, appData.transactions, todayStr]
  );

  const streakMetrics = useMemo(
    () => calculateNoSpendStreak(appData.transactions, todayStr),
    [appData.transactions, todayStr]
  );

  const smartAlerts = useMemo(
    () =>
      generateSmartAlerts(
        appData.transactions,
        appData.savingsGoal,
        appData.monthlyBudget,
        todayStr
      ),
    [appData.transactions, appData.savingsGoal, appData.monthlyBudget, todayStr]
  );

  const hasAnyUserData =
    appData.transactions.length > 0 ||
    appData.savingsGoal !== null ||
    appData.monthlyBudget !== null;

  // Theme toggle
  const handleToggleTheme = () => {
    const nextTheme: ThemePreference = isDark ? 'light' : 'dark';
    commitState((prev) => ({ ...prev, theme: nextTheme }));
  };

  // F1 & F3: Add or Edit transaction
  const handleOpenAddTransaction = () => {
    setEditingTx(null);
    setTxModalOpen(true);
  };

  const handleOpenEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  const handleSaveTransaction = (payload: {
    id?: string;
    date: string;
    type: TransactionType;
    category: Transaction['category'];
    amountPaise: number;
    note: string;
  }) => {
    const nowIso = new Date().toISOString();
    if (payload.id) {
      // Edit existing entry while preserving ID and original createdAt
      const saved = commitState((prev) => ({
        ...prev,
        isDemoData: false,
        transactions: prev.transactions.map((tx) =>
          tx.id === payload.id
            ? {
                ...tx,
                date: payload.date,
                type: payload.type,
                category: payload.category,
                amountPaise: payload.amountPaise,
                note: payload.note,
                updatedAt: nowIso,
              }
            : tx
        ),
      }));
      setTxModalOpen(false);
      setEditingTx(null);
      showToast(
        saved
          ? `Updated ${payload.category} (${formatINR(payload.amountPaise)}).`
          : 'Transaction updated for this session, but browser storage failed.',
        saved ? 'success' : 'error'
      );
    } else {
      const newTx: Transaction = {
        id: generateTransactionId(),
        date: payload.date,
        type: payload.type,
        category: payload.category,
        amountPaise: payload.amountPaise,
        note: payload.note,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const saved = commitState((prev) => ({
        ...prev,
        isDemoData: false,
        transactions: [newTx, ...prev.transactions],
      }));
      setTxModalOpen(false);
      showToast(
        saved
          ? `Added ${payload.type === 'money_in' ? 'Money In' : 'Money Out'}: ${payload.category} (${formatINR(payload.amountPaise)}).`
          : 'Transaction added for this session, but browser storage failed.',
        saved ? 'success' : 'error'
      );
    }
  };

  // F3: Delete transaction with confirmation
  const handleConfirmAction = () => {
    if (!pendingConfirm) return;

    if (pendingConfirm.kind === 'delete_tx') {
      const target = pendingConfirm.transaction;
      const saved = commitState((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== target.id),
      }));
      setPendingConfirm(null);
      showToast(
        saved
          ? `Deleted ${target.category} (${formatINR(target.amountPaise)}).`
          : 'Deleted in session, but browser storage could not be updated.',
        saved ? 'success' : 'error'
      );
      return;
    }

    if (pendingConfirm.kind === 'load_sample') {
      const sample = createSampleDataset(todayStr, appData.theme);
      const saved = commitState(() => sample);
      setFilters(DEFAULT_FILTERS);
      setPendingConfirm(null);
      showToast(
        saved
          ? 'Loaded fictional sample dataset.'
          : 'Loaded sample dataset for this session, but browser storage failed.',
        saved ? 'success' : 'error'
      );
      return;
    }

    if (pendingConfirm.kind === 'reset_app') {
      const cleared = clearMoneyWiseStorage();
      const empty = createEmptyStoredData(appDataRef.current.theme);
      // Persist theme preference cleanly after clearing MoneyWise's own key
      saveAppData(empty);
      appDataRef.current = empty;
      setAppData(empty);
      setFilters(DEFAULT_FILTERS);
      setCorruptionWarning(null);
      setStorageError(cleared.ok ? null : cleared.error);
      setPendingConfirm(null);
      showToast('MoneyWise data cleared. Starting fresh.', 'info');
      return;
    }

    if (pendingConfirm.kind === 'remove_goal') {
      const saved = commitState((prev) => ({ ...prev, savingsGoal: null }));
      setPendingConfirm(null);
      showToast(
        saved ? 'Savings goal removed.' : 'Goal removed in session, but storage failed.',
        saved ? 'info' : 'error'
      );
      return;
    }

    if (pendingConfirm.kind === 'remove_budget') {
      const saved = commitState((prev) => ({ ...prev, monthlyBudget: null }));
      setPendingConfirm(null);
      showToast(
        saved ? 'Monthly budget removed.' : 'Budget removed in session, but storage failed.',
        saved ? 'info' : 'error'
      );
    }
  };

  // Interactive fictional demo mode: prevent duplicate loads & confirm before overwriting existing data
  const handleRequestSampleData = () => {
    if (appData.isDemoData && appData.transactions.length > 0) {
      showToast('Sample dataset is already loaded.', 'info');
      return;
    }
    if (hasAnyUserData || corruptionWarning) {
      setPendingConfirm({ kind: 'load_sample' });
      return;
    }
    const sample = createSampleDataset(todayStr, appData.theme);
    const saved = commitState(() => sample);
    setFilters(DEFAULT_FILTERS);
    showToast(
      saved
        ? 'Loaded fictional sample dataset.'
        : 'Sample dataset loaded for this session, but browser storage failed.',
      saved ? 'success' : 'error'
    );
  };

  // F5: Save Goal
  const handleSaveGoal = (payload: {
    name: string;
    targetAmountPaise: number;
    targetDate: string;
  }) => {
    const nowIso = new Date().toISOString();
    const isUpdate = Boolean(appData.savingsGoal);
    const saved = commitState((prev) => ({
      ...prev,
      isDemoData: false,
      savingsGoal: {
        name: payload.name,
        targetAmountPaise: payload.targetAmountPaise,
        targetDate: payload.targetDate,
        createdAt: prev.savingsGoal?.createdAt ?? nowIso,
        updatedAt: nowIso,
      },
    }));
    showToast(
      saved
        ? isUpdate
          ? `Updated savings goal "${payload.name}".`
          : `Created savings goal "${payload.name}".`
        : 'Goal updated in session, but browser storage failed.',
      saved ? 'success' : 'error'
    );
  };

  // Optional: Save Monthly Budget
  const handleSaveBudget = (limitPaise: number) => {
    const saved = commitState((prev) => ({
      ...prev,
      isDemoData: false,
      monthlyBudget: {
        limitPaise,
        updatedAt: new Date().toISOString(),
      },
    }));
    showToast(
      saved
        ? `Monthly budget set to ${formatINR(limitPaise)}.`
        : 'Budget updated in session, but browser storage failed.',
      saved ? 'success' : 'error'
    );
  };

  // Confirm dialog content builder
  const confirmProps = (() => {
    if (!pendingConfirm) return null;
    switch (pendingConfirm.kind) {
      case 'delete_tx': {
        const tx = pendingConfirm.transaction;
        return {
          title: 'Delete transaction?',
          description:
            'This will permanently remove the entry from this browser and immediately recalculate all totals, charts, and alerts.',
          details: [
            `Type: ${tx.type === 'money_in' ? 'Money In' : 'Money Out'}`,
            `Category: ${tx.category}`,
            `Amount: ${formatINR(tx.amountPaise)}`,
            `Date: ${formatDisplayDate(tx.date)}`,
            ...(tx.note ? [`Note: ${tx.note}`] : []),
          ],
          confirmLabel: 'Confirm Delete',
          tone: 'danger' as const,
        };
      }
      case 'load_sample':
        return {
          title: 'Replace current data with sample data?',
          description:
            'Loading the fictional sample dataset will replace your currently stored transactions, savings goal, and monthly budget in this browser.',
          confirmLabel: 'Load Sample Data',
          tone: 'primary' as const,
        };
      case 'reset_app':
        return {
          title: appData.isDemoData ? 'Clear demo data?' : 'Reset MoneyWise data?',
          description:
            'This clears all transactions, savings goals, and monthly budgets saved by MoneyWise in this browser. Unrelated website storage is never touched.',
          confirmLabel: appData.isDemoData ? 'Clear Demo Data' : 'Reset Application',
          tone: 'danger' as const,
        };
      case 'remove_goal':
        return {
          title: 'Remove savings goal?',
          description:
            'Your saved transactions will remain intact, and you can create a new savings goal anytime.',
          details: appData.savingsGoal
            ? [
                `Goal: ${appData.savingsGoal.name}`,
                `Target: ${formatINR(appData.savingsGoal.targetAmountPaise)} by ${formatDisplayDate(appData.savingsGoal.targetDate)}`,
              ]
            : undefined,
          confirmLabel: 'Remove Goal',
          tone: 'danger' as const,
        };
      case 'remove_budget':
        return {
          title: 'Remove monthly budget?',
          description:
            'Your saved transactions will remain intact, and you can set a new monthly budget anytime.',
          confirmLabel: 'Remove Budget',
          tone: 'danger' as const,
        };
    }
  })();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-slate-950 dark:text-slate-100">
      {/* Skip to main content link for keyboard & screen-reader users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#047857] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside
          aria-label="Primary navigation"
          className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white dark:lg:border-slate-800 dark:lg:bg-slate-900"
        >
          {/* Brand Header */}
          <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-5 dark:border-slate-800">
            <MoneyWiseLogo size={36} />
            <div className="min-w-0">
              <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
                MoneyWise
              </span>
              <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                Small savings. Smarter decisions.
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main sections">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveSection(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#D1FAE5]/70 text-[#047857] dark:bg-emerald-950/70 dark:text-emerald-300'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Sidebar Utility Controls (Sample Data, Reset, Theme) */}
          <div className="space-y-2 border-t border-slate-200 p-4 dark:border-slate-800">
            <button
              type="button"
              onClick={handleRequestSampleData}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
              <span>Try Sample Data</span>
            </button>

            {hasAnyUserData && (
              <button
                type="button"
                onClick={() => setPendingConfirm({ kind: 'reset_app' })}
                className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-[#DC2626] transition-colors hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{appData.isDemoData ? 'Clear Demo Data' : 'Reset Application'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-2">
                {isDark ? (
                  <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                )}
                <span>{isDark ? 'Light Theme' : 'Dark Theme'}</span>
              </span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                {isDark ? 'Dark' : 'Light'}
              </span>
            </button>
          </div>
        </aside>

        {/* Mobile Compact Header (< 1024px) */}
        <header className="fixed inset-x-0 top-0 z-30 flex h-13 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 lg:hidden">
          <button
            type="button"
            onClick={() => setActiveSection('dashboard')}
            className="flex min-w-0 items-center gap-2 text-left"
          >
            <MoneyWiseLogo size={28} className="shrink-0" />
            <span className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100">
              MoneyWise
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={handleOpenAddTransaction}
              className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#047857] px-3 text-xs font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </header>

        {/* Main Content Workspace */}
        <div className="flex min-w-0 flex-1 flex-col pt-13 pb-16 lg:pl-64 lg:pt-0 lg:pb-0">
          <main
            id="main-content"
            className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
          >
            {/* Corrupted storage recovery banner (never silently overwrites raw storage) */}
            {corruptionWarning && (
              <div
                role="alert"
                className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" aria-hidden="true" />
                  <p className="text-xs leading-relaxed">{corruptionWarning}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingConfirm({ kind: 'reset_app' })}
                  className="min-h-[36px] shrink-0 self-start rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 sm:self-auto whitespace-nowrap"
                >
                  Reset MoneyWise Storage
                </button>
              </div>
            )}

            {/* Browser storage save-error banner */}
            {storageError && (
              <div
                role="alert"
                className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-xs text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
                  <p className="leading-relaxed">{storageError}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setStorageError(null)}
                  aria-label="Dismiss storage warning"
                  className="shrink-0 rounded p-1 hover:bg-red-100 dark:hover:bg-red-900/40"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Active View */}
            {activeSection === 'dashboard' && (
              <DashboardView
                summary={summary}
                breakdown={breakdown}
                sevenDaySeries={sevenDaySeries}
                goalMetrics={goalMetrics}
                recentTransactions={sortedTransactions.slice(0, 5)}
                totalTransactionCount={sortedTransactions.length}
                alerts={smartAlerts}
                isDark={isDark}
                onAddTransaction={handleOpenAddTransaction}
                onEditTransaction={handleOpenEditTransaction}
                onDeleteTransaction={(tx) =>
                  setPendingConfirm({ kind: 'delete_tx', transaction: tx })
                }
                onLoadSampleData={handleRequestSampleData}
                onNavigate={setActiveSection}
              />
            )}

            {activeSection === 'transactions' && (
              <TransactionsView
                transactions={sortedTransactions}
                filters={filters}
                todayStr={todayStr}
                onFiltersChange={setFilters}
                onClearFilters={() => setFilters(DEFAULT_FILTERS)}
                onAddTransaction={handleOpenAddTransaction}
                onEditTransaction={handleOpenEditTransaction}
                onDeleteTransaction={(tx) =>
                  setPendingConfirm({ kind: 'delete_tx', transaction: tx })
                }
              />
            )}

            {activeSection === 'goal' && (
              <SavingsGoalView
                goal={appData.savingsGoal}
                goalMetrics={goalMetrics}
                streakMetrics={streakMetrics}
                currentBalancePaise={summary.currentBalancePaise}
                todayStr={todayStr}
                onSaveGoal={handleSaveGoal}
                onRequestRemoveGoal={() => setPendingConfirm({ kind: 'remove_goal' })}
              />
            )}

            {activeSection === 'insights' && (
              <MoneyInsightsView
                transactions={sortedTransactions}
                savingsGoal={appData.savingsGoal}
                currentBalancePaise={summary.currentBalancePaise}
                alerts={smartAlerts}
                todayStr={todayStr}
                isDark={isDark}
              />
            )}

            {activeSection === 'budget' && (
              <BudgetPlannerView
                budget={appData.monthlyBudget}
                budgetMetrics={budgetMetrics}
                todayStr={todayStr}
                onSaveBudget={handleSaveBudget}
                onRequestRemoveBudget={() => setPendingConfirm({ kind: 'remove_budget' })}
              />
            )}

            {activeSection === 'help' && (
              <HelpAboutView
                onLoadSampleData={handleRequestSampleData}
                onRequestResetApp={() => setPendingConfirm({ kind: 'reset_app' })}
                hasAnyData={hasAnyUserData}
              />
            )}
          </main>

          {/* Unobtrusive Educational Disclaimer Footer */}
          <footer className="mt-auto border-t border-slate-200 bg-white/70 px-4 py-4 dark:border-slate-800 dark:bg-slate-900/50 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-6xl flex-col gap-2 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
              <p className="leading-relaxed">{EDUCATIONAL_DISCLAIMER}</p>
              <button
                type="button"
                onClick={() => setActiveSection('help')}
                className="shrink-0 self-start font-medium text-[#047857] hover:underline dark:text-emerald-400 sm:self-auto whitespace-nowrap"
              >
                Help &amp; Formulas
              </button>
            </div>
          </footer>
        </div>

        {/* Compact Mobile Bottom Navigation (< 1024px) */}
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-30 grid h-14 grid-cols-6 border-t border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 lg:hidden"
        >
          {NAV_ITEMS.map(({ id, mobileLabel, label, Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSection(id)}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                  active
                    ? 'text-[#047857] dark:text-emerald-400'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full px-0.5">{mobileLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        open={txModalOpen}
        editingTransaction={editingTx}
        todayStr={todayStr}
        onSave={handleSaveTransaction}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
      />

      {/* Confirmation Dialog */}
      {confirmProps && (
        <ConfirmDialog
          open={Boolean(pendingConfirm)}
          title={confirmProps.title}
          description={confirmProps.description}
          details={confirmProps.details}
          confirmLabel={confirmProps.confirmLabel}
          tone={confirmProps.tone}
          onConfirm={handleConfirmAction}
          onCancel={() => setPendingConfirm(null)}
        />
      )}

      {/* Confirmation Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-18 z-50 max-w-sm rounded-lg border border-slate-200 bg-[#0F172A] px-4 py-3 text-xs font-medium text-white shadow-lg dark:border-slate-700 dark:bg-slate-800 lg:bottom-5"
        >
          <div className="flex items-center justify-between gap-3">
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-slate-300 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
