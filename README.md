# MoneyWise — Pocket Money & Savings Tracker

**Small savings. Smarter decisions.**

MoneyWise is a browser-based pocket money and savings tracker designed for students in Classes 9–12 to record fictional income and expenses, explore spending habits, track a savings goal, and understand how everyday spending choices affect savings.

- **Live Demo:** [https://moneywise-pocket-money-savings-tracker-161588867095.asia-east1.run.app]
- **Explanation Video:** `[Add video link]`

---

## Features

- **Add, Edit & Delete Transactions:** Record `Money In` (Pocket Money, Gifts, Rewards, Other Income) and `Money Out` (Food & Snacks, Travel, Books & Stationery, Entertainment, Shopping, School Supplies, Other Expenses) in Indian Rupees (`₹`) with date validation (today or earlier), decimal precision up to 2 places, optional 150-character notes, and delete confirmations.
- **Saved History:** Automatically sorted newest date first (with creation time tiebreaker for same-day entries), persisted in browser `localStorage` across refreshes, with a desktop table and mobile card layout.
- **Search & Filters:** Combine case-insensitive search (category or note), type filter, category filter, quick date ranges (`All Time`, `Today`, `Last 7 Days`, `This Month`), and inclusive custom date ranges without altering saved data.
- **Dashboard & Charts:** Shows Total Money Received, Total Money Spent, Current Balance (including negative balances accurately), Savings Rate, a Spending by Category doughnut chart, and an Income vs. Expenses bar chart for the last 7 calendar days.
- **Savings Goal, Savings Jar, Milestones, Badges & No-Spend Streak:** Track one active goal with a progress bar, visual Savings Jar, 25% / 50% / 75% / 100% milestones, earned Savings Badges, required daily savings estimate, and consecutive no-spend day streak.
- **Dynamic Smart Alerts & Money Coach:** Rule-based alerts that update live from recorded entries—including daily savings needed, highest spending category share (with tie detection), budget thresholds, 7-day comparisons, and active streaks—each with an expandable **“How is this calculated?”** breakdown, plus the interactive **MoneyWise Money Coach** for practical, numbers-based next steps.
- **What-If Lab & Monthly Budget Planner:** Simulate reducing any expense category by 0%–100% without changing real records, and set an optional monthly spending limit for the current calendar month.
- **Reset & Themes:** Includes isolated app reset and persisted light/dark themes.

---

## Screenshots

### Dashboard (Desktop)
![MoneyWise Desktop Dashboard](docs/screenshots/dashboard-desktop.png)

### Savings Goal, Savings Jar, No-Spend Streak & Badges
![MoneyWise Savings Goal and Badges](docs/screenshots/goal-badges-desktop.png)

### Smart Alerts, Money Coach & What-If Lab
![MoneyWise Insights, Money Coach, and What-If Lab](docs/screenshots/insights-coach-desktop.png)

### Mobile Responsive View
<img src="docs/screenshots/dashboard-mobile.png" alt="MoneyWise Mobile Dashboard" width="320" />

---

## Basic Financial Concepts & Formulas

All amounts are stored internally as integer **paise** (`₹1 = 100 paise`) to prevent decimal rounding errors.

- **Current Balance:** `Total Money Received − Total Money Spent` (shown accurately even if negative).
- **Savings Rate:** `(Current Balance ÷ Total Money Received) × 100` — the percentage of recorded income remaining. Displays `Not available` when recorded income is `₹0`.
- **Available Savings:** `max(Current Balance, 0)` — uses remaining balance directly so savings are never double-counted.
- **Remaining Goal Amount:** `max(Target Amount − Available Savings, 0)`.
- **Required Daily Savings:** `ceil(Remaining Goal Amount ÷ Days Remaining)` — rounded upwards to the nearest paisa using local calendar-day differences so the estimate never understates the goal.
- **Category Spending Share:** `(Category Expenses ÷ Total Expenses) × 100` using `Money Out` entries only.
- **This Week / Last 7 Days:** Always today and the 6 preceding calendar days (7 days inclusive).
- **No-Spend Streak:** Consecutive calendar days ending today with `₹0` recorded `Money Out`.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4
- **Charts & Icons:** Recharts, Lucide React
- **Storage:** Browser `localStorage` (no login, backend, database, or external APIs)
- **Testing:** Node built-in test runner (`node:test`) with `tsx`

---

## Project Structure

```text
├── index.html
├── package.json
├── README.md
├── TESTING.md
├── LICENSE
└── src/
    ├── App.tsx                     # Layout shell, navigation, modals, localStorage sync
    ├── types/moneywise.ts          # Types and category constants
    ├── utils/
    │   ├── date.ts                 # Local calendar-date math, leap years, 7-day ranges
    │   ├── currency.ts             # Integer-paise parsing & en-IN ₹ formatting
    │   ├── validation.ts           # Form and date-range validation
    │   ├── calculations.ts         # Totals, breakdowns, goals, budgets, streaks, What-If
    │   ├── alerts.ts               # Rule-based smart alert engine
    │   ├── coach.ts                # Data-driven Money Coach & Savings Badges
    │   ├── storage.ts              # Versioned localStorage load, save, and recovery
    │   └── moneywise.test.ts       # Automated unit tests
    └── components/                 # Reusable views, charts, forms, and dialogs
```

---

## Local Setup & Commands

```bash
npm install
npm run dev      # Start local dev server at http://localhost:3000
npm test         # Run automated unit tests
npm run lint     # Run TypeScript typecheck
npm run build    # Build static site into dist/
npm run preview  # Preview production build locally
```

No environment variables or API keys are needed.

---

## Storage, Privacy & Disclaimer

- Data is saved locally in your current browser under `moneywise_app_data_v1` (transactions, savings goal, monthly budget, and theme preference).
- Clearing browser site data or closing a private/incognito window will erase locally stored records.
- Do not enter real personal or banking details.

> MoneyWise is an educational demonstration of financial literacy. Use fictional data only. Calculations and insights are for learning purposes and do not constitute financial advice.

---

## Tools & Libraries Used (Disclosure)

- **AI Assistance:** ChatGPT (requirements analysis and prompt preparation) and Google AI Studio Build (AI-assisted coding and testing).
- **Libraries:** `react`, `react-dom`, `recharts`, `lucide-react`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `typescript`, `tsx`.
- **Visuals:** Original inline SVG components (`MoneyWiseLogo`, `SavingsJar`) and Lucide icons. No copyrighted media or external AI APIs are used.
