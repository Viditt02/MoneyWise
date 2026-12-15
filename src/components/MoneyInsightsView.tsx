import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  FlaskConical,
  MessageSquareText,
  RotateCcw,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type MonthlyBudget,
  type SavingsGoal,
  type SmartAlert,
  type Transaction,
  type WhatIfPeriod,
} from '../types/moneywise';
import {
  calculateCategoryBreakdown,
  calculateWhatIfScenario,
} from '../utils/calculations';
import { generateMoneyCoachPlan, type CoachTopicId } from '../utils/coach';
import { formatINR, formatPercent } from '../utils/currency';
import { WhatIfComparisonChart } from './Charts';
import { SmartAlertCard } from './SmartAlertCard';

interface MoneyInsightsViewProps {
  transactions: Transaction[];
  savingsGoal: SavingsGoal | null;
  monthlyBudget: MonthlyBudget | null;
  currentBalancePaise: number;
  alerts: SmartAlert[];
  todayStr: string;
  isDark: boolean;
}

const PERIOD_OPTIONS: Array<{ value: WhatIfPeriod; label: string }> = [
  { value: 'all', label: 'All Recorded Data' },
  { value: 'this_month', label: 'Current Month' },
  { value: 'last_7_days', label: 'Last 7 Calendar Days' },
];

