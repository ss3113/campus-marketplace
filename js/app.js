/**
 * app.js
 * Shared UI utilities: navbar, toast notifications, page loader,
 * and other helpers used across all pages.
 * Depends on: storage.js, auth.js
 */

const UI = (() => {

  // ── Page Loader ───────────────────────────────────────────

  /** Hide the full-page loader after content is ready. */
  function hideLoader() {
    const loader = document.getElementById('page-loader');
    if (loader) {
      loader.classList.add('fade-out');
      setTimeout(() => loader.remove(), 400);
    }
  }

  // ── Toast Notifications ───────────────────────────────────

  /**
   * Show a toast notification.
   * @param {string} message
   * @param {'success'|'error'|''} type
   * @param {number} duration  ms
   */
  function toast(message, type = '', duration = 3200) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity .3s';
      setTimeout(() => el.remove(), 300);
    }, duration);
  }

  // ── Navbar ────────────────────────────────────────────────

  /** Build and inject the shared navbar into #navbar. */
  function buildNavbar() {
    const nav = document.getElementById('navbar');
    if (!nav) return;

    const user    = Auth.currentUser();
    const favCount = user ? Storage.getWishlist(user.id).length : 0;
    const favBadge = favCount > 0 ? `<span class="fav-count" id="nav-fav-count">${favCount}</span>` : `<span class="fav-count hidden" id="nav-fav-count">0</span>`;

    // Mark current page link as active
    const page = window.location.pathname.split('/').pop() || 'index.html';

    nav.innerHTML = `
      <div class="nav-inner">
        <a class="nav-logo" href="index.html">Campus<span>Market</span></a>
        <button class="nav-hamburger" id="nav-hamburger" aria-label="Toggle menu">
          <span></span><span></span><span></span>
        </button>
        <ul class="nav-links" id="nav-links">
          <li><a href="index.html" class="${page === 'index.html' ? 'active' : ''}">🏠 Home</a></li>
          ${user ? `
            <li><a href="add-product.html" class="${page === 'add-product.html' ? 'active' : ''}">➕ Sell</a></li>
            <li><a href="profile.html?tab=wishlist" class="${page === 'profile.html' ? 'active' : ''}">❤️ Wishlist${favBadge}</a></li>
            <li><a href="profile.html" class="${page === 'profile.html' ? 'active' : ''}">👤 ${escHtml(user.name.split(' ')[0])}</a></li>
            <li><button class="btn-nav-cta" id="logout-btn">Logout</button></li>
          ` : `
            <li><a href="login.html" class="${page === 'login.html' ? 'active' : ''}">Login</a></li>
            <li><a href="signup.html" class="btn-nav-cta ${page === 'signup.html' ? 'active' : ''}">Sign Up</a></li>
          `}
        </ul>
      </div>`;

    // Hamburger toggle
    const hamburger = document.getElementById('nav-hamburger');
    const links     = document.getElementById('nav-links');
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('open');
      links.classList.toggle('open');
    });

    // Logout
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', Auth.logout);
  }

  /** Refresh the wishlist count badge in the navbar. */
  function updateFavBadge(userId) {
    const badge = document.getElementById('nav-fav-count');
    if (!badge) return;
    const count = Storage.getWishlist(userId).length;
    badge.textContent = count;
    badge.classList.toggle('hidden', count === 0);
  }

  // ── Form helpers ──────────────────────────────────────────

  /**
   * Show an error message for a form field.
   * @param {HTMLElement} fieldEl  The input element.
   * @param {string} message
   */
  function showFieldError(fieldEl, message) {
    fieldEl.classList.add('error');
    const errEl = fieldEl.nextElementSibling;
    if (errEl && errEl.classList.contains('form-error')) {
      errEl.textContent = message;
      errEl.classList.add('show');
    }
  }

  /** Clear error state from a form field. */
  function clearFieldError(fieldEl) {
    fieldEl.classList.remove('error');
    const errEl = fieldEl.nextElementSibling;
    if (errEl && errEl.classList.contains('form-error')) {
      errEl.textContent = '';
      errEl.classList.remove('show');
    }
  }

  /** Clear all errors inside a form. */
  function clearFormErrors(formEl) {
    formEl.querySelectorAll('.form-control.error').forEach(clearFieldError);
  }

  // ── Confirm Modal ─────────────────────────────────────────

  /**
   * Show a generic confirmation modal.
   * @param {string} title
   * @param {string} body
   * @param {Function} onConfirm
   */
  function confirm(title, body, onConfirm) {
    // Remove any existing modal
    const existing = document.getElementById('confirm-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'confirm-modal';
    overlay.innerHTML = `
      <div class="modal">
        <h3 class="modal-title">${escHtml(title)}</h3>
        <p style="color:var(--muted);font-size:.9rem;">${escHtml(body)}</p>
        <div class="modal-actions">
          <button class="btn btn-outline-dark" id="modal-cancel">Cancel</button>
          <button class="btn btn-danger" id="modal-confirm">Confirm</button>
        </div>
      </div>`;

    document.body.appendChild(overlay);
    document.getElementById('modal-cancel').addEventListener('click', () => overlay.remove());
    document.getElementById('modal-confirm').addEventListener('click', () => { overlay.remove(); onConfirm(); });
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  }

  // ── Relative time ─────────────────────────────────────────

  /** Return a human-friendly relative time string. */
  function timeAgo(isoString) {
    const diff = Date.now() - new Date(isoString).getTime();
    const mins  = Math.floor(diff / 60000);
    if (mins < 1)   return 'just now';
    if (mins < 60)  return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24)   return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30)  return `${days}d ago`;
    return new Date(isoString).toLocaleDateString();
  }

  // ── Escape HTML ───────────────────────────────────────────

  function escHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  // ── Query Param helper ────────────────────────────────────

  function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  // ── Public API ────────────────────────────────────────────
  return {
    hideLoader, toast, buildNavbar, updateFavBadge,
    showFieldError, clearFieldError, clearFormErrors,
    confirm, timeAgo, escHtml, getParam,
  };

})();

// ── Init on every page ────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  UI.buildNavbar();
  UI.hideLoader();
});
