# Design Document

## Overview

The Expense & Budget Visualizer is a zero-dependency single-page web application implemented in plain HTML, CSS, and Vanilla JavaScript. It runs entirely in the browser — no server, no build step, no frameworks — and persists all state to `localStorage`. Users add spending transactions (name, amount, category), view a live pie chart of category totals, sort and delete transactions, manage custom categories, and switch between dark and light themes.

The entire application ships as three files:

| File | Role |
|---|---|
| `index.html` | Markup, CDN script tags, inline theme-init script |
| `css/style.css` | All layout, theming, and responsive styles |
| `js/app.js` | All application logic |

Chart.js (v4) is loaded exclusively from the [jsDelivr CDN](https://cdn.jsdelivr.net/npm/chart.js).

---

## Architecture

The application follows a **unidirectional data flow** pattern implemented without a framework:

```
User Interaction
      │
      ▼
  Event Handler  (js/app.js — event listeners)
      │
      ▼
  State Mutation  (in-memory state object + localStorage write)
      │
      ▼
  Render Functions  (re-render affected UI sections)
      │
      ▼
  DOM / Chart.js Canvas
```

### State Object

A single module-level `state` object is the source of truth at runtime:

```js
const state = {
  transactions: [],   // Array of Transaction objects
  categories: [],     // Array of category name strings (defaults + custom)
  theme: 'light',     // 'light' | 'dark'
  sortMode: 'default' // 'default' | 'amount-asc' | 'amount-desc' | 'category-az'
};
```

`state` is initialized from `localStorage` on page load. All mutations write through to `localStorage` immediately.

### Module Structure (inside js/app.js)

```
js/app.js
├── Constants            (default categories, localStorage keys, color palette)
├── Storage module       (read/write helpers for localStorage)
├── State module         (init, mutate, persist)
├── Validator module     (form and category input validation)
├── Render module        (renderBalance, renderList, renderChart, renderCategories)
├── Chart module         (Chart.js instance creation and update)
└── Event Listeners      (form submit, delete clicks, sort change, theme toggle, category add)
```

No module bundler is used. All code lives in a single IIFE (Immediately Invoked Function Expression) to avoid polluting the global scope.

---

## Components and Interfaces

### 1. Input Form

**HTML elements:** `#item-name` (text input), `#amount` (number input), `#category` (select), `#add-btn` (button), `#form-error` (error message container).

**Behavior:**
- On submit, the `Validator` checks all three fields before any state mutation.
- On success: create a `Transaction`, push to `state.transactions`, persist, re-render list + balance + chart, reset form.
- On failure: display the specific inline error in `#form-error`; no state change.

**Interface (internal functions):**

```js
function handleFormSubmit(event) → void
function resetForm() → void
```

### 2. Transaction List

**HTML elements:** `#transaction-list` (scrollable `<ul>`), each item is a `<li>` with class `transaction-row`.

**Rendered row structure:**

```
[ Item Name ]  [ $Amount ]  [ Category Badge ]  [ Delete Button ]
```

The list renders the transactions in `state.transactions` sorted by `state.sortMode`. Each row stores the transaction ID in a `data-id` attribute so delete events can identify the target.

**Interface:**

```js
function renderList() → void
function buildTransactionRow(transaction) → HTMLElement
```

### 3. Total Balance

**HTML elements:** `#total-balance` (displayed in a prominent `<h2>` or `<div>` at page top).

Recomputed as `state.transactions.reduce((sum, t) => sum + t.amount, 0)` and formatted as a USD currency string.

**Interface:**

```js
function renderBalance() → void
function formatCurrency(amount) → string   // e.g. "$42.50"
```

### 4. Pie Chart

**HTML elements:** `<canvas id="spending-chart">` wrapped in `#chart-container`.

A single Chart.js `'doughnut'` instance is created on first render and updated (not recreated) on every subsequent data change via `chart.data` mutation followed by `chart.update()`. When the transaction list is empty, the chart renders with an empty dataset and displays a center label "No data".

**Interface:**

```js
function initChart() → Chart
function renderChart() → void
function getCategoryTotals() → { [category: string]: number }
```

### 5. Category Manager

**HTML elements:** `#new-category` (text input), `#add-category-btn` (button), `#category-error` (inline error), `#category-list` (optional display of current categories).

Custom categories are stored in `state.categories` (alongside the three defaults). On successful add they are persisted to `localStorage` and injected as `<option>` elements into `#category`.

**Interface:**

```js
function handleCategoryAdd() → void
function renderCategoryDropdown() → void
```

### 6. Sort Control

**HTML elements:** `#sort-select` (`<select>` with four `<option>` values: `default`, `amount-asc`, `amount-desc`, `category-az`).

Changing the sort does not mutate `state.transactions` and does not write to `localStorage`. It only sets `state.sortMode` and calls `renderList()`.

**Interface:**

```js
function getSortedTransactions() → Transaction[]
```

### 7. Theme Toggle

**HTML elements:** `#theme-toggle` (button or checkbox).

**No-flash strategy:** A small synchronous `<script>` block placed inside `<head>` — before any stylesheet or body content — reads `localStorage.getItem('theme')` and immediately sets `document.documentElement.dataset.theme`. CSS variables keyed to `[data-theme="dark"]` apply instantly. No FOUC (flash of unstyled content) can occur because the attribute is set before the browser has painted anything.

**Interface:**

```js
function handleThemeToggle() → void
function applyTheme(theme: 'light' | 'dark') → void
```

### 8. localStorage Persistence

Three keys are used:

| Key | Value | Written when |
|---|---|---|
| `ebv_transactions` | JSON array of Transaction objects | After every add or delete |
| `ebv_categories` | JSON array of category strings | After every category add |
| `ebv_theme` | `'light'` or `'dark'` | After every theme toggle |

On load, `initState()` reads all three keys, falls back to defaults for missing keys, and populates `state`.

---

## Data Models

### Transaction

```js
{
  id: string,       // crypto.randomUUID() or Date.now().toString()
  name: string,     // non-empty, trimmed item description
  amount: number,   // positive finite float
  category: string  // must exist in state.categories
}
```

### Category

A plain `string`. The three defaults (`'Food'`, `'Transport'`, `'Fun'`) are defined as a constant and merged with any custom categories loaded from `localStorage`.

### AppState (runtime)

```js
{
  transactions: Transaction[],
  categories:   string[],
  theme:        'light' | 'dark',
  sortMode:     'default' | 'amount-asc' | 'amount-desc' | 'category-az'
}
```

### localStorage Schema

```
ebv_transactions: '[{"id":"…","name":"…","amount":12.5,"category":"Food"}, …]'
ebv_categories:   '["Food","Transport","Fun","Coffee"]'
ebv_theme:        '"dark"'
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid transaction submission persists and grows the list

*For any* non-empty item name, positive finite amount, and existing category, submitting the form saves the transaction to `localStorage` and increases the transaction list length by exactly one.

**Validates: Requirements 1.3, 9.2**

---

### Property 2: Empty-name submissions are rejected

*For any* form submission where the item name is empty or composed entirely of whitespace, the validator rejects the submission and the transaction list remains unchanged.

**Validates: Requirements 1.4**

---

### Property 3: Invalid amount submissions are rejected

*For any* form submission where the amount value is not a positive finite number (zero, negative, NaN, non-numeric string), the validator rejects the submission and the transaction list remains unchanged.

**Validates: Requirements 1.5, 1.6**

---

### Property 4: Successful submission clears the form

*For any* valid transaction, after a successful form submission all form fields are reset to their default empty or placeholder state.

**Validates: Requirements 1.7**

---

### Property 5: Transaction row rendering completeness

*For any* transaction in the list, its rendered `<li>` row contains the item name text, the formatted amount, the category badge text, and a delete button.

**Validates: Requirements 2.1, 3.1**

---

### Property 6: Balance equals sum of transaction amounts

*For any* set of transactions, the displayed total balance equals the arithmetic sum of all transaction amounts, formatted as a USD currency string matching `/^\$\d+\.\d{2}$/`.

**Validates: Requirements 4.2, 4.3**

---

### Property 7: Delete removes from list and updates balance

*For any* transaction list and any transaction index, deleting that transaction removes it from `localStorage`, removes it from the rendered list, and reduces the displayed balance by exactly that transaction's amount.

**Validates: Requirements 3.2, 3.3**

---

### Property 8: Chart dataset reflects category totals

*For any* set of transactions, the chart's dataset values equal the per-category sums of transaction amounts, with one segment per category that has at least one transaction.

**Validates: Requirements 5.2**

---

### Property 9: Chart category colors are distinct

*For any* N distinct categories present in the transaction list, the N colors assigned to the chart slices are all different (no two segments share the same color).

**Validates: Requirements 5.4**

---

### Property 10: Valid category add persists and appears in dropdown

*For any* non-empty string that does not case-insensitively match an existing category name, adding it via the Category Manager persists it to `localStorage` and immediately adds it as an option in the category dropdown.

**Validates: Requirements 6.2**

---

### Property 11: Invalid category submissions are rejected

*For any* category submission where the name is empty or case-insensitively matches an existing category, the submission is rejected and the category list remains unchanged.

**Validates: Requirements 6.3**

---

### Property 12: Custom categories restored on load

*For any* list of custom category strings previously saved in `localStorage`, initializing the app produces a category dropdown that contains all of those categories.

**Validates: Requirements 6.4, 9.1**

---

### Property 13: Sort order is correct and localStorage is unchanged

*For any* transaction list and any sort mode (`amount-asc`, `amount-desc`, `category-az`), the rendered transaction rows appear in the correct sorted order and the data in `localStorage` is not modified by the sort operation.

**Validates: Requirements 7.2, 7.3**

---

### Property 14: Theme toggle changes and persists theme

*For any* current theme value, activating the theme toggle sets the opposite theme on `document.documentElement.dataset.theme` and writes the new value to `localStorage`.

**Validates: Requirements 8.2, 8.3**

---

### Property 15: Saved theme is applied on load (no flash)

*For any* theme value previously saved to `localStorage`, the inline `<head>` script applies that theme attribute before the page renders, so the applied theme on first paint matches the saved preference.

**Validates: Requirements 8.4**

---

### Property 16: Transaction list restored on load

*For any* array of Transaction objects serialized in `localStorage`, initializing the app renders all of them in the transaction list, restores the correct balance, and populates the chart.

**Validates: Requirements 9.1**

---

## Error Handling

| Scenario | Handling |
|---|---|
| `localStorage` read returns `null` or throws | Catch and fall back to defaults (`[]`, `['Food','Transport','Fun']`, `'light'`) |
| `JSON.parse` fails on stored data | Catch, log warning, reset that key to its default |
| `crypto.randomUUID` unavailable (old browser) | Fall back to `Date.now() + Math.random()` string |
| Chart.js CDN fails to load | Detect `typeof Chart === 'undefined'` on init; hide chart container and display inline notice |
| Form submitted with Chart.js unavailable | App still saves transactions and updates balance/list; only chart is non-functional |
| `amount` field produces floating-point precision issues | Store raw input string, parse with `parseFloat`, round to 2 decimal places on display only |

All validation errors are shown as **inline text** adjacent to the offending field. No `alert()` calls are used. Errors are cleared on the next successful submission.

---

## Testing Strategy

### Unit Tests (example-based)

Use a lightweight test runner (e.g., [Vitest](https://vitest.dev/) or plain assertions in a `test.js` file) to cover:

- `formatCurrency(0)` → `"$0.00"`, `formatCurrency(12.5)` → `"$12.50"`, `formatCurrency(1000)` → `"$1000.00"`
- `Validator.validateForm({ name: '', amount: 10, category: 'Food' })` → error
- `Validator.validateForm({ name: 'Coffee', amount: -5, category: 'Food' })` → error
- `Validator.validateForm({ name: 'Coffee', amount: 3.5, category: 'Food' })` → valid
- `getCategoryTotals([])` → `{}`
- `getCategoryTotals([{category:'Food',amount:5},{category:'Food',amount:3}])` → `{Food:8}`
- Empty transaction list renders placeholder message
- `getSortedTransactions` with `amount-asc` on 3 transactions returns correctly ordered array

### Property-Based Tests

Use [fast-check](https://github.com/dubzzz/fast-check) (loaded via CDN or npm in test environment) with a minimum of **100 iterations** per property.

Each test is tagged with a comment in the format:
`// Feature: expense-budget-visualizer, Property N: <property text>`

**Properties to implement as property-based tests (from the Correctness Properties section):**

| Test | Property |
|---|---|
| Submit valid transaction → list grows by 1, localStorage updated | Property 1 |
| Empty/whitespace name → rejected, list unchanged | Property 2 |
| Non-positive/non-numeric amount → rejected, list unchanged | Property 3 |
| Successful submit → form cleared | Property 4 |
| Every row contains name, amount, badge, delete button | Property 5 |
| Balance == sum of amounts, formatted as USD | Property 6 |
| Delete reduces balance by exact amount | Property 7 |
| Chart dataset == per-category sums | Property 8 |
| N distinct categories → N distinct colors | Property 9 |
| Valid category add → in localStorage and dropdown | Property 10 |
| Empty/duplicate category → rejected, list unchanged | Property 11 |
| Categories in localStorage → restored in dropdown on load | Property 12 |
| Sort mode produces correct order, localStorage unchanged | Property 13 |
| Theme toggle → opposite theme applied and persisted | Property 14 |
| Saved theme in localStorage → applied on init | Property 15 |
| Transactions in localStorage → all rendered on init | Property 16 |

**Configuration:** Each property test runs at minimum 100 iterations (`{ numRuns: 100 }`).

### Integration / Manual Tests

- Verify Chart.js CDN loads and chart renders in Chrome, Edge, Firefox, Safari
- Verify no theme flash on hard reload when dark mode is saved
- Verify responsive layout at 320 px, 480 px, 768 px, 1280 px, 1920 px viewport widths
- Verify all interactive elements meet 44 × 44 px touch target size
- Verify app works correctly after clearing and re-populating localStorage
