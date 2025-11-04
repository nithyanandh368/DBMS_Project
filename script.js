// Configuration
const API_URL = 'http://127.0.0.1:3000/api'; // optional — code can work offline using sampleProducts
let products = [];      // canonical product list
let cart = [];          // cart items { productId, quantity }
let currentUser = null; // mock simple auth for demo

// -------------------- SAMPLE PRODUCTS (fallback & demo) --------------------
const sampleProducts = [
  {
    _id: "p1",
    name: "Wireless Headphones",
    description: "Comfortable over-ear Bluetooth headphones",
    price: 49.99,
    category: "Electronics",
    stock: 10,
    image: "images/headphones.jpg"
  },
  {
    _id: "p2",
    name: "Smart Watch",
    description: "Track fitness and notifications",
    price: 89.99,
    category: "Electronics",
    stock: 5,
    image: "images/smartwatch.jpg"
  },
  {
    _id: "p3",
    name: "Running Shoes",
    description: "Lightweight shoes for everyday runs",
    price: 59.99,
    category: "Fashion",
    stock: 8,
    image: "images/shoes.jpg"
  },
  {
    _id: "p4",
    name: "Classic Backpack",
    description: "Stylish backpack for work and travel",
    price: 39.99,
    category: "Accessories",
    stock: 12,
    image: "images/backpack.jpg"
  },
  // extra items to show more products
  {
    _id: "p5",
    name: "Portable Charger 10000mAh",
    description: "Compact power bank for phones",
    price: 25.00,
    category: "Electronics",
    stock: 20,
    image: "images/powerbank.jpg"
  },
  {
    _id: "p6",
    name: "Sunglasses",
    description: "UV protection stylish sunglasses",
    price: 19.99,
    category: "Fashion",
    stock: 0,
    image: "images/sunglasses.jpg"
  }
];

// -------------------- UTILS --------------------
const placeholderDataURL = `data:image/svg+xml;utf8,
<svg xmlns='http://www.w3.org/2000/svg' width='600' height='400'>
  <rect width='100%' height='100%' fill='%23f0f0f0'/>
  <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='%23999' font-size='24'>Image not found</text>
</svg>`;

// safe getElement helper
function $id(id) { return document.getElementById(id); }

// localStorage keys
const LS_CART = 'sh_cart_v1';
const LS_USER = 'sh_user_v1';

// -------------------- INITIALIZE --------------------
document.addEventListener('DOMContentLoaded', () => {
  loadLocalState();
  initApp();
});

function loadLocalState() {
  try {
    const savedCart = localStorage.getItem(LS_CART);
    cart = savedCart ? JSON.parse(savedCart) : [];
  } catch(e) {
    cart = [];
  }

  try {
    const savedUser = localStorage.getItem(LS_USER);
    currentUser = savedUser ? JSON.parse(savedUser) : null;
  } catch(e) {
    currentUser = null;
  }

  updateAuthUI(!!currentUser);
  updateCartUI();
}

// main init: try API, fall back to sample
async function initApp() {
  try {
    // attempt to fetch from API if available
    const resp = await fetch(`${API_URL}/products`);
    if (resp.ok) {
      const data = await resp.json();
      products = Array.isArray(data) ? data : sampleProducts;
    } else {
      products = sampleProducts;
    }
  } catch (e) {
    // offline or API not available — use sampleProducts
    products = sampleProducts;
  }

  populateCategoryFilter();
  renderFeatured();     // home page
  renderProductsPage(); // product listing page
}

// -------------------- AUTH (mock) --------------------
function updateAuthUI(isLoggedIn) {
  const authBtn = $id('authBtn');
  const logoutBtn = $id('logoutBtn');
  const ordersLink = $id('ordersLink');
  const profileLink = $id('profileLink');

  if (isLoggedIn) {
    authBtn.style.display = 'none';
    logoutBtn.style.display = 'block';
    ordersLink.style.display = 'block';
    profileLink.style.display = 'block';
  } else {
    authBtn.style.display = 'block';
    logoutBtn.style.display = 'none';
    ordersLink.style.display = 'none';
    profileLink.style.display = 'none';
  }
}

function showAuthModal() {
  $id('authModal').classList.add('active');
}

function closeAuthModal() {
  $id('authModal').classList.remove('active');
}

function switchAuthTab(tab) {
  const loginForm = $id('loginForm');
  const registerForm = $id('registerForm');
  const tabs = document.querySelectorAll('.auth-tab');

  tabs.forEach(t => t.classList.remove('active'));
  if (tab === 'login') {
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
    tabs[0].classList.add('active');
  } else {
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
    tabs[1].classList.add('active');
  }
}

