/**
 * Original vector Savings Jar visual for MoneyWise (Annexure B.3 optional enhancement).
 * Mirrors the student's positive available savings progress (capped at 100%)
 * without double-counting money.
 */

import { formatINR, formatPercent } from '../utils/currency';

interface SavingsJarProps {
  goalName: string;
  availableSavingsPaise: number;
  targetAmountPaise: number;
  cappedProgressPercent: number;
  rawProgressPercent: number;
}

export function SavingsJar({
  goalName,
  availableSavingsPaise,
  targetAmountPaise,
  cappedProgressPercent,
  rawProgressPercent,
}: SavingsJarProps) {
  // Inner liquid area spans y=46 (100%) to y=162 (0%), height=116
  const maxLiquidHeight = 116;
  const liquidHeight = Math.max(
    0,
    Math.min(maxLiquidHeight, (cappedProgressPercent / 100) * maxLiquidHeight)
  );
  const liquidY = 162 - liquidHeight;

  return (
    <figure
      aria-label={`Savings jar for ${goalName}: ${formatPercent(rawProgressPercent)} filled (${formatINR(availableSavingsPaise)} of ${formatINR(targetAmountPaise)})`}
      className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center dark:border-slate-800 dark:bg-slate-950/50"
    >
      <svg
        width="148"
        height="176"
        viewBox="0 0 152 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="moneywise-jar-interior">
            <rect x="22" y="42" width="88" height="124" rx="18" />
          </clipPath>
        </defs>

        {/* Jar Lid */}
        <rect
          x="34"
          y="10"
          width="64"
          height="14"
          rx="5"
          className="fill-slate-700 dark:fill-slate-600"
        />
        {/* Jar Neck */}
        <rect
          x="40"
          y="24"
          width="52"
          height="12"
          rx="3"
          className="fill-slate-200 stroke-slate-300 dark:fill-slate-800 dark:stroke-slate-700"
          strokeWidth="1.5"
        />

        {/* Jar Glass Background */}
        <rect
          x="18"
          y="36"
          width="96"
          height="134"
          rx="22"
          className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700"
          strokeWidth="2"
        />

        {/* Clipped Savings Fill */}
        <g clipPath="url(#moneywise-jar-interior)">
          {liquidHeight > 0 && (
            <>
              <rect
                x="20"
                y={liquidY}
                width="92"
                height={liquidHeight + 8}
                fill="#047857"
                opacity="0.88"
              />
              {/* Subtle top surface highlight */}
              <rect
                x="20"
                y={liquidY}
                width="92"
                height="4"
                fill="#A7F3D0"
                opacity="0.85"
              />
            </>
          )}
        </g>

        {/* Graduated 25%, 50%, 75% measurement ticks positioned cleanly outside the right glass edge */}
        {[
          { y: 133, label: '25%' },
          { y: 104, label: '50%' },
          { y: 75, label: '75%' },
        ].map((tick) => (
          <g key={tick.label}>
            <line
              x1="114"
              y1={tick.y}
              x2="122"
              y2={tick.y}
              className="stroke-slate-400 dark:stroke-slate-500"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <text
              x="126"
              y={tick.y + 3.5}
              fontSize="9.5"
              className="fill-slate-500 dark:fill-slate-400"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {tick.label}
            </text>
          </g>
        ))}

        {/* Percentage readout centered cleanly inside the jar */}
        <text
          x="66"
          y="109"
          textAnchor="middle"
          fontSize="17"
          fontWeight="700"
          className={
            cappedProgressPercent >= 52
              ? 'fill-white'
              : 'fill-slate-900 dark:fill-slate-100'
          }
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          {formatPercent(rawProgressPercent, 0)}
        </text>
      </svg>

      <figcaption className="mt-2 space-y-0.5">
        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Savings Jar
        </p>
        <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
          {formatINR(availableSavingsPaise)} / {formatINR(targetAmountPaise)}
        </p>
      </figcaption>
    </figure>
  );
}
