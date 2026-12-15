# MoneyWise — Verification & Testing Report

This document records the automated unit tests, headless browser checks, IAIB 2026 compliance checks, and remaining manual verification items for **MoneyWise — Pocket Money & Savings Tracker**.

- **Automated unit test command:** `npm test` (`tsx --test src/utils/moneywise.test.ts`)
- **Typecheck & build commands:** `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`)
- **Automated browser verification:** Headless Chromium via Playwright CLI at `1440×900`, `390×844`, and `320×640`.

---

## 1. Mandatory Known-Answer Test Case (Fixed Test Date: `2026-12-15`)

**Inputs:**
- Money In: Pocket Money `₹1,500`, Gifts `₹400`
- Money Out: Food & Snacks `₹450`, Travel `₹250`, Books & Stationery `₹200`, Entertainment `₹100`
- Savings Goal: Target `₹2,000`, Target Date `2027-01-04` (20 calendar days after `2026-12-15`)

| Stage | Expected Results | Actual Results | Status |
| :--- | :--- | :--- | :--- |
| **Initial State** | Income `₹1,900`, Expenses `₹1,000`, Balance `₹900`, Progress `45%`, Remaining `₹1,100`, Required Daily `₹55`, Shares: Food `45%`, Travel `25%`, Books `20%`, Entertainment `10%` | Exact match verified in `src/utils/moneywise.test.ts` (`totalIncomePaise = 190000`, `totalExpensePaise = 100000`, `currentBalancePaise = 90000`, `rawProgressPercent = 45`, `remainingPaise = 110000`, `requiredDailyPaise = 5500`, alert messages matched) | **Passed (Automated)** |
| **After Editing Food & Snacks `₹450` → `₹350`** | Expenses `₹900`, Balance `₹1,000`, Progress `50%`, Remaining `₹1,000`, Required Daily `₹50` | Exact match verified (`totalExpensePaise = 90000`, `currentBalancePaise = 100000`, `rawProgressPercent = 50`, `remainingPaise = 100000`, `requiredDailyPaise = 5000`) | **Passed (Automated)** |
| **After Deleting `₹100` Entertainment** | Expenses `₹800`, Balance `₹1,100`, Progress `55%`, Remaining `₹900`, Required Daily `₹45` | Exact match verified (`totalExpensePaise = 80000`, `currentBalancePaise = 110000`, `rawProgressPercent = 55`, `remainingPaise = 90000`, `requiredDailyPaise = 4500`) | **Passed (Automated)** |

*Note:* During initial unit testing, `(110000 / 200000) * 100` yielded `55.00000000000001` due to IEEE-754 floating-point arithmetic. All percentage calculations in `src/utils/calculations.ts` were updated to `(numerator * 100) / denominator`, yielding exact `55`.

---

## 2. Automated Unit, Browser & Compliance Test Matrix

