/* =========================================
   JIU-JITSU OUTFITTERS — jiu.js
   Cart, Mobile Nav, Search, Catalog Filters, Toast
   ========================================= */

// ===== CART STATE =====
function isWholesalePage() {
  return window.location.pathname.toLowerCase().includes('wholesale');
}

function isWholesaleItem(name, minQty) {
  return (name && name.toLowerCase().includes('wholesale')) || Number(minQty) >= 100;
}

let cart = JSON.parse(localStorage.getItem('jjo_cart') || '[]').map(item => {
  if (isWholesaleItem(item.name, item.minQty)) {
    const qty = Number(item.qty) || 0;
    return {
      ...item,
      minQty: 100,
      qty: qty < 100 ? 100 : qty
    };
  }
  return item;
});
localStorage.setItem('jjo_cart', JSON.stringify(cart));

// =====================
// MOBILE NAV
// =====================
function initMobileNav() {
  const menuBtn        = document.getElementById('menuBtn');
  const mobileNav      = document.getElementById('mobileNav');
  const mobileOverlay  = document.getElementById('mobileOverlay');
  const mobileNavClose = document.getElementById('mobileNavClose');

  if (!menuBtn || !mobileNav) return;

  function openNav() {
    mobileNav.classList.add('open');
    mobileOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  function closeNav() {
    mobileNav.classList.remove('open');
    mobileOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  menuBtn.addEventListener('click', openNav);
  mobileNavClose && mobileNavClose.addEventListener('click', closeNav);
  mobileOverlay && mobileOverlay.addEventListener('click', closeNav);
}

// =====================
// CART DRAWER
// =====================
function initCartDrawer() {
  const cartToggle     = document.getElementById('cartToggle');
  const cartDrawer     = document.getElementById('cartDrawer');
  const cartDrawerClose= document.getElementById('cartDrawerClose');
  const cartOverlay    = document.getElementById('cartOverlay');

  if (!cartToggle || !cartDrawer) return;

  function openCart() {
    cartDrawer.classList.add('open');
    cartOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
    renderCartItems();
  }
  function closeCart() {
    cartDrawer.classList.remove('open');
    cartOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  cartToggle.addEventListener('click', openCart);
  cartToggle.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCart();
    }
  });
  cartDrawerClose && cartDrawerClose.addEventListener('click', closeCart);
  cartOverlay && cartOverlay.addEventListener('click', closeCart);
}

// =====================
// ADD TO CART
// =====================
function addToCart(name, price, btn, minQty = 1) {
  const numPrice = Number(price);
  const wholesale = isWholesaleItem(name, minQty) || isWholesalePage();
  const startQty = wholesale ? 100 : Math.max(1, Number(minQty) || 1);
  const step = wholesale ? 100 : 1;
  const existing = cart.find(i => i.name === name && Number(i.price) === numPrice);
  if (existing) {
    existing.minQty = wholesale ? 100 : (existing.minQty || 1);
    existing.qty = Math.max(existing.minQty, existing.qty + step);
  } else {
    cart.push({ name, price: numPrice, qty: startQty, minQty: startQty });
  }
  saveCart();
  updateCartUI();
  showToast(
    wholesale
      ? `🛒 "${name}" — ${existing ? existing.qty : startQty} units in cart (Min 100)`
      : `🛒 "${name}" added to cart!`
  );

  if (btn) {
    const original = btn.textContent;
    btn.textContent = wholesale ? '✓ 100 Added!' : '✓ Added!';
    btn.classList.add('added');
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove('added');
    }, 1800);
  }
}

function removeFromCart(index) {
  cart.splice(index, 1);
  saveCart();
  updateCartUI();
  renderCartItems();
}

function changeQty(index, delta) {
  const item = cart[index];
  if (!item) return;
  item.qty += delta;
  if (item.qty < (item.minQty || 1)) {
    removeFromCart(index);
    return;
  }
  saveCart();
  updateCartUI();
  renderCartItems();
}

function saveCart() {
  localStorage.setItem('jjo_cart', JSON.stringify(cart));
}

