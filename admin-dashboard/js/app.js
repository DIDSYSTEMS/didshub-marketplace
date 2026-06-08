// DIDSHub Admin Dashboard JS
// Auto-detect API URL: relative path in production, localhost in development
const API = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5000/api'
  : '/api';
let authToken = localStorage.getItem('dids_admin_token');

// ===== UTILITY =====
function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = `toast ${type}`; t.style.display = 'block';
  setTimeout(() => { t.style.display = 'none'; }, 3000);
}

function fmt(n) { return '₦' + Number(n).toLocaleString('en-NG'); }
function fmtDate(d) { return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); }

function statusBadge(s) {
  const map = { placed: 'placed', payment_confirmed: 'processing', processing: 'processing', shipped: 'shipped', out_for_delivery: 'shipped', delivered: 'delivered', cancelled: 'cancelled' };
  return `<span class="badge badge-${map[s] || 'placed'}">${(s || '').replace(/_/g, ' ')}</span>`;
}

function closeModal(id) { document.getElementById(id).style.display = 'none'; }
window.closeModal = closeModal;

async function apiFetch(path, opts = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
    ...opts
  });
  return res.json();
}

// ===== AUTH =====
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('login-btn');
  btn.textContent = 'Signing in...'; btn.disabled = true;
  const email = document.getElementById('admin-email').value;
  const password = document.getElementById('admin-password').value;
  try {
    const data = await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (data.success && data.user.role === 'admin') {
      authToken = data.token;
      localStorage.setItem('dids_admin_token', authToken);
      document.getElementById('login-screen').style.display = 'none';
      document.getElementById('dashboard').style.display = 'flex';
      loadDashboard();
    } else {
      const errEl = document.getElementById('login-error');
      errEl.textContent = data.message || 'Admin access denied.'; errEl.style.display = 'block';
    }
  } catch (err) {
    document.getElementById('login-error').textContent = 'Cannot connect to server. Is it running?'; document.getElementById('login-error').style.display = 'block';
  }
  btn.textContent = 'Sign In to Dashboard'; btn.disabled = false;
});

document.getElementById('logout-btn').addEventListener('click', () => {
  localStorage.removeItem('dids_admin_token');
  authToken = null;
  document.getElementById('dashboard').style.display = 'none';
  document.getElementById('login-screen').style.display = 'flex';
});

// Auto-login if token exists
if (authToken) {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('dashboard').style.display = 'flex';
  loadDashboard();
}

// ===== TAB NAVIGATION =====
const titles = { overview: 'Dashboard Overview', products: 'Product Management', orders: 'Order Management', users: 'Customer Management', reviews: 'Review Moderation', coupons: 'Coupon Management' };
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    const tab = item.dataset.tab;
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    item.classList.add('active');
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.getElementById(`tab-${tab}`).classList.add('active');
    document.getElementById('page-title').textContent = titles[tab];
    if (tab === 'products') loadProducts();
    if (tab === 'orders') loadOrders();
    if (tab === 'users') loadUsers();
    if (tab === 'reviews') loadReviews();
    if (tab === 'coupons') loadCoupons();
    // Close sidebar on mobile
    document.getElementById('sidebar').classList.remove('open');
  });
});

document.getElementById('menu-toggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

// ===== DASHBOARD OVERVIEW =====
let brandChart, statusChart;
async function loadDashboard() {
  try {
    const data = await apiFetch('/admin/dashboard');
    if (!data.success) return;
    const d = data.data;
    document.getElementById('stat-users').textContent = d.total_users;
    document.getElementById('stat-products').textContent = d.total_products;
    document.getElementById('stat-orders').textContent = d.total_orders;
    document.getElementById('stat-revenue').textContent = fmt(d.total_revenue);

    // Render recent orders
    const tbody = document.getElementById('recent-orders-body');
    if (d.recent_orders.length === 0) { tbody.innerHTML = '<tr><td colspan="5" class="loading">No orders yet.</td></tr>'; }
    else {
      tbody.innerHTML = d.recent_orders.map(o => `
        <tr>
          <td><strong>#${o.id}</strong></td>
          <td>${o.full_name}<br/><small style="color:var(--text-muted)">${o.email}</small></td>
          <td>${fmt(o.total_price)}</td>
          <td>${statusBadge(o.status)}</td>
          <td>${fmtDate(o.created_at)}</td>
        </tr>
      `).join('');
    }

    // Low stock
    const stockList = document.getElementById('low-stock-list');
    if (!d.low_stock || d.low_stock.length === 0) { stockList.innerHTML = '<p style="color:var(--text-muted);font-size:14px;">✅ All products are well-stocked.</p>'; }
    else {
      stockList.innerHTML = d.low_stock.map(p => `
        <div class="low-stock-item">
          <span class="low-stock-name">👟 ${p.name}</span>
          <span class="low-stock-qty">${p.stock_quantity} left</span>
        </div>
      `).join('');
    }

    // Charts
    const brandCtx = document.getElementById('brandChart').getContext('2d');
    const statusCtx = document.getElementById('statusChart').getContext('2d');

    if (brandChart) brandChart.destroy();
    if (statusChart) statusChart.destroy();

    const brandData = d.salesByBrand || [];
    brandChart = new Chart(brandCtx, {
      type: 'bar',
      data: {
        labels: brandData.map(b => b.brand),
        datasets: [{ label: 'Sales', data: brandData.map(b => b.sales), backgroundColor: ['#6c63ff','#ff6584','#f97316','#22c55e','#3b82f6','#a855f7'], borderRadius: 6 }]
      },
      options: { responsive: true, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#8888aa' }, grid: { display: false } }, y: { ticks: { color: '#8888aa' }, grid: { color: 'rgba(255,255,255,0.05)' } } } }
    });

    statusChart = new Chart(statusCtx, {
      type: 'doughnut',
      data: {
        labels: ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
        datasets: [{ data: [d.pending_orders || 1, 1, 1, d.delivered_orders || 1, 0], backgroundColor: ['#3b82f6','#f97316','#a855f7','#22c55e','#ef4444'], borderWidth: 0 }]
      },
      options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: '#8888aa', padding: 16, font: { family: 'Outfit' } } } }, cutout: '65%' }
    });
  } catch (e) { console.error('Dashboard load error:', e); }
}

