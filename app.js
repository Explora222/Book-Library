/* ============================================================
   BIBLIOTHECA — Personal Book Library
   app.js
   Author: Shumani Monyai
============================================================ */

/* ============================================================
   DATA LAYER — LocalStorage helpers
============================================================ */
const KEYS = {
  BOOKS:   'bib_books',
  HISTORY: 'bib_history',
  CATS:    'bib_cats',
  THEME:   'bib_theme'
};

/** Read a JSON array from localStorage */
const getData  = k => JSON.parse(localStorage.getItem(k) || '[]');

/** Write a JSON array to localStorage */
const setData  = (k, v) => localStorage.setItem(k, JSON.stringify(v));

/** Get stored theme preference (default: light) */
const getTheme = () => localStorage.getItem(KEYS.THEME) || 'light';

/** Generate a short unique id */
const uid = () => '_' + Math.random().toString(36).substr(2, 9);

/** Return today's date as yyyy-mm-dd */
const today = () => new Date().toISOString().split('T')[0];

/** Sanitize user input to prevent XSS attacks */
const sanitize = str => {
  if (typeof str !== 'string') return str;
  return str.replace(/[<>]/g, '');
};

/* ============================================================
   DEFAULT CATEGORIES
============================================================ */
const DEFAULT_CATS = [
  { id: 'fiction',    name: 'Fiction',     emoji: '📖', color: '#c0392b' },
  { id: 'nonfiction', name: 'Non-Fiction', emoji: '📰', color: '#2980b9' },
  { id: 'business',   name: 'Business',    emoji: '💼', color: '#f39c12' },
  { id: 'technology', name: 'Technology',  emoji: '💻', color: '#27ae60' },
  { id: 'biography',  name: 'Biography',   emoji: '👤', color: '#8e44ad' },
  { id: 'science',    name: 'Science',     emoji: '🔬', color: '#16a085' },
  { id: 'history',    name: 'History',     emoji: '🏛',  color: '#e67e22' },
  { id: 'selfhelp',   name: 'Self Help',   emoji: '🌱', color: '#2ecc71' },
];

/**
 * Return categories from localStorage, seeding defaults if empty.
 */
function getCats() {
  const stored = getData(KEYS.CATS);
  if (!stored.length) {
    setData(KEYS.CATS, DEFAULT_CATS);
    return DEFAULT_CATS;
  }
  return stored;
}