function updateCartUI() {
  const badge = document.getElementById('cartBadge');
  if (!badge) return;
  const total = cart.reduce((sum, i) => sum + i.qty, 0);
  badge.textContent = total;
  badge.style.display = total === 0 ? 'none' : 'flex';
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCartItems() {
  const container  = document.getElementById('cartItems');
  const footer     = document.getElementById('cartFooter');
  const totalEl    = document.getElementById('cartTotal');
  if (!container) return;

  if (cart.length === 0) {
    container.innerHTML = '<p class="cart-empty">Your cart is empty. 🛒</p>';
    footer && (footer.style.display = 'none');
    return;
  }

  container.innerHTML = cart.map((item, idx) => {
    const step = (item.minQty && item.minQty >= 100) ? 10 : 1;
    return `
    <div class="cart-item">
      <span class="cart-item-name">${escapeHtml(item.name)}</span>
      <div class="cart-item-qty">
        <button class="cart-qty-btn" onclick="changeQty(${idx}, -${step})" aria-label="Decrease quantity">−</button>
        <span class="cart-qty-num">${item.qty}</span>
        <button class="cart-qty-btn" onclick="changeQty(${idx}, ${step})" aria-label="Increase quantity">+</button>
      </div>
      <span class="cart-item-price">$${(item.price * item.qty).toFixed(2)}</span>
    </div>
  `;
  }).join('');

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  if (totalEl) totalEl.textContent = total.toFixed(2);
  if (footer)  footer.style.display = 'flex';
}

// =====================
// SEARCH
// =====================
const PRODUCTS = [
  { name: 'BJJ Gi Bag Pack',         price: 49.99, wholesalePrice: 18, category: 'Bags',        image: 'BJJ_Gi_Bag_Pack.jpg' },
  { name: 'Competition BJJ Gi',      price: 89.99, wholesalePrice: 25, category: 'Gis',         image: 'Competition_BJJ_Gi.jpg' },
  { name: 'Kids BJJ Gi',             price: 59.99, wholesalePrice: 24, category: 'Gis',         image: 'Kid_judo_gi.jpg' },
  { name: 'Judo Gi',                 price: 79.99, wholesalePrice: 24, category: 'Gis',         image: 'Character_judo_gi.jpg' },
  { name: 'Rash Guard Long Sleeve',  price: 34.99, wholesalePrice: 17, category: 'Rash Guards', image: 'Long-Sleeve-rash-guard.jpg' },
  { name: 'Rash Guard Short Sleeve', price: 29.99, wholesalePrice: 12, category: 'Rash Guards', image: 'Short-sleeved.jpg' },
  { name: 'Spats / Leggings',        price: 32.99, wholesalePrice: 17, category: 'Rash Guards', image: 'Rash_guards.jpg' },
  { name: 'MMA Fight Shorts',        price: 29.99, wholesalePrice: 13, category: 'Shorts',      image: 'MMA_fight_shorts.jpg' },
  { name: 'MMA Gloves',              price: 39.99, wholesalePrice: 12, category: 'Gloves',      image: 'MMA_gloves.jpg' },
  { name: 'Grappling Gloves',        price: 24.99, wholesalePrice: 12, category: 'Gloves',      image: 'Grappling_gloves.jpg' },
  { name: 'BJJ Belt',                price: 14.99, wholesalePrice: 5,  category: 'Accessories', image: 'Martial_arts_belts.jpg' },
  { name: 'JJO Hoodie',              price: 44.99, wholesalePrice: 18, category: 'Apparel',     image: 'Hoodie.jpg' },
  { name: 'Training T-Shirt',        price: 24.99, wholesalePrice: 10, category: 'Apparel',     image: 'Training_t-shirt.jpg' },
  { name: 'Jogger Pants',            price: 36.99, wholesalePrice: 15, category: 'Apparel',     image: 'Jogger.jpg' },
];

function initSearch() {
  const input   = document.getElementById('searchInput');
  const results = document.getElementById('searchResults');
  const btn     = document.getElementById('searchBtn');
  if (!input || !results) return;

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { results.classList.remove('active'); return; }

    const wholesale = isWholesalePage();
    const matches = PRODUCTS.filter(p =>
      p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );

    if (matches.length === 0) {
      results.innerHTML = '<div class="search-result-item">No results found.</div>';
    } else {
      results.innerHTML = matches.map(p => {
        const displayName = wholesale ? `${p.name} (Wholesale)` : p.name;
        const unitPrice = wholesale ? p.wholesalePrice : p.price;
        const suffix = wholesale ? ` · Min 100` : '';
        return `
          <div class="search-result-item" data-name="${escapeHtml(displayName)}" data-price="${unitPrice}" data-min="${wholesale ? 100 : 1}">
            <strong>${escapeHtml(p.name)}</strong>
            <span>${escapeHtml(p.category)} — $${unitPrice.toFixed(2)}${suffix}</span>
          </div>
        `;
      }).join('');

      results.querySelectorAll('.search-result-item[data-name]').forEach(el => {
        el.addEventListener('click', () => {
          addToCart(el.dataset.name, Number(el.dataset.price), null, Number(el.dataset.min));
          results.classList.remove('active');
        });
      });
    }
    results.classList.add('active');
  });

  btn && btn.addEventListener('click', () => {
    input.dispatchEvent(new Event('input'));
  });

  document.addEventListener('click', e => {
    if (!input.contains(e.target) && !results.contains(e.target)) {
      results.classList.remove('active');
    }
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') results.classList.remove('active');
  });
}

