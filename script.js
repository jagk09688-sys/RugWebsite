/* ==========================================================================
   Store settings — edit these to suit your business
   ========================================================================== */
const STORE = {
  name: 'Royal Loom',
  // Order requests (bank transfer / pay on delivery / custom quotes) open the
  // customer's email app addressed here. Leave blank to skip that step.
  email: '',
  currency: 'USD', // also update "currency=" in the PayPal <script> tag in index.html
  locale: 'en-US',
  deliveryFee: 120
};

const UNSPLASH = 'https://images.unsplash.com/';
const img = (id, extra = '') => `${UNSPLASH}${id}?auto=format&fit=crop&w=900&h=700&q=75${extra}`;

const defaultProducts = [
  {
    id: 'rug-aurora',
    name: 'Aurora Silk Rug',
    category: 'Rug',
    price: 1890,
    image: img('photo-1505693416388-ac5ce068fe85'),
    description: 'A richly textured rug with warm neutrals and a soft plush finish.',
    visible: true
  },
  {
    id: 'rug-velvet',
    name: 'Velvet Garden Runner',
    category: 'Rug',
    price: 960,
    image: img('photo-1615529182904-14819c35db37', '&crop=focalpoint&fp-x=0.5&fp-y=0.88&fp-z=2.4'),
    description: 'Softly faded blush and blue tones, designed for hallways and entry spaces.',
    visible: true
  },
  {
    id: 'rug-sahara',
    name: 'Sahara Weave Rug',
    category: 'Rug',
    price: 1320,
    image: img('photo-1600166898405-da9535204843', '&crop=focalpoint&fp-x=0.3&fp-y=0.72&fp-z=2'),
    description: 'Handwoven border detail in sand and gold with a hand-knotted fringe.',
    visible: true
  },
  {
    id: 'persian-heritage',
    name: 'Persian Heritage Rug',
    category: 'Rug',
    price: 1850,
    image: img('photo-1671576563965-23993d69eb17'),
    description: 'Authentic handwoven Persian rug with intricate traditional patterns.',
    visible: true
  },
  {
    id: 'modern-contemporary',
    name: 'Modern Contemporary Rug',
    category: 'Rug',
    price: 600,
    image: img('photo-1583847268964-b28dc8f51f92'),
    description: 'A calm, tonal round rug that grounds modern living spaces.',
    visible: true
  },
  {
    id: 'bohemian-collection',
    name: 'Bohemian Collection',
    category: 'Rug',
    price: 500,
    image: img('photo-1615529182904-14819c35db37'),
    description: 'Eclectic bohemian patterns with warm earth tones.',
    visible: true
  },
  {
    id: 'budget-classic',
    name: 'Budget-Friendly Classic',
    category: 'Rug',
    price: 275,
    image: img('photo-1600166898405-da9535204843'),
    description: 'Affordable, durable rugs perfect for everyday use.',
    visible: true
  },
  {
    id: 'table-cedar',
    name: 'Cedar Lounge Table',
    category: 'Table',
    price: 1320,
    image: img('photo-1583847268964-b28dc8f51f92', '&crop=focalpoint&fp-x=0.38&fp-y=0.72&fp-z=2.2'),
    description: 'Hand-turned solid timber drum table with a carved, ribbed profile.',
    visible: true
  }
];

// Shown if a product image fails to load
const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Cdefs%3E%3Cpattern id='p' width='40' height='40' patternUnits='userSpaceOnUse' patternTransform='rotate(45)'%3E%3Crect width='40' height='40' fill='%23f3e7dc'/%3E%3Crect width='20' height='40' fill='%23ead8c9'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='400' height='300' fill='url(%23p)'/%3E%3Ctext x='200' y='158' font-family='Georgia,serif' font-size='22' text-anchor='middle' fill='%235e4a3f'%3EImage coming soon%3C/text%3E%3C/svg%3E";

const CUSTOM_REQUEST_ID = 'custom-request';
const productsStorageKey = 'royal-looms-products';
const cartStorageKey = 'royal-looms-cart';

/* ==========================================================================
   Helpers
   ========================================================================== */
