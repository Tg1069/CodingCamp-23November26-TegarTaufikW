# Requirements Document

## Introduction

The Expense & Budget Visualizer is a mobile-friendly, single-page web application built with plain HTML, CSS, and Vanilla JavaScript. It allows users to track daily spending by adding transactions with an item name, amount, and category. The application displays a running total balance, a scrollable transaction history list, and a live pie chart (using Chart.js via CDN) showing spending distribution by category. All data is persisted in the browser's Local Storage so transactions survive page refreshes. The application also supports custom categories, transaction sorting, and a dark/light theme toggle persisted across sessions.

## Glossary

- **App**: The Expense & Budget Visualizer single-page web application.
- **Transaction**: A single spending record consisting of an item name, a positive numeric amount, and a category.
- **Category**: A label grouping transactions. Default categories are Food, Transport, and Fun. Users may add custom categories.
- **Total Balance**: The sum of all transaction amounts currently stored.
- **Transaction List**: The scrollable, ordered collection of all stored transactions displayed in the UI.
- **Pie Chart**: A Chart.js doughnut/pie chart visualizing spending distribution grouped by category.
- **Local_Storage**: The browser's `localStorage` API used for client-side data persistence.
- **Input_Form**: The HTML form containing fields for item name, amount, and category used to add a new Transaction.
- **Category_Manager**: The UI component that allows users to define and persist custom categories.
- **Sort_Control**: The UI control that allows users to reorder the Transaction List by amount or category.
- **Theme_Toggle**: The UI control that switches between dark mode and light mode.
- **Validator**: The client-side logic that checks Input_Form field values before a transaction is saved.

---

## Requirements

### Requirement 1: Add Transaction via Input Form

**User Story:** As a user, I want to fill in an item name, amount, and category and submit the form, so that the transaction is saved and immediately reflected in the app.

#### Acceptance Criteria

1. THE Input_Form SHALL provide a text field for item name, a numeric field for amount, and a dropdown selector for category.
2. THE Input_Form SHALL populate the category dropdown with at least the default categories: Food, Transport, and Fun.
3. WHEN the user submits the Input_Form with all fields filled and a valid positive amount, THE App SHALL save the Transaction to Local_Storage and add it to the Transaction List without a page reload.
4. WHEN the user submits the Input_Form, THE Validator SHALL reject the submission if the item name field is empty, displaying an inline error message.
5. WHEN the user submits the Input_Form, THE Validator SHALL reject the submission if the amount field is empty, displaying an inline error message.
6. WHEN the user submits the Input_Form with a non-numeric or non-positive value in the amount field, THE Validator SHALL reject the submission and display an inline error message specifying that amount must be a positive number.
7. WHEN a Transaction is successfully saved, THE Input_Form SHALL reset all fields to their default empty/placeholder state.

### Requirement 2: Transaction List Display

**User Story:** As a user, I want to see all my transactions in a scrollable list, so that I can review my spending history.

#### Acceptance Criteria

1. THE Transaction List SHALL display each Transaction as a row containing the item name, the formatted amount, and a category badge.
2. THE Transaction List SHALL be scrollable when the number of rows exceeds the visible viewport height allocated to the list.
3. WHEN the Transaction List contains no transactions, THE App SHALL display a placeholder message indicating that no transactions have been added yet.
4. WHEN a new Transaction is added, THE Transaction List SHALL update immediately to include the new row without a page reload.

### Requirement 3: Delete Transaction

**User Story:** As a user, I want to delete individual transactions, so that I can correct mistakes or remove outdated entries.

#### Acceptance Criteria

1. THE Transaction List SHALL render a delete button for each Transaction row.
2. WHEN the user activates the delete button on a Transaction row, THE App SHALL remove that Transaction from Local_Storage and from the Transaction List immediately.
3. WHEN a Transaction is deleted, THE App SHALL update the Total Balance and the Pie Chart immediately to reflect the removal.

### Requirement 4: Total Balance Display

**User Story:** As a user, I want to see my total spending balance prominently, so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE App SHALL display the Total Balance at the top of the page in a visually prominent style.
2. WHEN any Transaction is added or deleted, THE App SHALL recalculate and re-render the Total Balance immediately.
3. THE App SHALL format the Total Balance as a currency value with two decimal places (e.g., $0.00).

### Requirement 5: Pie Chart by Category

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand where my money is going at a glance.

#### Acceptance Criteria

1. THE App SHALL render a pie chart using Chart.js loaded via CDN showing the proportion of total spending for each category that has at least one Transaction.
2. WHEN any Transaction is added or deleted, THE App SHALL update the Pie Chart immediately to reflect the current category totals.
3. WHEN the Transaction List is empty, THE App SHALL display the Pie Chart in an empty or placeholder state rather than rendering a broken chart.
4. THE App SHALL assign a distinct color to each category slice in the Pie Chart so that slices are visually distinguishable.

