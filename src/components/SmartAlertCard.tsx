import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import type { SmartAlert } from '../types/moneywise';

interface SmartAlertCardProps {
  alert: SmartAlert;
}

const SEVERITY_META = {
  positive: {
    Icon: CheckCircle2,
    iconClass: 'text-[#16A34A] dark:text-emerald-400',
    label: 'On track',
  },
  warning: {
    Icon: AlertTriangle,
    iconClass: 'text-[#D97706] dark:text-amber-400',
    label: 'Attention',
  },
  danger: {
    Icon: AlertCircle,
    iconClass: 'text-[#DC2626] dark:text-red-400',
    label: 'Alert',
  },
  info: {
    Icon: Info,
    iconClass: 'text-[#047857] dark:text-emerald-400',
    label: 'Insight',
  },
} as const;

export function SmartAlertCard({ alert }: SmartAlertCardProps) {
  const [expanded, setExpanded] = useState(false);
  const { Icon, iconClass, label } = SEVERITY_META[alert.severity];

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconClass}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {alert.categoryLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{label}</span>
            {alert.mandatory && (
              <>
                <span aria-hidden="true">·</span>
                <span>Core insight</span>
              </>
            )}
          </div>

          <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {alert.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {alert.message}
          </p>

          <div className="mt-3">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#047857] hover:underline dark:text-emerald-400"
            >
              <span>How is this calculated?</span>
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {expanded && (
              <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300">
                <p className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  {alert.formula}
                </p>
                <ul className="mt-2 space-y-1 list-disc pl-4 tabular-nums">
                  {alert.calculationSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
