import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  CategorySpendItem,
  DailySeriesPoint,
  WhatIfResult,
} from '../utils/calculations';
import { formatINR, formatPercent } from '../utils/currency';
import { formatDisplayDate } from '../utils/date';

interface SpendingDoughnutChartProps {
  breakdown: CategorySpendItem[];
  totalExpensePaise: number;
  isDark: boolean;
}

export function SpendingDoughnutChart({
  breakdown,
  totalExpensePaise,
  isDark,
}: SpendingDoughnutChartProps) {
  if (breakdown.length === 0 || totalExpensePaise === 0) {
    return (
      <div className="flex min-h-[240px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          No expense data recorded yet
        </p>
        <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
          Add a Money Out entry to see how your fictional spending is distributed across categories.
        </p>
      </div>
    );
  }

  const chartData = breakdown.map((item) => ({
    name: item.category,
    value: item.amountPaise / 100,
    amountPaise: item.amountPaise,
    sharePercent: item.sharePercent,
    color: item.color,
  }));

  const top = breakdown[0];

  return (
    <div>
      <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-2">
        <div className="h-[220px] w-full min-w-[180px]" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="54%"
                outerRadius="86%"
                paddingAngle={2}
                strokeWidth={0}
                isAnimationActive={false}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(_value, _name, item) => {
                  const payload = item?.payload as (typeof chartData)[number] | undefined;
                  if (!payload) return '';
                  return `${formatINR(payload.amountPaise)} (${formatPercent(payload.sharePercent)})`;
                }}
                contentStyle={{
                  backgroundColor: isDark ? '#0f172a' : '#ffffff',
                  borderColor: isDark ? '#334155' : '#e2e8f0',
                  borderRadius: '0.5rem',
                  color: isDark ? '#f8fafc' : '#0f172a',
                  fontSize: '12px',
                }}
                itemStyle={{
                  color: isDark ? '#f8fafc' : '#0f172a',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Accessible legend with exact rupee amounts & percentages */}
        <ul className="space-y-2.5" aria-label="Spending by category breakdown">
          {breakdown.map((item) => (
            <li
              key={item.category}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-3 w-3 shrink-0 rounded-sm"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span className="truncate text-slate-700 dark:text-slate-200">
                  {item.category}
                </span>
              </div>
              <div className="shrink-0 text-right tabular-nums">
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {formatINR(item.amountPaise)}
                </span>
                <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                  {formatPercent(item.sharePercent)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Accessible text summary */}
      <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
        Summary: Total spending of{' '}
        <strong className="font-medium text-slate-900 dark:text-slate-200 tabular-nums">
          {formatINR(totalExpensePaise)}
        </strong>{' '}
        across {breakdown.length} {breakdown.length === 1 ? 'category' : 'categories'}. Largest
        category: {top.category} at {formatINR(top.amountPaise)} (
        {formatPercent(top.sharePercent)}).
      </p>
    </div>
  );
}

interface SevenDayBarChartProps {
  series: DailySeriesPoint[];
  isDark: boolean;
}

export function SevenDayBarChart({ series, isDark }: SevenDayBarChartProps) {
  const totalIn = series.reduce((sum, p) => sum + p.incomePaise, 0);
  const totalOut = series.reduce((sum, p) => sum + p.expensePaise, 0);
  const hasAnyData = totalIn > 0 || totalOut > 0;

  const startLabel = series.length > 0 ? formatDisplayDate(series[0].date) : '';
  const endLabel =
    series.length > 0 ? formatDisplayDate(series[series.length - 1].date) : '';

  if (!hasAnyData) {
    return (
      <div className="flex min-h-[240px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          No activity in the last 7 calendar days
        </p>
        <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
          Transactions dated between {startLabel} and {endLabel} will appear here as daily Money
          In vs Money Out bars.
        </p>
      </div>
    );
  }

  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#16A34A]" aria-hidden="true" />
          <span>Money In</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#DC2626]" aria-hidden="true" />
          <span>Money Out</span>
        </span>
      </div>

      <div className="h-[220px] w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: axisColor, fontSize: 11 }}
              axisLine={{ stroke: gridColor }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: axisColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(val: number) => `₹${val}`}
            />
            <Tooltip
              formatter={(value, name) => [
                formatINR(Math.round(Number(value ?? 0) * 100)),
                String(name),
              ]}
              labelFormatter={(_label, payload) => {
                const dateStr = payload?.[0]?.payload?.date;
                return dateStr ? formatDisplayDate(dateStr) : '';
              }}
              contentStyle={{
                backgroundColor: isDark ? '#0f172a' : '#ffffff',
                borderColor: isDark ? '#334155' : '#e2e8f0',
                borderRadius: '0.5rem',
                color: isDark ? '#f8fafc' : '#0f172a',
                fontSize: '12px',
              }}
            />
            <Bar
              dataKey="incomeRupees"
              name="Money In"
              fill="#16A34A"
              radius={[4, 4, 0, 0]}
              maxBarSize={24}
              isAnimationActive={false}
            />
            <Bar
              dataKey="expenseRupees"
              name="Money Out"
              fill="#DC2626"
              radius={[4, 4, 0, 0]}
              maxBarSize={24}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Accessible text summary */}
      <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
        Summary ({startLabel} – {endLabel}): Received{' '}
        <strong className="font-medium text-[#16A34A] dark:text-emerald-400 tabular-nums">
          {formatINR(totalIn)}
        </strong>{' '}
        and spent{' '}
        <strong className="font-medium text-[#DC2626] dark:text-red-400 tabular-nums">
          {formatINR(totalOut)}
        </strong>{' '}
        over the last 7 calendar days.
      </p>
    </div>
  );
}

interface WhatIfComparisonChartProps {
  result: WhatIfResult;
  isDark: boolean;
}

export function WhatIfComparisonChart({ result, isDark }: WhatIfComparisonChartProps) {
  const data = [
    {
      name: `${result.category} spend`,
      Original: result.originalCategoryPaise / 100,
      Hypothetical: result.hypotheticalCategoryPaise / 100,
    },
    {
      name: 'Total expenses',
      Original: result.originalTotalExpensePaise / 100,
      Hypothetical: result.hypotheticalTotalExpensePaise / 100,
    },
  ];

  const axisColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-slate-400 dark:bg-slate-500" aria-hidden="true" />
          <span>Recorded (Original)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#047857]" aria-hidden="true" />
          <span>Hypothetical Scenario</span>
        </span>
      </div>

      <div className="h-[220px] w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fill: axisColor, fontSize: 12 }}
              axisLine={{ stroke: gridColor }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: axisColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(val: number) => `₹${val}`}
            />
            <Tooltip
              formatter={(value, name) => [
                formatINR(Math.round(Number(value ?? 0) * 100)),
                String(name),
              ]}
              contentStyle={{
                backgroundColor: isDark ? '#0f172a' : '#ffffff',
                borderColor: isDark ? '#334155' : '#e2e8f0',
                borderRadius: '0.5rem',
                color: isDark ? '#f8fafc' : '#0f172a',
                fontSize: '12px',
              }}
            />
            <Bar
              dataKey="Original"
              fill={isDark ? '#64748b' : '#94a3b8'}
              radius={[4, 4, 0, 0]}
              maxBarSize={42}
              isAnimationActive={false}
            />
            <Bar
              dataKey="Hypothetical"
              fill="#047857"
              radius={[4, 4, 0, 0]}
              maxBarSize={42}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        Before vs. After ({result.periodLabel}): Reducing {result.category} by{' '}
        {result.reductionPercent}% lowers category spending from{' '}
        <span className="tabular-nums font-medium text-slate-900 dark:text-slate-200">
          {formatINR(result.originalCategoryPaise)}
        </span>{' '}
        to{' '}
        <span className="tabular-nums font-medium text-[#047857] dark:text-emerald-400">
          {formatINR(result.hypotheticalCategoryPaise)}
        </span>{' '}
        (a hypothetical difference of{' '}
        <span className="tabular-nums font-medium text-slate-900 dark:text-slate-200">
          {formatINR(result.potentialSavingsPaise)}
        </span>
        ).
      </p>
    </div>
  );
}