### Requirement 6: Custom Categories

**User Story:** As a user, I want to create my own spending categories, so that I can track expenses beyond the default Food, Transport, and Fun categories.

#### Acceptance Criteria

1. THE Category_Manager SHALL provide a text input and a submit control that allows the user to define a new category name.
2. WHEN the user submits a new category name that is non-empty and does not duplicate an existing category name (case-insensitive), THE App SHALL add the category to the category list, persist it to Local_Storage, and make it available in the Input_Form dropdown immediately.
3. IF the user submits a new category name that is empty or duplicates an existing category name, THEN THE App SHALL reject the submission and display an inline error message.
4. WHEN the App loads, THE App SHALL restore all previously saved custom categories from Local_Storage and include them in the Input_Form dropdown.

### Requirement 7: Sort Transactions

**User Story:** As a user, I want to sort my transaction list by amount or category, so that I can find or compare entries more easily.

#### Acceptance Criteria

1. THE Sort_Control SHALL offer at least the following sort options: by amount ascending, by amount descending, and by category name alphabetically.
2. WHEN the user selects a sort option, THE Transaction List SHALL reorder immediately according to the selected criteria without altering the data stored in Local_Storage.
3. WHEN a new Transaction is added while a sort option is active, THE Transaction List SHALL apply the active sort to the updated list immediately.

### Requirement 8: Dark/Light Mode Toggle

**User Story:** As a user, I want to switch between dark and light mode, so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE Theme_Toggle SHALL provide a visible control that switches the App between dark mode and light mode.
2. WHEN the user activates the Theme_Toggle, THE App SHALL apply the selected theme to the entire page immediately.
3. WHEN the user activates the Theme_Toggle, THE App SHALL persist the selected theme preference to Local_Storage.
4. WHEN the App loads, THE App SHALL read the theme preference from Local_Storage and apply it before rendering the page content, so that no flash of the wrong theme occurs.

### Requirement 9: Local Storage Persistence

**User Story:** As a user, I want my transactions and preferences to be saved in the browser, so that my data is not lost when I close or refresh the page.

#### Acceptance Criteria

1. WHEN the App loads, THE App SHALL read all Transaction data from Local_Storage and render the Transaction List, Total Balance, and Pie Chart with the restored data.
2. THE App SHALL write Transaction data to Local_Storage synchronously after every add or delete operation so that no committed Transaction is lost on immediate page refresh.
3. THE App SHALL write the current theme preference and custom category list to Local_Storage whenever either value changes.

### Requirement 10: Responsive and Mobile-Friendly Layout

**User Story:** As a user, I want the app to work well on my phone and tablet as well as on desktop, so that I can track expenses on any device.

#### Acceptance Criteria

1. THE App SHALL use a responsive layout that adapts to viewport widths from 320 px to 1920 px without horizontal overflow or overlapping elements.
2. THE Input_Form, Transaction List, Total Balance display, and Pie Chart SHALL each remain fully usable and legible at viewport widths below 480 px.
3. THE App SHALL use touch-friendly target sizes of at least 44 × 44 CSS pixels for all interactive controls (buttons, dropdowns, toggles).

### Requirement 11: Technical Stack Constraints

**User Story:** As a developer, I want the app to use only plain HTML, CSS, and Vanilla JavaScript with no build tools or backend, so that the application is simple to deploy and maintain.

#### Acceptance Criteria

1. THE App SHALL be implemented using only HTML, CSS, and Vanilla JavaScript with no JavaScript frameworks, component libraries, or build tools.
2. THE App SHALL load Chart.js exclusively via a CDN `<script>` tag in index.html and SHALL NOT bundle or vendorize Chart.js locally.
3. THE App SHALL consist of exactly three files: `index.html` at the project root, `css/style.css`, and `js/app.js`.
4. THE App SHALL function correctly in the latest stable releases of Chrome, Edge, Firefox, and Safari without polyfills for core features.

### Requirement 12: Performance and Usability

**User Story:** As a user, I want the app to feel fast and intuitive with no setup required, so that I can start tracking expenses immediately.

#### Acceptance Criteria

1. THE App SHALL reflect any add, delete, sort, or theme-change action in the UI within 100 ms of the user interaction on a modern mid-range device.
2. THE App SHALL present a clean visual hierarchy with the Total Balance, Input Form, Pie Chart, and Transaction List clearly separated and labeled.
3. THE App SHALL use legible typography with a base font size of at least 14 px and sufficient color contrast between text and background in both dark and light modes.