export function MoneyInsightsView({
  transactions,
  savingsGoal,
  monthlyBudget,
  currentBalancePaise,
  alerts,
  todayStr,
  isDark,
}: MoneyInsightsViewProps) {
  const allBreakdown = useMemo(
    () => calculateCategoryBreakdown(transactions),
    [transactions]
  );

  const coachPlan = useMemo(
    () => generateMoneyCoachPlan(transactions, savingsGoal, monthlyBudget, todayStr),
    [transactions, savingsGoal, monthlyBudget, todayStr]
  );

  const defaultCategory: ExpenseCategory =
    allBreakdown.length > 0 ? allBreakdown[0].category : 'Food & Snacks';

  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory>(defaultCategory);
  const [reductionPercent, setReductionPercent] = useState<number>(25);
  const [period, setPeriod] = useState<WhatIfPeriod>('all');
  const [activeCoachTopic, setActiveCoachTopic] = useState<CoachTopicId>('goal');

  const selectedTopic =
    coachPlan.topics.find((t) => t.id === activeCoachTopic) ?? coachPlan.topics[0];

  // If the user hasn't picked a category with data yet and new data arrives, keep valid category
  useEffect(() => {
    if (allBreakdown.length > 0) {
      const hasCurrent = allBreakdown.some((item) => item.category === selectedCategory);
      if (!hasCurrent) {
        setSelectedCategory(allBreakdown[0].category);
      }
    }
  }, [allBreakdown, selectedCategory]);

  const whatIfResult = useMemo(
    () =>
      calculateWhatIfScenario(
        transactions,
        selectedCategory,
        reductionPercent,
        period,
        savingsGoal,
        currentBalancePaise,
        todayStr
      ),
    [
      transactions,
      selectedCategory,
      reductionPercent,
      period,
      savingsGoal,
      currentBalancePaise,
      todayStr,
    ]
  );

  const mandatoryAlerts = alerts.filter((a) => a.mandatory);
  const conditionalAlerts = alerts.filter((a) => !a.mandatory);

  const handleResetSimulation = () => {
    setSelectedCategory(defaultCategory);
    setReductionPercent(0);
    setPeriod('all');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Money Insights
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Transparent rule-based alerts derived from your stored entries, plus the interactive
          What-If Lab simulator.
        </p>
      </div>

      {/* Mandatory Smart Alerts (F6) */}
      <section aria-label="Core smart alerts" className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Core Smart Alerts
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Calculated live from your fictional transactions and savings goal—click “How is this
            calculated?” on any alert to inspect the exact math.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {mandatoryAlerts.map((alert) => (
            <SmartAlertCard key={alert.id} alert={alert} />
          ))}
        </div>
      </section>

      {/* Additional Conditional Insights */}
      {conditionalAlerts.length > 0 && (
        <section aria-label="Additional conditional insights" className="space-y-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Additional Observations
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Shown only when supported by sufficient recorded data.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {conditionalAlerts.map((alert) => (
              <SmartAlertCard key={alert.id} alert={alert} />
            ))}
          </div>
        </section>
      )}

      {/* MoneyWise Money Coach: Practical Next Steps & Interactive Q&A */}
      <section
        aria-label="MoneyWise Money Coach"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-start gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D1FAE5] text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-300"
            aria-hidden="true"
          >
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-[#047857] dark:text-emerald-400">
                Data-Driven Coaching
              </span>
              <span aria-hidden="true">·</span>
              <span>Calculated locally from your own entries (educational guidance only).</span>
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
              MoneyWise Money Coach
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {coachPlan.summaryLine}
            </p>
          </div>
        </div>

        {/* Prioritized Action Steps */}
        {coachPlan.actionSteps.length > 0 && (
          <div className="mt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Practical Next Steps
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {coachPlan.actionSteps.map((step) => {
                const borderAccent =
                  step.priority === 'high'
                    ? 'border-l-amber-500'
                    : step.priority === 'positive'
                      ? 'border-l-[#16A34A]'
                      : 'border-l-[#047857]';
                return (
                  <article
                    key={step.id}
                    className={`rounded-lg border border-slate-200 border-l-4 ${borderAccent} bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {step.title}
                      </h4>
                      <span className="text-xs font-semibold text-[#047857] tabular-nums dark:text-emerald-400">
                        {step.impactLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {step.detail}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* Interactive Coach Q&A */}
        {selectedTopic && (
          <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <MessageSquareText
                className="h-4 w-4 text-[#047857] dark:text-emerald-400"
                aria-hidden="true"
              />
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Ask the Coach About Your Data
              </h3>
            </div>

            <div
              className="mt-3 flex flex-wrap gap-2"
              role="group"
              aria-label="Coaching questions"
            >
              {coachPlan.topics.map((topic) => {
                const isSelected = topic.id === selectedTopic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setActiveCoachTopic(topic.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[38px] rounded-lg px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-[#047857] text-white dark:bg-emerald-600'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {topic.question}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 rounded-lg border border-emerald-200/80 bg-[#D1FAE5]/30 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {selectedTopic.headline}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {selectedTopic.answer}
              </p>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-emerald-200/70 pt-2.5 text-xs text-slate-600 tabular-nums dark:border-emerald-900/50 dark:text-slate-300">
                {selectedTopic.keyNumbers.map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-[#047857] dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* Optional Enhancement: MoneyWise What-If Lab */}
      <section
        aria-label="MoneyWise What-If Lab"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D1FAE5] text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-300"
              aria-hidden="true"
            >
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-[#047857] dark:text-emerald-400">
                  Interactive Educational Simulator
                </span>
                <span aria-hidden="true">·</span>
                <span>Hypothetical simulation — not a prediction.</span>
              </div>
              <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-slate-100">
                MoneyWise What-If Lab
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Explore how trimming a fictional spending category could change your remaining
                balance and savings goal progress. Simulated changes never alter your saved
                transactions or real goal state.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetSimulation}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 self-start rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Simulation</span>
          </button>
        </div>

        {allBreakdown.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Record at least one expense to use the What-If Lab
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Once you have Money Out transactions, you can simulate reducing any spending
              category from 0% to 100%.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Controls Column */}
            <div className="space-y-5 lg:col-span-5">
              {/* Period selector */}
              <div>
                <label
                  htmlFor="whatif-period"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Base simulation on period
                </label>
                <select
                  id="whatif-period"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as WhatIfPeriod)}
                  className="mt-1.5 block min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {PERIOD_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Category selector */}
              <div>
                <label
                  htmlFor="whatif-category"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  Expense category to adjust
                </label>
                <select
                  id="whatif-category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as ExpenseCategory)}
                  className="mt-1.5 block min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {EXPENSE_CATEGORIES.map((cat) => {
                    const match = allBreakdown.find((b) => b.category === cat);
                    return (
                      <option key={cat} value={cat}>
                        {cat} ({match ? formatINR(match.amountPaise) : '₹0 recorded'})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Reduction slider */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="whatif-slider"
                    className="text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Hypothetical spending reduction
                  </label>
                  <span className="text-sm font-bold text-[#047857] tabular-nums dark:text-emerald-400">
                    {reductionPercent}%
                  </span>
                </div>
                <input
                  id="whatif-slider"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={reductionPercent}
                  onChange={(e) => setReductionPercent(Number(e.target.value))}
                  aria-valuetext={`${reductionPercent}% reduction in ${selectedCategory}`}
                  className="mt-2 h-2 w-full cursor-pointer accent-[#047857]"
                />
                <div className="mt-1 flex justify-between text-[11px] text-slate-400 tabular-nums">
                  <span>0%</span>
                  <span>25%</span>
                  <span>50%</span>
                  <span>75%</span>
                  <span>100%</span>
                </div>
              </div>

              {/* Numerical Impact Summary */}
              <dl className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-xs text-slate-600 dark:text-slate-400">
                    Original {whatIfResult.category} spend
                  </dt>
                  <dd className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatINR(whatIfResult.originalCategoryPaise)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-xs text-slate-600 dark:text-slate-400">
                    Hypothetical {whatIfResult.category} spend
                  </dt>
                  <dd className="font-semibold text-[#047857] tabular-nums dark:text-emerald-400">
                    {formatINR(whatIfResult.hypotheticalCategoryPaise)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2.5 dark:border-slate-800">
                  <dt className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Potential additional savings
                  </dt>
                  <dd className="font-bold text-[#16A34A] tabular-nums dark:text-emerald-400">
                    +{formatINR(whatIfResult.potentialSavingsPaise)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-xs text-slate-600 dark:text-slate-400">
                    Hypothetical balance
                  </dt>
                  <dd className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatINR(whatIfResult.originalBalancePaise)} →{' '}
                    {formatINR(whatIfResult.hypotheticalBalancePaise)}
                  </dd>
                </div>
                {savingsGoal &&
                  whatIfResult.originalGoalProgressPercent !== null &&
                  whatIfResult.hypotheticalGoalProgressPercent !== null && (
                    <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2.5 dark:border-slate-800">
                      <dt className="text-xs text-slate-600 dark:text-slate-400">
                        Goal progress ({savingsGoal.name})
                      </dt>
                      <dd className="font-semibold text-[#047857] tabular-nums dark:text-emerald-400">
                        {formatPercent(whatIfResult.originalGoalProgressPercent)} →{' '}
                        {formatPercent(whatIfResult.hypotheticalGoalProgressPercent)}
                      </dd>
                    </div>
                  )}
              </dl>
            </div>

            {/* Chart Column */}
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                Before-and-After Comparison ({whatIfResult.periodLabel})
              </p>
              <WhatIfComparisonChart result={whatIfResult} isDark={isDark} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
