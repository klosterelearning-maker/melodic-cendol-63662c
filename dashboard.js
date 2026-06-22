/* ============================================================
   SegarDesa – dashboard.js  (Admin Panel)
   ============================================================ */

'use strict';

/* ============================================================
   State
   ============================================================ */
let dashboardData = null;
let ordersData    = [];
let farmersData   = [];

/* ============================================================
   Helpers
   ============================================================ */
const fmt = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const fmtShort = (n) => {
  const v = Number(n || 0);
  if (v >= 1_000_000) return 'Rp ' + (v / 1_000_000).toFixed(1) + 'jt';
  if (v >= 1_000)     return 'Rp ' + (v / 1_000).toFixed(0) + 'rb';
  return fmt(v);
};
const fmtDate = (s) => {
  if (!s) return '–';
  const d = new Date(s);
  return d.toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' });
};

const statusBadge = (s) => {
  const cls   = { pending:'badge-pending', approved:'badge-approved', rejected:'badge-rejected', completed:'badge-completed', cancelled:'badge-cancelled' };
  const label = { pending:'Menunggu', approved:'Disetujui', rejected:'Ditolak', completed:'Selesai', cancelled:'Dibatalkan' };
  return `<span class="badge ${cls[s] || 'badge-pending'}">${label[s] || s}</span>`;
};

const sellerTypeLabel = { petani:'🌾 Petani', pedagang:'🏪 Pedagang', kelompok:'👥 Kelompok' };
const sellerTypeColor = { petani:'#e8f5e9', pedagang:'#e3f2fd', kelompok:'#fff8e1' };
const sellerTypeTextColor = { petani:'#2d6a4f', pedagang:'#1565c0', kelompok:'#b07c00' };

/* ============================================================
   TAB NAVIGATION
   ============================================================ */
document.querySelectorAll('.sidebar-link').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const tab = link.dataset.tab;
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    link.classList.add('active');
    document.getElementById('tab-' + tab).classList.add('active');
    document.getElementById('sidebar').classList.remove('open');
  });
});

