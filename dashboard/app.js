const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const exactCurrency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const integer = new Intl.NumberFormat('en-US');
const monthName = new Intl.DateTimeFormat('en-US', { month: 'short' });

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function aggregate(data) {
  const byProduct = new Map(data.products.map((product) => [product.id, { units: 0, revenue: 0 }]));
  const byMonth = new Map();
  const byCategory = new Map();
  for (const sale of data.sales) {
    const product = data.products.find((item) => item.id === sale.productId);
    if (!product) continue;
    const revenue = sale.units * product.unitPrice;
    const summary = byProduct.get(product.id);
    summary.units += sale.units;
    summary.revenue += revenue;
    const month = sale.date.slice(0, 7);
    byMonth.set(month, (byMonth.get(month) || 0) + revenue);
    byCategory.set(product.category, (byCategory.get(product.category) || 0) + revenue);
  }
  const totalRevenue = [...byProduct.values()].reduce((sum, item) => sum + item.revenue, 0);
  const totalUnits = [...byProduct.values()].reduce((sum, item) => sum + item.units, 0);
  const stockValue = data.products.reduce((sum, product) => sum + product.stock * product.unitCost, 0);
  const reorderItems = data.products.filter((product) => product.stock <= product.reorderPoint);
  return { byProduct, byMonth, byCategory, totalRevenue, totalUnits, stockValue, reorderItems };
}

function setMetric(id, value) {
  document.getElementById(id).textContent = value;
}

function renderTrend(months) {
  const container = document.getElementById('trend-chart');
  const entries = [...months.entries()].sort(([a], [b]) => a.localeCompare(b));
  if (!entries.length) {
    container.textContent = 'No sales recorded for this period.';
    return;
  }
  const width = 760;
  const height = 220;
  const pad = { left: 48, right: 16, top: 20, bottom: 34 };
  const values = entries.map((entry) => entry[1]);
  const max = Math.max(...values) * 1.16 || 1;
  const x = (index) => pad.left + (entries.length === 1 ? (width - pad.left - pad.right) / 2 : index * (width - pad.left - pad.right) / (entries.length - 1));
  const y = (value) => height - pad.bottom - (value / max) * (height - pad.top - pad.bottom);
  const grid = Array.from({ length: 4 }, (_, index) => {
    const value = max * index / 3;
    const position = y(value);
    return '<line x1="' + pad.left + '" y1="' + position + '" x2="' + (width - pad.right) + '" y2="' + position + '" stroke="#2b3830" stroke-width="1" />' +
      '<text x="' + (pad.left - 9) + '" y="' + (position + 3) + '" text-anchor="end" fill="#718178" font-size="9">' + currency.format(value) + '</text>';
  }).join('');
  const points = entries.map((entry, index) => x(index) + ',' + y(entry[1])).join(' ');
  const areaPoints = x(0) + ',' + (height - pad.bottom) + ' ' + points + ' ' + x(entries.length - 1) + ',' + (height - pad.bottom);
  const dots = entries.map(([month, value], index) => {
    const label = escapeHtml(month);
    return '<circle cx="' + x(index) + '" cy="' + y(value) + '" r="4" fill="#b7ef92" stroke="#18211c" stroke-width="2"><title>' +
      label + ' · ' + exactCurrency.format(value) + '</title></circle>' +
      '<text x="' + x(index) + '" y="' + (height - 8) + '" text-anchor="middle" fill="#87958b" font-size="10">' +
      escapeHtml(monthName.format(new Date(month + '-01T12:00:00'))) + '</text>';
  }).join('');
  container.innerHTML = '<svg viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#84d769" stop-opacity=".22"/><stop offset="100%" stop-color="#84d769" stop-opacity="0"/></linearGradient></defs>' +
    grid + '<polygon points="' + areaPoints + '" fill="url(#area-fill)"/>' +
    '<polyline points="' + points + '" fill="none" stroke="#9be47c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    dots + '</svg>';
}