| Test Case | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- |
| Empty application state | Totals `₹0`, Savings Rate `Not available`, empty chart states, zero console errors | Verified in unit tests & headless Chromium (`1440×900`) | **Passed (Automated)** |
| Invalid & impossible calendar dates (`2025-02-29`, `2026-04-31`, `2026-13-01`, blank) | Rejected by `isValidCalendarDate` and transaction validator | All rejected accurately in `moneywise.test.ts` | **Passed (Automated)** |
| Leap-year dates (`2024-02-29`, `2028-02-29`) | Accepted as valid calendar dates; Feb month range ends on 29th | Accepted & month range `2024-02-01` to `2024-02-29` verified | **Passed (Automated)** |
| Negative, zero, non-numeric, scientific notation amounts | Rejected with clear inline error messages | Verified in unit tests & browser modal (`-50` rejected inline) | **Passed (Automated)** |
| Decimal currency precision (`0.10 + 0.20`, `100.555`) | Integer paise gives exact `₹0.30`; >2 decimals rejected | Verified in unit tests & browser modal (`100.555` rejected inline) | **Passed (Automated)** |
| Missing required fields & mismatched category/type | Blocked with field-specific errors | Verified in `moneywise.test.ts` | **Passed (Automated)** |
| Future transaction dates | Rejected (only today or earlier allowed) | Verified in `moneywise.test.ts` | **Passed (Automated)** |
| Transactions sharing the same date | Consistently ordered by `createdAt` descending | Verified in `moneywise.test.ts` | **Passed (Automated)** |
| Zero income / zero expenses | Savings Rate `Not available` when income is `₹0`; empty-state alert when expenses are `₹0` | Verified in `moneywise.test.ts` & browser | **Passed (Automated)** |
| Negative current balance | Displayed accurately (e.g. `-₹600`), Available Savings = `₹0`, deficit alert generated | Verified in `moneywise.test.ts` | **Passed (Automated)** |
| Achieved & exceeded savings goal | Congratulatory status, remaining `₹0`, daily `₹0`, progress bar & Savings Jar capped at `100%`, actual balance preserved | Verified in `moneywise.test.ts` & browser | **Passed (Automated)** |
| Expired & same-day savings deadlines | Expired explains target passed (no negative daily math); same-day shows remaining needed today | Verified in `moneywise.test.ts` | **Passed (Automated)** |
| Daily savings ceiling rounding (`₹100 ÷ 3 days`) | Rounds up to nearest paisa (`₹33.34`) | Verified exact `3334` paise (`₹33.34`) in `moneywise.test.ts` | **Passed (Automated)** |
| Tied highest spending categories | Accurately identifies tie in Alert 2 | Verified `"Food & Snacks and Travel are tied ... 50%"` in `moneywise.test.ts` | **Passed (Automated)** |
| No-Spend Streak & date-based alert | Empty = `0`; 3 consecutive zero-expense days -> current `3`, longest `3`, 7-day count `5`, alert active; expense today resets current streak to `0` | Verified in `moneywise.test.ts` & Savings Goal UI | **Passed (Automated)** |
| Visual Savings Jar | Renders proportionally to `cappedProgressPercent` with 25/50/75% ticks and no double-counting | Verified in Savings Goal browser screenshot | **Passed (Automated)** |
| Invalid date filter (`end < start`) | Rejected with clear inline message | Verified in `moneywise.test.ts` | **Passed (Automated)** |
| Combined search & filters (case-insensitive) | Filters work together non-destructively; Clear All restores all entries | Verified in `moneywise.test.ts` & headless browser | **Passed (Automated)** |
| Exact 7-day range across year boundary (`2027-01-03`) | Returns 7 inclusive days `2026-12-28` through `2027-01-03` | Verified in `moneywise.test.ts` | **Passed (Automated)** |
| Page refresh persistence (`localStorage`) | Added, edited, deleted entries and theme persist across reload | Verified in headless browser after synchronous ref-backed `commitState` fix | **Passed (Automated)** |
| Corrupted storage JSON & unsupported schema version | Displays warning banner without crashing or overwriting raw storage | Verified in unit tests & headless browser (`{corrupt-json` preserved untouched) | **Passed (Automated)** |
| Storage write failure (`QuotaExceededError`) | Surfaces explicit error message indicating change was not persisted | Verified with simulated quota-error adapter in `moneywise.test.ts` | **Passed (Automated)** |
| Sample data load, duplicate guard & isolated reset | Loads relative dates; reset clears only `moneywise_app_data_v1` | Verified in unit tests & headless browser | **Passed (Automated)** |
| Cancelled deletion vs confirmed deletion | Cancel keeps entry; Confirm removes entry and updates totals | Verified in headless browser | **Passed (Automated)** |
| Light and dark themes | Both themes render with high contrast and persist across reload | Verified visually in headless Chromium screenshots | **Passed (Automated)** |
| What-If Lab immutability & math (`₹400` reduced `25%` → `₹100` saved) | Exact math without mutating stored transactions or goal | Verified in `moneywise.test.ts` & visually in browser | **Passed (Automated)** |
| Mobile layout & overflow (`390×844` and `320×640`) | Zero horizontal overflow, compact bottom nav, mobile card list | Verified `scrollWidth <= innerWidth` in headless Chromium | **Passed (Automated)** |
| IAIB Terms & Repository Hygiene Audit | Zero secrets, zero backend/AI packages in `package.json`, zero personal details, MIT `LICENSE` and `SUBMISSION_CHECKLIST.md` present, raw prompt attachment removed from `public/` | Verified via repo grep, `package.json` audit, `npm test`, `npm run lint`, and `npm run build` | **Passed (Automated)** |

---

## 3. Tests Requiring Your Manual Verification

Before submitting on the IAIB Platform (by **19 December 2026, 11:59 PM IST**), please verify:

- [ ] **Real mobile device testing:** Open the deployed URL on an actual smartphone (Android Chrome / iOS Safari) to test touch scrolling, date picker usability, and modal layout with the on-screen keyboard open.
- [ ] **Cross-browser reopening:** Close the browser completely and reopen the URL in Chrome, Edge, Firefox, or Safari to confirm `localStorage` persistence under normal (non-incognito) browsing.
- [ ] **Repeated rapid click test:** Rapidly double-click **Save Transaction** on a real device/browser to verify only one entry is created.
- [ ] **Intermediate responsive widths (`375px`, `430px`, `768px`, `1024px`):** Inspect tablet and phone widths in browser DevTools responsive mode.
- [ ] **Keyboard-only & screen-reader walkthrough:** Tab through every page and modal using `Tab`, `Shift+Tab`, `Enter`, `Space`, and `Escape`.
- [ ] **Public static hosting check:** Verify the live deployed link opens publicly in an **incognito/private window** without login.
- [ ] **Screenshots & 2–3 minute explanation video:** Add real screenshots (no personal info) to `README.md`, paste your live & video links into `README.md`, and complete [`SUBMISSION_CHECKLIST.md`](./SUBMISSION_CHECKLIST.md).