document.getElementById('sidebarToggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

document.getElementById('currentDate').textContent =
  new Date().toLocaleDateString('id-ID', { weekday:'long', day:'2-digit', month:'long', year:'numeric' });

/* ============================================================
   FETCH ALL DATA
   ============================================================ */
async function fetchAll() {
  try {
    const [dash, orders, farmers] = await Promise.all([
      fetch('/api/dashboard').then(r => r.json()),
      fetch('/api/orders').then(r => r.json()),
      fetch('/api/farmers').then(r => r.json()),
    ]);

    dashboardData = dash;
    ordersData    = Array.isArray(orders)  ? orders  : [];
    farmersData   = Array.isArray(farmers) ? farmers : [];

    renderSummaryCards(dash.summary);
    renderOrdersChart(dash.dailyOrders || []);
    renderStatusChart(dash.statusBreakdown || []);
    renderTopProductsTable(dash.topProducts || []);
    renderFarmerStats(dash.farmerStatusBreakdown || [], dash.farmerTypeBreakdown || []);

    renderFinance(dash);
    renderRevenueVsCostChart(dash.dailyOrders || []);
    renderPLTable(dash.topProducts || []);

    renderOrdersTable(ordersData);
    renderProfileCards(farmersData);
    renderProductsReport(dash.topProducts || []);
    renderProductRevenueChart(dash.topProducts || []);

  } catch (err) {
    console.error('Gagal memuat data:', err);
  }
}

document.getElementById('refreshBtn').addEventListener('click', fetchAll);

/* ============================================================
   SUMMARY CARDS (OVERVIEW)
   ============================================================ */
function renderSummaryCards(s) {
  if (!s) return;
  document.getElementById('statFarmers').textContent = s.totalFarmers || 0;
  document.getElementById('statOrders').textContent  = s.totalOrders  || 0;
  document.getElementById('statRevenue').textContent = fmt(s.totalRevenue);
  document.getElementById('statMonthly').textContent = s.monthlyOrders || 0;

  const profit = Number(s.totalProfit || 0);
  const el = document.getElementById('statProfit');
  el.textContent = fmt(Math.abs(profit));
  el.style.color = profit >= 0 ? '#2d6a4f' : '#c62828';
  document.getElementById('profitCard').querySelector('.card-icon').textContent = profit >= 0 ? '📈' : '📉';
  document.getElementById('profitCard').querySelector('.card-icon').style.background = profit >= 0 ? '#e8f5e9' : '#ffebee';

  const mp = Number(s.monthlyProfit || 0);
  const mpEl = document.getElementById('statMonthlyProfit');
  mpEl.textContent = fmt(Math.abs(mp));
  mpEl.style.color = mp >= 0 ? '#2d6a4f' : '#c62828';
  document.getElementById('monthlyProfitCard').querySelector('.card-icon').textContent = mp >= 0 ? '💵' : '📉';
}

/* ============================================================
   FARMER STATS (OVERVIEW)
   ============================================================ */
function renderFarmerStats(statusBD, typeBD) {
  const byStatus = {};
  statusBD.forEach(r => { byStatus[r.status] = Number(r.count); });
  const byType = {};
  typeBD.forEach(r => { byType[r.sellerType] = Number(r.count); });

  document.getElementById('fsPending').textContent  = byStatus.pending  || 0;
  document.getElementById('fsApproved').textContent = byStatus.approved || 0;
  document.getElementById('fsRejected').textContent = byStatus.rejected || 0;
  document.getElementById('ftPetani').textContent   = byType.petani     || 0;
  document.getElementById('ftPedagang').textContent = byType.pedagang   || 0;
  document.getElementById('ftKelompok').textContent = byType.kelompok   || 0;
}

/* ============================================================
   CANVAS CHART HELPERS
   ============================================================ */
function drawBarChart(canvasId, labels, datasets, opts = {}) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx  = canvas.getContext('2d');
  const W    = canvas.offsetWidth || 600;
  const H    = canvas.height;
  canvas.width  = W;
  canvas.height = H;

  const PAD_L = 60, PAD_R = 20, PAD_T = 20, PAD_B = 48;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const allVals = datasets.flatMap(d => d.data);
  const maxVal  = Math.max(...allVals, 1);
  ctx.clearRect(0, 0, W, H);

  const gridCount = 4;
  ctx.strokeStyle = '#e0e0e0';
  ctx.lineWidth   = 1;
  for (let i = 0; i <= gridCount; i++) {
    const y = PAD_T + plotH - (i / gridCount) * plotH;
    ctx.beginPath(); ctx.moveTo(PAD_L, y); ctx.lineTo(W - PAD_R, y); ctx.stroke();
    ctx.fillStyle = '#9e9e9e';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    const lbl = opts.yFormat ? opts.yFormat(maxVal * i / gridCount) : Math.round(maxVal * i / gridCount);
    ctx.fillText(lbl, PAD_L - 6, y + 4);
  }

  const barGroupW = plotW / labels.length;
  const barPad    = Math.max(4, barGroupW * .12);
  const barW      = (barGroupW - barPad * 2) / datasets.length;

  datasets.forEach((ds, di) => {
    ctx.fillStyle = ds.color || '#40916c';
    ds.data.forEach((val, li) => {
      if (val === 0) return;
      const barH = (val / maxVal) * plotH;
      const x    = PAD_L + li * barGroupW + barPad + di * barW;
      const y    = PAD_T + plotH - barH;
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]);
      ctx.fillStyle = ds.color || '#40916c';
      ctx.fill();
      if (barH > 16) {
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = '9px sans-serif';
        const txt = opts.yFormat ? opts.yFormat(val) : val;
        ctx.fillText(txt, x + barW / 2, y + 11);
      }
    });
  });

  ctx.fillStyle = '#555';
  ctx.textAlign = 'center';
  ctx.font = '11px sans-serif';
  labels.forEach((lbl, i) => {
    const x = PAD_L + i * barGroupW + barGroupW / 2;
    ctx.fillText(lbl, x, H - PAD_B + 18);
  });
}