const $ = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const currencyFormatter = new Intl.NumberFormat(STORE.locale, {
  style: 'currency',
  currency: STORE.currency,
  maximumFractionDigits: 0
});
const formatCurrency = (value) => currencyFormatter.format(Number(value) || 0);

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function readJSON(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`Could not save "${key}"`, err);
    return false;
  }
}

let toastTimer;
function showToast(message) {
  const toast = $('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

/* ==========================================================================
   State
   ========================================================================== */
let products = (() => {
  const stored = readJSON(localStorage, productsStorageKey, null);
  return Array.isArray(stored) && stored.length ? stored : [...defaultProducts];
})();

// Each cart line has its own lineId so two differently-customised copies of
// the same product can be changed/removed independently.
let cart = readJSON(localStorage, cartStorageKey, [])
  .filter((item) => item && item.id)
  .map((item, i) => ({ ...item, lineId: item.lineId || `${item.id}-${Date.now()}-${i}` }));

const saveProducts = () => writeJSON(localStorage, productsStorageKey, products);
const saveCart = () => writeJSON(localStorage, cartStorageKey, cart);

// Admin tools are hidden unless the page is opened with ?admin in the URL.
const adminAvailable = new URLSearchParams(location.search).has('admin');
const isAdminMode = () => adminAvailable && sessionStorage.getItem('adminMode') === 'true';

/* ==========================================================================
   Elements
   ========================================================================== */
const productsSection = $('products');
const rugsGrid = $('rugs-grid');
const productSearchInput = $('product-search');
const productFilterButtons = document.querySelectorAll('.filter-btn');
const productsSummary = $('products-summary');
const cartItems = $('cart-items');
const cartCount = $('cart-count');
const customizeForm = $('customize-form');
const modal = $('modal');
const modalForm = $('modal-form');
const closeModalButton = $('close-modal');
const selectedProductInput = $('selected-product-id');
const checkoutForm = $('checkout-form');
const checkoutMessage = $('checkout-message');
const paymentMethodSelect = $('payment-method');
const paymentHint = $('payment-hint');
const paypalButtonContainer = $('paypal-button-container');
const placeOrderButton = $('place-order-button');
const viewToggle = $('view-toggle');
const adminSection = $('admin');
const adminForm = $('admin-form');
const adminImage = $('admin-image');
const adminMsg = $('admin-message');
const adminProductsEl = $('admin-products');

document.querySelectorAll('.currency-code').forEach((el) => (el.textContent = STORE.currency));
if ($('year')) $('year').textContent = new Date().getFullYear();

// Swap broken images for a neutral placeholder (error events don't bubble, so capture).
document.addEventListener(
  'error',
  (event) => {
    const el = event.target;
    if (el instanceof HTMLImageElement && el.src !== FALLBACK_IMAGE) el.src = FALLBACK_IMAGE;
  },
  true
);

/* ==========================================================================
   Catalogue
   ========================================================================== */
function getActiveProductFilter() {
  const active = document.querySelector('.filter-btn.active');
  return active ? active.dataset.filter || 'all' : 'all';
}

function getFilteredProducts() {
  const source = isAdminMode() ? products : products.filter((p) => p.visible);
  const activeFilter = getActiveProductFilter();
  const searchTerm = (productSearchInput?.value || '').trim().toLowerCase();

  return source.filter((item) => {
    const matchesFilter = activeFilter === 'all' || item.category === activeFilter;
    const haystack = `${item.name} ${item.description} ${item.category}`.toLowerCase();
    return matchesFilter && (!searchTerm || haystack.includes(searchTerm));
  });
}

function renderProductCard(product) {
  const draft = !product.visible ? '<span class="chip chip-muted">Draft</span>' : '';
  return `
    <article class="card product-card">
      <div class="product-media">
        <img class="product-img" loading="lazy" decoding="async" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" />
      </div>
      <div class="product-body">
        <div class="product-meta">
          <span class="chip chip-soft">${escapeHtml(product.category)}</span>
          ${draft}
          <span class="price">${formatCurrency(product.price)}</span>
        </div>
        <h3>${escapeHtml(product.name)}</h3>
        <p>${escapeHtml(product.description)}</p>
        <div class="product-actions">
          <button type="button" class="btn btn-secondary" data-action="customize" data-id="${escapeHtml(product.id)}">Customise</button>
          <button type="button" class="btn btn-primary" data-action="add" data-id="${escapeHtml(product.id)}">Add to cart</button>
        </div>
      </div>
    </article>
  `;
}

function renderProducts() {
  const filtered = getFilteredProducts();

  if (productsSummary) {
    const n = filtered.length;
    productsSummary.textContent = n
      ? `Showing ${n} piece${n === 1 ? '' : 's'}`
      : 'No pieces match your search.';
  }

  if (rugsGrid) {
    rugsGrid.innerHTML = filtered.length
      ? filtered.map(renderProductCard).join('')
      : `<div class="empty-state">
           <p>Nothing matches that search. Try another term, or ask us to make it for you.</p>
           <a href="#customize" class="btn btn-secondary">Request a custom piece</a>
         </div>`;
  }
}

productSearchInput?.addEventListener('input', renderProducts);
productFilterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    productFilterButtons.forEach((item) => {
      const on = item === button;
      item.classList.toggle('active', on);
      item.setAttribute('aria-pressed', String(on));
    });
    renderProducts();
  });
});

