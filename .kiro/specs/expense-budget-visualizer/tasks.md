# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement the Expense & Budget Visualizer as three files (`index.html`, `css/style.css`, `js/app.js`) using plain HTML, CSS, and Vanilla JavaScript. All state lives in a single in-memory `state` object that is persisted to `localStorage`. The implementation proceeds in layers: static structure first, then persistence and core logic, then UI rendering, then validation, then chart integration, then sorting and categories, and finally theming.

## Tasks

- [x] 1. Create project file structure and static HTML skeleton
  - Create `index.html` at the project root with the full semantic markup: `#item-name`, `#amount`, `#category`, `#add-btn`, `#form-error`, `#total-balance`, `#transaction-list`, `#spending-chart`, `#chart-container`, `#sort-select`, `#new-category`, `#add-category-btn`, `#category-error`, `#theme-toggle`
  - Add the Chart.js v4 CDN `<script>` tag from jsDelivr
  - Add an inline synchronous `<script>` block inside `<head>` (before stylesheets) that reads `localStorage.getItem('ebv_theme')` and sets `document.documentElement.dataset.theme` immediately to prevent theme flash
  - Add `<link>` to `css/style.css` and `<script src="js/app.js" defer>` tags
  - Create `css/style.css` as an empty file
  - Create `js/app.js` as an empty file
  - _Requirements: 11.3, 8.4_

- [x] 2. Implement constants, storage helpers, and state initialisation in `js/app.js`
  - [x] 2.1 Write the IIFE wrapper, constants (`DEFAULT_CATEGORIES`, `LS_KEYS`, `COLOR_PALETTE`), and Storage module (`loadFromStorage`, `saveToStorage`)
    - `DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun']`
    - `LS_KEYS = { transactions: 'ebv_transactions', categories: 'ebv_categories', theme: 'ebv_theme' }`
    - `COLOR_PALETTE` — at least 16 distinct hex colors
    - Wrap `JSON.parse` calls in try/catch; fall back to defaults on error
    - _Requirements: 9.2, 11.3_

  - [x] 2.2 Write `initState()` to populate `state` from `localStorage`, falling back to defaults for missing or corrupt keys
    - `state.transactions`, `state.categories` (defaults merged with custom), `state.theme`, `state.sortMode`
    - _Requirements: 9.1, 6.4_

  - [ ]* 2.3 Write unit tests for `loadFromStorage` and `initState` using Vitest
    - Verify fallback to defaults when `localStorage` is empty or contains invalid JSON
    - _Requirements: 9.1, 9.2_

- [x] 3. Implement core rendering functions
  - [x] 3.1 Write `formatCurrency(amount)` and `renderBalance()`
    - `formatCurrency` → `"$0.00"` format using `toFixed(2)` with `$` prefix
    - `renderBalance` reads `state.transactions`, sums amounts, writes to `#total-balance`
    - _Requirements: 4.2, 4.3_

  - [ ]* 3.2 Write property test for balance calculation (Property 6)
    - **Property 6: Balance equals sum of transaction amounts**
    - **Validates: Requirements 4.2, 4.3**
    - Use fast-check; generate arrays of random positive amounts and assert display matches sum formatted as USD (`/^\$\d+\.\d{2}$/`)
    - `{ numRuns: 100 }`

  - [x] 3.3 Write `buildTransactionRow(transaction)` and `renderList()`
    - Each `<li>` contains: item name text, formatted amount, category badge (`<span>`), delete button with `data-id` attribute
    - `renderList` applies `getSortedTransactions()` and re-renders `#transaction-list`
    - Render a placeholder `<li>` with "No transactions yet" when list is empty
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1_

  - [ ]* 3.4 Write property test for transaction row rendering completeness (Property 5)
    - **Property 5: Transaction row rendering completeness**
    - **Validates: Requirements 2.1, 3.1**
    - For any generated transaction, assert the produced `<li>` contains name text, `$`-prefixed amount, category badge, and a delete button

