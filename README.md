# Ledgerly — Expense Tracker & Budget Planner

A responsive personal-finance web app for tracking income and expenses, planning monthly category budgets, and visualising spending — built with HTML, CSS and vanilla JavaScript, with all data stored locally in the browser.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-222222?style=flat&logo=github&logoColor=white)

![Ledgerly dashboard screenshot](screenshot.png)

## Overview

Ledgerly answers the three questions most people actually ask about their money: *How much do I have? Where did it go this month? Am I staying inside my budgets?*

Spreadsheets answer those questions too, but they are slow to update on a phone and easy to break. Ledgerly is a single-page app with no account, no backend and no build step: open it, add a transaction in seconds, and the summary cards, charts and budget bars update instantly. Because everything is stored in `localStorage`, your financial data never leaves your device — there is no server to trust and nothing to sign up for.

It is designed for individuals who want lightweight monthly budgeting: freelancers mixing salary and project income, students watching category limits, or anyone who wants a clear picture of one month at a time without the weight of a full accounting tool.

## Features

- **Add, edit and delete transactions** — income or expense, with amount, category, date and an optional note; inline validation with clear error messages
- **Separate category sets** — 9 expense categories (Housing, Food & Dining, Transport, Shopping, Utilities, Health, Entertainment, Education, Other) and 6 income categories (Salary, Freelance, Business, Investment, Gift, Other Income), each with its own colour used consistently across the list, charts and budgets
- **Monthly summary cards** — all-time total balance, income this month, expenses this month, and savings rate with a progress bar and a plain-language verdict
- **Month navigation** — step backwards/forwards through months or jump back to today; every panel (stats, charts, budgets, list) follows the selected month
- **Spending-by-category donut chart** — hand-drawn on `<canvas>`, with a legend showing amount and percentage per category and a hover state that swaps the centre label to the hovered slice
- **Daily spending bar chart** — expenses per day of the month on `<canvas>`, with hover tooltip, peak-day highlighting, today highlighting, gridlines and peak/average summary
- **Budget planner** — set a monthly limit per expense category; progress bars turn amber at 80% used and red when over budget, with "left / over by" notes and an overall budgeted-vs-spent total
- **Search, filter and sort** — free-text search over notes and categories, filter by category and by income/expense, sort by date or amount in either direction
- **Currency selector** — USD, EUR, EGP or GBP formatting applied everywhere (amounts are re-labelled, not converted)
- **CSV export and import** — export every transaction to `ledgerly-transactions.csv`; import the same format back (quoted fields supported, invalid rows are skipped and reported)
- **Local persistence** — transactions, budgets and currency survive reloads via `localStorage`
- **Demo data** — sensible sample transactions and budgets are seeded on first run so the dashboard is meaningful immediately, with a one-click "Reset demo data" button
- **Toast notifications** for every action (added, updated, deleted, imported, exported, budget saved)
- **Fully responsive** — four-column stat grid and two-column layout collapse gracefully to a single column on phones
- **Zero external dependencies** — no frameworks, no chart library, no web fonts, no CDN calls; the whole app works offline once loaded

## Live Demo