/* ============================================================
   SAMPLE SEED DATA (first load only)
============================================================ */
function seedData() {
  if (getData(KEYS.BOOKS).length) return; // already seeded

  const books = [
    { id: uid(), title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', year: 1925, category: 'fiction',     status: 'available', color: 'spine-gold',   addedAt: new Date().toISOString() },
    { id: uid(), title: 'Atomic Habits',    author: 'James Clear',          year: 2018, category: 'selfhelp',   status: 'borrowed',  color: 'spine-orange', addedAt: new Date().toISOString(), borrower: 'Alice Dlamini', borrowDate: '2025-06-01' },
    { id: uid(), title: 'Sapiens',          author: 'Yuval Noah Harari',    year: 2011, category: 'history',    status: 'available', color: 'spine-teal',   addedAt: new Date().toISOString() },
    { id: uid(), title: 'Zero to One',      author: 'Peter Thiel',          year: 2014, category: 'business',   status: 'available', color: 'spine-blue',   addedAt: new Date().toISOString() },
    { id: uid(), title: 'Clean Code',       author: 'Robert C. Martin',     year: 2008, category: 'technology', status: 'available', color: 'spine-green',  addedAt: new Date().toISOString() },
  ];
  setData(KEYS.BOOKS, books);

  // Seed one history entry for the borrowed book
  const borrowedBook = books.find(b => b.status === 'borrowed');
  if (borrowedBook) {
    const history = [{
      id: uid(),
      bookId:     borrowedBook.id,
      bookTitle:  borrowedBook.title,
      borrower:   borrowedBook.borrower,
      borrowDate: borrowedBook.borrowDate,
      returnDate: null
    }];
    setData(KEYS.HISTORY, history);
  }
}

/* ============================================================
   NAVIGATION
============================================================ */
/**
 * Show a section and update the active nav button.
 * @param {string} sectionId - e.g. 'dashboard', 'library'
 * @param {HTMLElement} [btnEl] - the clicked nav button (optional)
 */
function navigate(sectionId, btnEl) {
  // Deactivate all sections
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById('section-' + sectionId).classList.add('active');

  // Update nav button highlights
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const targetBtn = btnEl || document.querySelector(`[data-section="${sectionId}"]`);
  if (targetBtn) targetBtn.classList.add('active');

  // Section-specific render functions
  if (sectionId === 'dashboard')  renderDashboard();
  if (sectionId === 'library')    renderLibrary();
  if (sectionId === 'add-book')   renderAddBookForm();
  if (sectionId === 'categories') renderCategories();
  if (sectionId === 'history')    renderHistory();
}

/* ============================================================
   THEME TOGGLE
============================================================ */
/** Toggle between light and dark theme */
function toggleTheme() {
  const html   = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  const next   = isDark ? 'light' : 'dark';
  html.setAttribute('data-theme', next);
  localStorage.setItem(KEYS.THEME, next);
  document.getElementById('themeBtn').textContent = next === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
}

/** Apply saved theme on page load */
function applyTheme() {
  const t = getTheme();
  document.documentElement.setAttribute('data-theme', t);
  document.getElementById('themeBtn').textContent = t === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
}

/* ============================================================
   TOAST NOTIFICATIONS
============================================================ */
/**
 * Show a toast notification.
 * @param {string} msg  - Message to display
 * @param {'success'|'error'|'info'} type
 */
function toast(msg, type = 'success') {
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  const tc    = document.getElementById('toastContainer');
  const t     = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${icons[type]}</span> ${msg}`;
  tc.appendChild(t);

  // Auto-dismiss after 3.2 seconds
  setTimeout(() => {
    t.style.animation = 'slideOut 0.3s ease forwards';
    setTimeout(() => t.remove(), 300);
  }, 3200);
}

/* ============================================================
   DASHBOARD
============================================================ */
/** Render the dashboard section: stats, recent books, recent history */
function renderDashboard() {
  const books   = getData(KEYS.BOOKS);
  const history = getData(KEYS.HISTORY);
  const cats    = getCats();

  const total    = books.length;
  const borrowed = books.filter(b => b.status === 'borrowed').length;
  const avail    = total - borrowed;

  // --- Stats Cards ---
  document.getElementById('statsGrid').innerHTML = `
    <div class="stat-card total">
      <div class="stat-icon">📚</div>
      <div class="stat-value">${total}</div>
      <div class="stat-label">Total Books</div>
    </div>
    <div class="stat-card avail">
      <div class="stat-icon">✅</div>
      <div class="stat-value">${avail}</div>
      <div class="stat-label">Available</div>
    </div>
    <div class="stat-card borrow">
      <div class="stat-icon">📤</div>
      <div class="stat-value">${borrowed}</div>
      <div class="stat-label">Borrowed</div>
    </div>
    <div class="stat-card cats">
      <div class="stat-icon">🗂</div>
      <div class="stat-value">${cats.length}</div>
      <div class="stat-label">Categories</div>
    </div>
  `;

  // --- Recent Books (last 4 added) ---
  const recent = [...books]
    .sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt))
    .slice(0, 4);
  const rg = document.getElementById('recentBooksGrid');

  if (!recent.length) {
    rg.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <span class="empty-icon">📭</span>
        <h3>No Books Yet</h3>
        <p>Add your first book to get started!</p>
        <button class="btn btn-primary" onclick="navigate('add-book')">＋ Add Book</button>
      </div>`;
  } else {
    rg.innerHTML = recent.map(b => bookCardHTML(b, cats)).join('');
  }

  // --- Recent History (last 5 events) ---
  const recentH = [...history].reverse().slice(0, 5);
  const dhEl    = document.getElementById('dashRecentHistory');

  if (!recentH.length) {
    dhEl.innerHTML = `<p class="text-sm text-muted">No borrowing activity yet.</p>`;
  } else {
    dhEl.innerHTML = `
      <div class="history-table-wrap">
        <table class="history-table">
          <thead>
            <tr>
              <th>Book</th>
              <th>Borrower</th>
              <th>Date Borrowed</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${recentH.map(h => `
              <tr>
                <td data-label="Book"><strong>${h.bookTitle}</strong></td>
                <td data-label="Borrower">${h.borrower}</td>
                <td data-label="Date Borrowed">${formatDate(h.borrowDate)}</td>
                <td data-label="Status">
                  ${h.returnDate
                    ? `<span class="status-badge available"><span class="status-dot"></span> Returned</span>`
                    : `<span class="status-badge borrowed"><span class="status-dot"></span> Out</span>`}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }
}

