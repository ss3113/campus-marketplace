/**
 * auth.js
 * Handles signup, login, logout, and session management.
 * Depends on: storage.js
 */

const Auth = (() => {

  // ── Validation helpers ────────────────────────────────────

  /** Return true if the email looks valid. */
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  }

  /** Return true if the password meets minimum requirements. */
  function isValidPassword(pwd) {
    return pwd.length >= 6;
  }

  // ── Signup ────────────────────────────────────────────────

  /**
   * Register a new user.
   * @param {Object} data  { name, email, password, college }
   * @returns {{ success: boolean, message: string, user?: Object }}
   */
  function signup({ name, email, password, college }) {

    // Trim inputs
    name    = (name    || '').trim();
    email   = (email   || '').trim();
    college = (college || '').trim();

    // Field validation
    if (!name)              return { success: false, message: 'Name is required.' };
    if (!email)             return { success: false, message: 'Email is required.' };
    if (!isValidEmail(email)) return { success: false, message: 'Please enter a valid email address.' };
    if (!password)          return { success: false, message: 'Password is required.' };
    if (!isValidPassword(password)) return { success: false, message: 'Password must be at least 6 characters.' };
    if (!college)           return { success: false, message: 'College name is required.' };

    // Check for duplicate email
    if (Storage.getUserByEmail(email)) {
      return { success: false, message: 'An account with this email already exists.' };
    }

    // Build user object
    const user = {
      id:        Storage.generateId(),
      name,
      email:     email.toLowerCase(),
      password,  // NOTE: plain-text for demo. Hash in production!
      college,
      wishlist:  [],
      createdAt: new Date().toISOString(),
    };

    // Persist
    const users = Storage.getUsers();
    users.push(user);
    Storage.setUsers(users);

    return { success: true, message: 'Account created successfully!', user };
  }

  // ── Login ─────────────────────────────────────────────────

  /**
   * Authenticate a user and start a session.
   * @param {string} email
   * @param {string} password
   * @returns {{ success: boolean, message: string, user?: Object }}
   */
  function login(email, password) {
    email = (email || '').trim().toLowerCase();

    if (!email || !password) {
      return { success: false, message: 'Please fill in all fields.' };
    }

    const user = Storage.getUserByEmail(email);

    if (!user || user.password !== password) {
      return { success: false, message: 'Invalid email or password.' };
    }

    Storage.setSession(user.id);
    return { success: true, message: 'Logged in successfully!', user };
  }

  // ── Logout ────────────────────────────────────────────────

  /**
   * End the current session and redirect to login.
   */
  function logout() {
    Storage.clearSession();
    window.location.href = 'login.html';
  }

  // ── Guards ────────────────────────────────────────────────

  /**
   * Redirect to login if no active session.
   * Call at the top of protected pages.
   */
  function requireAuth() {
    if (!Storage.getSessionUserId()) {
      window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.pathname);
    }
  }

  /**
   * Redirect authenticated users away from login/signup pages.
   */
  function redirectIfLoggedIn(dest = 'index.html') {
    if (Storage.getSessionUserId()) {
      window.location.href = dest;
    }
  }

  // ── Current user shortcut ─────────────────────────────────

  /** Return the full current user object, or null. */
  function currentUser() {
    return Storage.getSessionUser();
  }

  // ── Public API ────────────────────────────────────────────
  return { signup, login, logout, requireAuth, redirectIfLoggedIn, currentUser, isValidEmail };

})();