productsSection?.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action, id } = button.dataset;
  if (action === 'add') addToCart(id);
  if (action === 'customize') openModal(id, button);
});

/* ==========================================================================
   Admin
   ========================================================================== */
function updateAdminVisibility() {
  if (viewToggle) {
    viewToggle.hidden = !adminAvailable;
    viewToggle.textContent = isAdminMode() ? 'Public view' : 'Admin view';
  }
  if (adminSection) adminSection.hidden = !isAdminMode();
}

viewToggle?.addEventListener('click', () => {
  sessionStorage.setItem('adminMode', isAdminMode() ? 'false' : 'true');
  updateAdminVisibility();
  renderProducts();
  if (isAdminMode()) adminSection?.scrollIntoView({ behavior: 'smooth' });
});

// Shrink uploaded photos so they fit in browser storage (which is ~5 MB total).
function resizeImage(file, maxSize = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Unsupported image'));
      image.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

adminForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = $('admin-name').value.trim();
  const file = adminImage.files && adminImage.files[0];
  if (!file) {
    adminMsg.textContent = 'Please choose an image file.';
    return;
  }

  try {
    adminMsg.textContent = 'Processing image…';
    const image = await resizeImage(file);
    const newProduct = {
      id: `${slugify(name) || 'product'}-${Date.now()}`,
      name,
      category: $('admin-category').value,
      price: Math.max(0, Number($('admin-price').value) || 0),
      image,
      description: $('admin-desc').value.trim(),
      visible: false // private until published
    };
    products.unshift(newProduct);
    if (!saveProducts()) {
      products.shift();
      adminMsg.textContent = 'Browser storage is full. Delete some uploaded products and try again.';
      return;
    }
    renderProducts();
    renderAdminProducts();
    adminMsg.textContent = `"${name}" added as a draft. Publish it below when it's ready.`;
    adminForm.reset();
  } catch (err) {
    console.error(err);
    adminMsg.textContent = 'That image could not be read. Please try a JPG or PNG.';
  }
});

$('admin-reset')?.addEventListener('click', () => {
  adminForm.reset();
  adminMsg.textContent = '';
});

$('admin-clean')?.addEventListener('click', () => {
  if (!confirm('Remove all sample products and keep only the ones you uploaded?')) return;
  const before = products.length;
  products = products.filter((p) => typeof p.image === 'string' && p.image.startsWith('data:'));
  saveProducts();
  pruneCart();
  renderAll();
  adminMsg.textContent = `Kept ${products.length} uploaded product(s); removed ${before - products.length} sample product(s).`;
});

