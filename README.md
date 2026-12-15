# MoneyWise — Pocket Money & Savings Tracker

**Tagline:** Small savings. Smarter decisions.  
**Competition:** Ignite AI Buildathon (IAIB) 2026 — Organised by upGrad School of Technology  
**Track:** BUILD – Financial Literacy (Classes 9–12)

> **Submission Links (fill in before 19 December 2026, 11:59 PM IST):**
> - **Live Application (no login required):** `[Add your public static hosting URL here]`
> - **Explanation Video (2–3 min, YouTube Unlisted / Google Drive):** `[Add your video link here]`
> - **Pre-Submission Checklist:** See [`SUBMISSION_CHECKLIST.md`](./SUBMISSION_CHECKLIST.md)

---

## 1. Project Description

MoneyWise is a responsive, browser-only financial literacy web application that helps school students record fictional pocket money and expenses, explore spending habits visually, track a savings goal, and understand the mathematical impact of everyday spending decisions.

All calculations run deterministically in the browser using integer paise arithmetic, and all data is stored locally in browser `localStorage` with zero user accounts, backend servers, cloud databases, or external AI APIs.

---

## 2. Official Problem Statement Addressed

Students in Classes 9–12 frequently receive pocket money, gifts, or small rewards without a clear way to track where their money goes or how small daily expenses affect a larger savings target. MoneyWise addresses the **BUILD – Financial Literacy** problem statement (Annexure B.3) by providing an approachable, mathematically transparent tracker with interactive visualisations and explainable insights.

---

## 3. Intended Student Audience

Designed for school students in **Classes 9, 10, 11, and 12** learning foundational budgeting, percentage analysis, and goal-oriented saving habits using fictional data only.

---

## 4. Purpose & Problem-Solving Approach

Rather than hiding math behind opaque scores or generic advice, MoneyWise turns every recorded entry into transparent numbers and explainable insights:

- **Integer paise accounting:** Stores ₹1 as `100` paise internally so decimal sums never drift.
- **No double-counting:** Treats `max(Current Balance, 0)` as Available Savings toward a goal.
- **Explainable smart alerts:** Every smart alert includes a **“How is this calculated?”** disclosure showing the formula and exact step-by-step arithmetic.
- **Safe experimentation:** Includes a **What-If Lab** so students can explore hypothetical spending reductions without changing real records.

---

## 5. Mandatory Features Implemented (Annexure B.4: F1–F6)

| Requirement | Implementation Summary | Primary Modules |
| :--- | :--- | :--- |
| **F1 — Add an Entry** | Date picker (today or earlier), `Money In` / `Money Out` toggle, dynamic categories, positive ₹ amount (max 2 decimals), optional 150-char note, strict inline validation, double-click submission guard. | `src/components/TransactionModal.tsx`, `src/utils/validation.ts`, `src/utils/currency.ts` |
| **F2 — Saved History** | Newest date first with `createdAt` tiebreaker for same-day entries; desktop table + mobile card layout; explicit icons & text labels; survives refresh & browser reopen via `localStorage`. | `src/components/TransactionsView.tsx`, `src/utils/storage.ts` |
| **F3 — Edit & Delete** | Full editing preserving unique `id` and original `createdAt` (no duplicates); delete confirmation dialog identifying the exact entry; instant recalculation of totals, charts, and alerts. | `src/App.tsx`, `src/components/ConfirmDialog.tsx`, `src/components/TransactionModal.tsx` |
| **F4 — Search & Filters** | Case-insensitive search (category or note), type filter, category filter, presets (`All Time`, `Today`, `Last 7 Days`, `This Month`, `Custom Range` with start/end validation), Clear All Filters, and separate filtered totals strip. | `src/components/TransactionsView.tsx`, `src/utils/calculations.ts` |
| **F5 — Goal & Dashboard** | Default Dashboard answering received/spent/balance/savings rate (`Not available` when income is ₹0, negative balances preserved); Spending by Category doughnut chart; Last 7 Calendar Days Income vs. Expenses bar chart; dedicated Savings Goal view with 25/50/75/100% milestones & all edge cases. | `src/components/DashboardView.tsx`, `src/components/SavingsGoalView.tsx`, `src/components/Charts.tsx` |
| **F6 — Dynamic Smart Alerts** | Rule-based engine with both mandatory changing alerts—(1) date-based Daily Savings Requirement (rounded up to nearest paisa) and (2) Highest Spending Category Share (with tie detection)—plus date-based & conditional observations, all with “How is this calculated?”. | `src/utils/alerts.ts`, `src/components/SmartAlertCard.tsx`, `src/components/MoneyInsightsView.tsx` |

---

## 6. Optional Enhancements Implemented (Annexure B.3 & B.10)

