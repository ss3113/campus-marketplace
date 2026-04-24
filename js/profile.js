/**
 * profile.js
 * Handles profile display, editing, listings tab, wishlist tab.
 * Depends on: storage.js, auth.js, products.js, app.js
 */

document.addEventListener('DOMContentLoaded', () => {
  Auth.requireAuth();

  const user = Auth.currentUser();
  if (!user) return;

  // ── DOM References ─────────────────────────────────────────
  const avatarEl      = document.getElementById('profile-avatar');
  const nameEl        = document.getElementById('profile-name');
  const emailEl       = document.getElementById('profile-email');
  const collegeEl     = document.getElementById('profile-college');
  const joinedEl      = document.getElementById('profile-joined');
  const statListings  = document.getElementById('stat-listings');
  const statWishlist  = document.getElementById('stat-wishlist');
  const listingsGrid  = document.getElementById('listings-grid');
  const wishlistGrid  = document.getElementById('wishlist-grid');
  const tabBtns       = document.querySelectorAll('.tab-btn');
  const tabPanels     = document.querySelectorAll('.tab-panel');

  // ── Edit Profile Modal ─────────────────────────────────────
  const editBtn       = document.getElementById('edit-profile-btn');
  const editModal     = document.getElementById('edit-modal');
  const editClose     = document.getElementById('edit-modal-close');
  const editForm      = document.getElementById('edit-form');
  const editName      = document.getElementById('edit-name');
  const editCollege   = document.getElementById('edit-college');
  const editOldPwd    = document.getElementById('edit-old-pwd');
  const editNewPwd    = document.getElementById('edit-new-pwd');

  // ── Render profile header ──────────────────────────────────

  function renderProfile(u) {
    const initials = u.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    avatarEl.textContent  = initials;
    nameEl.textContent    = u.name;
    emailEl.textContent   = u.email;
    collegeEl.textContent = u.college;
    joinedEl.textContent  = 'Joined ' + new Date(u.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

    const myProducts  = Storage.getProducts().filter(p => p.sellerId === u.id);
    const myWishlist  = Storage.getWishlist(u.id);
    statListings.textContent = myProducts.length;
    statWishlist.textContent = myWishlist.length;
  }

  // ── Render My Listings ─────────────────────────────────────

  function renderListings() {
    const myProducts = Storage.getProducts().filter(p => p.sellerId === user.id);
    listingsGrid.innerHTML = '';

    if (!myProducts.length) {
      listingsGrid.innerHTML = `
        <div class="empty-state">
          <div class="icon">📦</div>
          <h3>No listings yet</h3>
          <p>Start selling by clicking <strong>Sell</strong> in the nav!</p>
        </div>`;
      return;
    }

    myProducts.forEach(p => {
      const card = Products.renderCard(p, user.id, Storage.getWishlist(user.id));

      // Add a delete button to own cards
      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn btn-sm btn-danger';
      deleteBtn.style.cssText = 'display:block;width:calc(100% - 2.2rem);margin:0 1.1rem 1rem;';
      deleteBtn.textContent  = '🗑 Delete Listing';
      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        UI.confirm(
          'Delete Listing',
          `Are you sure you want to delete "${p.title}"? This cannot be undone.`,
          () => {
            Storage.deleteProduct(p.id);
            UI.toast('Listing deleted.', 'success');
            renderListings();
            renderProfile(Auth.currentUser()); // refresh stats
          }
        );
      });
      card.appendChild(deleteBtn);
      listingsGrid.appendChild(card);
    });
  }

  // ── Render Wishlist ────────────────────────────────────────

  function renderWishlist() {
    const ids      = Storage.getWishlist(user.id);
    const products = ids.map(id => Storage.getProductById(id)).filter(Boolean);
    Products.renderGrid(wishlistGrid, products, user.id);

    if (!products.length) {
      wishlistGrid.innerHTML = `
        <div class="empty-state">
          <div class="icon">❤️</div>
          <h3>Your wishlist is empty</h3>
          <p>Tap the heart icon on any product to save it here.</p>
        </div>`;
    }
  }

  // ── Tabs ───────────────────────────────────────────────────

  function activateTab(tabId) {
    tabBtns.forEach(b  => b.classList.toggle('active', b.dataset.tab === tabId));
    tabPanels.forEach(p => p.classList.toggle('active', p.id === `tab-${tabId}`));
    if (tabId === 'listings') renderListings();
    if (tabId === 'wishlist') renderWishlist();
  }

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
  });

  // Auto-activate tab from URL param
  const tabParam = UI.getParam('tab') || 'listings';
  activateTab(tabParam);

  // ── Edit Profile Modal logic ───────────────────────────────

  function openEditModal() {
    const u = Auth.currentUser();
    editName.value    = u.name;
    editCollege.value = u.college;
    editOldPwd.value  = '';
    editNewPwd.value  = '';
    editModal.classList.remove('hidden');
  }

  function closeEditModal() { editModal.classList.add('hidden'); }

  editBtn.addEventListener('click', openEditModal);
  editClose.addEventListener('click', closeEditModal);
  editModal.addEventListener('click', e => { if (e.target === editModal) closeEditModal(); });

  editForm.addEventListener('submit', e => {
    e.preventDefault();
    const newName    = editName.value.trim();
    const newCollege = editCollege.value.trim();
    const oldPwd     = editOldPwd.value;
    const newPwd     = editNewPwd.value;

    if (!newName)    { UI.showFieldError(editName, 'Name cannot be empty.'); return; }
    if (!newCollege) { UI.showFieldError(editCollege, 'College cannot be empty.'); return; }

    const updatedUser = { ...Auth.currentUser(), name: newName, college: newCollege };

    // Handle password change
    if (oldPwd || newPwd) {
      if (oldPwd !== updatedUser.password) {
        UI.showFieldError(editOldPwd, 'Current password is incorrect.');
        return;
      }
      if (newPwd.length < 6) {
        UI.showFieldError(editNewPwd, 'New password must be at least 6 characters.');
        return;
      }
      updatedUser.password = newPwd;
    }

    Storage.updateUser(updatedUser);
    UI.toast('Profile updated! ✅', 'success');
    closeEditModal();
    renderProfile(Auth.currentUser());
    UI.buildNavbar(); // refresh nav with new name
  });

  // Clear errors on input
  [editName, editCollege, editOldPwd, editNewPwd].forEach(el => {
    el.addEventListener('input', () => UI.clearFieldError(el));
  });

  // ── Initial render ─────────────────────────────────────────
  renderProfile(user);
});
