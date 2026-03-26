// public/js/app.js - Spy Products Tool Frontend
const App = (() => {
  // ==================== STATE ====================
  let state = {
    products: [],
    currentFilter: 'all',
    currentSearch: '',
    currentPlatform: '',
    currentSort: 'created_at',
    currentPage: 'dashboard',
    editingId: null,
  };

  // ==================== INIT ====================
  function init() {
    setupNavigation();
    setupSearch();
    setupFilters();
    navigate('dashboard');
    loadSidebarCount();
    document.getElementById('open-add-modal')?.addEventListener('click', openAddModal);
    document.getElementById('topbar-add-btn')?.addEventListener('click', openAddModal);
    document.getElementById('export-btn')?.addEventListener('click', exportData);
    document.getElementById('analyze-all-btn')?.addEventListener('click', analyzeAll);
    document.getElementById('menu-toggle')?.addEventListener('click', toggleSidebar);
    document.querySelectorAll('.modal-overlay').forEach(m => {
      m.addEventListener('click', e => { if (e.target === m) closeModal(m.id); });
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') document.querySelectorAll('.modal-overlay.active').forEach(m => closeModal(m.id));
    });
  }

  function setupNavigation() {
    document.querySelectorAll('.nav-item[data-page]').forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.dataset.page));
    });
  }

  function navigate(page) {
    state.currentPage = page;
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const pageEl = document.getElementById(`page-${page}`);
    if (pageEl) pageEl.classList.add('active');
    document.querySelector(`.nav-item[data-page="${page}"]`)?.classList.add('active');
    const titles = { dashboard: 'Dashboard', products: 'Productos', favorites: 'Favoritos', analytics: 'Estadísticas', winners: 'Ganadores' };
    document.getElementById('page-title').textContent = titles[page] || page;
    loadPage(page);
  }

  function loadPage(page) {
    if (page === 'dashboard') loadDashboard();
    else if (page === 'products') loadProducts();
    else if (page === 'favorites') loadFavorites();
    else if (page === 'analytics') loadAnalytics();
    else if (page === 'winners') loadWinners();
  }

  function setupSearch() {
    const input = document.getElementById('search-input');
    let timer;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        state.currentSearch = input.value.trim();
        if (['products', 'favorites', 'winners'].includes(state.currentPage)) loadPage(state.currentPage);
      }, 350);
    });
  }

  function setupFilters() {
    document.getElementById('filter-bar')?.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.currentFilter = btn.dataset.filter;
        loadProducts();
      });
    });
    document.getElementById('platform-filter')?.addEventListener('change', e => {
      state.currentPlatform = e.target.value;
      loadProducts();
    });
    document.getElementById('sort-select')?.addEventListener('change', e => {
      state.currentSort = e.target.value;
      loadProducts();
    });
  }

  // ==================== API ====================
  async function api(method, path, body, isFormData = false) {
    const opts = { method, headers: {} };
    if (body) {
      if (isFormData) { opts.body = body; }
      else { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    }
    const res = await fetch(`/api${path}`, opts);
    return res.json();
  }

  // ==================== DASHBOARD ====================
  async function loadDashboard() {
    const data = await api('GET', '/analytics/dashboard');
    if (!data.success) return;
    const d = data.data;

    // Stats
    const statsEl = document.getElementById('stats-grid');
    statsEl.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total Productos</div>
        <div class="stat-value">${d.totals.total || 0}</div>
        <div class="stat-sub">registrados en total</div>
      </div>
      <div class="stat-card green">
        <div class="stat-label">Ganadores</div>
        <div class="stat-value" style="color:var(--winner)">${d.totals.winners || 0}</div>
        <div class="stat-sub">${d.insights.winner_rate} tasa de éxito</div>
      </div>
      <div class="stat-card yellow">
        <div class="stat-label">Probando</div>
        <div class="stat-value" style="color:var(--testing)">${d.totals.testing || 0}</div>
        <div class="stat-sub">en evaluación</div>
      </div>
      <div class="stat-card red">
        <div class="stat-label">Malos</div>
        <div class="stat-value" style="color:var(--loser)">${d.totals.losers || 0}</div>
        <div class="stat-sub">descartados</div>
      </div>
      <div class="stat-card blue">
        <div class="stat-label">Score IA Promedio</div>
        <div class="stat-value" style="color:var(--accent-blue)">${Math.round(d.totals.avg_score || 0)}</div>
        <div class="stat-sub">de 100 puntos</div>
      </div>
    `;

    // Insight
    const insightEl = document.getElementById('insight-card');
    const insightText = document.getElementById('insight-text');
    if (d.insights.recommendation) {
      insightEl.style.display = 'block';
      insightText.textContent = d.insights.recommendation;
    }

    // Recent products
    const recentEl = document.getElementById('dashboard-recent');
    if (d.recent_products?.length) {
      recentEl.innerHTML = d.recent_products.map(p => renderProductCard(p)).join('');
    } else {
      recentEl.innerHTML = renderEmptyState('Sin productos aún', 'Agrega tu primer producto para comenzar.', true);
    }

    loadSidebarCount(d.totals.total);
  }

  // ==================== PRODUCTS ====================
  async function loadProducts() {
    const params = new URLSearchParams();
    if (state.currentFilter !== 'all') params.set('status', state.currentFilter);
    if (state.currentSearch) params.set('search', state.currentSearch);
    if (state.currentPlatform) params.set('platform', state.currentPlatform);
    params.set('sort', state.currentSort);
    params.set('order', 'DESC');

    const data = await api('GET', `/products?${params}`);
    const grid = document.getElementById('products-grid');
    if (!data.success) return toast('Error cargando productos', 'error');
    state.products = data.data;
    grid.innerHTML = data.data.length
      ? data.data.map(p => renderProductCard(p)).join('')
      : renderEmptyState('No hay productos', 'Cambia los filtros o agrega un nuevo producto.', true);
    loadSidebarCount(data.total);
  }

  async function loadFavorites() {
    const data = await api('GET', '/products?favorites=1');
    const grid = document.getElementById('favorites-grid');
    if (!data.success) return;
    grid.innerHTML = data.data.length
      ? data.data.map(p => renderProductCard(p)).join('')
      : renderEmptyState('Sin favoritos', 'Marca productos con ⭐ para verlos aquí.');
  }

  async function loadWinners() {
    const data = await api('GET', '/products?status=Ganador&sort=ai_score&order=DESC');
    const grid = document.getElementById('winners-grid');
    if (!data.success) return;
    grid.innerHTML = data.data.length
      ? data.data.map(p => renderProductCard(p)).join('')
      : renderEmptyState('Sin ganadores aún', 'Cambia el estado de un producto a "Ganador" para verlo aquí.', true);
  }

  // ==================== ANALYTICS ====================
  async function loadAnalytics() {
    const data = await api('GET', '/analytics/dashboard');
    if (!data.success) return;
    const d = data.data;
    const container = document.getElementById('analytics-content');

    const platformColors = ['#ff6b35','#00e887','#4d9fff','#ffd700','#9b59ff','#ff3366'];
    const videoTypeLabels = { 'problema-solucion': 'Problema-Solución', 'historia': 'Historia', 'demostracion': 'Demostración', 'testimonial': 'Testimonial', 'ugc': 'UGC', 'otro': 'Otro' };

    const maxPlatform = Math.max(...(d.platform_distribution.map(x => x.count) || [1]), 1);
    const maxVideo = Math.max(...(d.video_type_distribution.map(x => x.count) || [1]), 1);
    const statusTotal = Math.max(d.totals.total, 1);

    container.innerHTML = `
      <div class="analytics-grid">
        <div class="analytics-card">
          <div class="analytics-card-title">📱 Por Plataforma</div>
          <div class="bar-chart">
            ${d.platform_distribution.map((p, i) => `
              <div class="bar-row">
                <div class="bar-label">${p.platform}</div>
                <div class="bar-track">
                  <div class="bar-fill" style="width:${(p.count/maxPlatform*100).toFixed(0)}%; background:${platformColors[i%platformColors.length]}"></div>
                </div>
                <div class="bar-value">${p.count}</div>
              </div>`).join('') || '<p style="color:var(--text-muted);font-size:13px;">Sin datos</p>'}
          </div>
        </div>

        <div class="analytics-card">
          <div class="analytics-card-title">🎬 Tipo de Video</div>
          <div class="bar-chart">
            ${d.video_type_distribution.map((v, i) => `
              <div class="bar-row">
                <div class="bar-label">${videoTypeLabels[v.video_type] || v.video_type}</div>
                <div class="bar-track">
                  <div class="bar-fill" style="width:${(v.count/maxVideo*100).toFixed(0)}%; background:${platformColors[i%platformColors.length]}"></div>
                </div>
                <div class="bar-value">${v.count}</div>
              </div>`).join('') || '<p style="color:var(--text-muted);font-size:13px;">Sin datos</p>'}
          </div>
        </div>

        <div class="analytics-card">
          <div class="analytics-card-title">📊 Distribución por Estado</div>
          <div class="bar-chart">
            <div class="bar-row">
              <div class="bar-label">Ganadores</div>
              <div class="bar-track"><div class="bar-fill" style="width:${(d.totals.winners/statusTotal*100).toFixed(0)}%; background:var(--winner)"></div></div>
              <div class="bar-value">${d.totals.winners}</div>
            </div>
            <div class="bar-row">
              <div class="bar-label">Probando</div>
              <div class="bar-track"><div class="bar-fill" style="width:${(d.totals.testing/statusTotal*100).toFixed(0)}%; background:var(--testing)"></div></div>
              <div class="bar-value">${d.totals.testing}</div>
            </div>
            <div class="bar-row">
              <div class="bar-label">Malos</div>
              <div class="bar-track"><div class="bar-fill" style="width:${(d.totals.losers/statusTotal*100).toFixed(0)}%; background:var(--loser)"></div></div>
              <div class="bar-value">${d.totals.losers}</div>
            </div>
          </div>
        </div>

        <div class="analytics-card">
          <div class="analytics-card-title">🏆 Top Productos por Score IA</div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${d.top_winners.length ? d.top_winners.map((p, i) => `
              <div style="display:flex;align-items:center;gap:12px;padding:10px;background:var(--bg-input);border-radius:8px;cursor:pointer;" onclick="App.openDetail(${p.id})">
                <div style="font-family:var(--font-display);font-size:18px;font-weight:800;color:var(--accent-orange);width:24px;">#${i+1}</div>
                <div style="flex:1;">
                  <div style="font-size:13px;font-weight:600;">${esc(p.name)}</div>
                  <div style="font-size:11px;color:var(--text-muted);">${p.platform} · ${p.status}</div>
                </div>
                ${p.ai_score ? `<div class="${scoreClass(p.ai_score)} ai-score-badge" style="position:static;">${p.ai_score}</div>` : ''}
              </div>`).join('')
            : '<p style="color:var(--text-muted);font-size:13px;">Analiza tus productos con IA para ver el ranking</p>'}
          </div>
        </div>
      </div>

      <div class="analytics-card" style="margin-top:20px;">
        <div class="analytics-card-title">💡 Insights y Recomendaciones</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin-top:8px;">
          <div style="background:var(--bg-input);border-radius:8px;padding:16px;">
            <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px;">Top Plataforma</div>
            <div style="font-family:var(--font-display);font-size:18px;font-weight:800;">${d.insights.top_platform}</div>
          </div>
          <div style="background:var(--bg-input);border-radius:8px;padding:16px;">
            <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px;">Formato Top</div>
            <div style="font-family:var(--font-display);font-size:18px;font-weight:800;">${d.insights.top_video_type}</div>
          </div>
          <div style="background:var(--bg-input);border-radius:8px;padding:16px;">
            <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px;">Tasa de Ganadores</div>
            <div style="font-family:var(--font-display);font-size:18px;font-weight:800;color:var(--winner)">${d.insights.winner_rate}</div>
          </div>
          <div style="background:var(--bg-input);border-radius:8px;padding:16px;">
            <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px;">Score IA Máximo</div>
            <div style="font-family:var(--font-display);font-size:18px;font-weight:800;color:var(--accent-purple)">${d.totals.max_score || 0}/100</div>
          </div>
        </div>
        <p style="font-size:13.5px;color:var(--text-secondary);margin-top:16px;line-height:1.6;background:rgba(255,107,53,0.05);border-radius:8px;padding:12px;border-left:3px solid var(--accent-orange);">
          ${d.insights.recommendation}
        </p>
      </div>
    `;
  }

  // ==================== RENDER PRODUCT CARD ====================
  function renderProductCard(p) {
    const img = p.image_url
      ? `<img src="${esc(p.image_url)}" onerror="this.parentElement.innerHTML='<div class=\\'product-card-placeholder\\'>🛍️</div>'" loading="lazy" alt="${esc(p.name)}" />`
      : `<div class="product-card-placeholder">🛍️</div>`;

    const scoreHtml = p.ai_score !== null
      ? `<div class="ai-score-badge"><span style="font-size:10px;">🤖</span><span style="color:${scoreColor(p.ai_score)}">${p.ai_score}</span></div>`
      : '';

    return `
      <div class="product-card" onclick="App.openDetail(${p.id})">
        <div class="product-card-image" style="position:relative;">
          ${img}
          <span class="product-status-badge status-${esc(p.status)}">${p.status}</span>
          <button class="product-favorite-btn ${p.is_favorite ? 'active' : ''}"
            onclick="event.stopPropagation(); App.toggleFavorite(${p.id}, this)"
            title="${p.is_favorite ? 'Quitar favorito' : 'Añadir favorito'}">
            ${p.is_favorite ? '⭐' : '☆'}
          </button>
          ${scoreHtml}
        </div>
        <div class="product-card-body">
          <div class="product-platform">
            <span class="platform-tag">${esc(p.platform)}</span>
            <span style="font-size:11px;color:var(--text-muted);">${formatVideoType(p.video_type)}</span>
          </div>
          <div class="product-name">${esc(p.name)}</div>
          <div class="product-price">$${parseFloat(p.price || 0).toFixed(2)}</div>
          ${p.ai_recommendation ? `<div class="product-ai-rec">🤖 ${esc(p.ai_recommendation)}</div>` : ''}
          <div class="product-card-actions">
            <button class="btn btn-secondary btn-sm" onclick="event.stopPropagation(); App.openEdit(${p.id})">✏️ Editar</button>
            ${p.ad_link ? `<a href="${esc(p.ad_link)}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm" onclick="event.stopPropagation()">🔗 Ver</a>` : ''}
            <button class="btn btn-ai btn-sm" onclick="event.stopPropagation(); App.analyzeProduct(${p.id}, this)">🤖</button>
          </div>
        </div>
      </div>`;
  }

  // ==================== DETAIL MODAL ====================
  async function openDetail(id) {
    const data = await api('GET', `/products/${id}`);
    if (!data.success) return toast('Error cargando producto', 'error');
    const p = data.data;
    const notes = p.notes || [];

    let aiHtml = '';
    if (p.ai_score !== null && p.ai_analysis) {
      let analysis;
      try { analysis = typeof p.ai_analysis === 'string' ? JSON.parse(p.ai_analysis) : p.ai_analysis; } catch (e) { analysis = null; }
      if (analysis) {
        aiHtml = `
          <div class="ai-analysis-card">
            <div class="ai-header">
              <div class="ai-title">🤖 Análisis IA</div>
              <div class="ai-score-circle ${scoreClass(p.ai_score)}">${p.ai_score}</div>
            </div>
            <p style="font-size:13px;color:var(--text-secondary);margin-bottom:16px;">
              <strong>${analysis.verdict || ''}</strong> — ${analysis.short_recommendation || p.ai_recommendation || ''}
            </p>
            <div class="ai-grid">
              <div class="ai-section">
                <div class="ai-section-title">✅ Fortalezas del Copy</div>
                <ul class="ai-list strengths">
                  ${(analysis.copy_analysis?.strengths || []).map(s => `<li>${esc(s)}</li>`).join('')}
                </ul>
              </div>
              <div class="ai-section">
                <div class="ai-section-title">⚠️ Debilidades</div>
                <ul class="ai-list weaknesses">
                  ${(analysis.copy_analysis?.weaknesses || []).map(w => `<li>${esc(w)}</li>`).join('')}
                </ul>
              </div>
              <div class="ai-section" style="grid-column:1/-1;">
                <div class="ai-section-title">💡 Recomendaciones</div>
                <ul class="ai-list recommendations">
                  ${(analysis.recommendations || []).map(r => `<li>${esc(r)}</li>`).join('')}
                </ul>
              </div>
            </div>
            ${analysis.market_analysis ? `
            <div style="display:flex;gap:12px;margin-top:12px;flex-wrap:wrap;">
              <span style="background:var(--bg-input);padding:4px 10px;border-radius:6px;font-size:12px;">🎯 Audiencia: ${esc(analysis.market_analysis.target_audience || '')}</span>
              <span style="background:var(--bg-input);padding:4px 10px;border-radius:6px;font-size:12px;">💰 Precio: ${esc(analysis.market_analysis.price_positioning || '')}</span>
              <span style="background:var(--bg-input);padding:4px 10px;border-radius:6px;font-size:12px;">🥊 Competencia: ${esc(analysis.market_analysis.competition_level || '')}</span>
            </div>` : ''}
          </div>`;
      }
    }

    document.getElementById('detail-title').textContent = p.name;
    document.getElementById('detail-body').innerHTML = `
      <div class="detail-grid">
        <div>
          <div class="detail-image">
            ${p.image_url ? `<img src="${esc(p.image_url)}" onerror="this.outerHTML='<span style=\\'font-size:64px\\'>🛍️</span>'" alt="${esc(p.name)}" />` : '🛍️'}
          </div>
        </div>
        <div class="detail-info">
          <div class="detail-row">
            <div class="detail-row-label">Estado</div>
            <div><span class="product-status-badge status-${esc(p.status)}" style="position:static">${p.status}</span></div>
          </div>
          <div class="detail-row">
            <div class="detail-row-label">Precio</div>
            <div class="detail-row-value" style="font-size:22px;font-weight:800;color:var(--accent-orange)">$${parseFloat(p.price||0).toFixed(2)}</div>
          </div>
          <div class="detail-row">
            <div class="detail-row-label">Plataforma</div>
            <div class="detail-row-value">${esc(p.platform)}</div>
          </div>
          <div class="detail-row">
            <div class="detail-row-label">Tipo de Video</div>
            <div class="detail-row-value">${formatVideoType(p.video_type)}</div>
          </div>
          <div class="detail-row">
            <div class="detail-row-label">Registrado</div>
            <div class="detail-row-value">${formatDate(p.created_at)}</div>
          </div>
          ${p.ad_link ? `<a href="${esc(p.ad_link)}" target="_blank" class="btn btn-secondary btn-sm" style="align-self:flex-start;margin-top:4px;">🔗 Ver Anuncio Original</a>` : ''}
        </div>
      </div>

      ${p.ad_copy ? `
        <div style="margin-top:20px;">
          <div class="detail-row-label" style="margin-bottom:6px;">📝 Copy del Anuncio</div>
          <div class="copy-box">${esc(p.ad_copy)}</div>
        </div>` : ''}

      ${aiHtml}

      <div class="notes-section">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <h4 style="font-family:var(--font-display);font-size:14px;font-weight:700;">📌 Notas</h4>
        </div>
        <div class="notes-list" id="notes-list">
          ${renderNotes(notes, p.id)}
        </div>
        <div class="note-input-row">
          <input type="text" class="form-control" id="new-note-input" placeholder="Escribe una observación..." onkeydown="if(event.key==='Enter') App.addNote(${p.id})" />
          <button class="btn btn-secondary btn-sm" onclick="App.addNote(${p.id})">Agregar</button>
        </div>
      </div>
    `;

    document.getElementById('detail-footer').innerHTML = `
      <button class="btn btn-ai btn-sm" id="detail-analyze-btn" onclick="App.analyzeProduct(${p.id}, this, true)">🤖 Analizar con IA</button>
      <button class="btn btn-secondary" onclick="App.openEdit(${p.id}); App.closeModal('detail-modal')">✏️ Editar</button>
      <button class="btn btn-danger btn-sm" onclick="App.deleteProduct(${p.id})">🗑️ Eliminar</button>
    `;

    openModal('detail-modal');
  }

  function renderNotes(notes, productId) {
    if (!notes.length) return `<p style="font-size:13px;color:var(--text-muted);">Sin notas aún.</p>`;
    return notes.map(n => `
      <div class="note-item" id="note-${n.id}">
        <div class="note-text">${esc(n.content)}</div>
        <div class="note-date">${formatDate(n.created_at)}</div>
        <button class="note-delete" onclick="App.deleteNote(${n.id}, ${productId})">✕</button>
      </div>`).join('');
  }

  // ==================== NOTES ====================
  async function addNote(productId) {
    const input = document.getElementById('new-note-input');
    const content = input.value.trim();
    if (!content) return;
    const data = await api('POST', '/notes', { product_id: productId, content });
    if (!data.success) return toast('Error guardando nota', 'error');
    input.value = '';
    const notesData = await api('GET', `/notes/product/${productId}`);
    document.getElementById('notes-list').innerHTML = renderNotes(notesData.data || [], productId);
    toast('Nota agregada', 'success');
  }

  async function deleteNote(noteId, productId) {
    await api('DELETE', `/notes/${noteId}`);
    document.getElementById(`note-${noteId}`)?.remove();
    toast('Nota eliminada', 'info');
  }

  // ==================== PRODUCT FORM ====================
  function openAddModal() {
    state.editingId = null;
    document.getElementById('modal-title').textContent = 'Nuevo Producto';
    document.getElementById('product-id').value = '';
    document.getElementById('f-name').value = '';
    document.getElementById('f-price').value = '';
    document.getElementById('f-platform').value = 'TikTok';
    document.getElementById('f-status').value = 'Probando';
    document.getElementById('f-video-type').value = 'demostracion';
    document.getElementById('f-ad-link').value = '';
    document.getElementById('f-ad-copy').value = '';
    document.getElementById('f-image-url').value = '';
    document.getElementById('upload-label').textContent = 'Haz clic para subir una imagen (max 5MB)';
    document.getElementById('f-image-file').value = '';
    openModal('product-modal');
  }

  async function openEdit(id) {
    const data = await api('GET', `/products/${id}`);
    if (!data.success) return toast('Error cargando producto', 'error');
    const p = data.data;
    state.editingId = id;
    document.getElementById('modal-title').textContent = 'Editar Producto';
    document.getElementById('product-id').value = id;
    document.getElementById('f-name').value = p.name || '';
    document.getElementById('f-price').value = p.price || '';
    document.getElementById('f-platform').value = p.platform || 'TikTok';
    document.getElementById('f-status').value = p.status || 'Probando';
    document.getElementById('f-video-type').value = p.video_type || 'demostracion';
    document.getElementById('f-ad-link').value = p.ad_link || '';
    document.getElementById('f-ad-copy').value = p.ad_copy || '';
    document.getElementById('f-image-url').value = p.image_url || '';
    openModal('product-modal');
  }

  async function saveProduct() {
    const name = document.getElementById('f-name').value.trim();
    const platform = document.getElementById('f-platform').value;
    if (!name || !platform) return toast('Nombre y plataforma son requeridos', 'error');

    const btn = document.getElementById('save-product-btn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Guardando...';

    const fileInput = document.getElementById('f-image-file');
    let body, isFormData = false;

    if (fileInput.files[0]) {
      body = new FormData();
      body.append('name', name);
      body.append('price', document.getElementById('f-price').value || 0);
      body.append('platform', platform);
      body.append('status', document.getElementById('f-status').value);
      body.append('video_type', document.getElementById('f-video-type').value);
      body.append('ad_link', document.getElementById('f-ad-link').value);
      body.append('ad_copy', document.getElementById('f-ad-copy').value);
      body.append('image', fileInput.files[0]);
      isFormData = true;
    } else {
      body = {
        name, platform,
        price: document.getElementById('f-price').value || 0,
        status: document.getElementById('f-status').value,
        video_type: document.getElementById('f-video-type').value,
        ad_link: document.getElementById('f-ad-link').value,
        ad_copy: document.getElementById('f-ad-copy').value,
        image_url: document.getElementById('f-image-url').value,
      };
    }

    const isEdit = !!state.editingId;
    const endpoint = isEdit ? `/products/${state.editingId}` : '/products';
    const method = isEdit ? 'PUT' : 'POST';
    const data = await api(method, endpoint, body, isFormData);

    btn.disabled = false;
    btn.innerHTML = '💾 Guardar Producto';

    if (!data.success) return toast(data.error || 'Error guardando', 'error');
    closeModal('product-modal');
    toast(isEdit ? 'Producto actualizado' : 'Producto creado', 'success');
    loadPage(state.currentPage);
  }

  function handleFileChange(input) {
    const file = input.files[0];
    if (file) document.getElementById('upload-label').textContent = `✅ ${file.name}`;
  }

  // ==================== AI ANALYSIS ====================
  async function analyzeProduct(id, btn, inDetail = false) {
    const origHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>';
    const data = await api('POST', `/ai/analyze/${id}`);
    btn.disabled = false;
    btn.innerHTML = origHtml;
    if (!data.success) return toast(data.error || 'Error en análisis IA', 'error');
    toast(`Score IA: ${data.data.score}/100 — ${data.data.short_recommendation}`, 'success');
    if (inDetail) openDetail(id);
    else loadPage(state.currentPage);
  }

  async function analyzeAll() {
    const btn = document.getElementById('analyze-all-btn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Analizando...';
    const data = await api('POST', '/ai/analyze-all');
    btn.disabled = false;
    btn.innerHTML = '🤖 Analizar todos con IA';
    if (!data.success) return toast(data.error || 'Error', 'error');
    toast(`${data.analyzed} producto(s) analizados`, 'success');
    loadPage(state.currentPage);
  }

  // ==================== ACTIONS ====================
  async function toggleFavorite(id, btn) {
    const data = await api('PATCH', `/products/${id}/favorite`);
    if (!data.success) return;
    btn.classList.toggle('active', !!data.is_favorite);
    btn.textContent = data.is_favorite ? '⭐' : '☆';
    toast(data.is_favorite ? 'Agregado a favoritos' : 'Quitado de favoritos', 'info');
  }

  async function deleteProduct(id) {
    if (!confirm('¿Eliminar este producto? Esta acción no se puede deshacer.')) return;
    const data = await api('DELETE', `/products/${id}`);
    if (!data.success) return toast('Error eliminando', 'error');
    closeModal('detail-modal');
    toast('Producto eliminado', 'info');
    loadPage(state.currentPage);
  }

  async function exportData() {
    const format = prompt('Formato de exportación: json o csv', 'csv');
    if (!format) return;
    window.open(`/api/analytics/export?format=${format}`, '_blank');
  }

  // ==================== SIDEBAR COUNT ====================
  async function loadSidebarCount(count) {
    if (count !== undefined) {
      document.getElementById('products-count').textContent = count;
      return;
    }
    const data = await api('GET', '/products');
    if (data.success) document.getElementById('products-count').textContent = data.total;
  }

  // ==================== MODAL HELPERS ====================
  function openModal(id) {
    document.getElementById(id)?.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(id) {
    document.getElementById(id)?.classList.remove('active');
    document.body.style.overflow = '';
  }

  function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
  }

  // ==================== TOAST ====================
  function toast(msg, type = 'info') {
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span>${icons[type]}</span><span>${esc(msg)}</span>`;
    document.getElementById('toast-container').appendChild(el);
    setTimeout(() => el.remove(), 4000);
  }

  // ==================== UTILS ====================
  function esc(str) {
    if (!str && str !== 0) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
  }

  function formatDate(d) {
    if (!d) return '';
    return new Date(d).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatVideoType(t) {
    const map = { 'problema-solucion': '🎯 Problema-Sol.', 'historia': '📖 Historia', 'demostracion': '🎬 Demo', 'testimonial': '💬 Testimonial', 'ugc': '👤 UGC', 'otro': '📌 Otro' };
    return map[t] || t || '';
  }

  function scoreColor(s) { return s >= 70 ? 'var(--winner)' : s >= 45 ? 'var(--testing)' : 'var(--loser)'; }
  function scoreClass(s) { return s >= 70 ? 'score-high' : s >= 45 ? 'score-mid' : 'score-low'; }

  function renderEmptyState(title, desc, showBtn = false) {
    return `<div class="empty-state" style="grid-column:1/-1;">
      <div class="empty-icon">🔍</div>
      <h3>${title}</h3>
      <p>${desc}</p>
      ${showBtn ? '<button class="btn btn-primary" onclick="App.openAddModal()">➕ Agregar Producto</button>' : ''}
    </div>`;
  }

  // ==================== PUBLIC API ====================
  return { init, navigate, openDetail, openEdit, openAddModal, saveProduct, handleFileChange, addNote, deleteNote, toggleFavorite, deleteProduct, analyzeProduct, analyzeAll, openModal, closeModal, toast };
})();

document.addEventListener('DOMContentLoaded', App.init);