// =====================
// CATALOG FILTERS & SORT (Shop & Wholesale)
// =====================
function initCatalogFilters() {
  const grid = document.getElementById('shopGrid');
  if (!grid) return;

  const categoryBtns = document.querySelectorAll('.filter-btn[data-filter]');
  const priceBtns    = document.querySelectorAll('.filter-btn[data-price]');
  const sortSelect   = document.getElementById('shopSort');
  const countEl      = document.getElementById('shopCount');

  // Preserve original DOM nodes for restoring default category order
  const originalNodes = Array.from(grid.children);
  let activeCategory = 'all';
  let activePrice    = 'all';

  function matchesPrice(price, range) {
    if (range === 'all') return true;
    if (range.endsWith('+')) {
      const min = parseFloat(range.slice(0, -1));
      return price >= min;
    }
    const [min, max] = range.split('-').map(Number);
    return price >= min && price <= max;
  }

  function applyFiltersAndSort() {
    const sortVal = sortSelect ? sortSelect.value : 'default';

    if (sortVal === 'default') {
      originalNodes.forEach(node => grid.appendChild(node));
    } else {
      const titles = originalNodes.filter(n => n.classList.contains('category-title'));
      const cards  = originalNodes.filter(n => n.classList.contains('product-card'));
      const sorted = [...cards].sort((a, b) => {
        const pa = parseFloat(a.dataset.price || 0);
        const pb = parseFloat(b.dataset.price || 0);
        const na = (a.querySelector('.product-name')?.textContent || '').toLowerCase();
        const nb = (b.querySelector('.product-name')?.textContent || '').toLowerCase();
        if (sortVal === 'price-asc')  return pa - pb;
        if (sortVal === 'price-desc') return pb - pa;
        if (sortVal === 'name')       return na.localeCompare(nb);
        return 0;
      });
      titles.forEach(t => { t.style.display = 'none'; grid.appendChild(t); });
      sorted.forEach(c => grid.appendChild(c));
    }

    const cards = Array.from(grid.querySelectorAll('.product-card'));
    cards.forEach(card => {
      const cat = card.dataset.category || '';
      const price = parseFloat(card.dataset.price || 0);
      const show = (activeCategory === 'all' || cat === activeCategory) && matchesPrice(price, activePrice);
      card.style.display = show ? '' : 'none';
    });

    if (sortVal === 'default') {
      const titles = Array.from(grid.querySelectorAll('.category-title'));
      titles.forEach(t => {
        const nextCards = [];
        let el = t.nextElementSibling;
        while (el && !el.classList.contains('category-title')) {
          if (el.classList.contains('product-card')) nextCards.push(el);
          el = el.nextElementSibling;
        }
        t.style.display = nextCards.some(c => c.style.display !== 'none') ? '' : 'none';
      });
    }

    const visible = cards.filter(c => c.style.display !== 'none').length;
    if (countEl) {
      countEl.textContent = `Showing ${visible} product${visible === 1 ? '' : 's'}`;
    }
  }

  categoryBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      categoryBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.filter || 'all';
      applyFiltersAndSort();
    });
  });

  priceBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      priceBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activePrice = btn.dataset.price || 'all';
      applyFiltersAndSort();
    });
  });

  sortSelect && sortSelect.addEventListener('change', applyFiltersAndSort);
}

// =====================
// TOAST
// =====================
let toastTimer = null;
function showToast(message) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

document.addEventListener('DOMContentLoaded', () => {
  initMobileNav();
  initCartDrawer();
  initSearch();
  updateCartUI();
  initCatalogFilters();
});