- **Monthly Budget Planner:** Fictional monthly spending limit tracker using current calendar month `Money Out` transactions only, showing remaining/excess amounts, progress bar, and 80% / 100% / exceeded alerts without blocking transaction recording.
- **No-Spend Streak Tracker:** Counts consecutive calendar days ending today with ₹0 `Money Out`, longest no-spend streak across recorded activity, and no-spend days in the last 7 calendar days (plus a date-based conditional alert when a 2+ day streak is active).
- **Visual Savings Jar:** Original inline SVG glass jar on the Savings Goal page that fills smoothly from 0% to 100% in sync with available savings (zero double-counting).
- **MoneyWise What-If Lab:** Interactive educational simulator (clearly labeled *“Hypothetical simulation — not a prediction.”*) comparing original vs. hypothetical spending and goal progress using a 0%–100% slider without modifying stored records.
- **Interactive Fictional Demo Mode & Theme Toggle:** One-click **Try Sample Data** with relative dates (confirmation before overwriting existing data, duplicate prevention), isolated **Reset Application**, and persisted Light/Dark theme.

---

## 7. Screenshots of the Actual Application

No static screenshot files have been committed to this repository yet. Before final submission, capture screenshots of the Dashboard, Transactions, Savings Goal (with Savings Jar & No-Spend Streak), Money Insights & What-If Lab, Budget Planner, and mobile views (using fictional data only and no personal details), save them in `docs/screenshots/`, and embed them here.

---

## 8. Technology Stack

- **React 19** & **TypeScript** — component UI and static typing
- **Vite** — local development server and static production bundler
- **Tailwind CSS v4** — responsive styling and light/dark theme support
- **Recharts** — responsive doughnut and bar charts
- **Lucide React** — open-source accessible icons
- **Browser `localStorage`** — versioned client-side persistence (no backend, no cloud database)
- **Node built-in test runner (`node:test`) + `tsx`** — automated unit testing

---

## 9. Project Folder Structure

```text
/
├── index.html                      # Entry HTML and metadata
├── package.json                    # Dependencies and npm scripts (dev, build, lint, test)
├── LICENSE                         # MIT License
├── README.md                       # Project documentation and compliance overview
├── TESTING.md                      # Automated unit test and verification report
├── SUBMISSION_CHECKLIST.md         # IAIB 2026 Annexure B.7–B.12 pre-submission checklist
├── .env.example                    # Confirms zero API keys or env vars required
├── .gitignore                      # Excludes node_modules, dist, logs, and local artifacts
└── src/
    ├── main.tsx                    # React entry point
    ├── index.css                   # Tailwind CSS v4 config, dark variant, focus & motion rules
    ├── App.tsx                     # App shell, navigation, modals, localStorage sync
    ├── types/
    │   └── moneywise.ts            # Shared TypeScript interfaces and category constants
    ├── utils/
    │   ├── date.ts                 # Local calendar-date math, leap years, 7-day windows
    │   ├── currency.ts             # Integer-paise parsing & en-IN Rupee formatting
    │   ├── validation.ts           # Strict form and date-range validation
    │   ├── calculations.ts         # Summaries, breakdowns, goals, budgets, streaks, What-If
    │   ├── alerts.ts               # Rule-based F6 Dynamic Smart Alert engine
    │   ├── storage.ts              # Versioned localStorage load/save/recovery
    │   ├── sampleData.ts           # Relative-date fictional sample dataset
    │   └── moneywise.test.ts       # Automated unit test suite (9 test groups)
    └── components/
        ├── MoneyWiseLogo.tsx       # Original SVG wallet + coin + leaf mark
        ├── SavingsJar.tsx          # Original SVG visual savings jar
        ├── DashboardView.tsx       # Default landing dashboard
        ├── TransactionsView.tsx    # F2/F3/F4 history, search, filters, mobile cards
        ├── SavingsGoalView.tsx     # F5 goal management, Savings Jar, No-Spend Streak
        ├── MoneyInsightsView.tsx   # F6 Smart Alerts + What-If Lab simulator
        ├── BudgetPlannerView.tsx   # Monthly Budget Planner
        ├── HelpAboutView.tsx       # Formulas, storage, privacy & disclosures
        ├── Charts.tsx              # Doughnut, 7-day bar, and What-If comparison charts
        ├── SmartAlertCard.tsx      # Explainable alert card with formula disclosure
        ├── TransactionModal.tsx    # F1/F3 add & edit modal dialog
        └── ConfirmDialog.tsx       # Accessible confirmation modal
```

---

## 10. Local Installation & Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. No environment variables, login, API keys, or backend server are required.

---

## 11. Production Build Instructions

```bash
npm run build
npm run preview
```

The static production bundle is generated in `dist/` and can be hosted publicly on GitHub Pages, Vercel, Netlify, or Cloudflare Pages without authentication.