function drawDonutChart(canvasId, labels, values, colors) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx  = canvas.getContext('2d');
  const W    = canvas.offsetWidth || 300;
  const H    = canvas.height;
  canvas.width  = W;
  canvas.height = H;

  const total = values.reduce((a, b) => a + b, 0);
  if (!total) { ctx.clearRect(0, 0, W, H); return; }

  const cx = W / 2, cy = H / 2 - 14;
  const radius = Math.min(cx, cy) * .72;
  const inner  = radius * .55;
  let startA   = -Math.PI / 2;
  ctx.clearRect(0, 0, W, H);

  values.forEach((v, i) => {
    const slice = (v / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startA, startA + slice);
    ctx.closePath();
    ctx.fillStyle = colors[i] || '#ccc';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, inner, 0, 2 * Math.PI);
    ctx.fillStyle = '#fff';
    ctx.fill();
    startA += slice;
  });

  ctx.fillStyle = '#333'; ctx.textAlign = 'center';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(total, cx, cy + 4);
  ctx.font = '10px sans-serif'; ctx.fillStyle = '#888';
  ctx.fillText('Total', cx, cy + 18);

  const legY = H - 28;
  const legW = W / labels.length;
  labels.forEach((lbl, i) => {
    const lx = i * legW + legW / 2;
    ctx.fillStyle = colors[i] || '#ccc';
    ctx.fillRect(lx - 14, legY, 12, 12);
    ctx.fillStyle = '#555'; ctx.textAlign = 'center';
    ctx.font = '10px sans-serif';
    ctx.fillText(lbl, lx + 4, legY + 10);
  });
}

/* ============================================================
   ORDERS CHART (7 HARI)
   ============================================================ */
function renderOrdersChart(daily) {
  const emptyEl = document.getElementById('ordersChartEmpty');
  if (!daily || !daily.length) { emptyEl.hidden = false; return; }
  emptyEl.hidden = true;

  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  const byDate = {};
  daily.forEach(r => { byDate[r.date] = Number(r.count); });
  const labels = days.map(d => new Date(d + 'T00:00:00').toLocaleDateString('id-ID', { day:'2-digit', month:'short' }));
  const data   = days.map(d => byDate[d] || 0);
  drawBarChart('ordersChart', labels, [{ data, color: '#40916c' }]);
}

/* ============================================================
   STATUS DONUT CHART
   ============================================================ */
function renderStatusChart(statusBD) {
  const emptyEl = document.getElementById('statusChartEmpty');
  if (!statusBD || !statusBD.length) { emptyEl.hidden = false; return; }
  emptyEl.hidden = true;

  const statusColors = { pending:'#f9c74f', approved:'#40916c', completed:'#1976d2', rejected:'#e53935', cancelled:'#9e9e9e' };
  const labelMap     = { pending:'Menunggu', approved:'Disetujui', completed:'Selesai', rejected:'Ditolak', cancelled:'Batal' };

  drawDonutChart('statusChart',
    statusBD.map(r => labelMap[r.status] || r.status),
    statusBD.map(r => Number(r.count)),
    statusBD.map(r => statusColors[r.status] || '#aaa')
  );
}

/* ============================================================
   TOP PRODUCTS TABLE (OVERVIEW)
   ============================================================ */