/* ============================================================
   BOOK CARD HTML BUILDER
============================================================ */
/**
 * Generate the HTML string for a book card.
 * @param {Object} book - Book data object
 * @param {Array}  cats - Array of category objects
 * @returns {string} HTML string
 */
function bookCardHTML(book, cats) {
  const cat       = cats.find(c => c.id === book.category);
  const catName   = cat ? cat.name : book.category;
  const spineClass = book.color || 'spine-red';
  const isAvail   = book.status === 'available';

  return `
    <div class="book-card">
      <div class="book-card-spine ${spineClass}"></div>
      <div class="book-card-body">
        <span class="book-category-tag">${catName}</span>
        <div class="book-title">${book.title}</div>
        <div class="book-author">by ${book.author}</div>
        <div class="book-meta">
          ${book.year ? `<span class="book-year">📅 ${book.year}</span>` : ''}
          <span class="status-badge ${book.status}">
            <span class="status-dot"></span>
            ${isAvail ? 'Available' : 'Borrowed'}
          </span>
        </div>
        ${!isAvail && book.borrower
          ? `<div class="borrower-info">Borrowed by <span>${book.borrower}</span>${book.borrowDate ? ' on ' + formatDate(book.borrowDate) : ''}</div>`
          : ''}
      </div>
      <div class="book-card-footer">
        <button class="btn btn-ghost btn-sm" onclick="openEdit('${book.id}')">✏ Edit</button>
        ${isAvail
          ? `<button class="btn btn-sm" style="background:var(--accent2);color:#fff;" onclick="openBorrow('${book.id}')">📤 Lend</button>`
          : `<button class="btn btn-success btn-sm" onclick="openReturn('${book.id}')">↩ Return</button>`
        }
        <button class="btn btn-ghost btn-sm" onclick="openDelete('${book.id}', '${escapeQuote(book.title)}')">🗑</button>
      </div>
    </div>
  `;
}

