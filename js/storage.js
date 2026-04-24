/**
 * storage.js
 * Reusable helpers for reading/writing to LocalStorage.
 * All data is stored as JSON strings.
 */

const Storage = (() => {

  // ── Core get / set / remove ──────────────────────────────

  /**
   * Get a parsed value from LocalStorage.
   * @param {string} key
   * @param {*} fallback  Value to return if key is missing.
   */
  function get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.error(`Storage.get("${key}") failed:`, e);
      return fallback;
    }
  }

  /**
   * Stringify and store a value.
   * @param {string} key
   * @param {*} value
   */
  function set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error(`Storage.set("${key}") failed:`, e);
      return false;
    }
  }

  /**
   * Remove a key from LocalStorage.
   * @param {string} key
   */
  function remove(key) {
    localStorage.removeItem(key);
  }

  // ── User helpers ─────────────────────────────────────────

  /** Return the array of all registered users. */
  function getUsers() { return get('cm_users', []); }

  /** Persist the full users array. */
  function setUsers(arr) { set('cm_users', arr); }

  /** Find a user object by their id. */
  function getUserById(id) {
    return getUsers().find(u => u.id === id) || null;
  }

  /** Find a user by email (used during login). */
  function getUserByEmail(email) {
    return getUsers().find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
  }

  /** Overwrite a single user record (matched by id). */
  function updateUser(updatedUser) {
    const users = getUsers().map(u => u.id === updatedUser.id ? updatedUser : u);
    setUsers(users);
  }

  // ── Session helpers ──────────────────────────────────────

  /** Return the currently logged-in user's id (or null). */
  function getSessionUserId() { return get('cm_session', null); }

  /** Return the full user object for the current session. */
  function getSessionUser() {
    const id = getSessionUserId();
    return id ? getUserById(id) : null;
  }

  /** Persist session by storing the user id. */
  function setSession(userId) { set('cm_session', userId); }

  /** Clear the session (logout). */
  function clearSession() { remove('cm_session'); }

  // ── Product helpers ───────────────────────────────────────

  /** Return all products array. */
  function getProducts() { return get('cm_products', []); }

  /** Persist the full products array. */
  function setProducts(arr) { set('cm_products', arr); }

  /** Find a product by id. */
  function getProductById(id) {
    return getProducts().find(p => p.id === id) || null;
  }

  /** Add a new product. */
  function addProduct(product) {
    const products = getProducts();
    products.unshift(product); // newest first
    setProducts(products);
  }

  /** Delete a product by id. */
  function deleteProduct(id) {
    const filtered = getProducts().filter(p => p.id !== id);
    setProducts(filtered);
    // Also remove from all wishlists
    const users = getUsers().map(u => {
      if (u.wishlist) u.wishlist = u.wishlist.filter(wid => wid !== id);
      return u;
    });
    setUsers(users);
  }

  /** Update an existing product. */
  function updateProduct(updated) {
    const products = getProducts().map(p => p.id === updated.id ? updated : p);
    setProducts(products);
  }

  // ── Wishlist helpers ──────────────────────────────────────

  /** Return the wishlist (array of product ids) for a user. */
  function getWishlist(userId) {
    const user = getUserById(userId);
    return user ? (user.wishlist || []) : [];
  }

  /** Toggle a product in the user's wishlist. Returns new state (true = added). */
  function toggleWishlist(userId, productId) {
    const users = getUsers();
    const idx   = users.findIndex(u => u.id === userId);
    if (idx === -1) return false;
    if (!users[idx].wishlist) users[idx].wishlist = [];
    const pos = users[idx].wishlist.indexOf(productId);
    let added;
    if (pos === -1) { users[idx].wishlist.push(productId); added = true; }
    else            { users[idx].wishlist.splice(pos, 1);  added = false; }
    setUsers(users);
    return added;
  }

  // ── Message / Chat helpers ────────────────────────────────

  /**
   * Get messages for a conversation between two users about a product.
   * Key format: cm_chat_{smallerId}_{largerId}_{productId}
   */
  function getChatKey(userId1, userId2, productId) {
    const sorted = [userId1, userId2].sort();
    return `cm_chat_${sorted[0]}_${sorted[1]}_${productId}`;
  }

  function getMessages(userId1, userId2, productId) {
    return get(getChatKey(userId1, userId2, productId), []);
  }

  function addMessage(userId1, userId2, productId, message) {
    const key  = getChatKey(userId1, userId2, productId);
    const msgs = get(key, []);
    msgs.push(message);
    set(key, msgs);
  }

  // ── ID generator ─────────────────────────────────────────

  /** Generate a simple unique id string. */
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
  }

  // ── Public API ────────────────────────────────────────────

  return {
    get, set, remove,
    getUsers, setUsers, getUserById, getUserByEmail, updateUser,
    getSessionUserId, getSessionUser, setSession, clearSession,
    getProducts, getProductById, addProduct, deleteProduct, updateProduct,
    getWishlist, toggleWishlist,
    getMessages, addMessage,
    generateId,
  };

})();