- [x] 4. Checkpoint — Ensure balance and list rendering are correct
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement the Validator module
  - [x] 5.1 Write `Validator.validateForm({ name, amount, category })` returning `{ valid, error }`
    - Reject if name is empty/whitespace (Property 2)
    - Reject if amount is non-numeric, zero, negative, or non-finite (Properties 2, 3)
    - Return `{ valid: true }` on success
    - _Requirements: 1.4, 1.5, 1.6_

  - [ ]* 5.2 Write property test for empty/whitespace name rejection (Property 2)
    - **Property 2: Empty-name submissions are rejected**
    - **Validates: Requirements 1.4**
    - Use fast-check `fc.stringMatching(/^\s*$/)` to generate blank names; assert validator returns invalid
    - `{ numRuns: 100 }`

  - [ ]* 5.3 Write property test for invalid amount rejection (Property 3)
    - **Property 3: Invalid amount submissions are rejected**
    - **Validates: Requirements 1.5, 1.6**
    - Generate non-positive numbers (`fc.double({ max: 0 })`), NaN, Infinity; assert validator returns invalid
    - `{ numRuns: 100 }`

  - [x] 5.4 Write `Validator.validateCategory(name, existingCategories)` returning `{ valid, error }`
    - Reject if name is empty/whitespace
    - Reject if name matches any existing category case-insensitively (Property 11)
    - _Requirements: 6.3_

  - [ ]* 5.5 Write property test for invalid category rejection (Property 11)
    - **Property 11: Invalid category submissions are rejected**
    - **Validates: Requirements 6.3**
    - Generate duplicates (same string, different case) and empty strings; assert validator returns invalid
    - `{ numRuns: 100 }`

- [x] 6. Implement form submission, transaction add, and form reset
  - [x] 6.1 Write `handleFormSubmit(event)`, `generateId()`, and `resetForm()`
    - `generateId`: use `crypto.randomUUID()` with fallback to `Date.now() + Math.random()`
    - On valid submit: create `Transaction`, push to `state.transactions`, call `saveToStorage`, then `renderList`, `renderBalance`, `renderChart`
    - On invalid submit: display error in `#form-error`; clear error on next successful submit
    - `resetForm` clears all form field values
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_

  - [ ]* 6.2 Write property test for valid submission growing the list (Property 1)
    - **Property 1: Valid transaction submission persists and grows the list**
    - **Validates: Requirements 1.3, 9.2**
    - For any valid `{ name, amount, category }`, call the add logic, assert `state.transactions.length` increased by 1 and `localStorage` contains the new transaction
    - `{ numRuns: 100 }`

  - [ ]* 6.3 Write property test for form reset after successful submit (Property 4)
    - **Property 4: Successful submission clears the form**
    - **Validates: Requirements 1.7**
    - After a valid submit, assert all form fields are empty/reset

- [x] 7. Implement transaction delete
  - [x] 7.1 Wire a delegated click listener on `#transaction-list` to `handleDelete(id)`
    - `handleDelete`: remove transaction by `id` from `state.transactions`, call `saveToStorage`, then `renderList`, `renderBalance`, `renderChart`
    - _Requirements: 3.1, 3.2, 3.3_

  - [ ]* 7.2 Write property test for delete reducing balance (Property 7)
    - **Property 7: Delete removes from list and updates balance**
    - **Validates: Requirements 3.2, 3.3**
    - For any list and a randomly picked index, assert balance decreases by exactly that transaction's amount and `localStorage` no longer contains it
    - `{ numRuns: 100 }`