function renderAdminProducts() {
  if (!adminProductsEl) return;
  if (!products.length) {
    adminProductsEl.innerHTML = '<p class="muted">No products yet.</p>';
    return;
  }

  adminProductsEl.innerHTML = products
    .map(
      (p) => `
      <div class="admin-item">
        <img src="${escapeHtml(p.image)}" alt="" />
        <div class="admin-item-body">
          <div class="admin-item-title">
            <strong>${escapeHtml(p.name)}</strong>
            <span class="price">${formatCurrency(p.price)}</span>
          </div>
          <span class="muted">${escapeHtml(p.category)} • ${p.visible ? 'Published' : 'Draft'}</span>
        </div>
        <div class="admin-item-actions">
          ${
            p.visible
              ? `<button type="button" class="btn btn-secondary btn-sm" data-action="unpublish" data-id="${escapeHtml(p.id)}">Unpublish</button>`
              : `<button type="button" class="btn btn-primary btn-sm" data-action="publish" data-id="${escapeHtml(p.id)}">Publish</button>`
          }
          <button type="button" class="btn btn-ghost btn-sm danger" data-action="delete" data-id="${escapeHtml(p.id)}">Delete</button>
        </div>
      </div>`
    )
    .join('');
}

adminProductsEl?.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id } = btn.dataset;
  const product = products.find((p) => p.id === id);
  if (!product) return;

  if (action === 'publish') product.visible = true;
  if (action === 'unpublish') product.visible = false;
  if (action === 'delete') {
    if (!confirm(`Delete "${product.name}"?`)) return;
    products = products.filter((p) => p.id !== id);
    pruneCart();
  }

  saveProducts();
  renderAll();
});

/* ==========================================================================
   Cart
   ========================================================================== */
function pruneCart() {
  const validIds = new Set(products.map((p) => p.id));
  cart = cart.filter((item) => item.id === CUSTOM_REQUEST_ID || validIds.has(item.id));
  saveCart();
}

const cartSubtotal = () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
const deliveryFee = () => (cartSubtotal() > 0 ? STORE.deliveryFee : 0);
const cartTotal = () => cartSubtotal() + deliveryFee();

function describeCustom(details) {
  if (!details) return '';
  const parts = [details.size, details.color, details.material].filter(Boolean).map(escapeHtml);
  const notes = details.notes ? `<p class="cart-notes">“${escapeHtml(details.notes)}”</p>` : '';
  return `${parts.length ? `<p>${parts.join(' · ')}</p>` : ''}${notes}`;
}

function renderCart() {
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  cartCount.textContent = count;
  cartCount.classList.toggle('is-empty', count === 0);

  if (!cart.length) {
    cartItems.innerHTML = `
      <div class="empty-state card">
        <p>Your cart is empty.</p>
        <a href="#products" class="btn btn-secondary">Browse the collection</a>
      </div>`;
    return;
  }

  const lines = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.id);
      const thumb = product
        ? `<img class="cart-thumb" src="${escapeHtml(product.image)}" alt="" />`
        : '<div class="cart-thumb cart-thumb-custom" aria-hidden="true">✎</div>';
      const isQuote = item.id === CUSTOM_REQUEST_ID;
      return `
        <div class="cart-item">
          ${thumb}
          <div class="cart-item-info">
            <h4>${escapeHtml(item.name)}</h4>
            <p class="muted">${escapeHtml(item.category)}</p>
            ${describeCustom(item.customDetails)}
            ${
              isQuote
                ? ''
                : `<div class="qty-controls">
                     <button type="button" data-action="decrease" data-line="${escapeHtml(item.lineId)}" aria-label="Decrease quantity">−</button>
                     <span aria-live="polite">${item.quantity}</span>
                     <button type="button" data-action="increase" data-line="${escapeHtml(item.lineId)}" aria-label="Increase quantity">+</button>
                   </div>`
            }
          </div>
          <div class="cart-item-side">
            <p class="price">${isQuote ? 'Quote' : formatCurrency(item.price * item.quantity)}</p>
            <button type="button" class="remove-btn" data-action="remove" data-line="${escapeHtml(item.lineId)}">Remove</button>
          </div>
        </div>`;
    })
    .join('');

  cartItems.innerHTML = `
    ${lines}
    <div class="card cart-summary">
      <div><span>Subtotal</span><span>${formatCurrency(cartSubtotal())}</span></div>
      <div><span>Delivery</span><span>${formatCurrency(deliveryFee())}</span></div>
      <div class="cart-total"><span>Total</span><span>${formatCurrency(cartTotal())}</span></div>
    </div>`;
}

