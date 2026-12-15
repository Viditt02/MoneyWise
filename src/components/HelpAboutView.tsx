import { Database, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import { EDUCATIONAL_DISCLAIMER } from '../types/moneywise';

interface HelpAboutViewProps {
  onLoadSampleData: () => void;
  onRequestResetApp: () => void;
  hasAnyData: boolean;
}

export function HelpAboutView({
  onLoadSampleData,
  onRequestResetApp,
  hasAnyData,
}: HelpAboutViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Help &amp; About MoneyWise
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Small savings. Smarter decisions. A browser-based pocket money and savings tracker for
          students in Classes 9–12.
        </p>
      </div>

      {/* Quick Demo / Reset Controls */}
      <section
        aria-label="Demo and storage actions"
        className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Sample Data &amp; Application Reset
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Explore MoneyWise with a pre-built fictional student dataset (relative to today’s date)
          or reset MoneyWise’s local browser storage cleanly.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#047857] px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Try Sample Data</span>
          </button>
          <button
            type="button"
            onClick={onRequestResetApp}
            disabled={!hasAnyData}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-[#DC2626] hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/50 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset Application Data</span>
          </button>
        </div>
      </section>

      {/* How Calculations Work */}
      <section
        aria-label="How calculations work"
        className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          How Calculations Work
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          All amounts are stored internally as integer paise (₹1 = 100 paise) to prevent decimal
          rounding drift. Every number on screen is calculated directly from your saved entries.
        </p>

        <dl className="mt-4 space-y-3 text-sm">
          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <dt className="font-medium text-slate-900 dark:text-slate-100">Current Balance</dt>
            <dd className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-300">
              Current Balance = Total Money Received − Total Money Spent
            </dd>
            <dd className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Negative balances are displayed accurately and never hidden as ₹0.
            </dd>
          </div>

          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <dt className="font-medium text-slate-900 dark:text-slate-100">Savings Rate</dt>
            <dd className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-300">
              Savings Rate = (Current Balance ÷ Total Money Received) × 100
            </dd>
            <dd className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Shows the percentage of recorded income remaining. Displays “Not available” when
              total income is ₹0.
            </dd>
          </div>

          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <dt className="font-medium text-slate-900 dark:text-slate-100">
              Savings Goal &amp; Required Daily Savings
            </dt>
            <dd className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-300">
              Available Savings = max(Current Balance, 0) · Remaining = max(Target − Available, 0)
              · Daily Needed = ceil(Remaining ÷ Days Remaining)
            </dd>
            <dd className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Days Remaining uses local calendar-day arithmetic (not elapsed timestamps). The
              daily estimate rounds upwards to the nearest paisa so it never understates the goal.
            </dd>
          </div>

          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <dt className="font-medium text-slate-900 dark:text-slate-100">
              Spending Category Share
            </dt>
            <dd className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-300">
              Category Share = (Category Expenses ÷ Total Expenses) × 100
            </dd>
            <dd className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Uses Money Out transactions only. Income entries are never included.
            </dd>
          </div>

          <div>
            <dt className="font-medium text-slate-900 dark:text-slate-100">
              Definition of “This Week”
            </dt>
            <dd className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              “This Week” / “Last 7 Days” always means today and the 6 preceding calendar days
              (7 days inclusive), rather than Monday to Sunday.
            </dd>
          </div>
        </dl>
      </section>

      {/* Storage, Privacy & Limitations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          aria-label="Browser storage and privacy"
          className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Local Storage &amp; Privacy
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 list-disc pl-4 dark:text-slate-300">
            <li>
              No login, account creation, backend server, cloud database, or external AI API is
              used.
            </li>
            <li>
              All transactions, goals, budgets, and theme preferences are stored locally in this
              browser using <code className="font-mono">localStorage</code> under a versioned key.
            </li>
            <li>
              Data stays only on this device and browser profile. Clearing browser site data or
              ending a private/incognito browsing session will remove stored records.
            </li>
            <li>
              Do not enter real personal details, school names, bank details, or sensitive data.
              Use fictional numbers only.
            </li>
          </ul>
        </section>

        <section
          aria-label="Educational scope and third-party disclosure"
          className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Educational Scope &amp; Disclosure
            </h2>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {EDUCATIONAL_DISCLAIMER}
          </p>
          <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <p className="font-medium text-slate-800 dark:text-slate-200">
              Libraries &amp; Tools Disclosed
            </p>
            <p className="mt-1 leading-relaxed">
              Built with React, TypeScript, Vite, Tailwind CSS, Recharts, and Lucide React icons.
              AI-assisted planning and implementation tools (ChatGPT for requirements preparation
              and Google AI Studio Build for application coding) are documented in{' '}
              <code className="font-mono">README.md</code>.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