// Very simple local auth for demo — in production call API
async function handleLogin(e) {
  e.preventDefault();
  const form = new FormData(e.target);
  const email = form.get('email').trim();
  const password = form.get('password').trim();

  if (!email || !password) {
    alert('⚠️ Please enter both email and password.');
    return;
  }

  try {
    const res = await fetch('http://127.0.0.1:3000/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    console.log('🔐 Login Response:', data);

    if (res.ok) {
      // ✅ use the actual name returned from backend
      currentUser = data.user;
      localStorage.setItem('user', JSON.stringify(currentUser));
      localStorage.setItem('token', data.token);

      updateAuthUI(true);
      closeAuthModal();
      alert('✅ Login successful!');
    } else {
      alert('❌ ' + (data.message || 'Login failed.'));
    }
  } catch (err) {
    console.error('❌ Login error:', err);
    alert('🚫 Could not connect to server. Make sure the backend is running.');
  }
}


async function handleRegister(e) {
  e.preventDefault();
  const form = new FormData(e.target);
  const name = form.get('name').trim();
  const email = form.get('email').trim();
  const password = form.get('password')?.trim(); // Add a password field in your form if not present

  if (!name || !email || !password) {
    alert('⚠️ Please fill in all required fields.');
    return;
  }

  try {
    const res = await fetch('http://127.0.0.1:3000/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });

    const data = await res.json();
    console.log('📦 Server Response:', data);

    if (res.ok) {
      alert('✅ Registration successful! You can now log in.');
      e.target.reset();
      closeAuthModal();
      // Optionally switch to login tab
      // switchAuthTab('login');
    } else {
      alert('❌ ' + (data.message || 'Registration failed.'));
    }
  } catch (err) {
    console.error('❌ Registration error:', err);
    alert('🚫 Could not connect to server. Make sure the backend is running.');
  }
}


function logout() {
  localStorage.removeItem(LS_USER);
  currentUser = null;
  updateAuthUI(false);
  showPage('home');
  alert('Logged out.');
}

// -------------------- PRODUCTS UI --------------------
function renderProductsPage(list = products) {
  const grid = $id('productsGrid');
  if (!grid) return;

  if (!list.length) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📦</div><p>No products found</p></div>`;
    return;
  }

  grid.innerHTML = list.map(p => productCardHTML(p)).join('');
}

function renderFeatured() {
  // pick first 4 products with stock >0 (fallback) for home featured
  const featured = products.filter(p => p.stock > 0).slice(0, 4);
  const grid = $id('featuredGrid');
  if (!grid) return;
  grid.innerHTML = featured.map(p => productCardHTML(p, { compact: true })).join('');
}

// unified product card html generator; compact option for home
function productCardHTML(p, { compact = false } = {}) {
  const disabled = p.stock === 0 ? 'disabled' : '';
  const stockText = p.stock === 0 ? 'Out of stock' : `Stock: ${p.stock}`;
  const desc = compact ? (p.description || '') : (p.description || '');
  return `
    <div class="product-card">
      <img src="${escapeAttr(p.image || placeholderDataURL)}" alt="${escapeAttr(p.name)}" class="product-image"
           onerror="this.onerror=null; this.src='${placeholderDataURL}'" />
      <div class="product-info">
        <h3 class="product-name">${escapeHtml(p.name)}</h3>
        ${desc ? `<p class="product-description">${escapeHtml(desc)}</p>` : ''}
        <div class="product-footer">
          <span class="product-price">$${Number(p.price).toFixed(2)}</span>
          <span class="product-stock">${stockText}</span>
        </div>
        <button class="btn btn-primary btn-block" onclick="addToCart('${p._id}')" ${disabled}>
          ${p.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>
    </div>
  `;
}

// helper: very small escape functions
function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
function escapeAttr(s = '') { return escapeHtml(s); }

// -------------------- SEARCH & FILTER --------------------
function populateCategoryFilter() {
  const select = $id('categoryFilter');
  if (!select) return;
  const categories = [...new Set(products.map(p => p.category).filter(Boolean))];
  select.innerHTML = `<option value="">All Categories</option>` + categories.map(c => `<option value="${escapeAttr(c)}">${escapeHtml(c)}</option>`).join('');
}

function searchAndFilter() {
  const q = ($id('searchInput')?.value || '').trim().toLowerCase();
  const cat = ($id('categoryFilter')?.value || '').trim();

  let filtered = products.slice();

  if (q) {
    filtered = filtered.filter(p =>
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.description && p.description.toLowerCase().includes(q))
    );
  }

  if (cat) {
    filtered = filtered.filter(p => p.category === cat);
  }

  renderProductsPage(filtered);
}

// -------------------- CART --------------------
function saveCart() {
  localStorage.setItem(LS_CART, JSON.stringify(cart));
}

function addToCart(productId) {
  const product = products.find(p => p._id === productId);
  if (!product) {
    alert('Product not found');
    return;
  }
  if (product.stock === 0) {
    alert('Product is out of stock');
    return;
  }

  const item = cart.find(ci => ci.productId === productId);
  if (item) {
    if (item.quantity < product.stock) {
      item.quantity += 1;
    } else {
      alert('Cannot add more — stock limit reached');
      return;
    }
  } else {
    cart.push({ productId, quantity: 1 });
  }

  saveCart();
  updateCartUI();
  // brief non-blocking feedback
  flashMessage(`${product.name} added to cart`);
}

function updateCartQuantity(productId, change) {
  const product = products.find(p => p._id === productId);
  const item = cart.find(ci => ci.productId === productId);
  if (!item) return;

  item.quantity += change;
  if (item.quantity <= 0) {
    removeFromCart(productId);
    return;
  }

  if (product && item.quantity > product.stock) {
    item.quantity = product.stock;
    alert('Maximum stock reached');
  }

  saveCart();
  updateCartUI();
}

function removeFromCart(productId) {
  cart = cart.filter(ci => ci.productId !== productId);
  saveCart();
  updateCartUI();
}

function updateCartUI() {
  const cartBadge = $id('cartBadge');
  const cartItemsEl = $id('cartItems');
  const cartTotalEl = $id('cartTotal');

  const detailed = cart.map(ci => {
    const p = products.find(pp => pp._id === ci.productId);
    return {
      ...ci,
      name: p?.name || 'Unknown',
      price: p?.price || 0,
      image: p?.image || placeholderDataURL
    };
  });

  const totalItems = detailed.reduce((s, it) => s + it.quantity, 0);
  const totalPrice = detailed.reduce((s, it) => s + (it.quantity * it.price), 0);

  cartBadge.textContent = totalItems;
  cartTotalEl.textContent = `$${totalPrice.toFixed(2)}`;

  if (!detailed.length) {
    cartItemsEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">🛒</div><p>Your cart is empty</p></div>`;
    return;
  }

  cartItemsEl.innerHTML = detailed.map(it => `
    <div class="cart-item">
      <img src="${escapeAttr(it.image)}" alt="${escapeAttr(it.name)}" class="cart-item-image" onerror="this.onerror=null;this.src='${placeholderDataURL}'" />
      <div class="cart-item-info">
        <div class="cart-item-name">${escapeHtml(it.name)}</div>
        <div class="cart-item-price">$${Number(it.price).toFixed(2)}</div>
        <div class="cart-item-quantity">
          <button class="quantity-btn" onclick="updateCartQuantity('${it.productId}', -1)">-</button>
          <span>${it.quantity}</span>
          <button class="quantity-btn" onclick="updateCartQuantity('${it.productId}', 1)">+</button>
          <button class="remove-btn" onclick="removeFromCart('${it.productId}')">Remove</button>
        </div>
      </div>
    </div>`).join('');
}

function toggleCart() {
  const sidebar = $id('cartSidebar');
  if (!sidebar) return;
  sidebar.classList.toggle('active');
}

// Checkout: requires login (demo)
// -------------------- CHECKOUT --------------------
function checkout() {
  if (!cart.length) {
    alert('Your cart is empty');
    return;
  }
  if (!currentUser) {
    alert('Please login to checkout');
    showAuthModal();
    return;
  }

  const modal = $id('checkoutModal');
  const checkoutItems = $id('checkoutItems');
  const checkoutTotal = $id('checkoutTotal');

  const detailed = cart.map(ci => {
    const p = products.find(pp => pp._id === ci.productId) || {};
    return { ...ci, name: p.name || 'Unknown', price: p.price || 0 };
  });

  checkoutItems.innerHTML = detailed.map(d => `
    <div class="checkout-item">
      <span>${escapeHtml(d.name)} × ${d.quantity}</span>
      <span>$${(d.price * d.quantity).toFixed(2)}</span>
    </div>`).join('');

  checkoutTotal.textContent = `$${detailed.reduce((s, it) => s + it.price * it.quantity, 0).toFixed(2)}`;
  modal.classList.add('active');
}

function closeCheckoutModal() {
  $id('checkoutModal').classList.remove('active');
}

async function handleCheckout(e) {
  e.preventDefault();
  const form = new FormData(e.target);
  const shippingAddress = form.get('shippingAddress')?.trim();

  if (!shippingAddress) {
    alert('Please provide a shipping address.');
    return;
  }

  // Build order payload
  const orderPayload = {
    _id: 'order-' + Date.now(),
    userEmail: currentUser.email,
    createdAt: new Date().toISOString(),
    status: 'completed',
    items: cart.map(ci => {
      const p = products.find(pp => pp._id === ci.productId) || {};
      return {
        productId: ci.productId,
        name: p.name || 'Unknown',
        price: p.price || 0,
        quantity: ci.quantity
      };
    }),
    totalAmount: cart.reduce((s, ci) => {
      const p = products.find(pp => pp._id === ci.productId) || {};
      return s + (ci.quantity * (p.price || 0));
    }, 0),
    shippingAddress
  };
   const res = await fetch('http://localhost:3000/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}` // optional if using auth
      },
      body: JSON.stringify(orderPayload)
    });

  // Save order to localStorage
  const LS_ORDERS = 'sh_orders_v1';
  let orders = [];
  try {
    orders = JSON.parse(localStorage.getItem(LS_ORDERS)) || [];
  } catch {
    orders = [];
  }

  orders.push(orderPayload);
  localStorage.setItem(LS_ORDERS, JSON.stringify(orders));

  alert('✅ Order placed successfully!');
  cart = [];
  saveCart();
  updateCartUI();
  closeCheckoutModal();
  toggleCart();
  showPage('orders');
  renderOrders();
}