function renderCategories(categories) {
  const container = document.getElementById('category-chart');
  const entries = [...categories.entries()].sort((a, b) => b[1] - a[1]);
  if (!entries.length) {
    container.textContent = 'No category sales to show.';
    return;
  }
  const width = 500;
  const rowHeight = 42;
  const height = Math.max(150, entries.length * rowHeight + 10);
  const labelWidth = 100;
  const right = 66;
  const max = Math.max(...entries.map((entry) => entry[1])) || 1;
  const colors = ['#9ade78', '#5bd8a0', '#75b8f5', '#d3aeff', '#f2bd69'];
  const rows = entries.map(([label, value], index) => {
    const top = index * rowHeight + 7;
    const barWidth = Math.max(4, (value / max) * (width - labelWidth - right));
    return '<text x="0" y="' + (top + 15) + '" fill="#aab7ad" font-size="10">' + escapeHtml(label) + '</text>' +
      '<rect x="' + labelWidth + '" y="' + top + '" width="' + (width - labelWidth - right) + '" height="17" rx="5" fill="#25332a"/>' +
      '<rect x="' + labelWidth + '" y="' + top + '" width="' + barWidth + '" height="17" rx="5" fill="' + colors[index % colors.length] + '"/>' +
      '<text x="' + (width - 3) + '" y="' + (top + 13) + '" text-anchor="end" fill="#dce6dd" font-size="10">' + currency.format(value) + '</text>';
  }).join('');
  container.innerHTML = '<svg viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + rows + '</svg>';
}

function renderProducts(data, summary, query = '') {
  const body = document.getElementById('product-rows');
  const term = query.trim().toLocaleLowerCase('en-US');
  const products = data.products
    .filter((product) => (product.name + ' ' + product.category).toLocaleLowerCase('en-US').includes(term))
    .sort((a, b) => summary.byProduct.get(b.id).revenue - summary.byProduct.get(a.id).revenue);
  body.replaceChildren();
  for (const product of products) {
    const stats = summary.byProduct.get(product.id);
    const status = product.stock === 0
      ? ['out', 'Out of stock']
      : product.stock <= product.reorderPoint
        ? ['reorder', 'Reorder']
        : ['healthy', 'Healthy'];
    const row = document.createElement('tr');
    const values = [
      [product.name, ''],
      [product.category, ''],
      [integer.format(stats.units), 'numeric'],
      [exactCurrency.format(stats.revenue), 'numeric'],
      [integer.format(product.stock), 'numeric'],
    ];
    for (const [value, className] of values) row.append(element('td', className, value));
    const statusCell = document.createElement('td');
    statusCell.append(element('span', 'status ' + status[0], status[1]));
    row.append(statusCell);
    body.append(row);
  }
  document.getElementById('row-count').textContent = products.length + ' of ' + data.products.length + ' products';
  if (!products.length) {
    const row = document.createElement('tr');
    const cell = element('td', '', 'No matching products.');
    cell.colSpan = 6;
    row.append(cell);
    body.append(row);
  }
}

function renderReorderWatch(products) {
  const container = document.getElementById('reorder-list');
  const alerts = [...products].sort((a, b) => (a.stock - a.reorderPoint) - (b.stock - b.reorderPoint));
  document.getElementById('alert-count').textContent = integer.format(alerts.length);
  container.replaceChildren();
  if (!alerts.length) {
    container.append(element('p', 'reorder-empty', 'All products are above their reorder point.'));
    return;
  }
  for (const product of alerts) {
    const row = element('div', 'reorder-item');
    const info = document.createElement('div');
    info.append(element('span', 'reorder-name', product.name));
    info.append(element('span', 'reorder-meta', product.category + ' · reorder at ' + integer.format(product.reorderPoint)));
    const quantity = element('div', 'reorder-level', integer.format(product.stock));
    quantity.append(element('span', '', product.stock === 0 ? 'units left · out of stock' : 'units left'));
    row.append(info, quantity);
    container.append(row);
  }
}

async function start() {
  try {
    const response = await fetch('./data.json');
    if (!response.ok) throw new Error('Could not load dashboard data.');
    const data = await response.json();
    const summary = aggregate(data);
    setMetric('revenue-total', exactCurrency.format(summary.totalRevenue));
    setMetric('units-total', integer.format(summary.totalUnits));
    setMetric('reorder-total', integer.format(summary.reorderItems.length));
    setMetric('stock-value', exactCurrency.format(summary.stockValue));
    setMetric('period-total', exactCurrency.format(summary.totalRevenue));
    renderTrend(summary.byMonth);
    renderCategories(summary.byCategory);
    renderProducts(data, summary);
    renderReorderWatch(summary.reorderItems);
    document.getElementById('product-search').addEventListener('input', (event) => {
      renderProducts(data, summary, event.target.value);
    });
  } catch (error) {
    const message = document.createElement('div');
    message.className = 'error-state';
    message.append(element('strong', '', 'Dashboard data is unavailable.'));
    message.append(element('span', '', error.message + ' Run the data preparation command before opening this page.'));
    document.querySelector('.main-content').append(message);
  }
}

start();