function addToCart(productId, customDetails = null) {
  const product = products.find((item) => item.id === productId);
  if (!product) return;

  const key = JSON.stringify(customDetails || {});
  const existing = cart.find((item) => item.id === productId && JSON.stringify(item.customDetails || {}) === key);

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      lineId: `${product.id}-${Date.now()}`,
      id: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
      quantity: 1,
      customDetails
    });
  }

  saveCart();
  updateAfterCartChange();
  showToast(`${product.name} added to your cart`);
}

cartItems.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { action, line } = button.dataset;
  const item = cart.find((entry) => entry.lineId === line);
  if (!item) return;

  if (action === 'increase') item.quantity += 1;
  if (action === 'decrease') {
    if (item.quantity > 1) item.quantity -= 1;
    else cart = cart.filter((entry) => entry !== item);
  }
  if (action === 'remove') cart = cart.filter((entry) => entry !== item);

  saveCart();
  updateAfterCartChange();
});

/* ==========================================================================
   Custom request form
   ========================================================================== */
customizeForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(customizeForm);
  const typeLabel = customizeForm.querySelector('#project-type option:checked')?.textContent || 'Custom piece';

  cart.push({
    lineId: `${CUSTOM_REQUEST_ID}-${Date.now()}`,
    id: CUSTOM_REQUEST_ID,
    name: `Custom design request: ${typeLabel}`,
    category: 'Consultation',
    price: 0,
    quantity: 1,
    customDetails: {
      size: data.get('size'),
      notes: data.get('designNotes'),
      contact: `${data.get('customerName')} <${data.get('customerEmail')}>`
    }
  });
  saveCart();

  // Pre-fill checkout details for convenience
  if (!$('delivery-name').value) $('delivery-name').value = data.get('customerName');
  if (!$('delivery-email').value) $('delivery-email').value = data.get('customerEmail');

  updateAfterCartChange();
  customizeForm.reset();
  showToast('Custom request added to your cart');
  $('cart').scrollIntoView({ behavior: 'smooth' });
});

/* ==========================================================================
   Customisation modal
   ========================================================================== */
let lastFocused = null;

function openModal(productId, trigger) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;
  lastFocused = trigger || document.activeElement;
  selectedProductInput.value = productId;
  $('modal-product-name').textContent = product.name;
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('no-scroll');
  setTimeout(() => $('modal-size').focus(), 30);
}

function closeModal() {
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('no-scroll');
  modalForm.reset();
  lastFocused?.focus?.();
}

modalForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(modalForm);
  addToCart(selectedProductInput.value, {
    size: data.get('size'),
    color: data.get('color'),
    material: data.get('material'),
    notes: data.get('notes')
  });
  closeModal();
});

closeModalButton.addEventListener('click', closeModal);
modal.addEventListener('click', (event) => {
  if (event.target === modal) closeModal();
});