- [x] 8. Checkpoint — Ensure add/delete flows are fully wired and all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Implement the Chart module
  - [x] 9.1 Write `getCategoryTotals()` and `initChart()`
    - `getCategoryTotals` reduces `state.transactions` to `{ [category]: totalAmount }`
    - `initChart` creates a Chart.js `'doughnut'` instance on `#spending-chart`; detect `typeof Chart === 'undefined'` and hide `#chart-container` with an inline notice if CDN failed
    - Center label "No data" when dataset is empty
    - _Requirements: 5.1, 5.3_

  - [x] 9.2 Write `renderChart()`
    - On first call create the chart instance via `initChart()`; on subsequent calls update `chart.data` and call `chart.update()` (never recreate)
    - Pull colors from `COLOR_PALETTE` indexed by category, ensuring each category always gets the same color
    - _Requirements: 5.2, 5.4_

  - [ ]* 9.3 Write property test for chart dataset matching category totals (Property 8)
    - **Property 8: Chart dataset reflects category totals**
    - **Validates: Requirements 5.2**
    - For any set of transactions, assert `getCategoryTotals()` values equal per-category sums
    - `{ numRuns: 100 }`

  - [ ]* 9.4 Write property test for distinct chart colors (Property 9)
    - **Property 9: Chart category colors are distinct**
    - **Validates: Requirements 5.4**
    - For any N distinct categories (up to palette size), assert all N assigned colors are unique
    - `{ numRuns: 100 }`

- [x] 10. Implement Sort Control
  - [x] 10.1 Write `getSortedTransactions()` and wire the `change` listener on `#sort-select`
    - `amount-asc`, `amount-desc`, `category-az` comparators; `default` returns insertion order
    - Listener sets `state.sortMode` (no `localStorage` write) and calls `renderList()`
    - _Requirements: 7.1, 7.2, 7.3_

  - [ ]* 10.2 Write property test for sort correctness and localStorage immutability (Property 13)
    - **Property 13: Sort order is correct and localStorage is unchanged**
    - **Validates: Requirements 7.2, 7.3**
    - For any transaction array and sort mode, assert rendered order matches expected sort and `localStorage` data is unchanged
    - `{ numRuns: 100 }`

- [x] 11. Implement Category Manager
  - [x] 11.1 Write `handleCategoryAdd()` and `renderCategoryDropdown()`
    - On valid add: push to `state.categories`, call `saveToStorage`, call `renderCategoryDropdown` to inject a new `<option>` into `#category`
    - On invalid: show error in `#category-error`
    - `renderCategoryDropdown` rebuilds all `<option>` elements from `state.categories`
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [ ]* 11.2 Write property test for valid category add (Property 10)
    - **Property 10: Valid category add persists and appears in dropdown**
    - **Validates: Requirements 6.2**
    - For any valid non-duplicate name, assert it appears in `state.categories`, in `localStorage`, and as a dropdown `<option>`
    - `{ numRuns: 100 }`

  - [ ]* 11.3 Write property test for category restoration on load (Property 12)
    - **Property 12: Custom categories restored on load**
    - **Validates: Requirements 6.4, 9.1**
    - Pre-populate `localStorage` with custom categories, call `initState`, assert all categories present in dropdown
    - `{ numRuns: 100 }`

- [x] 12. Checkpoint — Ensure chart, sort, and category features all pass tests
  - Ensure all tests pass, ask the user if questions arise.

- [x] 13. Implement Theme Toggle
  - [x] 13.1 Write `handleThemeToggle()` and `applyTheme(theme)`
    - `applyTheme` sets `document.documentElement.dataset.theme` and updates `#theme-toggle` label/icon
    - `handleThemeToggle` flips `state.theme`, calls `applyTheme`, writes to `localStorage`
    - _Requirements: 8.1, 8.2, 8.3_

  - [ ]* 13.2 Write property test for theme toggle (Property 14)
    - **Property 14: Theme toggle changes and persists theme**
    - **Validates: Requirements 8.2, 8.3**
    - For any starting theme, assert toggle produces the opposite theme in both DOM attribute and `localStorage`
    - `{ numRuns: 100 }`

  - [ ]* 13.3 Write property test for saved theme applied on load (Property 15)
    - **Property 15: Saved theme is applied on load (no flash)**
    - **Validates: Requirements 8.4**
    - Pre-set `localStorage` theme key, call the inline init logic, assert `dataset.theme` matches before any render