// ===== PRODUCTS =====
async function loadProducts() {
  document.getElementById('products-body').innerHTML = '<tr><td colspan="7" class="loading">Loading...</td></tr>';
  const data = await apiFetch('/products?limit=50');
  if (!data.success || !data.data.length) {
    document.getElementById('products-body').innerHTML = '<tr><td colspan="7" class="loading">No products found.</td></tr>'; return;
  }
  document.getElementById('products-body').innerHTML = data.data.map(p => `
    <tr>
      <td>${p.primary_image ? `<img src="${p.primary_image}" class="table-img" onerror="this.style.display='none'"/>` : `<div class="table-img-placeholder">👟</div>`}</td>
      <td><strong>${p.name}</strong></td>
      <td>${p.brand_name}</td>
      <td>${fmt(p.price)}${p.discount_price ? `<br/><small style="color:#22c55e">${fmt(p.discount_price)}</small>` : ''}</td>
      <td>${p.stock_quantity <= 5 ? `<span style="color:#ef4444;font-weight:700">${p.stock_quantity}</span>` : p.stock_quantity}</td>
      <td>⭐ ${p.rating}</td>
      <td><button class="btn-danger" onclick="deleteProduct(${p.id})">Remove</button></td>
    </tr>
  `).join('');
}

window.deleteProduct = async (id) => {
  if (!confirm('Remove this product?')) return;
  const data = await apiFetch(`/products/${id}`, { method: 'DELETE' });
  if (data.success) { showToast('Product removed.'); loadProducts(); }
  else showToast(data.message, 'error');
};

document.getElementById('add-product-btn').addEventListener('click', () => {
  document.getElementById('product-modal').style.display = 'flex';
});
document.getElementById('product-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    brand_id: document.getElementById('p-brand').value,
    category_id: document.getElementById('p-category').value,
    name: document.getElementById('p-name').value,
    description: document.getElementById('p-desc').value,
    price: parseFloat(document.getElementById('p-price').value),
    discount_price: document.getElementById('p-discount').value || null,
    stock_quantity: parseInt(document.getElementById('p-stock').value),
    available_sizes: document.getElementById('p-sizes').value,
    available_colors: document.getElementById('p-colors').value,
    images: [document.getElementById('p-image').value].filter(Boolean)
  };
  const data = await apiFetch('/products', { method: 'POST', body: JSON.stringify(body) });
  if (data.success) { showToast('✅ Product created!'); closeModal('product-modal'); loadProducts(); }
  else showToast(data.message, 'error');
});

// ===== ORDERS =====
async function loadOrders() {
  document.getElementById('orders-body').innerHTML = '<tr><td colspan="7" class="loading">Loading...</td></tr>';
  const data = await apiFetch('/admin/orders');
  if (!data.success || !data.data.length) {
    document.getElementById('orders-body').innerHTML = '<tr><td colspan="7" class="loading">No orders found.</td></tr>'; return;
  }
  document.getElementById('orders-body').innerHTML = data.data.map(o => `
    <tr>
      <td><strong>#${o.id}</strong></td>
      <td>${o.full_name}<br/><small style="color:var(--text-muted)">${o.email}</small></td>
      <td>${fmt(o.total_price)}</td>
      <td>${statusBadge(o.status)}</td>
      <td>${o.courier_name || '—'}</td>
      <td>${o.tracking_number || '—'}</td>
      <td><button class="btn-sm" onclick="openOrderUpdate(${o.id}, '${o.status}')">Update</button></td>
    </tr>
  `).join('');
}