document.addEventListener('keydown', (event) => {
  if (modal.classList.contains('hidden')) return;
  if (event.key === 'Escape') closeModal();
  if (event.key === 'Tab') {
    // keep keyboard focus inside the dialog
    const focusable = modal.querySelectorAll('button, input:not([type="hidden"]), textarea, select');
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

/* ==========================================================================
   Checkout
   ========================================================================== */
const PAYMENT_HINTS = {
  Card: 'Card payments are processed securely by PayPal. You don’t need a PayPal account.',
  PayPal: 'You’ll complete payment securely with PayPal.',
  Bank: 'Place your order and we’ll email you our bank details and an invoice.',
  Cash: 'Pay when your order is delivered. We’ll contact you to confirm a delivery time.'
};

const usesPayPal = (method) => method === 'Card' || method === 'PayPal';

function updateCheckoutVisibility() {
  const method = paymentMethodSelect.value;
  const canPayOnline = usesPayPal(method) && cartSubtotal() > 0;

  paymentHint.hidden = !method;
  paymentHint.textContent = PAYMENT_HINTS[method] || '';
  if (usesPayPal(method) && cart.length && cartSubtotal() === 0) {
    paymentHint.textContent = 'Your cart only has quote requests, so there’s nothing to pay yet. Place your request and we’ll be in touch.';
  }

  paypalButtonContainer.hidden = !canPayOnline;
  placeOrderButton.hidden = canPayOnline;
  placeOrderButton.textContent = cartSubtotal() === 0 && cart.length ? 'Send request' : 'Place order';
}

function updateAfterCartChange() {
  renderCart();
  updateCheckoutVisibility();
}

function validateCheckout() {
  const required = ['delivery-name', 'delivery-email', 'delivery-address', 'payment-method'];
  for (const id of required) {
    const field = $(id);
    if (!field.checkValidity() || !field.value.trim()) {
      field.reportValidity();
      field.focus();
      return false;
    }
  }
  return true;
}

function orderSummaryText() {
  const lines = cart.map((item) => {
    const d = item.customDetails || {};
    const extras = [d.size, d.color, d.material, d.notes].filter(Boolean).join(', ');
    return `- ${item.quantity} x ${item.name}${extras ? ` (${extras})` : ''}: ${item.price ? formatCurrency(item.price * item.quantity) : 'quote'}`;
  });
  return [
    ...lines,
    '',
    `Subtotal: ${formatCurrency(cartSubtotal())}`,
    `Delivery: ${formatCurrency(deliveryFee())}`,
    `Total: ${formatCurrency(cartTotal())}`,
    '',
    `Name: ${$('delivery-name').value}`,
    `Email: ${$('delivery-email').value}`,
    `Phone: ${$('delivery-phone').value || '-'}`,
    `Address: ${$('delivery-address').value}`,
    `Payment: ${paymentMethodSelect.options[paymentMethodSelect.selectedIndex].text}`
  ].join('\n');
}

function completeOrder(message) {
  checkoutMessage.textContent = message;
  cart = [];
  saveCart();
  checkoutForm.reset();
  updateAfterCartChange();
}

checkoutForm.addEventListener('submit', (event) => {
  event.preventDefault();

  if (!cart.length) {
    checkoutMessage.textContent = 'Add at least one item to your cart before checking out.';
    return;
  }
  if (!validateCheckout()) return;

  const method = paymentMethodSelect.value;
  if (usesPayPal(method) && cartSubtotal() > 0) {
    checkoutMessage.textContent = 'Please complete payment using the PayPal button below.';
    return;
  }

  if (STORE.email) {
    const subject = encodeURIComponent(`New order request: ${$('delivery-name').value}`);
    const body = encodeURIComponent(orderSummaryText());
    window.location.href = `mailto:${STORE.email}?subject=${subject}&body=${body}`;
  }

  completeOrder(
    `Thank you! Your order request has been received. We'll contact you at ${$('delivery-email').value} to confirm the details.`
  );
});

paymentMethodSelect.addEventListener('change', () => {
  checkoutMessage.textContent = '';
  updateCheckoutVisibility();
});

function initPayPalButton() {
  if (!paypalButtonContainer || typeof paypal === 'undefined') {
    // PayPal failed to load (e.g. blocked by an ad blocker); hide those options.
    paymentMethodSelect.querySelectorAll('option[value="Card"], option[value="PayPal"]').forEach((o) => {
      o.disabled = true;
      o.textContent += ' (unavailable)';
    });
    return;
  }

  paypal
    .Buttons({
      style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'paypal' },
      onClick: (data, actions) => (validateCheckout() ? actions.resolve() : actions.reject()),
      createOrder: (data, actions) =>
        actions.order.create({
          purchase_units: [
            {
              description: `${STORE.name} order`,
              amount: { currency_code: STORE.currency, value: cartTotal().toFixed(2) }
            }
          ]
        }),
      onApprove: (data, actions) =>
        actions.order.capture().then((details) => {
          const nameOnOrder = details?.payer?.name?.given_name || $('delivery-name').value;
          completeOrder(`Payment received. Thank you, ${nameOnOrder}! We'll email you when your order is on its way.`);
        }),
      onError: (err) => {
        console.error(err);
        checkoutMessage.textContent = 'PayPal payment failed. Please try again or choose another payment method.';
      }
    })
    .render('#paypal-button-container');
}

/* ==========================================================================
   Init
   ========================================================================== */
function renderAll() {
  renderProducts();
  renderAdminProducts();
  updateAfterCartChange();
}

pruneCart();
updateAdminVisibility();
renderAll();
initPayPalButton();