// -------------------- ORDERS --------------------
function renderOrders() {
  const ordersList = $id('ordersList');
  const LS_ORDERS = 'sh_orders_v1';

  if (!currentUser) {
    ordersList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🔒</div>
        <p>Please login to view your orders.</p>
      </div>`;
    return;
  }

  let orders = [];
  try {
    orders = JSON.parse(localStorage.getItem(LS_ORDERS)) || [];
  } catch {
    orders = [];
  }

  // Filter orders belonging to the current user
  const userOrders = orders.filter(o => o.userEmail === currentUser.email);

  if (userOrders.length === 0) {
    ordersList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📦</div>
        <p>No orders yet.</p>
      </div>`;
    return;
  }

  ordersList.innerHTML = userOrders
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(orderCardHTML)
    .join('');
}

function orderCardHTML(order) {
  return `
    <div class="order-card">
      <div class="order-header">
        <div>
          <strong>Order ID:</strong> ${order._id}<br>
          <small>${new Date(order.createdAt).toLocaleString()}</small>
        </div>
        <span class="order-status ${order.status}">${escapeHtml(order.status)}</span>
      </div>
      ${order.items.map(item => `
        <div class="order-item">
          <span>${escapeHtml(item.name)} × ${item.quantity}</span>
          <span>$${(item.price * item.quantity).toFixed(2)}</span>
        </div>`).join('')}
      <div class="order-total">
        <strong>Total:</strong> $${order.totalAmount.toFixed(2)}
      </div>
      <div class="order-address">
        <strong>Shipping Address:</strong><br>
        ${escapeHtml(order.shippingAddress)}
      </div>
    </div>`;
}