function renderTopProductsTable(products) {
  const tbody = document.getElementById('topProductsBody');
  if (!products.length) { tbody.innerHTML = '<tr><td colspan="4" class="loading">Belum ada data produk.</td></tr>'; return; }
  tbody.innerHTML = products.map((p, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${p.productName}</td>
      <td>${p.totalOrders} pesanan</td>
      <td>${fmt(p.totalRevenue)}</td>
    </tr>
  `).join('');
}

/* ============================================================
   FINANCE TAB
   ============================================================ */
function renderFinance(dash) {
  const s = dash.summary || {};
  document.getElementById('finRevenue').textContent = fmt(s.totalRevenue);
  document.getElementById('finMonthRevenue').textContent = 'Bulan ini: ' + fmt(s.monthlyRevenue);
  document.getElementById('finCost').textContent    = fmt(s.totalCost);
  document.getElementById('finMonthCost').textContent = 'Bulan ini: ' + fmt(s.monthlyCost);

  const profit = Number(s.totalProfit || 0);
  const el = document.getElementById('finProfit');
  el.textContent = fmt(Math.abs(profit));
  el.style.color = profit >= 0 ? '#2d6a4f' : '#c62828';
  document.getElementById('finProfitLabel').textContent = profit >= 0 ? 'Keuntungan Bersih' : 'Kerugian Bersih';
  document.getElementById('finProfitIcon').textContent  = profit >= 0 ? '📈' : '📉';
  document.getElementById('finProfitCard').className    = 'finance-card ' + (profit >= 0 ? 'finance-profit' : 'finance-loss');
  document.getElementById('finMonthProfit').textContent = 'Bulan ini: ' + fmt(Math.abs(s.monthlyProfit || 0));

  const margin = Number(s.profitMargin || 0);
  document.getElementById('finMargin').textContent = margin + '%';
  document.getElementById('finMargin').style.color = margin >= 0 ? '#2d6a4f' : '#c62828';
}

/* ============================================================
   REVENUE vs COST CHART (Finance Tab)
   ============================================================ */
function renderRevenueVsCostChart(daily) {
  const emptyEl = document.getElementById('revenueVsCostEmpty');
  if (!daily || !daily.length) { emptyEl.hidden = false; return; }
  emptyEl.hidden = true;

  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  const byDate = {};
  daily.forEach(r => { byDate[r.date] = { revenue: Number(r.revenue || 0), cost: Number(r.cost || 0) }; });

  const labels  = days.map(d => new Date(d + 'T00:00:00').toLocaleDateString('id-ID', { day:'2-digit', month:'short' }));
  const revenue = days.map(d => byDate[d]?.revenue || 0);
  const cost    = days.map(d => byDate[d]?.cost    || 0);
  const profit  = days.map((d, i) => Math.max(0, revenue[i] - cost[i]));

  drawBarChart('revenueVsCostChart', labels,
    [
      { data: revenue, color: '#40916c' },
      { data: cost,    color: '#f9c74f' },
      { data: profit,  color: '#74c69d' },
    ],
    { yFormat: fmtShort }
  );
}

/* ============================================================
   P&L TABLE per PRODUCT (Finance Tab)
   ============================================================ */
function renderPLTable(products) {
  const tbody = document.getElementById('plBody');
  if (!products.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="loading">Belum ada data transaksi.</td></tr>';
    return;
  }
  tbody.innerHTML = products.map((p, i) => {
    const revenue = Number(p.totalRevenue || 0);
    const cost    = Number(p.totalCost    || 0);
    const profit  = revenue - cost;
    const margin  = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;
    const cls     = profit >= 0 ? 'profit-positive' : 'profit-negative';
    return `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${p.productName}</strong></td>
        <td>${p.totalOrders} pesanan</td>
        <td>${fmt(revenue)}</td>
        <td>${cost > 0 ? fmt(cost) : '<span style="color:#bbb">–</span>'}</td>
        <td class="${cls}">${profit >= 0 ? '' : '−'}${fmt(Math.abs(profit))}</td>
        <td>
          <div class="margin-bar-wrap">
            <div class="margin-bar" style="width:${Math.max(0, Math.min(100, margin))}%;background:${margin >= 0 ? '#40916c' : '#e53935'}"></div>
            <span style="font-size:.78rem;color:${margin >= 0 ? '#2d6a4f' : '#c62828'}">${margin}%</span>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/* ============================================================
   ORDERS TABLE
   ============================================================ */
function renderOrdersTable(data) {
  const tbody = document.getElementById('ordersBody');
  if (!data.length) {
    tbody.innerHTML = '<tr><td colspan="10" class="loading">Belum ada pesanan.</td></tr>';
    return;
  }
  tbody.innerHTML = data.map(o => {
    const profit = Number(o.totalPrice || 0) - Number(o.totalCost || 0);
    const pCls   = profit >= 0 ? 'profit-positive' : 'profit-negative';
    return `
      <tr>
        <td>#${o.id}</td>
        <td>
          <strong>${o.customerName}</strong><br/>
          <small style="color:#888">${o.phone}</small>
        </td>
        <td>${o.productName}</td>
        <td>${o.quantity} ${o.unit}</td>
        <td>${fmt(o.totalPrice)}</td>
        <td>${o.totalCost > 0 ? fmt(o.totalCost) : '<span style="color:#bbb">–</span>'}</td>
        <td class="${pCls}">${profit >= 0 ? '' : '−'}${fmt(Math.abs(profit))}</td>
        <td>${statusBadge(o.status)}</td>
        <td>${fmtDate(o.createdAt)}</td>
        <td>
          ${o.status === 'pending' ? `
            <button class="action-btn btn-complete" onclick="updateOrderStatus(${o.id},'completed')">✓ Selesai</button>
            <button class="action-btn btn-reject"   onclick="updateOrderStatus(${o.id},'cancelled')">✕ Batal</button>
          ` : '–'}
        </td>
      </tr>
    `;
  }).join('');
}

window.updateOrderStatus = async (id, status) => {
  try {
    await fetch('/api/orders?id=' + id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await fetchAll();
  } catch { alert('Gagal memperbarui status.'); }
};

document.getElementById('orderSearch').addEventListener('input', function () {
  const q = this.value.toLowerCase();
  renderOrdersTable(ordersData.filter(o =>
    o.customerName.toLowerCase().includes(q) ||
    o.productName.toLowerCase().includes(q) ||
    o.phone.includes(q)
  ));
});

/* ============================================================
   ADD ORDER FORM
   ============================================================ */
document.getElementById('addOrderBtn').addEventListener('click', () => {
  const f = document.getElementById('addOrderForm');
  f.hidden = !f.hidden;
});
document.getElementById('cancelOrderBtn').addEventListener('click', () => {
  document.getElementById('addOrderForm').hidden = true;
});

document.getElementById('saveOrderBtn').addEventListener('click', async () => {
  const msg     = document.getElementById('orderFormMsg');
  const payload = {
    customerName: document.getElementById('ord_customerName').value.trim(),
    phone:        document.getElementById('ord_phone').value.trim(),
    productName:  document.getElementById('ord_product').value,
    quantity:     document.getElementById('ord_qty').value,
    unit:         document.getElementById('ord_unit').value,
    pricePerUnit: document.getElementById('ord_price').value,
    costPerUnit:  document.getElementById('ord_cost').value || '0',
    address:      document.getElementById('ord_address').value.trim(),
    notes:        document.getElementById('ord_notes').value.trim(),
  };

  if (!payload.customerName || !payload.phone || !payload.pricePerUnit) {
    msg.style.color = '#c62828';
    msg.textContent = '⚠️ Nama, HP, dan harga wajib diisi.';
    return;
  }

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      msg.style.color = '#2d6a4f';
      msg.textContent = '✅ Pesanan berhasil disimpan!';
      document.getElementById('addOrderForm').hidden = true;
      await fetchAll();
    } else {
      const e = await res.json();
      msg.style.color = '#c62828';
      msg.textContent = '❌ ' + (e.error || 'Gagal menyimpan pesanan.');
    }
  } catch {
    msg.style.color = '#c62828';
    msg.textContent = '❌ Koneksi gagal.';
  }
});

/* ============================================================
   PROFILE CARDS (Petani & Pedagang)
   ============================================================ */
const avatarEmoji = { petani:'🌾', pedagang:'🏪', kelompok:'👥' };

function renderProfileCards(data) {
  const grid    = document.getElementById('profileGrid');
  const emptyEl = document.getElementById('profileEmpty');

  if (!data.length) {
    grid.innerHTML = '';
    emptyEl.hidden = false;
    return;
  }
  emptyEl.hidden = true;

  grid.innerHTML = data.map(f => {
    const avatar  = avatarEmoji[f.sellerType] || '👤';
    const typeBg  = sellerTypeColor[f.sellerType]     || '#f5f5f5';
    const typeTxt = sellerTypeTextColor[f.sellerType] || '#555';
    const actionBtns = f.status === 'pending' ? `
      <button class="action-btn btn-approve" onclick="updateFarmerStatus(${f.id},'approved')">✓ Setujui</button>
      <button class="action-btn btn-reject"  onclick="updateFarmerStatus(${f.id},'rejected')">✕ Tolak</button>
    ` : '';
    return `
      <div class="profile-card">
        <div class="profile-card-header">
          <div class="profile-avatar" style="background:${typeBg};color:${typeTxt}">${avatar}</div>
          <div class="profile-header-info">
            <div class="profile-name">${f.name}</div>
            <div class="profile-type-badge" style="background:${typeBg};color:${typeTxt}">
              ${sellerTypeLabel[f.sellerType] || f.sellerType}
            </div>
          </div>
          <div class="profile-status-wrap">${statusBadge(f.status)}</div>
        </div>
        <div class="profile-card-body">
          <div class="profile-info-row">
            <span class="pi-icon">📞</span>
            <span>${f.phone}</span>
          </div>
          ${f.email ? `<div class="profile-info-row"><span class="pi-icon">✉️</span><span>${f.email}</span></div>` : ''}
          <div class="profile-info-row">
            <span class="pi-icon">📍</span>
            <span>${f.village}${f.district ? ', ' + f.district : ''}</span>
          </div>
          <div class="profile-info-row">
            <span class="pi-icon">🥬</span>
            <span class="profile-products">${f.products}</span>
          </div>
          ${f.area ? `<div class="profile-info-row"><span class="pi-icon">🏞️</span><span>Luas: ${f.area}</span></div>` : ''}
          ${f.experience ? `<div class="profile-info-row"><span class="pi-icon">⏱️</span><span>Pengalaman: ${f.experience}</span></div>` : ''}
        </div>
        <div class="profile-card-footer">
          <span class="profile-date">📅 Daftar: ${fmtDate(f.createdAt)}</span>
          <div class="profile-actions">${actionBtns}</div>
        </div>
      </div>
    `;
  }).join('');
}

window.updateFarmerStatus = async (id, status) => {
  try {
    await fetch('/api/farmers?id=' + id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await fetchAll();
  } catch { alert('Gagal memperbarui status.'); }
};

/* Filters for profiles */
document.getElementById('farmerSearch').addEventListener('input', applyProfileFilters);
document.getElementById('farmerStatusFilter').addEventListener('change', applyProfileFilters);
document.getElementById('farmerTypeFilter').addEventListener('change', applyProfileFilters);

function applyProfileFilters() {
  const q      = document.getElementById('farmerSearch').value.toLowerCase();
  const status = document.getElementById('farmerStatusFilter').value;
  const type   = document.getElementById('farmerTypeFilter').value;
  let filtered = farmersData;
  if (q)      filtered = filtered.filter(f => f.name.toLowerCase().includes(q) || f.products.toLowerCase().includes(q) || f.village.toLowerCase().includes(q));
  if (status) filtered = filtered.filter(f => f.status === status);
  if (type)   filtered = filtered.filter(f => f.sellerType === type);
  renderProfileCards(filtered);
}

/* ============================================================
   PRODUCTS REPORT TABLE
   ============================================================ */
function renderProductsReport(products) {
  const tbody = document.getElementById('productsReportBody');
  const totalOrders = products.reduce((a, p) => a + Number(p.totalOrders), 0);
  if (!products.length) { tbody.innerHTML = '<tr><td colspan="5" class="loading">Belum ada data.</td></tr>'; return; }
  tbody.innerHTML = products.map((p, i) => {
    const pct = totalOrders > 0 ? ((Number(p.totalOrders) / totalOrders) * 100).toFixed(1) : 0;
    return `
      <tr>
        <td>#${i + 1}</td>
        <td>${p.productName}</td>
        <td>${p.totalOrders} pesanan</td>
        <td>${fmt(p.totalRevenue)}</td>
        <td>
          <div style="display:flex;align-items:center;gap:.5rem">
            <div style="flex:1;height:6px;background:#e0e0e0;border-radius:3px">
              <div style="width:${pct}%;height:6px;background:#40916c;border-radius:3px"></div>
            </div>
            <span style="font-size:.78rem;color:#666;min-width:32px">${pct}%</span>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/* ============================================================
   PRODUCT REVENUE CHART
   ============================================================ */
function renderProductRevenueChart(products) {
  if (!products.length) return;
  drawBarChart('productRevenueChart',
    products.map(p => p.productName),
    [{ data: products.map(p => Number(p.totalRevenue || 0)), color: '#40916c' }],
    { yFormat: fmtShort }
  );
}

/* ============================================================
   INIT
   ============================================================ */
fetchAll();

window.addEventListener('resize', () => {
  if (!dashboardData) return;
  renderOrdersChart(dashboardData.dailyOrders || []);
  renderStatusChart(dashboardData.statusBreakdown || []);
  renderRevenueVsCostChart(dashboardData.dailyOrders || []);
  renderProductRevenueChart(dashboardData.topProducts || []);
});