- [x] 14. Implement full localStorage restore on app load
  - [x] 14.1 Wire `initState()` → `renderBalance()` → `renderList()` → `renderChart()` → `renderCategoryDropdown()` call sequence at the bottom of the IIFE (the application entry point)
    - Covers the full restore path: transactions, balance, chart, categories, theme all populated from `localStorage`
    - _Requirements: 9.1, 6.4, 8.4_

  - [ ]* 14.2 Write property test for full transaction list restore on load (Property 16)
    - **Property 16: Transaction list restored on load**
    - **Validates: Requirements 9.1**
    - Pre-populate `localStorage` with an array of transactions, re-run init sequence, assert all transactions rendered and balance correct
    - `{ numRuns: 100 }`

- [x] 15. Implement responsive CSS in `css/style.css`
  - Write all layout, spacing, typography, and color-contrast rules
  - CSS custom properties for light/dark palettes keyed to `[data-theme="dark"]`
  - Flexbox/Grid layout adapting from 320 px to 1920 px; no horizontal overflow
  - Minimum 44 × 44 px touch targets for all interactive controls
  - Base font size ≥ 14 px; sufficient contrast in both themes
  - Media queries: ≤ 480 px (single-column stacked), 481–768 px (two-column), ≥ 769 px (full layout)
  - Category badge styles, transaction row styles, chart container, error message styles
  - _Requirements: 10.1, 10.2, 10.3, 12.2, 12.3_

- [x] 16. Final integration and wiring
  - [x] 16.1 Verify all event listeners are attached: form submit (`#add-btn`), delegated delete on `#transaction-list`, `#sort-select` change, `#add-category-btn` click, `#theme-toggle` click
    - Confirm no global scope pollution (everything inside IIFE)
    - Confirm Chart.js CDN fallback path works (hide chart, show notice)
    - _Requirements: 1.3, 3.2, 7.2, 6.2, 8.2, 11.1, 11.4_

  - [ ]* 16.2 Write integration tests covering add→delete→restore cycle
    - Add multiple transactions across categories, delete one, reload (re-run init), assert restored state matches
    - _Requirements: 9.1, 9.2, 3.2_

- [x] 17. Final checkpoint — Ensure all tests pass and all files are complete
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements and design properties for traceability
- The entire application lives in exactly three files: `index.html`, `css/style.css`, `js/app.js` — no additional files may be created
- Property tests use fast-check with `{ numRuns: 100 }` minimum; tag each test with `// Feature: expense-budget-visualizer, Property N: <text>`
- Unit tests use Vitest (run with `vitest --run` for single execution)
- Checkpoints validate incremental progress before moving to the next layer

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3"] },
    { "id": 3, "tasks": ["3.1", "3.3"] },
    { "id": 4, "tasks": ["3.2", "3.4"] },
    { "id": 5, "tasks": ["4"] },
    { "id": 6, "tasks": ["5.1", "5.4"] },
    { "id": 7, "tasks": ["5.2", "5.3", "5.5"] },
    { "id": 8, "tasks": ["6.1"] },
    { "id": 9, "tasks": ["6.2", "6.3", "7.1"] },
    { "id": 10, "tasks": ["7.2"] },
    { "id": 11, "tasks": ["8"] },
    { "id": 12, "tasks": ["9.1"] },
    { "id": 13, "tasks": ["9.2"] },
    { "id": 14, "tasks": ["9.3", "9.4", "10.1"] },
    { "id": 15, "tasks": ["10.2", "11.1"] },
    { "id": 16, "tasks": ["11.2", "11.3"] },
    { "id": 17, "tasks": ["12"] },
    { "id": 18, "tasks": ["13.1"] },
    { "id": 19, "tasks": ["13.2", "13.3", "14.1"] },
    { "id": 20, "tasks": ["14.2"] },
    { "id": 21, "tasks": ["15"] },
    { "id": 22, "tasks": ["16.1"] },
    { "id": 23, "tasks": ["16.2"] },
    { "id": 24, "tasks": ["17"] }
  ]
}
```