/** Escape single quotes for use inside inline onclick strings */
const escapeQuote = s => s.replace(/'/g, "\\'");

/** Format a yyyy-mm-dd date string to a readable locale string */
const formatDate  = d =>
  d ? new Date(d + 'T00:00:00').toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

/** Show inline form error message */
function showError(fieldId, message) {
  const field = document.getElementById(fieldId);
  if (!field) return;

  field.classList.add('error');
  field.focus();

  const errorEl = document.createElement('div');
  errorEl.className = 'form-error';
  errorEl.innerHTML = `<span>⚠</span> ${message}`;
  field.parentNode.appendChild(errorEl);
}

/* ============================================================
   DEBOUNCE UTILITY
============================================================ */
/** Debounce function to limit rapid function calls */
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/** Debounced render functions for search inputs */
const debouncedRenderLibrary = debounce(() => renderLibrary(), 300);
const debouncedRenderHistory = debounce(() => renderHistory(), 300);

/* ============================================================
   LIBRARY
============================================================ */
/** Currently active filter chip value */
let activeFilter = 'all';

/** Render the library section with search + filter applied */
function renderLibrary() {
  const books   = getData(KEYS.BOOKS);
  const cats    = getCats();
  const query   = (document.getElementById('searchInput')?.value || '').toLowerCase();

  // --- Filter Chips ---
  const chipsEl  = document.getElementById('filterChips');
  const allChips = [
    { id: 'all',       name: 'All' },
    { id: 'available', name: 'Available' },
    { id: 'borrowed',  name: 'Borrowed' },
    ...cats.map(c => ({ id: c.id, name: c.name }))
  ];

  chipsEl.innerHTML = `<span class="filter-label">Filter:</span>` +
    allChips.map(c =>
      `<button class="chip ${activeFilter === c.id ? 'active' : ''}" onclick="setFilter('${c.id}')">${c.name}</button>`
    ).join('');

  // --- Apply Filters ---
  let filtered = books;
  if      (activeFilter === 'available') filtered = filtered.filter(b => b.status === 'available');
  else if (activeFilter === 'borrowed')  filtered = filtered.filter(b => b.status === 'borrowed');
  else if (activeFilter !== 'all')       filtered = filtered.filter(b => b.category === activeFilter);

  // --- Apply Search ---
  if (query) {
    filtered = filtered.filter(b =>
      b.title.toLowerCase().includes(query)    ||
      b.author.toLowerCase().includes(query)   ||
      b.category.toLowerCase().includes(query)
    );
  }

  document.getElementById('libSubtitle').textContent =
    `${filtered.length} book${filtered.length !== 1 ? 's' : ''}`;

  const grid = document.getElementById('libraryGrid');
  if (!filtered.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <span class="empty-icon">🔍</span>
        <h3>No Books Found</h3>
        <p>Try a different search or filter.</p>
      </div>`;
  } else {
    grid.innerHTML = filtered.map(b => bookCardHTML(b, cats)).join('');
  }
}

/** Update the active filter and re-render the library */
function setFilter(id) {
  activeFilter = id;
  renderLibrary();
}

/* ============================================================
   ADD BOOK FORM
============================================================ */
/** Available spine colour classes */
const SPINE_COLORS = [
  'spine-red', 'spine-blue', 'spine-green', 'spine-purple',
  'spine-orange', 'spine-teal', 'spine-gold', 'spine-pink', 'spine-navy'
];

/** Currently selected spine colour */
let selectedColor = 'spine-red';

/** Populate and configure the Add Book form */
function renderAddBookForm() {
  // Populate category dropdown
  const cats   = getCats();
  const catSel = document.getElementById('fCategory');
  catSel.innerHTML = cats.map(c => `<option value="${c.id}">${c.emoji} ${c.name}</option>`).join('');

  // Default borrow date to today
  document.getElementById('fBorrowDate').value = today();

  // Show/hide borrower fields based on status
  document.getElementById('fStatus').onchange = function () {
    const isBorrowed = this.value === 'borrowed';
    document.getElementById('borrowerGroup').style.display   = isBorrowed ? 'flex' : 'none';
    document.getElementById('borrowDateGroup').style.display = isBorrowed ? 'flex' : 'none';
  };

  // Render colour picker circles
  document.getElementById('colorPicker').innerHTML = SPINE_COLORS.map(c =>
    `<div onclick="selectColor('${c}')" id="cp-${c}"
      class="${c}"
      style="
        width:32px; height:32px; border-radius:50%; cursor:pointer;
        border: 3px solid ${selectedColor === c ? 'var(--text)' : 'transparent'};
        transition: border 0.15s;">
    </div>`
  ).join('');
}

/** Update selectedColor and refresh colour picker selection ring */
function selectColor(c) {
  selectedColor = c;
  SPINE_COLORS.forEach(sc => {
    const el = document.getElementById('cp-' + sc);
    if (el) el.style.border = `3px solid ${sc === c ? 'var(--text)' : 'transparent'}`;
  });
}

/** Reset all Add Book form fields */
function clearAddForm() {
  ['fTitle', 'fAuthor', 'fYear', 'fBorrower'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('fStatus').value                  = 'available';
  document.getElementById('borrowerGroup').style.display   = 'none';
  document.getElementById('borrowDateGroup').style.display = 'none';
  selectedColor = 'spine-red';
  renderAddBookForm();
}

/** Validate and submit the Add Book form */
function submitAddBook() {
  // Clear previous errors
  document.querySelectorAll('.form-error').forEach(el => el.remove());
  document.querySelectorAll('.form-control.error').forEach(el => el.classList.remove('error'));

  const title      = sanitize(document.getElementById('fTitle').value.trim());
  const author     = sanitize(document.getElementById('fAuthor').value.trim());
  const year       = document.getElementById('fYear').value.trim();
  const category   = document.getElementById('fCategory').value;
  const status     = document.getElementById('fStatus').value;
  const borrower   = sanitize(document.getElementById('fBorrower').value.trim());
  const borrowDate = document.getElementById('fBorrowDate').value;

  let hasError = false;

  if (!title) {
    showError('fTitle', 'Please enter a title.');
    hasError = true;
  }
  if (!author) {
    showError('fAuthor', 'Please enter an author.');
    hasError = true;
  }
  if (status === 'borrowed' && !borrower) {
    showError('fBorrower', "Please enter the borrower's name.");
    hasError = true;
  }
  if (status === 'borrowed' && !borrowDate) {
    showError('fBorrowDate', 'Please select a borrow date.');
    hasError = true;
  }

  if (hasError) return;

  const book = {
    id:         uid(),
    title,
    author,
    year:       year || '',
    category,
    status,
    color:      selectedColor,
    addedAt:    new Date().toISOString(),
    borrower:   status === 'borrowed' ? borrower   : null,
    borrowDate: status === 'borrowed' ? borrowDate : null,
  };

  const books = getData(KEYS.BOOKS);
  books.push(book);
  setData(KEYS.BOOKS, books);

  // Log borrow event to history if borrowed on add
  if (status === 'borrowed') {
    const history = getData(KEYS.HISTORY);
    history.push({
      id: uid(),
      bookId:     book.id,
      bookTitle:  book.title,
      borrower,
      borrowDate,
      returnDate: null
    });
    setData(KEYS.HISTORY, history);
  }

  toast(`"${title}" added to your library!`, 'success');
  clearAddForm();
  navigate('library');
}

/* ============================================================
   EDIT BOOK
============================================================ */
/** Open the Edit modal pre-filled with the given book's data */
function openEdit(bookId) {
  const books = getData(KEYS.BOOKS);
  const book  = books.find(b => b.id === bookId);
  if (!book) return;

  document.getElementById('eId').value     = book.id;
  document.getElementById('eTitle').value  = book.title;
  document.getElementById('eAuthor').value = book.author;
  document.getElementById('eYear').value   = book.year;

  const cats   = getCats();
  const catSel = document.getElementById('eCategory');
  catSel.innerHTML = cats.map(c =>
    `<option value="${c.id}" ${c.id === book.category ? 'selected' : ''}>${c.emoji} ${c.name}</option>`
  ).join('');

  document.getElementById('eStatus').value = book.status;
  openModal('editModal');
}

/** Save edits from the Edit modal */
function saveEdit() {
  // Clear previous errors
  document.querySelectorAll('.form-error').forEach(el => el.remove());
  document.querySelectorAll('.form-control.error').forEach(el => el.classList.remove('error'));

  const id     = document.getElementById('eId').value;
  const title  = sanitize(document.getElementById('eTitle').value.trim());
  const author = sanitize(document.getElementById('eAuthor').value.trim());

  let hasError = false;

  if (!title) {
    showError('eTitle', 'Please enter a title.');
    hasError = true;
  }
  if (!author) {
    showError('eAuthor', 'Please enter an author.');
    hasError = true;
  }

  if (hasError) return;

  const books = getData(KEYS.BOOKS);
  const idx   = books.findIndex(b => b.id === id);
  if (idx === -1) return;

  // Merge updated fields while preserving the rest
  books[idx] = {
    ...books[idx],
    title,
    author,
    year:     document.getElementById('eYear').value,
    category: document.getElementById('eCategory').value,
    status:   document.getElementById('eStatus').value,
  };

  setData(KEYS.BOOKS, books);
  closeModal('editModal');
  toast('Book updated!', 'success');
  renderLibrary();
}

/* ============================================================
   BORROW & RETURN
============================================================ */
/** Open the Borrow modal for a specific book */
function openBorrow(bookId) {
  document.getElementById('bId').value        = bookId;
  document.getElementById('bBorrower').value  = '';
  document.getElementById('bDate').value      = today();
  openModal('borrowModal');
}

/** Confirm and save a borrow action */
function confirmBorrow() {
  // Clear previous errors
  document.querySelectorAll('.form-error').forEach(el => el.remove());
  document.querySelectorAll('.form-control.error').forEach(el => el.classList.remove('error'));

  const id       = document.getElementById('bId').value;
  const borrower = sanitize(document.getElementById('bBorrower').value.trim());
  const date     = document.getElementById('bDate').value;

  let hasError = false;

  if (!borrower) {
    showError('bBorrower', "Please enter the borrower's name.");
    hasError = true;
  }
  if (!date) {
    showError('bDate', 'Please select a borrow date.');
    hasError = true;
  }

  if (hasError) return;

  const books = getData(KEYS.BOOKS);
  const idx   = books.findIndex(b => b.id === id);
  if (idx === -1) return;

  books[idx].status     = 'borrowed';
  books[idx].borrower   = borrower;
  books[idx].borrowDate = date;
  setData(KEYS.BOOKS, books);

  // Log to history
  const history = getData(KEYS.HISTORY);
  history.push({
    id: uid(),
    bookId:     id,
    bookTitle:  books[idx].title,
    borrower,
    borrowDate: date,
    returnDate: null
  });
  setData(KEYS.HISTORY, history);

  closeModal('borrowModal');
  toast(`"${books[idx].title}" marked as borrowed by ${borrower}.`, 'success');
  renderLibrary();
}

/** Open the Return modal for a specific book */
function openReturn(bookId) {
  const books = getData(KEYS.BOOKS);
  const book  = books.find(b => b.id === bookId);
  if (!book) return;

  document.getElementById('rId').value   = bookId;
  document.getElementById('rDate').value = today();
  document.getElementById('returnInfo').textContent =
    `"${book.title}" — borrowed by ${book.borrower} on ${formatDate(book.borrowDate)}`;
  openModal('returnModal');
}

/** Confirm and save a return action */
function confirmReturn() {
  const id   = document.getElementById('rId').value;
  const date = document.getElementById('rDate').value;

  const books = getData(KEYS.BOOKS);
  const idx   = books.findIndex(b => b.id === id);
  if (idx === -1) return;

  const title = books[idx].title;
  books[idx].status     = 'available';
  books[idx].borrower   = null;
  books[idx].borrowDate = null;
  setData(KEYS.BOOKS, books);

  // Update most recent matching open history entry
  const history = getData(KEYS.HISTORY);
  const hIdx    = history.slice().reverse().findIndex(h => h.bookId === id && !h.returnDate);
  if (hIdx !== -1) {
    history[history.length - 1 - hIdx].returnDate = date;
    setData(KEYS.HISTORY, history);
  }

  closeModal('returnModal');
  toast(`"${title}" returned successfully!`, 'success');
  renderLibrary();
}

/* ============================================================
   DELETE BOOK
============================================================ */
/** Open the Delete confirmation modal */
function openDelete(bookId, bookTitle) {
  document.getElementById('dId').value          = bookId;
  document.getElementById('dTitle').textContent = bookTitle;
  openModal('deleteModal');
}

/** Confirm and permanently delete a book and its history */
function confirmDelete() {
  const id   = document.getElementById('dId').value;
  let books  = getData(KEYS.BOOKS);
  const book = books.find(b => b.id === id);

  books = books.filter(b => b.id !== id);
  setData(KEYS.BOOKS, books);

  // Remove all history entries for this book
  let history = getData(KEYS.HISTORY).filter(h => h.bookId !== id);
  setData(KEYS.HISTORY, history);

  closeModal('deleteModal');
  toast(`"${book?.title || 'Book'}" deleted.`, 'info');
  renderLibrary();
  renderDashboard();
}

/* ============================================================
   CATEGORIES
============================================================ */
/** Render the category grid */
function renderCategories() {
  const cats  = getCats();
  const books = getData(KEYS.BOOKS);
  const grid  = document.getElementById('catsGrid');

  grid.innerHTML = cats.map(c => {
    const count     = books.filter(b => b.category === c.id).length;
    const isDefault = DEFAULT_CATS.find(d => d.id === c.id);
    return `
      <div class="cat-card" style="--cat-color:${c.color}" onclick="filterByCategory('${c.id}')">
        <div class="cat-card-actions" onclick="event.stopPropagation()">
          ${!isDefault
            ? `<button class="btn btn-ghost btn-sm btn-icon" onclick="deleteCategory('${c.id}')">🗑</button>`
            : ''}
        </div>
        <div class="cat-emoji">${c.emoji}</div>
        <div class="cat-name">${c.name}</div>
        <div class="cat-count">${count} book${count !== 1 ? 's' : ''}</div>
      </div>
    `;
  }).join('');
}

/** Navigate to the Library filtered by a specific category */
function filterByCategory(catId) {
  activeFilter = catId;
  navigate('library', document.querySelector('[data-section="library"]'));
}

/** Add a new custom category */
function addCategory() {
  const name  = sanitize(document.getElementById('newCatName').value.trim());
  const emoji = sanitize(document.getElementById('newCatEmoji').value.trim()) || '📁';

  if (!name) { toast('Please enter a category name.', 'error'); return; }

  const cats = getCats();
  const id   = name.toLowerCase().replace(/\s+/g, '-');

  if (cats.find(c => c.id === id)) {
    toast('Category already exists.', 'error');
    return;
  }

  const colors = ['#e74c3c', '#3498db', '#2ecc71', '#9b59b6', '#e67e22', '#1abc9c', '#f39c12', '#e91e7a'];
  cats.push({
    id,
    name,
    emoji,
    color: colors[Math.floor(Math.random() * colors.length)]
  });
  setData(KEYS.CATS, cats);

  document.getElementById('newCatName').value  = '';
  document.getElementById('newCatEmoji').value = '';
  toast(`Category "${name}" added!`, 'success');
  renderCategories();
}

/** Delete a custom category (books reassigned to Fiction) */
function deleteCategory(catId) {
  const cats = getCats().filter(c => c.id !== catId);
  setData(KEYS.CATS, cats);

  // Reassign books in deleted category to Fiction
  const books = getData(KEYS.BOOKS).map(b =>
    b.category === catId ? { ...b, category: 'fiction' } : b
  );
  setData(KEYS.BOOKS, books);

  toast('Category deleted. Affected books moved to Fiction.', 'info');
  renderCategories();
}

/* ============================================================
   BORROWING HISTORY
============================================================ */
/** Render the full borrowing history table with search and status filter */
function renderHistory() {
  const history = getData(KEYS.HISTORY);
  const query   = (document.getElementById('historySearch')?.value || '').toLowerCase();
  const status  = document.getElementById('historyStatus')?.value || 'all';

  let filtered = [...history].reverse();

  // Search filter
  if (query) {
    filtered = filtered.filter(h =>
      h.bookTitle.toLowerCase().includes(query) ||
      h.borrower.toLowerCase().includes(query)
    );
  }

  // Status filter
  if (status === 'borrowed') filtered = filtered.filter(h => !h.returnDate);
  if (status === 'returned') filtered = filtered.filter(h => !!h.returnDate);

  const body  = document.getElementById('historyBody');
  const empty = document.getElementById('historyEmpty');

  if (!filtered.length) {
    body.innerHTML        = '';
    empty.style.display   = 'block';
    return;
  }

  empty.style.display = 'none';
  body.innerHTML = filtered.map(h => `
    <tr>
      <td data-label="Book"><strong>${h.bookTitle}</strong></td>
      <td data-label="Borrower">${h.borrower}</td>
      <td data-label="Date Borrowed">${formatDate(h.borrowDate)}</td>
      <td data-label="Date Returned">${h.returnDate ? formatDate(h.returnDate) : '—'}</td>
      <td data-label="Status">
        ${h.returnDate
          ? `<span class="status-badge available"><span class="status-dot"></span> Returned</span>`
          : `<span class="status-badge borrowed"><span class="status-dot"></span> Still Out</span>`}
      </td>
    </tr>
  `).join('');
}

/* ============================================================
   MODAL HELPERS
============================================================ */
/** Store reference to the currently open modal for focus trap */
let currentModal = null;

/** Get all focusable elements within a modal */
function getFocusableElements(modal) {
  return modal.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
}

/** Open a modal by its ID with focus trap */
function openModal(id) {
  const modal = document.getElementById(id);
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  currentModal = modal;

  // Focus first focusable element
  const focusables = getFocusableElements(modal);
  if (focusables.length) focusables[0].focus();

  // Add focus trap listener
  modal.addEventListener('keydown', handleModalTabKey);
}

/** Close a modal by its ID */
function closeModal(id) {
  const modal = document.getElementById(id);
  modal.classList.remove('open');
  document.body.style.overflow = '';
  currentModal = null;

  // Remove focus trap listener
  modal.removeEventListener('keydown', handleModalTabKey);
}

/** Handle Tab key for focus trapping in modals */
function handleModalTabKey(e) {
  if (e.key !== 'Tab' || !currentModal) return;

  const focusables = getFocusableElements(currentModal);
  const first = focusables[0];
  const last = focusables[focusables.length - 1];

  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

// Close modal when clicking on the dark overlay behind it
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeModal(overlay.id);
  });
});

// Close any open modal on ESC key press
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open').forEach(o => closeModal(o.id));
  }
});

/* ============================================================
   INITIALISATION
============================================================ */
(function init() {
  applyTheme();      // Apply saved light/dark preference
  seedData();        // Seed sample data on first visit
  renderDashboard(); // Show the dashboard
  renderAddBookForm(); // Pre-fill add-book form dropdowns & colour picker
})();
