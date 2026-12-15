# Testing Summary

Run automated tests, typechecking, and production build checks locally:

```bash
npm test
npm run lint
npm run build
```

---

## 1. Known-Answer Verification (Fixed Date: `2026-12-15`)

**Inputs:** Pocket Money `₹1,500`, Gifts `₹400`; Food & Snacks `₹450`, Travel `₹250`, Books & Stationery `₹200`, Entertainment `₹100`; Goal `₹2,000` in 20 days (`2027-01-04`).

| Step | Expected | Result |
| :--- | :--- | :--- |
| Initial totals & shares | Income `₹1,900`, Expenses `₹1,000`, Balance `₹900`, Progress `45%`, Remaining `₹1,100`, Daily `₹55`, Shares `45% / 25% / 20% / 10%` | Passed (`npm test`) |
| Edit Food & Snacks `₹450` → `₹350` | Expenses `₹900`, Balance `₹1,000`, Progress `50%`, Remaining `₹1,000`, Daily `₹50` | Passed (`npm test`) |
| Delete `₹100` Entertainment | Expenses `₹800`, Balance `₹1,100`, Progress `55%`, Remaining `₹900`, Daily `₹45` | Passed (`npm test`) |

---

## 2. Automated Unit & Headless Browser Checks

- **Dates & leap years:** Accepts `2024-02-29` / `2028-02-29`; rejects `2025-02-29`, `2026-04-31`, future transaction dates, and `end < start` date ranges; computes exact 7-day windows across year boundaries. *(Passed)*
- **Currency & validation:** Integer paise avoids decimal drift (`0.10 + 0.20 = ₹0.30`); rejects blank, zero, negative, non-numeric, scientific notation, >2 decimal places, and mismatched categories. *(Passed)*
- **Financial edge cases:** Empty state (`Savings Rate: Not available`), zero expenses, negative balance (`-₹600`), ceiling daily savings (`₹100 ÷ 3 = ₹33.34`), tied highest spending categories, achieved/exceeded/same-day/expired goals, and No-Spend Streak calculation. *(Passed)*
- **Search, sorting & What-If Lab:** Same-day entries sort consistently by `createdAt`; combined search + filters are non-destructive; What-If Lab calculations never mutate saved transactions or goals. *(Passed)*
- **Storage reliability:** Persists add/edit/delete and theme across reload; warns without overwriting malformed JSON or unsupported schema versions; surfaces write/quota errors; reset clears only MoneyWise’s storage key. *(Passed)*
- **UI & responsiveness:** Verified light/dark themes, charts, Savings Jar, modals, zero console errors, and zero horizontal overflow at `1440×900`, `390×844`, and `320×640` in headless Chromium. *(Passed)*

---

## 3. Manual Checks Recommended Before Publishing

- [ ] Test on a physical smartphone (scrolling, date inputs, and modal behavior with the mobile keyboard open).
- [ ] Close and reopen the browser to confirm `localStorage` persistence in a normal (non-incognito) session.
- [ ] Test the live deployed URL in an incognito window without login.
- [ ] Walk through keyboard navigation (`Tab`, `Enter`, `Escape`) and intermediate tablet widths (`768px`, `1024px`).