---

## 12. Browser Storage Explanation (Annexure B.5)

MoneyWise stores all application state locally in browser `localStorage` under a single versioned key (`moneywise_app_data_v1`):

- `version` (schema version `1`)
- `transactions` (validated entries with integer `amountPaise`, `createdAt`, `updatedAt`)
- `savingsGoal`
- `monthlyBudget`
- `theme` (`light` or `dark`)
- `isDemoData`

Every record is validated on load. Corrupted JSON or unsupported schema versions show a clear recovery warning without silently overwriting raw browser storage. Storage write/quota errors display an explicit warning that the latest change could not be persisted. Resetting MoneyWise clears only `moneywise_app_data_v1`.

---

## 13. Financial Calculation Formulas

- **Total Money Received:** Sum of all valid `Money In` transactions.
- **Total Money Spent:** Sum of all valid `Money Out` transactions.
- **Current Balance:** `Total Money Received − Total Money Spent` (negative balances displayed accurately).
- **Savings Rate:** `(Current Balance ÷ Total Money Received) × 100` (`Not available` when Total Money Received is `₹0`).
- **Available Savings:** `max(Current Balance, 0)`.
- **Remaining Savings:** `max(Target Amount − Available Savings, 0)`.
- **Savings Progress:** `(Available Savings ÷ Target Amount) × 100` (visual bar & Savings Jar capped at `100%`; actual recorded balance preserved).
- **Days Remaining:** Exact local calendar-day difference (`Target Date − Today`).
- **Required Daily Savings:** `ceil(Remaining Savings ÷ Days Remaining)` rounded **upwards** to the nearest paisa.
- **Category Spending Share:** `(Category Expenses ÷ Total Expenses) × 100` (`Money Out` only).
- **“This Week” / “Last 7 Days”:** Always today and the 6 preceding calendar days (7 calendar days inclusive).
- **Current No-Spend Streak:** Consecutive calendar days ending today with `₹0` `Money Out` since earliest recorded activity.

---

## 14. Smart Alert Logic

All alerts are generated deterministically by `src/utils/alerts.ts` with no external AI API:

- **Alert 1 (Mandatory, date-based):** Daily savings requirement toward the active goal (gracefully handles active, due-today, achieved, expired, and missing goals).
- **Alert 2 (Mandatory):** Highest spending category percentage (`Money Out` only, accurate tie detection, informative empty state).
- **Conditional Alerts (shown only when supported by recorded data):** Negative balance, monthly budget thresholds (80% / 100% / exceeded), savings milestones (25% / 50% / 75%), last 7 days vs. previous 7 days expense change, Entertainment as largest category, approaching goal deadline (1–7 days), and active No-Spend Streak (2+ consecutive days).

---

## 15. Privacy & Educational Disclaimer (Clause 6.2.8, 11.7, 12.6 & Annexure B.6)

> MoneyWise is an educational demonstration of financial literacy. Use fictional data only. Calculations and insights are for learning purposes and do not constitute financial advice.

MoneyWise collects no personal information (no real names, emails, phone numbers, school names, addresses, or banking details) and makes no analytics, tracking, or external API requests.

---

## 16. Known Limitations

- Data persists per browser profile and device only; there is no cloud sync or cross-device transfer.
- Clearing browser site data or closing a private/incognito browsing session removes locally stored data.
- Supports one active savings goal at a time to keep savings math transparent and double-count-free.
- Requires JavaScript enabled in a modern browser.

---

## 17. Testing Instructions

```bash
npm test      # Runs automated unit tests (known-answer case, dates, validation, streaks, storage)
npm run lint  # Runs TypeScript strict check (tsc --noEmit)
npm run build # Verifies production static build (vite build)
```

Full results and remaining manual verification items are documented in [`TESTING.md`](./TESTING.md).

---

## 18. AI Assistance & Third-Party Tool Disclosure (Clause 6.2.3, 9.2 & Annexure B.9)

All AI tools, development platforms, and open-source libraries used in building this project are disclosed transparently:

- **ChatGPT:** Used for initial requirements analysis and structured prompt preparation.
- **Google AI Studio Build:** Used as the AI-assisted development environment to scaffold, implement, unit-test, and verify the React + TypeScript codebase.
- **Open-Source Dependencies (exact `package.json` inventory):**
  - Runtime: `react`, `react-dom`, `recharts`, `lucide-react`, `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`
  - Development & Testing: `typescript`, `tailwindcss`, `autoprefixer`, `esbuild`, `tsx`, `@types/node`, `@types/react`, `@types/react-dom`
- **Visual Assets:** Original inline SVG components (`MoneyWiseLogo`, `SavingsJar`) and open-source `lucide-react` icons only. Zero copyrighted images, audio, or external APIs are used.