window.openOrderUpdate = (id, status) => {
  document.getElementById('update-order-id').value = id;
  document.getElementById('update-status').value = status;
  document.getElementById('order-update-modal').style.display = 'flex';
};
document.getElementById('order-update-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('update-order-id').value;
  const body = { status: document.getElementById('update-status').value, tracking_number: document.getElementById('update-tracking').value, courier_name: document.getElementById('update-courier').value };
  const data = await apiFetch(`/admin/orders/${id}`, { method: 'PUT', body: JSON.stringify(body) });
  if (data.success) { showToast('✅ Order updated!'); closeModal('order-update-modal'); loadOrders(); }
  else showToast(data.message, 'error');
});

// ===== USERS =====
async function loadUsers() {
  document.getElementById('users-body').innerHTML = '<tr><td colspan="6" class="loading">Loading...</td></tr>';
  const data = await apiFetch('/admin/users');
  if (!data.success || !data.data.length) {
    document.getElementById('users-body').innerHTML = '<tr><td colspan="6" class="loading">No users found.</td></tr>'; return;
  }
  document.getElementById('users-body').innerHTML = data.data.map(u => `
    <tr>
      <td>${u.id}</td>
      <td><strong>${u.full_name}</strong></td>
      <td>${u.email}</td>
      <td>${u.phone || '—'}</td>
      <td><span class="badge badge-${u.role}">${u.role}</span></td>
      <td>${fmtDate(u.created_at)}</td>
    </tr>
  `).join('');
}

// ===== REVIEWS =====
async function loadReviews() {
  document.getElementById('reviews-body').innerHTML = '<tr><td colspan="6" class="loading">Loading...</td></tr>';
  const data = await apiFetch('/admin/reviews');
  if (!data.success || !data.data.length) {
    document.getElementById('reviews-body').innerHTML = '<tr><td colspan="6" class="loading">No reviews found.</td></tr>'; return;
  }
  document.getElementById('reviews-body').innerHTML = data.data.map(r => `
    <tr>
      <td>${r.product_name}</td>
      <td>${r.full_name}</td>
      <td>${'⭐'.repeat(r.rating)}</td>
      <td style="max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.comment || '—'}</td>
      <td>${fmtDate(r.created_at)}</td>
      <td><button class="btn-danger" onclick="deleteReview(${r.id})">Delete</button></td>
    </tr>
  `).join('');
}

window.deleteReview = async (id) => {
  if (!confirm('Delete this review?')) return;
  const data = await apiFetch(`/admin/reviews/${id}`, { method: 'DELETE' });
  if (data.success) { showToast('Review deleted.'); loadReviews(); }
  else showToast(data.message, 'error');
};

// ===== COUPONS =====
async function loadCoupons() {
  document.getElementById('coupons-body').innerHTML = '<tr><td colspan="6" class="loading">Loading...</td></tr>';
  const data = await apiFetch('/admin/coupons');
  if (!data.success || !data.data.length) {
    document.getElementById('coupons-body').innerHTML = '<tr><td colspan="6" class="loading">No coupons found.</td></tr>'; return;
  }
  document.getElementById('coupons-body').innerHTML = data.data.map(c => `
    <tr>
      <td><strong style="letter-spacing:1px">${c.code}</strong></td>
      <td>${c.discount_type}</td>
      <td>${c.discount_type === 'percentage' ? c.discount_value + '%' : fmt(c.discount_value)}</td>
      <td>${fmt(c.min_order_value)}</td>
      <td><span class="badge" style="background:${c.is_active ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.08)'};color:${c.is_active ? '#22c55e' : '#8888aa'}">${c.is_active ? 'Active' : 'Inactive'}</span></td>
      <td>${fmtDate(c.created_at)}</td>
    </tr>
  `).join('');
}

document.getElementById('add-coupon-btn').addEventListener('click', () => {
  document.getElementById('coupon-modal').style.display = 'flex';
});
document.getElementById('coupon-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    code: document.getElementById('c-code').value.toUpperCase(),
    discount_type: document.getElementById('c-type').value,
    discount_value: parseFloat(document.getElementById('c-value').value),
    min_order_value: parseFloat(document.getElementById('c-min').value) || 0,
    end_date: document.getElementById('c-expiry').value || null
  };
  const data = await apiFetch('/admin/coupons', { method: 'POST', body: JSON.stringify(body) });
  if (data.success) { showToast('✅ Coupon created!'); closeModal('coupon-modal'); loadCoupons(); }
  else showToast(data.message, 'error');
});
