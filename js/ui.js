/**
 * CINEHUB — Utilitários de interface compartilhados (ícones, formatação,
 * notificações, modais, cabeçalho e rodapé).
 */
(function () {
  const cfg = window.CINEHUB_CONFIG;

  const ICONS = {
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="16" height="16" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v5M12 16h.01"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v5M12 8h.01"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
    ticket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 9a3 3 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a3 3 0 0 0 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z"/><path d="M13 5v2M13 17v2M13 11v2"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 21h18M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1"/></svg>',
    door: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 21h18M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17"/><circle cx="14.5" cy="12" r="0.8" fill="currentColor"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  };

  const LOGO_SVG = `
    <svg class="logo-mark" viewBox="0 0 48 48" aria-hidden="true">
      <defs><linearGradient id="lg-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a3122f"/><stop offset="1" stop-color="#4a0013"/></linearGradient></defs>
      <rect x="1" y="1" width="46" height="46" rx="12" fill="url(#lg-b)" stroke="#ECD3B5" stroke-opacity=".35"/>
      <circle cx="24" cy="24" r="13" fill="none" stroke="#ECD3B5" stroke-width="1.4"/>
      <circle cx="24" cy="16.5" r="2.4" fill="#ECD3B5"/><circle cx="24" cy="31.5" r="2.4" fill="#ECD3B5"/>
      <circle cx="16.5" cy="24" r="2.4" fill="#ECD3B5"/><circle cx="31.5" cy="24" r="2.4" fill="#ECD3B5"/>
      <path d="M22 21.5v5l4.3-2.5z" fill="#ECD3B5"/>
    </svg>`;

  function logoHTML() {
    return `<a href="index.html" class="logo" aria-label="CINEHUB — página inicial">${LOGO_SVG}
      <span class="logo-text"><span class="logo-name">CINEHUB</span><span class="logo-tag">Exclusive Meeting Experience</span></span></a>`;
  }

  // ---------- Formatação ----------
  const pad = (n) => String(n).padStart(2, '0');
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

  function toISOLocal(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
  }
  function toDateKey(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function parseDateKey(key) { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); }
  function fmtDate(v) { const d = new Date(v); return isNaN(d) ? '—' : `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; }
  function fmtTime(v) { const d = new Date(v); return isNaN(d) ? '—' : `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
  function fmtDateLong(v) { const d = new Date(v); return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`; }
  function fmtDuration(min) { const h = Math.floor(min / 60), m = min % 60; return h && m ? `${h}h${pad(m)}` : h ? `${h}h` : `${m} min`; }
  function minutesToLabel(min) { return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`; }

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  const ROOM_IMAGES = ['sala-imperial', 'sala-noir', 'sala-premiere', 'sala-oscar', 'sala-cannes', 'sala-lumiere'];
  function roomImage(sala) {
    const id = Number(sala && sala.id) || 1;
    return `assets/img/${ROOM_IMAGES[(id - 1) % ROOM_IMAGES.length]}.png`;
  }

  function statusBadge(status) {
    const map = { AGENDADA: ['agendada', 'Agendada'], REALIZADA: ['realizada', 'Realizada'], CANCELADA: ['cancelada', 'Cancelada'] };
    const [cls, label] = map[status] || ['off', status];
    return `<span class="badge badge-${cls}">${label}</span>`;
  }

  // ---------- Toasts ----------
  function ensureToastRegion() {
    let region = document.querySelector('.toast-region');
    if (!region) {
      region = document.createElement('div');
      region.className = 'toast-region';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    return region;
  }
  function toast(type, title, message, timeout) {
    const region = ensureToastRegion();
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icon = type === 'success' ? ICONS.check : type === 'error' ? ICONS.alert : ICONS.info;
    el.innerHTML = `<span class="toast-icon">${icon}</span><div><strong>${escapeHtml(title)}</strong>${message ? `<p>${escapeHtml(message)}</p>` : ''}</div>
      <button class="toast-close" aria-label="Fechar notificação">${ICONS.close}</button>`;
    const remove = () => { el.classList.add('leaving'); setTimeout(() => el.remove(), 400); };
    el.querySelector('.toast-close').addEventListener('click', remove);
    region.appendChild(el);
    setTimeout(remove, timeout || (type === 'error' ? 7000 : 4500));
  }
  function toastError(err, title) {
    toast('error', title || 'Não foi possível concluir', err && err.message ? err.message : String(err));
  }

  // ---------- Modais ----------
  let lastFocus = null;
  function openModal({ title, eyebrow, body, footer, wide, onClose }) {
    closeModal(true);
    lastFocus = document.activeElement;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-head">
          <div>${eyebrow ? `<span class="eyebrow">${escapeHtml(eyebrow)}</span>` : ''}<h2 id="modal-title" style="margin-top:${eyebrow ? '10px' : '0'}">${escapeHtml(title)}</h2></div>
          <button class="modal-close" data-close aria-label="Fechar">${ICONS.close}</button>
        </div>
        <div class="modal-body"></div>
        ${footer !== false ? '<div class="modal-foot"></div>' : ''}
      </div>`;
    const bodyEl = backdrop.querySelector('.modal-body');
    if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.appendChild(body);
    const footEl = backdrop.querySelector('.modal-foot');
    if (footEl && footer) { if (typeof footer === 'string') footEl.innerHTML = footer; else footEl.appendChild(footer); }
    if (footEl && !footer) footEl.innerHTML = '<button class="btn btn-ghost btn-sm" data-close>Fechar</button>';

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-close]')) { closeModal(); if (onClose) onClose(); }
    });
    backdrop._onKey = (e) => {
      if (e.key === 'Escape') { closeModal(); if (onClose) onClose(); }
      if (e.key === 'Tab') {
        const focusables = backdrop.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!focusables.length) return;
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', backdrop._onKey);
    document.body.appendChild(backdrop);
    document.body.style.overflow = 'hidden';
    setTimeout(() => { const f = backdrop.querySelector('input, select, .btn-primary, [data-close]'); if (f) f.focus(); }, 60);
    return backdrop;
  }
  function closeModal(immediate) {
    const backdrop = document.querySelector('.modal-backdrop');
    if (!backdrop) return;
    document.removeEventListener('keydown', backdrop._onKey);
    document.body.style.overflow = '';
    if (immediate) backdrop.remove();
    else { backdrop.classList.add('leaving'); setTimeout(() => backdrop.remove(), 280); }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function confirmDialog({ title, message, confirmLabel, danger, eyebrow }) {
    return new Promise((resolve) => {
      let settled = false;
      const footer = document.createElement('div');
      footer.style.display = 'contents';
      footer.innerHTML = `<button class="btn btn-ghost btn-sm" data-cancel>Voltar</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'} btn-sm" data-ok>${escapeHtml(confirmLabel || 'Confirmar')}</button>`;
      const finish = (v) => { if (settled) return; settled = true; closeModal(); resolve(v); };
      footer.querySelector('[data-cancel]').addEventListener('click', () => finish(false));
      footer.querySelector('[data-ok]').addEventListener('click', () => finish(true));
      openModal({ title, eyebrow, body: `<p style="margin:0;color:var(--beige-soft)">${message}</p>`, footer, onClose: () => { if (!settled) { settled = true; resolve(false); } } });
    });
  }

  function setLoading(button, loading, label) {
    if (!button) return;
    if (loading) {
      button.dataset.label = button.innerHTML;
      button.disabled = true;
      button.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(label || 'Processando...')}</span>`;
      button.setAttribute('aria-busy', 'true');
    } else {
      button.disabled = false;
      if (button.dataset.label) button.innerHTML = button.dataset.label;
      button.removeAttribute('aria-busy');
    }
  }
  function loadingBlock(text) {
    return `<div class="loading-block"><span class="spinner" aria-hidden="true"></span><span>${escapeHtml(text || 'Carregando...')}</span></div>`;
  }

  function barcode(code) {
    let html = '';
    const str = String(code);
    for (let i = 0; i < 30; i++) {
      const c = str.charCodeAt(i % str.length) + i * 7;
      html += `<i style="width:${(c % 3) + 1}px;opacity:${0.55 + (c % 5) / 10}"></i>`;
    }
    return `<div class="barcode" aria-hidden="true">${html}</div>`;
  }

  function modePill() {
    return cfg.USE_MOCK
      ? '<span class="mode-pill" title="Usando dados simulados. Abra com ?api=real para usar a API.">Modo demonstração</span>'
      : `<span class="mode-pill real" title="${escapeHtml(cfg.API_BASE_URL)}">API conectada</span>`;
  }

  // ---------- Header & Footer ----------
  function mountChrome(active) {
    const header = document.getElementById('site-header');
    if (header) {
      const link = (href, label, key) => `<a href="${href}" ${active === key ? 'aria-current="page"' : ''}>${label}</a>`;
      header.className = 'site-header' + (active !== 'home' ? ' solid' : '');
      header.innerHTML = `<div class="container">
        ${logoHTML()}
        <nav class="main-nav" id="main-nav" aria-label="Navegação principal">
          ${link('index.html', 'Início', 'home')}
          ${link('index.html#salas', 'Salas', 'salas')}
          ${link('index.html#unidades', 'Unidades', 'unidades')}
          ${link('reservar.html', 'Reservar', 'reservar')}
          ${link('admin.html', 'Painel', 'admin')}
        </nav>
        <div class="header-actions">
          <a href="reservar.html" class="btn btn-primary btn-sm btn-header">Reserve sua experiência</a>
          <button class="icon-btn menu-toggle" aria-controls="main-nav" aria-expanded="false" aria-label="Abrir menu">${ICONS.menu}</button>
        </div></div>`;
      const toggle = header.querySelector('.menu-toggle');
      const nav = header.querySelector('.main-nav');
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
      });
      nav.addEventListener('click', (e) => { if (e.target.closest('a')) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); } });
      const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    const footer = document.getElementById('site-footer');
    if (footer) {
      footer.className = 'site-footer';
      footer.innerHTML = `<div class="container">
        <div class="footer-grid">
          <div class="footer-brand">${logoHTML()}
            <p>Salas de reunião com a atmosfera de uma estreia. Reserve espaços exclusivos nas melhores unidades WorkHub.</p>
            <p class="footer-quote">“Grandes ideias merecem grandes espaços.”</p>
          </div>
          <div><h4>Navegação</h4><ul>
            <li><a href="index.html#salas">Salas em cartaz</a></li><li><a href="index.html#unidades">Unidades</a></li>
            <li><a href="reservar.html">Reservar</a></li><li><a href="admin.html">Painel administrativo</a></li></ul></div>
          <div><h4>Experiência</h4><ul>
            <li>Atendimento concierge</li><li>Tecnologia 4K e laser</li><li>Café &amp; catering</li><li>Acústica premium</li></ul></div>
          <div><h4>Contato</h4><ul>
            <li>contato@cinehub.com.br</li><li>(11) 4000-2026</li><li>Seg a Sex · 08h às 22h</li><li>${modePill()}</li></ul></div>
        </div>
        <div class="footer-bottom"><span>© ${new Date().getFullYear()} CINEHUB · WorkHub. Todos os direitos reservados.</span><span>Exclusive Meeting Experience</span></div>
      </div>`;
    }
  }

  function observeReveal(root) {
    const els = (root || document).querySelectorAll('.reveal:not(.visible)');
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('visible')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('visible'); io.unobserve(entry.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el) => io.observe(el));
  }

  function countUp(el, target, duration) {
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / (duration || 1400));
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString('pt-BR');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function downloadCSV(filename, rows) {
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.CH = {
    ICONS, LOGO_SVG, logoHTML, pad, MONTHS, WEEKDAYS,
    toISOLocal, toDateKey, parseDateKey, fmtDate, fmtTime, fmtDateLong, fmtDuration, minutesToLabel,
    escapeHtml, roomImage, statusBadge, toast, toastError, openModal, closeModal, confirmDialog,
    setLoading, loadingBlock, barcode, modePill, mountChrome, observeReveal, countUp, downloadCSV,
  };
})();
