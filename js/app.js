(function () {
  'use strict';

  // ─── Constants ───────────────────────────────────────────────────────────────

  const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];

  const LS_KEYS = {
    transactions: 'ebv_transactions',
    categories:   'ebv_categories',
    theme:        'ebv_theme',
  };

  // 16 visually distinct hex colors for chart slices
  const COLOR_PALETTE = [
    '#E63946', // vivid red
    '#F4A261', // sandy orange
    '#2A9D8F', // teal
    '#457B9D', // steel blue
    '#A8DADC', // pale cyan
    '#6A4C93', // purple
    '#F9C74F', // golden yellow
    '#90BE6D', // sage green
    '#43AA8B', // medium seafoam
    '#F3722C', // burnt orange
    '#577590', // slate blue
    '#C77DFF', // lavender violet
    '#FF6B6B', // coral red
    '#4CC9F0', // sky blue
    '#06D6A0', // mint green
    '#FFB703', // amber
  ];

  // ─── Storage Module ───────────────────────────────────────────────────────────

  const Storage = {
    /**
     * Reads a value from localStorage by key.
     * Falls back to `defaultValue` when the key is absent or the stored JSON
     * cannot be parsed.
     *
     * @param {string} key
     * @param {*} defaultValue
     * @returns {*}
     */
    loadFromStorage(key, defaultValue) {
      try {
        const raw = localStorage.getItem(key);
        if (raw === null) return defaultValue;
        return JSON.parse(raw);
      } catch (err) {
        console.warn(`[EBV] Failed to load "${key}" from localStorage:`, err);
        return defaultValue;
      }
    },

    /**
     * Serialises `value` to JSON and writes it to localStorage under `key`.
     *
     * @param {string} key
     * @param {*} value
     */
    saveToStorage(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (err) {
        console.warn(`[EBV] Failed to save "${key}" to localStorage:`, err);
      }
    },
  };

  // ─── State ───────────────────────────────────────────────────────────────────

  const state = {
    transactions: [],
    categories:   [],
    theme:        'light',
    sortMode:     'default',
  };

  /**
   * Populates `state` from localStorage, falling back to safe defaults for any
   * missing or corrupt data. `sortMode` is never persisted and always resets to
   * `'default'` on load.
   */
  function initState() {
    // Transactions — default to empty array
    state.transactions = Storage.loadFromStorage(LS_KEYS.transactions, []);

    // Categories — defaults first, then any saved custom categories (deduplicated)
    const savedCategories = Storage.loadFromStorage(LS_KEYS.categories, []);
    const merged = [...DEFAULT_CATEGORIES];
    for (const cat of savedCategories) {
      if (!merged.some(existing => existing.toLowerCase() === cat.toLowerCase())) {
        merged.push(cat);
      }
    }
    state.categories = merged;

    // Theme — default to 'light'
    state.theme = Storage.loadFromStorage(LS_KEYS.theme, 'light');

    // Sort mode is never persisted; always start at insertion order
    state.sortMode = 'default';
  }


  // ─── Render: Balance ─────────────────────────────────────────────────────────

  /**
   * Formats a numeric amount as a USD currency string.
   *
   * @param {number} amount
   * @returns {string}  e.g. "$0.00", "$12.50", "$1000.00"
   */
  function formatCurrency(amount) {
    return '$' + amount.toFixed(2);
  }

  /**
   * Sums all transaction amounts in `state` and writes the formatted total to
   * the `#total-balance` element.
   */
  function renderBalance() {
    const total = state.transactions.reduce((sum, t) => sum + t.amount, 0);
    const el = document.getElementById('total-balance');
    if (el) {
      el.textContent = formatCurrency(total);
    }
  }


  // ─── Validator Module ─────────────────────────────────────────────────────────

  const Validator = {
    /**
     * Validates the add-transaction form inputs.
     *
     * Rules:
     *   1. `name` must be non-empty after trimming whitespace.
     *   2. `amount` must not be falsy / empty string.
     *   3. `parseFloat(amount)` must be a finite positive number.
     *
     * @param {{ name: string, amount: string|number, category: string }} fields
     * @returns {{ valid: true } | { valid: false, error: string }}
     */
    validateForm({ name, amount, category }) {
      // 1. Name must not be empty or whitespace-only
      if (!name || String(name).trim() === '') {
        return { valid: false, error: 'Item name is required.' };
      }

      // 2. Amount field must not be falsy / empty string
      if (amount === '' || amount === null || amount === undefined) {
        return { valid: false, error: 'Amount is required.' };
      }

      // 3. Parsed amount must be a finite positive number
      const parsed = parseFloat(amount);
      if (!isFinite(parsed) || isNaN(parsed) || parsed <= 0) {
        return { valid: false, error: 'Amount must be a positive number.' };
      }

      return { valid: true };
    },

    /**
     * Validates a new category name against the current category list.
     *
     * Rules:
     *   1. `name` must be non-empty after trimming whitespace.
     *   2. `name.trim()` must not match any item in `existingCategories`
     *      case-insensitively (Property 11).
     *
     * @param {string} name
     * @param {string[]} existingCategories
     * @returns {{ valid: true } | { valid: false, error: string }}
     */
    validateCategory(name, existingCategories) {
      // 1. Name must not be empty or whitespace-only
      if (!name || String(name).trim() === '') {
        return { valid: false, error: 'Category name is required.' };
      }

      // 2. Name must not duplicate an existing category (case-insensitive)
      const trimmed = String(name).trim().toLowerCase();
      if (existingCategories.some(cat => cat.toLowerCase() === trimmed)) {
        return { valid: false, error: 'Category already exists.' };
      }

      return { valid: true };
    },
  };

  // ─── Sort ────────────────────────────────────────────────────────────────────

  /**
   * Returns a sorted shallow copy of `state.transactions` according to
   * `state.sortMode`. Never mutates `state.transactions`.
   *
   * Sort modes:
   *   'amount-asc'   — ascending by amount (smallest first)
   *   'amount-desc'  — descending by amount (largest first)
   *   'category-az'  — alphabetical by category name (locale-aware)
   *   'default'      — insertion order (no sort applied)
   *
   * @returns {Transaction[]}
   */
  function getSortedTransactions() {
    const copy = state.transactions.slice();

    switch (state.sortMode) {
      case 'amount-asc':
        copy.sort((a, b) => a.amount - b.amount);
        break;
      case 'amount-desc':
        copy.sort((a, b) => b.amount - a.amount);
        break;
      case 'category-az':
        copy.sort((a, b) => a.category.localeCompare(b.category));
        break;
      default:
        // 'default' — preserve insertion order, nothing to do
        break;
    }

    return copy;
  }

  // ─── Render: Transaction List ─────────────────────────────────────────────────

  /**
   * Builds a single `<li>` row for a transaction.
   *
   * Structure:
   *   <li class="transaction-row">
   *     <span class="tx-name">…</span>
   *     <span class="tx-amount">$…</span>
   *     <span class="tx-category category-badge">…</span>
   *     <button class="delete-btn" data-id="…">Delete</button>
   *   </li>
   *
   * @param {{ id: string, name: string, amount: number, category: string }} transaction
   * @returns {HTMLLIElement}
   */
  function buildTransactionRow(transaction) {
    const li = document.createElement('li');
    li.className = 'transaction-row';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'tx-name';
    nameSpan.textContent = transaction.name;

    const amountSpan = document.createElement('span');
    amountSpan.className = 'tx-amount';
    amountSpan.textContent = formatCurrency(transaction.amount);

    const categorySpan = document.createElement('span');
    categorySpan.className = 'tx-category category-badge';
    categorySpan.textContent = transaction.category;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.dataset.id = transaction.id;

    li.appendChild(nameSpan);
    li.appendChild(amountSpan);
    li.appendChild(categorySpan);
    li.appendChild(deleteBtn);

    return li;
  }

  /**
   * Clears `#transaction-list` and re-renders it from the current sorted state.
   * Renders a placeholder when there are no transactions.
   */
  function renderList() {
    const ul = document.getElementById('transaction-list');
    if (!ul) return;

    // Clear existing rows
    ul.innerHTML = '';

    const sorted = getSortedTransactions();

    if (sorted.length === 0) {
      const placeholder = document.createElement('li');
      placeholder.className = 'tx-placeholder';
      placeholder.textContent = 'No transactions yet';
      ul.appendChild(placeholder);
      return;
    }

    for (const transaction of sorted) {
      ul.appendChild(buildTransactionRow(transaction));
    }
  }


  // ─── ID Generation ───────────────────────────────────────────────────────────

  /**
   * Generates a unique string ID for a new transaction.
   * Uses `crypto.randomUUID()` when available; falls back to a timestamp +
   * random string combination for older browsers.
   *
   * @returns {string}
   */
  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return Date.now().toString() + Math.random().toString(36).slice(2);
  }


  // ─── Form Helpers ─────────────────────────────────────────────────────────────

  /**
   * Resets all add-transaction form fields to their default empty state and
   * clears any displayed inline error.
   */
  function resetForm() {
    const nameInput     = document.getElementById('item-name');
    const amountInput   = document.getElementById('amount');
    const categorySelect = document.getElementById('category');
    const formError     = document.getElementById('form-error');

    if (nameInput)      nameInput.value = '';
    if (amountInput)    amountInput.value = '';
    if (categorySelect) categorySelect.selectedIndex = 0;
    if (formError)      formError.textContent = '';
  }

  /**
   * Handles the add-transaction form submission.
   *
   * Flow:
   *   1. Prevent default browser submit.
   *   2. Read and validate form fields.
   *   3a. Invalid → show inline error, return early.
   *   3b. Valid   → create Transaction, persist, re-render, reset form.
   *
   * @param {Event} event
   */
  function handleFormSubmit(event) {
    event.preventDefault();

    const nameInput      = document.getElementById('item-name');
    const amountInput    = document.getElementById('amount');
    const categorySelect = document.getElementById('category');
    const formError      = document.getElementById('form-error');

    const name     = nameInput     ? nameInput.value     : '';
    const amount   = amountInput   ? amountInput.value   : '';
    const category = categorySelect ? categorySelect.value : '';

    const result = Validator.validateForm({ name, amount, category });

    if (!result.valid) {
      if (formError) formError.textContent = result.error;
      return;
    }

    // Clear any previous error
    if (formError) formError.textContent = '';

    // Build and store the new transaction
    const transaction = {
      id:       generateId(),
      name:     name.trim(),
      amount:   parseFloat(amount),
      category: category,
    };

    state.transactions.push(transaction);
    Storage.saveToStorage(LS_KEYS.transactions, state.transactions);

    // Re-render affected sections
    renderList();
    renderBalance();

    renderChart();

    resetForm();
  }


  // ─── Delete ───────────────────────────────────────────────────────────────────

  /**
   * Removes the transaction with the given `id` from state, persists the change,
   * and re-renders the affected UI sections.
   *
   * @param {string} id  The `id` of the transaction to remove.
   */
  function handleDelete(id) {
    state.transactions = state.transactions.filter(t => t.id !== id);
    Storage.saveToStorage(LS_KEYS.transactions, state.transactions);
    renderList();
    renderBalance();
    renderChart();
  }


  // ─── Chart Module ────────────────────────────────────────────────────────────

  /**
   * Reduces `state.transactions` to an object mapping each category name to the
   * total of all amounts in that category.
   *
   * @returns {{ [category: string]: number }}  e.g. { Food: 15.5, Transport: 7 }
   *   Returns `{}` when there are no transactions.
   */
  function getCategoryTotals() {
    return state.transactions.reduce((totals, t) => {
      totals[t.category] = (totals[t.category] || 0) + t.amount;
      return totals;
    }, {});
  }

  /**
   * Creates and returns a new Chart.js doughnut instance on `#spending-chart`.
   *
   * Falls back gracefully when Chart.js is unavailable (CDN failed): hides
   * `#chart-container` and injects a plain-text notice; returns `null`.
   *
   * The chart includes an `afterDraw` plugin that renders "No data" in the
   * center whenever the dataset is empty.
   *
   * @returns {Chart|null}
   */
  function initChart() {
    // ── CDN failure guard ────────────────────────────────────────────────────
    if (typeof Chart === 'undefined') {
      const container = document.getElementById('chart-container');
      if (container) {
        container.style.display = 'none';
        const notice = document.createElement('p');
        notice.textContent = 'Chart unavailable (CDN failed to load)';
        container.parentNode.insertBefore(notice, container.nextSibling);
      }
      return null;
    }

    const canvas = document.getElementById('spending-chart');
    if (!canvas) return null;

    // ── "No data" center-label plugin ────────────────────────────────────────
    const noDataPlugin = {
      id: 'ebvNoData',
      afterDraw(chart) {
        const dataset = chart.data.datasets[0];
        const hasData = dataset && dataset.data && dataset.data.length > 0;
        if (hasData) return;

        const { ctx, chartArea } = chart;
        if (!chartArea) return;

        ctx.save();
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        ctx.font         = '16px sans-serif';
        ctx.fillStyle    = getComputedStyle(document.documentElement)
          .getPropertyValue('--color-text') || '#555';
        ctx.fillText(
          'No data',
          (chartArea.left + chartArea.right)  / 2,
          (chartArea.top  + chartArea.bottom) / 2,
        );
        ctx.restore();
      },
    };

    return new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels:   [],
        datasets: [{ data: [], backgroundColor: [] }],
      },
      options: {
        plugins: {
          legend:  { display: true },
          tooltip: { enabled: true },
        },
      },
      plugins: [noDataPlugin],
    });
  }


  // ─── Chart: renderChart ──────────────────────────────────────────────────────

  // Module-level chart instance; null until first render call.
  let chartInstance = null;

  /**
   * Renders (or updates) the doughnut chart from the current state.
   *
   * On the first call the chart is created via `initChart()`. On every
   * subsequent call only `chart.data` is mutated and `chart.update()` is
   * called — the canvas element is never replaced.
   *
   * Colors are looked up by the category's index inside `state.categories` so
   * that the same category always receives the same color across renders
   * (Property 9 / Requirement 5.4).
   */
  function renderChart() {
    // ── Lazy initialisation ──────────────────────────────────────────────────
    if (chartInstance === null) {
      chartInstance = initChart();
      if (chartInstance === null) return; // CDN failed — chart unavailable
    }

    // ── Compute per-category totals ──────────────────────────────────────────
    const totals = getCategoryTotals(); // { [category]: number }

    const labels = Object.keys(totals);
    const data   = labels.map(cat => totals[cat]);
    const colors = labels.map(cat => {
      const idx = state.categories.indexOf(cat);
      // Fall back to a modulo wrap if somehow a category isn't in state.categories
      const paletteIdx = idx >= 0 ? idx % COLOR_PALETTE.length : 0;
      return COLOR_PALETTE[paletteIdx];
    });

    // ── Mutate existing chart data and re-render ─────────────────────────────
    chartInstance.data.labels                       = labels;
    chartInstance.data.datasets[0].data             = data;
    chartInstance.data.datasets[0].backgroundColor  = colors;

    chartInstance.update();
  }


  // ─── Theme ───────────────────────────────────────────────────────────────────

  /**
   * Applies `theme` to the document and updates the toggle button label.
   *
   * The button always shows the theme you will switch TO on the next click:
   *   - current theme is 'dark'  → label "☀️ Light Mode"
   *   - current theme is 'light' → label "🌙 Dark Mode"
   *
   * @param {'light'|'dark'} theme
   */
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;

    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.textContent = theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
    }
  }

  /**
   * Flips `state.theme` between 'light' and 'dark', applies the new theme to
   * the DOM, and persists it to `localStorage`.
   */
  function handleThemeToggle() {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    applyTheme(state.theme);
    Storage.saveToStorage(LS_KEYS.theme, state.theme);
  }


  // ─── Category Manager ────────────────────────────────────────────────────────

  /**
   * Rebuilds every `<option>` inside `#category` from the current
   * `state.categories` array.  Existing options are cleared first so there are
   * never duplicate entries after a new category is added.
   */
  function renderCategoryDropdown() {
    const select = document.getElementById('category');
    if (!select) return;

    // Remove all existing options
    select.innerHTML = '';

    for (const cat of state.categories) {
      const option = document.createElement('option');
      option.value = cat;
      option.textContent = cat;
      select.appendChild(option);
    }
  }

  /**
   * Handles the "Add Category" button click.
   *
   * Flow:
   *   1. Read `#new-category` input value.
   *   2. Validate via `Validator.validateCategory`.
   *   3a. Invalid → show error in `#category-error`, return early.
   *   3b. Valid   → push to `state.categories`, persist, re-render dropdown,
   *                 clear input and error message.
   */
  function handleCategoryAdd() {
    const newCategoryInput = document.getElementById('new-category');
    const categoryError    = document.getElementById('category-error');

    const name = newCategoryInput ? newCategoryInput.value : '';

    const result = Validator.validateCategory(name, state.categories);

    if (!result.valid) {
      if (categoryError) categoryError.textContent = result.error;
      return;
    }

    // Valid — persist and update UI
    state.categories.push(name.trim());
    Storage.saveToStorage(LS_KEYS.categories, state.categories);
    renderCategoryDropdown();

    if (newCategoryInput) newCategoryInput.value = '';
    if (categoryError)    categoryError.textContent = '';
  }


  // ─── Event Listeners ─────────────────────────────────────────────────────────

  document.addEventListener('DOMContentLoaded', function () {
    // ── Initialisation sequence ──────────────────────────────────────────────
    // Order matters: state must be ready before any render call; theme must be
    // applied before the first paint to prevent a flash of unstyled content.
    initState();
    applyTheme(state.theme);   // Requirements 8.4 — no-flash theme restore
    renderBalance();           // Requirements 4.2, 4.3
    renderList();              // Requirements 2.1–2.4
    renderChart();             // Requirements 5.1–5.4
    renderCategoryDropdown();  // Requirements 6.4, 9.1

    // ── Event listeners ──────────────────────────────────────────────────────

    // Form submit — covers both button click and Enter key (Requirements 1.1–1.7)
    const transactionForm = document.getElementById('transaction-form');
    if (transactionForm) transactionForm.addEventListener('submit', handleFormSubmit);

    // Delegated delete — single listener on the list handles all delete buttons
    // (Requirements 3.1–3.3)
    const transactionList = document.getElementById('transaction-list');
    if (transactionList) {
      transactionList.addEventListener('click', function (event) {
        const btn = event.target.closest('.delete-btn');
        if (!btn) return;
        const id = btn.dataset.id;
        if (id) handleDelete(id);
      });
    }

    // Sort control — updates sortMode only; no localStorage write (Requirements 7.2, 7.3)
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', function (event) {
        state.sortMode = event.target.value;
        renderList();
      });
    }

    // Category add button (Requirements 6.2, 6.3)
    const addCategoryBtn = document.getElementById('add-category-btn');
    if (addCategoryBtn) addCategoryBtn.addEventListener('click', handleCategoryAdd);

    // Theme toggle button (Requirements 8.2, 8.3)
    const themeToggleBtn = document.getElementById('theme-toggle');
    if (themeToggleBtn) themeToggleBtn.addEventListener('click', handleThemeToggle);
  });

})();