👉 **[https://bgp0.github.io/expense-tracker-app/](https://bgp0.github.io/expense-tracker-app/)**

## Tech Stack & How It Was Built

| Layer | Choice |
|---|---|
| Markup | Semantic HTML5 (`header`, `main`, `section`, `article`, labelled form controls) |
| Styling | Hand-written CSS with custom properties, CSS Grid layout, media-query breakpoints at 1020px / 720px / 460px |
| Logic | Vanilla JavaScript (ES2020), single `js/main.js`, no modules or bundler |
| Charts | Raw Canvas 2D API, devicePixelRatio-aware so they stay sharp on retina displays |
| Storage | `localStorage`, one versioned JSON key |
| Hosting | GitHub Pages (static, `main` branch root) |

### Architecture

The app follows a simple unidirectional flow: a single `state` object is the source of truth, every mutation calls `save()` (persist) and `render()` (repaint), and `render()` fans out to five focused painters — `renderStats()`, `renderBudgets()`, `renderDonut()`, `renderBars()` and `renderList()`. There is no virtual DOM; each painter rebuilds its own small slice of the page with template strings, which is more than fast enough at personal-finance scale and keeps the code easy to follow.

A separate `view` date (always pinned to the 1st of a month) controls which month is on screen, so month navigation never mutates data — it only changes what the painters filter by.

### Data model & localStorage schema

Everything lives under one key, `ledgerly.v1`, so the schema can be migrated later by bumping the version:

```json
{
  "currency": "USD",
  "budgets": { "Housing": 900, "Food & Dining": 450 },
  "transactions": [
    { "id": "m3k9x2ab7f", "type": "expense", "amount": 96.40,
      "category": "Food & Dining", "date": "2026-12-03", "note": "Weekly groceries" }
  ]
}
```

Amounts are stored as positive numbers with the direction carried by `type`, dates as ISO `YYYY-MM-DD` strings (which sort and month-filter correctly with plain string comparison), and budgets as a flat category → limit map. On first run — or if stored data is missing/corrupt — the app seeds demo transactions dated relative to the current month, so the charts and budgets always have something realistic to show.

### Charts without a library

Both charts are drawn by hand on `<canvas>`:

- The **donut** computes each category's share of the month's expenses, draws annular slices with `arc()` in both directions, records slice angles for hit-testing, and updates the centre label on hover.
- The **bar chart** buckets expenses by day-of-month, scales bars to the peak day, draws gridlines with formatted value labels, and keeps bar geometry around so `mousemove` can position an HTML tooltip.
- `setupCanvas()` scales the backing store by `devicePixelRatio` and re-renders on window resize (debounced), so charts stay crisp and correctly sized at any viewport.

### Key functions

| Function | Responsibility |
|---|---|
| `load()` / `save()` / `seed()` | Read, persist and initialise state |
| `render()` | Repaint month label, stats, budgets, charts and list |
| `renderStats()` | Balance, monthly income/expenses, savings rate |
| `renderBudgets()` | Per-category limits, progress bars, over-budget states |
| `renderDonut()` / `renderBars()` | Canvas charts + legends/tooltips |
| `renderList()` | Search/filter/sort pipeline and transaction rows with edit/delete |
| `parseCSV()` | Small RFC-4180-style parser (quoted cells, escaped quotes, CRLF) |
| `fmt()` | Currency formatting used by every number on screen |

### Design decisions

- **No backend, on purpose.** Personal finance data is sensitive; keeping it in `localStorage` removes accounts, passwords and privacy risk entirely. CSV export is the escape hatch for backups and spreadsheets.
- **Vanilla JS over a framework.** The app's state is small and its interactions are simple; a framework would add build tooling without buying anything. The result loads instantly and can be read end-to-end in one file.
- **Colour as the category system.** Each category owns one colour, reused in the transaction badge, donut slice, legend dot and budget bar, so users learn the mapping once.
- **Month-first navigation.** Budgeting is a monthly habit, so the month — not an infinite scroll — is the primary lens; the all-time balance is still always visible.
- **Currency is formatting, not conversion.** Switching currency re-labels amounts rather than applying exchange rates, which would silently corrupt a user's real records.

### Accessibility

Semantic landmarks and headings, `aria-label`s on icon buttons and chart canvases (`role="img"`), a polite live region for toasts, `role="alert"` form errors, labelled budget inputs with `progressbar` semantics, visible focus rings, and full keyboard operability of every control.

## Project Structure

```
expense-tracker-app/
├── index.html        # Page structure: top bar, stat cards, form, budgets, charts, list
├── css/
│   └── style.css     # All styling: layout grid, cards, charts, responsive breakpoints
├── js/
│   └── main.js       # State, persistence, rendering, canvas charts, CSV import/export
├── screenshot.png    # Dashboard screenshot (1400×900)
└── README.md
```

## Getting Started

No build step and no dependencies. Either open the live demo above, or run it locally:

```bash
git clone https://github.com/bgp0/expense-tracker-app.git
cd expense-tracker-app
# then either open index.html directly, or serve it:
python3 -m http.server 8000
# visit http://localhost:8000
```

## Usage Guide

1. **Add a transaction** — choose Expense or Income, enter the amount, pick a category and date, add an optional note, and submit. The dashboard jumps to that transaction's month so you see it land.
2. **Edit or delete** — use the pencil/trash icons on any transaction row. Editing loads the entry back into the form; deleting asks for confirmation.
3. **Plan budgets** — type a monthly limit next to any category in *Monthly budgets*. Bars show spending against the limit and warn you before you overshoot.
4. **Explore months** — use the ‹ › arrows in the top bar (or *Today*) to review past months; stats, charts, budgets and the list all follow.
5. **Find things** — search notes/categories, filter by category or type, and sort by date or amount.
6. **Back up / move data** — *Export CSV* downloads everything; *Import* reads a CSV with `date,type,category,amount,note` columns (the exported format round-trips).
7. **Start over** — *Reset demo data* restores the sample transactions and budgets.

## Roadmap

- Recurring transactions (rent, subscriptions, salary) with automatic monthly entries
- Month-over-month comparison and a 6-month income-vs-expenses trend chart
- Custom user-defined categories with a colour picker
- Per-month budget overrides instead of one standing limit per category
- Optional PIN lock and encrypted export for shared devices
- PWA support (installable, offline cache) and dark mode

## License

Released under the [MIT License](https://opensource.org/licenses/MIT) — free to use, modify and distribute.

> **Note:** Ledgerly is a demo/personal project. The seeded transactions are fictional sample data, and the app provides no financial advice. Your real data is stored only in your own browser's `localStorage`; clearing site data will erase it, so export a CSV if you want a backup.