// -------------------- PROFILE --------------------
async function loadProfile() {
  if (!currentUser) {
    $id('profileContent').innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🔒</div>
        <p>Please login to view your profile</p>
      </div>`;
    return;
  }

  $id('profileContent').innerHTML = `
    <div class="profile-card">
      <div class="profile-info">
        <div class="profile-label">Name</div>
        <div class="profile-value">${escapeHtml(currentUser.name)}</div>
      </div>
      <div class="profile-info">
        <div class="profile-label">Email</div>
        <div class="profile-value">${escapeHtml(currentUser.email)}</div>
      </div>
      <div class="profile-info">
        <div class="profile-label">Member Since</div>
        <div class="profile-value">${new Date(currentUser.createdAt).toLocaleDateString()}</div>
      </div>
    </div>`;
}

// -------------------- NAVIGATION --------------------
function showPage(pageName) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = $id(`${pageName}Page`);
  if (page) page.classList.add('active');

  if (pageName === 'orders') renderOrders();
  if (pageName === 'profile') loadProfile();
}
async function placeOrder() {
  const token = localStorage.getItem('token');
  if (!token) {
    alert('Please log in to place an order.');
    return;
  }

  const cart = JSON.parse(localStorage.getItem('cart')) || [];
  if (cart.length === 0) {
    alert('Your cart is empty.');
    return;
  }

  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingAddress = prompt("Enter your shipping address:");

  const response = await fetch('http://127.0.0.1:3000/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      items: cart.map(item => ({
        productId: item._id,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      })),
      totalAmount,
      shippingAddress
    })
  });

  const data = await response.json();
  if (response.ok) {
    alert('✅ Order placed successfully!');
    console.log('Order data:', data.order);
    localStorage.removeItem('cart');
  } else {
    alert('❌ Failed to place order: ' + data.message);
    console.error('Error:', data);
  }
}
