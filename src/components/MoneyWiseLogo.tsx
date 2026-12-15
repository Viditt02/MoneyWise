/**
 * Original vector mark for MoneyWise combining a folded wallet,
 * a rupee coin accent, and a growing leaf sprout.
 */

interface MoneyWiseLogoProps {
  size?: number;
  className?: string;
}

export function MoneyWiseLogo({ size = 32, className = '' }: MoneyWiseLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Rounded emerald container */}
      <rect width="36" height="36" rx="9" fill="#047857" />
      {/* Growing leaf sprout rising above the wallet */}
      <path
        d="M18 13.5C18 9.8 20.8 7 24.5 7C24.5 10.7 21.7 13.5 18 13.5Z"
        fill="#D1FAE5"
      />
      <path
        d="M18 13.5C18 10.7 15.8 8.5 13 8.5C13 11.3 15.2 13.5 18 13.5Z"
        fill="#A7F3D0"
      />
      {/* Minimalist wallet body */}
      <rect x="8.5" y="14.5" width="19" height="13.5" rx="3" fill="#FFFFFF" />
      {/* Wallet clasp & coin dot */}
      <path
        d="M21.5 19H27.5V23.5H21.5C20.2574 23.5 19.25 22.4926 19.25 21.25C19.25 20.0074 20.2574 19 21.5 19Z"
        fill="#047857"
      />
      <circle cx="21.75" cy="21.25" r="1.25" fill="#D1FAE5" />
    </svg>
  );
}
