/**
 * products.js
 * Product-related logic: creation, filtering, rendering.
 * Depends on: storage.js, auth.js
 */

const Products = (() => {

  // ── Category map ──────────────────────────────────────────
  const CATEGORIES = [
    { id: 'books',        label: 'Books',        emoji: '📚' },
    { id: 'gadgets',      label: 'Gadgets',      emoji: '💻' },
    { id: 'hostel',       label: 'Hostel Items', emoji: '🛏️' },
    { id: 'stationery',   label: 'Stationery',   emoji: '✏️' },
    { id: 'clothing',     label: 'Clothing',     emoji: '👕' },
    { id: 'other',        label: 'Other',        emoji: '📦' },
  ];

  function getCategoryLabel(id) {
    const cat = CATEGORIES.find(c => c.id === id);
    return cat ? `${cat.emoji} ${cat.label}` : id;
  }

  function getCategoryEmoji(id) {
    const cat = CATEGORIES.find(c => c.id === id);
    return cat ? cat.emoji : '📦';
  }

  // ── Populate category <select> ────────────────────────────

  /** Fill a <select> element with category options. */
  function populateCategorySelect(selectEl, includeAll = false) {
    selectEl.innerHTML = '';
    if (includeAll) {
      const opt = document.createElement('option');
      opt.value = ''; opt.textContent = 'All Categories';
      selectEl.appendChild(opt);
    }
    CATEGORIES.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat.id;
      opt.textContent = `${cat.emoji} ${cat.label}`;
      selectEl.appendChild(opt);
    });
  }

  // ── Validation ────────────────────────────────────────────

  /**
   * Validate product form data.
   * @returns {{ valid: boolean, message: string }}
   */
  function validate({ title, description, price, category, contact }) {
    if (!title || title.trim().length < 3)
      return { valid: false, message: 'Title must be at least 3 characters.' };
    if (!description || description.trim().length < 10)
      return { valid: false, message: 'Description must be at least 10 characters.' };
    const p = parseFloat(price);
    if (isNaN(p) || p < 0)
      return { valid: false, message: 'Please enter a valid price (0 or more).' };
    if (!category)
      return { valid: false, message: 'Please select a category.' };
    if (!contact || contact.trim().length < 5)
      return { valid: false, message: 'Please enter valid contact info.' };
    return { valid: true, message: '' };
  }

  // ── Create product ────────────────────────────────────────

  /**
   * Create and save a new product.
   * @param {Object} data
   * @returns {{ success: boolean, message: string, product?: Object }}
   */
  function create({ title, description, price, category, image, contact }) {
    const user = Auth.currentUser();
    if (!user) return { success: false, message: 'You must be logged in.' };

    const v = validate({ title, description, price, category, contact });
    if (!v.valid) return { success: false, message: v.message };

    const product = {
      id:          Storage.generateId(),
      title:       title.trim(),
      description: description.trim(),
      price:       parseFloat(price),
      category,
      image:       image || '',
      sellerId:    user.id,
      contact:     contact.trim(),
      createdAt:   new Date().toISOString(),
    };

    Storage.addProduct(product);
    return { success: true, message: 'Product listed successfully!', product };
  }

  // ── Filter products ───────────────────────────────────────

  /**
   * Filter an array of products.
   * @param {Object[]} products
   * @param {Object} filters  { query, category, minPrice, maxPrice }
   */
  function filter(products, { query = '', category = '', minPrice = '', maxPrice = '' } = {}) {
    return products.filter(p => {
      const q = query.toLowerCase().trim();
      if (q && !p.title.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q))
        return false;
      if (category && p.category !== category)
        return false;
      if (minPrice !== '' && p.price < parseFloat(minPrice))
        return false;
      if (maxPrice !== '' && p.price > parseFloat(maxPrice))
        return false;
      return true;
    });
  }

  // ── Format price ──────────────────────────────────────────

  function formatPrice(price) {
    return '₹' + Number(price).toLocaleString('en-IN');
  }

  // ── Render product card ───────────────────────────────────

  /**
   * Create and return a product card DOM element.
   * @param {Object} product
   * @param {string|null} currentUserId  Logged-in user's id (for wishlist button).
   * @param {string[]} wishlist          The current user's wishlist array.
   */
  function renderCard(product, currentUserId = null, wishlist = []) {
    const isFav = wishlist.includes(product.id);
    const seller = Storage.getUserById(product.sellerId);
    const sellerName = seller ? seller.name : 'Unknown Seller';

    const card = document.createElement('article');
    card.className = 'product-card';
    card.dataset.id = product.id;

    // Image section
    const imgHtml = product.image
      ? `<img src="${product.image}" alt="${escHtml(product.title)}" loading="lazy">`
      : `<div class="card-img-placeholder">${getCategoryEmoji(product.category)}</div>`;

    // Wishlist button (only when logged in)
    const favBtn = currentUserId
      ? `<button class="card-fav-btn ${isFav ? 'active' : ''}" data-id="${product.id}" title="Save to wishlist" aria-label="Toggle wishlist">
           ${isFav ? '❤️' : '🤍'}
         </button>`
      : '';

    card.innerHTML = `
      <div class="card-img-wrap">
        ${imgHtml}
        <span class="card-badge">${getCategoryLabel(product.category)}</span>
        ${favBtn}
      </div>
      <div class="card-body">
        <div class="card-category">${getCategoryLabel(product.category)}</div>
        <h3 class="card-title">${escHtml(product.title)}</h3>
        <p class="card-desc">${escHtml(product.description)}</p>
        <div class="card-footer">
          <span class="card-price">${formatPrice(product.price)}</span>
          <span class="card-seller">by ${escHtml(sellerName)}</span>
        </div>
      </div>`;

    // Click on card body → product detail
    card.querySelector('.card-body').addEventListener('click', () => {
      window.location.href = `product.html?id=${product.id}`;
    });
    card.querySelector('.card-img-wrap').addEventListener('click', (e) => {
      if (!e.target.classList.contains('card-fav-btn') && !e.target.closest('.card-fav-btn'))
        window.location.href = `product.html?id=${product.id}`;
    });

    // Wishlist toggle
    if (currentUserId) {
      card.querySelector('.card-fav-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        const added = Storage.toggleWishlist(currentUserId, product.id);
        const btn = e.currentTarget;
        btn.classList.toggle('active', added);
        btn.textContent = added ? '❤️' : '🤍';
        UI.toast(added ? 'Added to wishlist ❤️' : 'Removed from wishlist', added ? 'success' : '');
        // Update nav badge
        UI.updateFavBadge(currentUserId);
      });
    }

    return card;
  }

  // ── Render grid ───────────────────────────────────────────

  /**
   * Render a list of products into a grid container.
   * @param {HTMLElement} container
   * @param {Object[]} products
   * @param {string|null} currentUserId
   */
  function renderGrid(container, products, currentUserId = null) {
    container.innerHTML = '';
    if (!products.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="icon">🔍</div>
          <h3>No products found</h3>
          <p>Try adjusting your filters or be the first to list something!</p>
        </div>`;
      return;
    }
    const wishlist = currentUserId ? Storage.getWishlist(currentUserId) : [];
    products.forEach((p, i) => {
      const card = renderCard(p, currentUserId, wishlist);
      card.style.animationDelay = `${i * 0.04}s`;
      container.appendChild(card);
    });
  }

  // ── Escape HTML helper ────────────────────────────────────

  function escHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ── Public API ────────────────────────────────────────────
  return {
    CATEGORIES, getCategoryLabel, getCategoryEmoji,
    populateCategorySelect, validate, create,
    filter, formatPrice, renderCard, renderGrid, escHtml,
  };

})();
