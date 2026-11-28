// app/views.js – UI rendering with filters, sorting and detail view.
// All data is local (imported from data.js). No network requests at runtime.

// Escape HTML for safe insertion.
function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Derive a broad category from title.
function deriveCategory(title) {
  const lower = title.toLowerCase();
  if (/tv|display|oled|4k/.test(lower)) return 'TVs';
  if (/headphone|earbud|audio|speaker|airpods|buds/.test(lower)) return 'Audio';
  if (/gaming|game|laptop|computer|pc|macbook/.test(lower)) return 'Computers';
  if (/doorbell|camera|smart|home|glow|echo/.test(lower)) return 'Smart Home';
  if (/vacuum|kettle|keurig|kitchen|coffee/.test(lower)) return 'Home';
  if (/nintendo|switch|console/.test(lower)) return 'Gaming';
  return 'Other';
}

export function renderApp(deals) {
  // Ensure each deal has a stable id.
  deals.forEach((d, i) => { if (!d.id) d.id = String(i); });

  const app = document.getElementById('app');
  window.__shotReady = false;

  const categories = Array.from(new Set(deals.map(d => deriveCategory(d.title)))).sort();
  const retailers = Array.from(new Set(deals.map(d => d.retailer))).sort();

  // Build the static shell ONCE. Filters and the grid live here permanently so
  // that typing in the search box (and any filter change) only ever re-renders
  // the grid, never the whole route, and so the typed text survives navigation
  // to a detail page and back.
  app.innerHTML = `
    <section class="controls">
      <input type="text" placeholder="Search deals or stores…" id="search" autocomplete="off" />
      <select id="category" aria-label="Category"><option value="">All Categories</option>${categories.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select>
      <select id="retailer" aria-label="Store"><option value="">All Stores</option>${retailers.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}</select>
      <select id="minDiscount" aria-label="Minimum discount"><option value="">Any Discount</option>${[10, 20, 30, 40, 50].map(p => `<option value="${p}">${p}%+</option>`).join('')}</select>
      <select id="sort" aria-label="Sort">
        <option value="discount">Discount ↓</option>
        <option value="priceLow">Price ↑</option>
        <option value="priceHigh">Price ↓</option>
        <option value="newest">Newest</option>
      </select>
    </section>
    <div class="grid"></div>
    <section class="detail" hidden></section>
  `;

  const controlsSection = app.querySelector('.controls');
  const controls = {
    search: app.querySelector('#search'),
    category: app.querySelector('#category'),
    retailer: app.querySelector('#retailer'),
    minDiscount: app.querySelector('#minDiscount'),
    sort: app.querySelector('#sort')
  };
  const grid = app.querySelector('.grid');
  const detail = app.querySelector('.detail');

  // Render the list of cards based on the current filters. Only touches the grid.
  function renderList() {
    let list = deals.slice();
    const term = controls.search.value.trim().toLowerCase();
    if (term) {
      list = list.filter(d =>
        d.title.toLowerCase().includes(term) ||
        d.retailer.toLowerCase().includes(term) ||
        deriveCategory(d.title).toLowerCase().includes(term));
    }
    if (controls.category.value) {
      list = list.filter(d => deriveCategory(d.title) === controls.category.value);
    }
    if (controls.retailer.value) {
      list = list.filter(d => d.retailer === controls.retailer.value);
    }
    if (controls.minDiscount.value) {
      const min = Number(controls.minDiscount.value);
      list = list.filter(d => Number(d.discount) >= min);
    }

    const sort = controls.sort.value;
    if (sort === 'discount') list.sort((a, b) => Number(b.discount) - Number(a.discount));
    else if (sort === 'priceLow') list.sort((a, b) => Number(a.salePrice) - Number(b.salePrice));
    else if (sort === 'priceHigh') list.sort((a, b) => Number(b.salePrice) - Number(a.salePrice));
    else if (sort === 'newest') list.sort((a, b) => new Date(b.checkedAt) - new Date(a.checkedAt));

    if (list.length === 0) {
      grid.innerHTML = '<p class="no-results">No deals match the filters.</p>';
      return;
    }
    grid.innerHTML = list.map(d => {
      const when = new Date(d.checkedAt).toLocaleString('en-US', { timeZone: 'UTC', hour12: false });
      return `
      <article class="card" data-id="${esc(d.id)}">
        <h2 class="title">${esc(d.title)}</h2>
        <p class="retailer">${esc(d.retailer)}</p>
        <p class="price"><span class="sale">$${esc(d.salePrice)}</span> <span class="regular">$${esc(d.regularPrice)}</span> <span class="discount">${esc(d.discount)}% off</span></p>
        <p class="checked">Checked ${esc(when)} UTC</p>
        <a class="store-btn" href="${esc(d.productUrl)}" target="_blank" rel="noopener">Buy at ${esc(d.retailer)}</a>
        <a href="#/deal/${encodeURIComponent(d.id)}" class="detail-link">Details</a>
      </article>`;
    }).join('');
  }

  function showDetail(id) {
    const d = deals.find(item => item.id === id);
    controlsSection.hidden = true;
    grid.hidden = true;
    detail.hidden = false;
    if (!d) {
      detail.innerHTML = `<h2 class="title">Deal not found</h2><a href="#/" class="back">← Back to all deals</a>`;
      window.scrollTo(0, 0);
      return;
    }
    const when = new Date(d.checkedAt).toLocaleString('en-US', { timeZone: 'UTC', hour12: false });
    detail.innerHTML = `
      <h2 class="title">${esc(d.title)}</h2>
      <p class="retailer">Store: ${esc(d.retailer)}</p>
      <p class="price"><span class="sale">$${esc(d.salePrice)}</span> <span class="regular">$${esc(d.regularPrice)}</span> <span class="discount">${esc(d.discount)}% off</span></p>
      <p class="checked">Checked ${esc(when)} UTC</p>
      <p class="evidence">${esc(d.evidence)}</p>
      <a href="${esc(d.productUrl)}" class="store-btn" target="_blank" rel="noopener">Buy at ${esc(d.retailer)}</a>
      <a href="${esc(d.sourceUrl)}" class="source-link" target="_blank" rel="noopener">Source: CNET roundup</a>
      <a href="#/" class="back">← Back to all deals</a>`;
    window.scrollTo(0, 0);
  }

  function showList() {
    detail.hidden = true;
    detail.innerHTML = '';
    controlsSection.hidden = false;
    grid.hidden = false;
    renderList();
  }

  // Router – handles hash changes without rebuilding the shell.
  function router() {
    const match = location.hash.match(/^#\/deal\/(.+)$/);
    if (match) {
      showDetail(decodeURIComponent(match[1]));
    } else {
      showList();
    }
    window.__shotReady = true;
  }

  // Control listeners only refresh the grid; the input keeps its typed value.
  controls.search.addEventListener('input', renderList);
  controls.category.addEventListener('change', renderList);
  controls.retailer.addEventListener('change', renderList);
  controls.minDiscount.addEventListener('change', renderList);
  controls.sort.addEventListener('change', renderList);

  window.addEventListener('hashchange', router);
  router();
}