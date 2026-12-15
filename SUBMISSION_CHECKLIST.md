# IAIB 2026 — Pre-Submission Checklist (Annexure B.7–B.12)

Use this checklist before submitting your **BUILD – Financial Literacy** project on the IAIB Platform.

- **Project Submission Deadline:** 19 December 2026, 11:59 PM IST
- **Screening Test Date:** 20 December 2026 (Slot booking closes 18 December 2026, 11:59 PM IST)
- **Deadline Lock Rule (Clause 7.2 & Annexure B.11):** Do **not** push commits or modify the deployed site after the 19 December 2026, 11:59 PM IST deadline. Keep all three links accessible until after the Grand Finale shortlist is finalized.

---

## 1. Mandatory Submission Deliverables (Annexure B.7)

- [ ] **Public GitHub Repository Link:** Repository visibility is set to **Public**, includes complete source code, `README.md`, `TESTING.md`, `LICENSE`, regular meaningful commits, and zero API keys or secrets.
- [ ] **Live Working Project Link:** Deployed as a static frontend (for example, GitHub Pages, Vercel, Netlify, or Cloudflare Pages) and verified in a **private/incognito browser window** with **no login required**.
- [ ] **2–3 Minute Explanation Video Link:** Uploaded to **YouTube (Unlisted)** or **Google Drive (Anyone with the link can view)** in English or Hindi. Evaluators review the first 3 minutes only. No unlicensed music or copyrighted images.

---

## 2. Functional & Technical Verification (Annexure B.4–B.6 & B.12)

- [ ] **F1 (Add an Entry):** Works on laptop and mobile; rejects blank fields, future dates, zero/negative amounts, >2 decimal places, and invalid calendar dates.
- [ ] **F2 (Saved History):** Newest entries appear first; survives page refresh and browser reopening via `localStorage`.
- [ ] **F3 (Edit & Delete):** Editing updates the existing entry without duplicating; deleting asks for confirmation and updates all totals, charts, and alerts immediately.
- [ ] **F4 (Search & Filters):** Search (category/note), type filter, category filter, presets (`All Time`, `Today`, `Last 7 Days`, `This Month`), and custom date range work together cleanly without modifying saved data.
- [ ] **F5 (Goal & Dashboard):** Dashboard shows Received, Spent, Balance (including negative balances accurately), Savings Rate (`Not available` when income is ₹0), category doughnut chart, last-7-calendar-days bar chart, savings goal progress bar, milestones, and Savings Jar.
- [ ] **F6 (Smart Alerts):** At least two changing messages (Daily Savings Requirement + Highest Spending Category Share) plus date-based alerts (7-day comparison, monthly budget, approaching deadline, no-spend streak), each with a “How is this calculated?” breakdown.
- [ ] **Mobile Responsiveness:** Tested on a real smartphone; no horizontal scroll, readable transaction cards, usable modals with on-screen keyboard.
- [ ] **Privacy & Safety Audit (Clause 11.7, 12.6 & Annexure B.6):**
  - [ ] Sample/fictional financial data only.
  - [ ] No personal details (school name, address, phone number, email address, bank details) in source code, `README.md`, screenshots, or explanation video.
  - [ ] Educational disclaimer visible inside the app and in `README.md` (general information only, never personalized financial advice).

---

## 3. Suggested 2–3 Minute Explanation Video Script (Annexure B.8)

Keep your recording between **2:00 and 3:00 minutes** (evaluators assess the first 3 minutes only):

| Time | What to Cover |
| :--- | :--- |
| **0:00 – 0:20** | Introduce your **first name**, **class (9–12)**, and track (**BUILD – Financial Literacy**). State that you built **MoneyWise — Pocket Money & Savings Tracker**. |
| **0:20 – 0:50** | Explain the problem (students struggle to see where pocket money goes or how small expenses delay a goal) and who it helps (Classes 9–12 students using fictional data). |
| **0:50 – 2:00** | Live demo of all 6 mandatory features: (1) load or add a fictional entry and show invalid-input rejection, (2) show Saved History surviving a refresh, (3) Edit & Delete with confirmation, (4) Search & Filter (e.g., Last 7 Days), (5) Savings Goal, Savings Jar, & Dashboard charts, (6) Dynamic Smart Alerts + “How is this calculated?” + brief look at What-If Lab / Monthly Budget / No-Spend Streak. |
| **2:00 – 2:40** | Explain how you built it (React, TypeScript, Tailwind CSS, Recharts, browser `localStorage`, integer paise math) and **one real challenge you solved** (for example: avoiding IEEE-754 floating-point drift like `55.00000000000001%` by storing amounts in integer paise and scaling numerators before dividing, or ensuring React 19 saves synchronously to `localStorage`). |
| **2:40 – 3:00** | Share one improvement you would add next (for example, CSV export/import for local backups or multi-goal prioritization) and thank the judges. |

---

## 4. AI & Third-Party Disclosure (Copy-Ready for IAIB Submission Form — Clause 6.2.3 & B.9)

> **AI Tools Used:**
> - **ChatGPT:** Used for initial requirements analysis and structured prompt preparation.
> - **Google AI Studio Build:** Used as an AI-assisted development environment to scaffold, write, unit-test, and debug the frontend code.
>
> **Open-Source Libraries & Resources Used:**
> - React, React DOM, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React icons, and `tsx` (for automated unit testing).
> - All icons/illustrations are open-source (`lucide-react`) or original inline SVG components (`MoneyWiseLogo`, `SavingsJar`). No external AI APIs, databases, copyrighted images, or paid assets are used.
