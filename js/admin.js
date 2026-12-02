/** CINEHUB — Painel administrativo */
(function () {
  const API = window.CinehubAPI;
  const cfg = window.CINEHUB_CONFIG;
  const { escapeHtml, ICONS, roomImage, statusBadge } = window.CH;
  const $ = (id) => document.getElementById(id);

  const TITLES = { dashboard: 'Visão geral', reservas: 'Reservas', unidades: 'Unidades', salas: 'Salas', clientes: 'Clientes', relatorios: 'Relatórios' };
  const HOURS_PER_DAY = cfg.CLOSING_HOUR - cfg.OPENING_HOUR;
  const PAGE_SIZE = 10;

  const state = {
    unidades: [], salas: [], clientes: [], reservas: [],
    dash: { inicio: null, fim: null },
    page: 1,
    relatorio: [],
  };

  // ---------- Chrome ----------
  $('sidebar-logo').innerHTML = CH.logoHTML();
  $('mode-pill').innerHTML = CH.modePill();
  $('sidebar-toggle').innerHTML = ICONS.menu;
  document.querySelectorAll('[data-icon]').forEach((el) => { el.outerHTML = ICONS[el.dataset.icon] || ''; });
  if (!cfg.USE_MOCK) $('reset-demo').hidden = true;

  const sidebar = $('sidebar'), overlay = $('sidebar-overlay');
  const toggleSidebar = (open) => {
    sidebar.classList.toggle('open', open);
    overlay.classList.toggle('show', open);
    $('sidebar-toggle').setAttribute('aria-expanded', String(open));
  };
  $('sidebar-toggle').addEventListener('click', () => toggleSidebar(!sidebar.classList.contains('open')));
  overlay.addEventListener('click', () => toggleSidebar(false));

  function showSection(name) {
    if (!TITLES[name]) name = 'dashboard';
    document.querySelectorAll('.admin-section').forEach((s) => s.classList.toggle('active', s.id === `sec-${name}`));
    document.querySelectorAll('#side-nav a[data-section]').forEach((a) => {
      if (a.dataset.section === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $('page-title').textContent = TITLES[name];
    document.title = `${TITLES[name]} — CINEHUB`;
    toggleSidebar(false);
    window.scrollTo({ top: 0 });
    if (name === 'dashboard') loadDashboard();
    if (name === 'reservas') loadReservas();
    if (name === 'relatorios') loadRelatorio();
  }
  window.addEventListener('hashchange', () => showSection(location.hash.slice(1)));

  $('reset-demo').addEventListener('click', async () => {
    const ok = await CH.confirmDialog({ title: 'Restaurar demonstração', message: 'Todos os dados simulados serão restaurados ao estado inicial. Deseja continuar?', confirmLabel: 'Restaurar', danger: true });
    if (!ok) return;
    API.resetMock();
    CH.toast('success', 'Dados restaurados', 'A demonstração voltou ao estado inicial.');
    await loadBase();
    showSection(location.hash.slice(1) || 'dashboard');
  });
  $('refresh').addEventListener('click', async () => {
    await loadBase();
    showSection(location.hash.slice(1) || 'dashboard');
    CH.toast('info', 'Dados atualizados');
  });

  // ---------- Helpers ----------
  const salaById = (id) => state.salas.find((s) => String(s.id) === String(id));
  const unidadeById = (id) => state.unidades.find((u) => String(u.id) === String(id));
  const clienteById = (id) => state.clientes.find((c) => String(c.id) === String(id));
  const dateInput = (d) => CH.toDateKey(d);
  const startOf = (key) => CH.toISOLocal(CH.parseDateKey(key));
  const endOf = (key) => { const d = CH.parseDateKey(key); d.setDate(d.getDate() + 1); return CH.toISOLocal(d); };
  const daysBetween = (a, b) => Math.max(1, Math.round((CH.parseDateKey(b) - CH.parseDateKey(a)) / 86400000) + 1);
  const emptyState = (title, text) => `<div class="empty-state"><h3>${escapeHtml(title)}</h3>${text ? `<p>${escapeHtml(text)}</p>` : ''}</div>`;

  function updateCounts() {
    $('count-unidades').textContent = state.unidades.length;
    $('count-salas').textContent = state.salas.length;
    $('count-clientes').textContent = state.clientes.length;
  }

  async function loadBase() {
    try {
      const [u, s, c] = await Promise.all([API.listUnidades(), API.listSalas(), API.listClientes()]);
      state.unidades = u; state.salas = s; state.clientes = c;
      updateCounts();
      renderUnidades(); renderSalas(); renderClientes(); fillSelects();
    } catch (err) {
      CH.toastError(err, 'Falha ao carregar cadastros');
    }
  }

  function fillSelects() {
    const unidadeOpts = state.unidades.map((u) => `<option value="${u.id}">${escapeHtml(u.nome)}</option>`).join('');
    $('s-unidade').innerHTML = '<option value="">Selecione a unidade</option>' + unidadeOpts;
    const salaOpts = state.salas.map((s) => `<option value="${s.id}">${escapeHtml(s.nome)} — ${escapeHtml((unidadeById(s.unidade_id) || {}).nome || '')}</option>`).join('');
    const current = $('f-sala').value;
    $('f-sala').innerHTML = '<option value="">Todas</option>' + salaOpts;
    $('f-sala').value = current;
    $('a-sala').innerHTML = salaOpts;
  }

  // ---------- Modal de reserva ----------
  function reservaDetailHTML(r) {
    const s = salaById(r.sala_id), u = s && unidadeById(s.unidade_id), c = clienteById(r.cliente_id);
    return `<dl class="detail-list">
      <div><dt>Código</dt><dd>${escapeHtml(r.codigo)}</dd></div>
      <div><dt>Status</dt><dd>${statusBadge(r.status)}</dd></div>
      <div><dt>Sala</dt><dd>${escapeHtml(s ? s.nome : `#${r.sala_id}`)}</dd></div>
      <div><dt>Unidade</dt><dd>${escapeHtml(u ? u.nome : '—')}</dd></div>
      <div><dt>Data</dt><dd>${CH.fmtDate(r.inicio)}</dd></div>
      <div><dt>Horário</dt><dd>${CH.fmtTime(r.inicio)} – ${CH.fmtTime(r.fim)}</dd></div>
      <div><dt>Cliente</dt><dd>${escapeHtml(c ? c.nome : `#${r.cliente_id}`)}</dd></div>
      <div><dt>Participantes</dt><dd>${r.participantes}${s ? ` de ${s.capacidade}` : ''}</dd></div>
      <div><dt>Criada em</dt><dd>${r.criado_em ? `${CH.fmtDate(r.criado_em)} ${CH.fmtTime(r.criado_em)}` : '—'}</dd></div>
      <div><dt>Cancelada em</dt><dd>${r.cancelado_em ? `${CH.fmtDate(r.cancelado_em)} ${CH.fmtTime(r.cancelado_em)}` : '—'}</dd></div>
    </dl>`;
  }
  function openReserva(r) {
    const footer = document.createElement('div');
    footer.style.display = 'contents';
    footer.innerHTML = `<button class="btn btn-ghost btn-sm" data-close>Fechar</button>
      ${r.status === 'AGENDADA' ? '<button class="btn btn-danger btn-sm" data-cancel-r>Cancelar reserva</button>' : ''}`;
    const btn = footer.querySelector('[data-cancel-r]');
    if (btn) btn.addEventListener('click', () => { CH.closeModal(true); cancelar(r); });
    CH.openModal({ eyebrow: `Reserva nº ${r.id}`, title: (salaById(r.sala_id) || {}).nome || 'Reserva', body: reservaDetailHTML(r), footer });
  }
  async function cancelar(r) {
    const s = salaById(r.sala_id);
    const ok = await CH.confirmDialog({
      eyebrow: 'Cancelamento', title: `Cancelar ${r.codigo}?`, danger: true, confirmLabel: 'Sim, cancelar reserva',
      message: `A reserva da <strong style="color:var(--beige)">${escapeHtml(s ? s.nome : 'sala')}</strong> em ${CH.fmtDate(r.inicio)}, das ${CH.fmtTime(r.inicio)} às ${CH.fmtTime(r.fim)}, será cancelada e o horário ficará livre para novos agendamentos.`,
    });
    if (!ok) return;
    try {
      await API.cancelReserva(r.id);
      CH.toast('success', 'Reserva cancelada', `${r.codigo} foi cancelada. O horário está livre novamente.`);
      const active = location.hash.slice(1) || 'dashboard';
      if (active === 'reservas') loadReservas(); else loadDashboard();
    } catch (err) {
      CH.toastError(err, 'Não foi possível cancelar');
    }
  }

  function reservasTable(list, { actions = true } = {}) {
    if (!list.length) return emptyState('Nenhuma reserva encontrada', 'Ajuste os filtros ou crie uma nova reserva.');
    return `<div class="table-wrap"><table class="table">
      <thead><tr><th scope="col">Código</th><th scope="col">Cliente</th><th scope="col">Sala</th><th scope="col">Data</th><th scope="col">Horário</th><th scope="col">Pessoas</th><th scope="col">Status</th>${actions ? '<th scope="col"><span class="sr-only">Ações</span></th>' : ''}</tr></thead>
      <tbody>${list.map((r) => {
        const s = salaById(r.sala_id), u = s && unidadeById(s.unidade_id), c = clienteById(r.cliente_id);
        return `<tr>
          <td><span class="code">${escapeHtml(r.codigo)}</span><span class="sub">ID ${escapeHtml(r.id)}</span></td>
          <td><span class="strong">${escapeHtml(c ? c.nome : `#${r.cliente_id}`)}</span><span class="sub">${escapeHtml(c ? c.email : '')}</span></td>
          <td><span class="strong">${escapeHtml(s ? s.nome : `#${r.sala_id}`)}</span><span class="sub">${escapeHtml(u ? u.nome : '')}</span></td>
          <td>${CH.fmtDate(r.inicio)}</td>
          <td>${CH.fmtTime(r.inicio)} – ${CH.fmtTime(r.fim)}</td>
          <td>${r.participantes}</td>
          <td>${statusBadge(r.status)}</td>
          ${actions ? `<td><div class="actions">
            <button class="btn btn-ghost btn-xs" data-ver="${r.id}">Detalhes</button>
            <button class="btn btn-danger btn-xs" data-cancelar="${r.id}" ${r.status !== 'AGENDADA' ? 'disabled' : ''}>Cancelar</button>
          </div></td>` : ''}
        </tr>`;
      }).join('')}</tbody></table></div>`;
  }
  function bindReservaActions(container, list) {
    container.onclick = (e) => {
      const ver = e.target.closest('[data-ver]');
      const can = e.target.closest('[data-cancelar]');
      if (ver) { const r = list.find((x) => String(x.id) === ver.dataset.ver); if (r) openReserva(r); }
      if (can && !can.disabled) { const r = list.find((x) => String(x.id) === can.dataset.cancelar); if (r) cancelar(r); }
    };
  }

  // ---------- Dashboard ----------
  function setPeriod(kind) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    let ini = new Date(today), fim = new Date(today);
    if (kind === 'month') { ini = new Date(today.getFullYear(), today.getMonth(), 1); fim = new Date(today.getFullYear(), today.getMonth() + 1, 0); }
    else if (kind === 'next14') { fim.setDate(fim.getDate() + 13); }
    else { ini.setDate(ini.getDate() - (Number(kind) - 1)); }
    state.dash.inicio = dateInput(ini); state.dash.fim = dateInput(fim);
    $('dash-inicio').value = state.dash.inicio; $('dash-fim').value = state.dash.fim;
    document.querySelectorAll('#period-chips .chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.days === String(kind))));
  }
  $('period-chips').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    setPeriod(chip.dataset.days);
    loadDashboard();
  });
  $('dash-apply').addEventListener('click', () => {
    const a = $('dash-inicio').value, b = $('dash-fim').value;
    if (!a || !b) { CH.toast('error', 'Período incompleto', 'Informe as datas inicial e final.'); return; }
    if (b < a) { CH.toast('error', 'Período inválido', 'A data final deve ser igual ou posterior à inicial.'); return; }
    state.dash.inicio = a; state.dash.fim = b;
    document.querySelectorAll('#period-chips .chip').forEach((c) => c.setAttribute('aria-pressed', 'false'));
    loadDashboard();
  });

  function kpi(label, value, sub, icon, featured) {
    return `<div class="kpi ${featured ? 'featured' : ''}"><div class="kpi-top"><span class="kpi-label">${label}</span><span class="kpi-icon">${ICONS[icon]}</span></div>
      <div class="kpi-value" data-kpi="${value}">0</div><div class="kpi-sub">${sub}</div></div>`;
  }

  async function loadDashboard() {
    const { inicio, fim } = state.dash;
    $('kpis').innerHTML = Array(4).fill('<div class="skeleton" style="height:150px"></div>').join('');
    $('chart-salas').innerHTML = CH.loadingBlock('Calculando utilização...');
    try {
      const [reservas, relatorio] = await Promise.all([
        API.listReservas({ inicio: startOf(inicio), fim: endOf(fim) }),
        API.relatorioReservas({ inicio: startOf(inicio), fim: endOf(fim) }),
      ]);
      $('count-reservas').textContent = reservas.length;
      const by = (st) => reservas.filter((r) => r.status === st).length;
      const ag = by('AGENDADA'), re = by('REALIZADA'), ca = by('CANCELADA');
      const days = daysBetween(inicio, fim);
      const horasTotais = relatorio.reduce((a, l) => a + l.horas_reservadas, 0);
      const salasAtivas = state.salas.filter((s) => s.situacao === 'DISPONIVEL').length || 1;
      const ocupacaoGeral = Math.round((horasTotais / (salasAtivas * days * HOURS_PER_DAY)) * 100);

      $('kpis').innerHTML =
        kpi('Unidades', state.unidades.length, 'Endereços ativos', 'building') +
        kpi('Salas', state.salas.length, `${state.salas.filter((s) => s.situacao !== 'DISPONIVEL').length} indisponível(is)`, 'door') +
        kpi('Clientes', state.clientes.length, 'Cadastrados na base', 'users') +
        kpi('Reservas', reservas.length, `${ocupacaoGeral}% de ocupação no período`, 'ticket', true);
      $('kpis-status').innerHTML = [
        ['Agendadas', ag, 'var(--bordo-bright)'], ['Realizadas', re, 'var(--ok)'], ['Canceladas', ca, '#8a8485'],
      ].map(([l, v, c]) => `<div class="kpi"><span class="dot-status" style="background:${c}"></span><div><span class="kpi-label">${l}</span></div><div class="kpi-value" data-kpi="${v}" style="margin-left:auto">0</div></div>`).join('');
      document.querySelectorAll('[data-kpi]').forEach((el) => CH.countUp(el, Number(el.dataset.kpi), 1100));

      renderBarChart(relatorio);
      renderDonut(ag, re, ca);
      renderTrend(reservas, inicio, fim);
      renderOccupancy(relatorio, days);

      const now = new Date();
      const upcoming = reservas.filter((r) => r.status === 'AGENDADA' && new Date(r.fim) >= now).sort((a, b) => a.inicio.localeCompare(b.inicio)).slice(0, 6);
      $('upcoming').innerHTML = reservasTable(upcoming);
      bindReservaActions($('upcoming'), upcoming);
    } catch (err) {
      $('kpis').innerHTML = emptyState('Não foi possível carregar o painel', err.message);
      $('chart-salas').innerHTML = '';
      CH.toastError(err, 'Falha ao carregar indicadores');
    }
  }

  function renderBarChart(rel) {
    const max = Math.max(1, ...rel.map((l) => l.total_reservas));
    $('chart-salas').innerHTML = rel.length ? rel.map((l) => `
      <div class="bar-row" role="img" aria-label="${escapeHtml(l.sala_nome)}: ${l.total_reservas} reservas">
        <div class="bar-label"><strong>${escapeHtml(l.sala_nome)}</strong><span>${escapeHtml(l.unidade_nome)}</span></div>
        <div class="bar-track"><div class="bar-fill" data-w="${(l.total_reservas / max) * 100}"></div></div>
        <div class="bar-value">${l.total_reservas}</div>
      </div>`).join('') : emptyState('Sem dados no período');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      $('chart-salas').querySelectorAll('.bar-fill').forEach((el) => { el.style.width = el.dataset.w + '%'; });
    }));
  }

  function renderDonut(ag, re, ca) {
    const total = ag + re + ca;
    const r = 70, C = 2 * Math.PI * r;
    const parts = [['Agendadas', ag, '#a3122f'], ['Realizadas', re, '#2f9e62'], ['Canceladas', ca, '#5b5556']];
    let offset = 0;
    const circles = parts.map(([, v, color]) => {
      const len = total ? (v / total) * C : 0;
      const c = `<circle cx="90" cy="90" r="${r}" fill="none" stroke="${color}" stroke-width="18" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-offset}" />`;
      offset += len;
      return c;
    }).join('');
    $('chart-status').innerHTML = `
      <div class="donut" role="img" aria-label="Agendadas ${ag}, realizadas ${re}, canceladas ${ca}">
        <svg width="180" height="180" viewBox="0 0 180 180"><circle cx="90" cy="90" r="${r}" fill="none" stroke="rgba(236,211,181,0.06)" stroke-width="18"/>${circles}</svg>
        <div class="donut-center"><div><strong>${total}</strong><span>Reservas</span></div></div>
      </div>
      <ul class="donut-legend">${parts.map(([l, v, c]) => `<li><i style="background:${c}"></i>${l}<strong>${total ? Math.round((v / total) * 100) : 0}%</strong></li>`).join('')}</ul>`;
  }

  function renderTrend(reservas, inicio, fim) {
    const days = daysBetween(inicio, fim);
    const start = CH.parseDateKey(inicio);
    const counts = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(start); d.setDate(d.getDate() + i);
      const key = CH.toDateKey(d);
      counts.push({ key, d, n: reservas.filter((r) => r.status !== 'CANCELADA' && String(r.inicio).slice(0, 10) === key).length });
    }
    const W = 800, H = 200, P = 28;
    const max = Math.max(2, ...counts.map((c) => c.n));
    const x = (i) => P + (days === 1 ? (W - 2 * P) / 2 : (i / (days - 1)) * (W - 2 * P));
    const y = (n) => H - P - (n / max) * (H - 2 * P);
    const line = counts.map((c, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(c.n).toFixed(1)}`).join(' ');
    const area = `${line} L${x(days - 1).toFixed(1)},${H - P} L${x(0).toFixed(1)},${H - P} Z`;
    const step = Math.max(1, Math.ceil(days / 8));
    const labels = counts.map((c, i) => (i % step === 0 || i === days - 1) ? `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${CH.pad(c.d.getDate())}/${CH.pad(c.d.getMonth() + 1)}</text>` : '').join('');
    const grid = [0, 0.5, 1].map((t) => { const yy = y(max * t); return `<line class="grid-line" x1="${P}" x2="${W - P}" y1="${yy}" y2="${yy}"/><text x="${P - 8}" y="${yy + 3}" text-anchor="end">${Math.round(max * t)}</text>`; }).join('');
    const dots = days <= 31 ? counts.map((c, i) => `<circle cx="${x(i)}" cy="${y(c.n)}" r="3" fill="#ECD3B5"><title>${CH.fmtDate(c.d)}: ${c.n} reserva(s)</title></circle>`).join('') : '';
    $('chart-trend').innerHTML = `<svg class="area-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Gráfico de reservas por dia">
      <defs><linearGradient id="trend-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#800020" stop-opacity="0.65"/><stop offset="1" stop-color="#800020" stop-opacity="0"/></linearGradient></defs>
      ${grid}<path d="${area}" fill="url(#trend-g)"/><path d="${line}" fill="none" stroke="#a3122f" stroke-width="2" vector-effect="non-scaling-stroke"/>${dots}${labels}</svg>`;
  }

  function renderOccupancy(rel, days) {
    const capacity = days * HOURS_PER_DAY;
    $('occupancy').innerHTML = rel.map((l) => {
      const s = salaById(l.sala_id);
      const off = s && s.situacao !== 'DISPONIVEL';
      const pct = off ? 0 : Math.min(100, Math.round((l.horas_reservadas / capacity) * 100));
      const cls = pct >= 60 ? 'high' : pct >= 25 ? 'mid' : '';
      return `<div class="occ"><div class="occ-top"><strong>${escapeHtml(l.sala_nome)}</strong><span>${off ? '—' : pct + '%'}</span></div>
        <small>${off ? 'Sala indisponível' : `${l.horas_reservadas}h de ${capacity}h`}</small>
        <div class="occ-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Ocupação ${escapeHtml(l.sala_nome)}"><span class="${cls}" data-w="${pct}"></span></div></div>`;
    }).join('') || emptyState('Sem salas cadastradas');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      $('occupancy').querySelectorAll('.occ-bar span').forEach((el) => { el.style.width = el.dataset.w + '%'; });
    }));
  }

  // ---------- Reservas ----------
  async function loadReservas() {
    $('reservas-table').innerHTML = CH.loadingBlock('Carregando reservas...');
    try {
      const a = $('f-inicio').value, b = $('f-fim').value;
      state.reservas = await API.listReservas({ inicio: a ? startOf(a) : undefined, fim: b ? endOf(b) : undefined });
      $('count-reservas').textContent = state.reservas.length;
      state.page = 1;
      renderReservas();
    } catch (err) {
      $('reservas-table').innerHTML = emptyState('Não foi possível carregar as reservas', err.message);
      CH.toastError(err);
    }
  }
  function filteredReservas() {
    const q = $('f-busca').value.trim().toLowerCase();
    const st = $('f-status').value, sa = $('f-sala').value;
    return state.reservas.filter((r) => {
      if (st && r.status !== st) return false;
      if (sa && String(r.sala_id) !== sa) return false;
      if (q) {
        const s = salaById(r.sala_id), c = clienteById(r.cliente_id);
        const hay = `${r.codigo} ${r.id} ${s ? s.nome : ''} ${c ? c.nome + ' ' + c.email : ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }
  function renderReservas() {
    const list = filteredReservas();
    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    state.page = Math.min(state.page, pages);
    const slice = list.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
    $('reservas-table').innerHTML = reservasTable(slice) + (list.length ? `
      <div class="table-foot"><span>${list.length} reserva(s) · página ${state.page} de ${pages}</span>
        <div class="pager"><button class="btn btn-ghost btn-xs" data-page="-1" ${state.page <= 1 ? 'disabled' : ''}>Anterior</button>
        <button class="btn btn-ghost btn-xs" data-page="1" ${state.page >= pages ? 'disabled' : ''}>Próxima</button></div></div>` : '');
    bindReservaActions($('reservas-table'), slice);
    const container = $('reservas-table');
    const prevHandler = container.onclick;
    container.onclick = (e) => {
      const p = e.target.closest('[data-page]');
      if (p && !p.disabled) { state.page += Number(p.dataset.page); renderReservas(); return; }
      prevHandler(e);
    };
  }
  ['f-busca', 'f-status', 'f-sala'].forEach((id) => $(id).addEventListener('input', () => { state.page = 1; renderReservas(); }));
  ['f-inicio', 'f-fim'].forEach((id) => $(id).addEventListener('change', loadReservas));

  $('form-busca-id').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('busca-id').value;
    if (!id) return;
    const btn = e.target.querySelector('button');
    CH.setLoading(btn, true, 'Buscando...');
    try { openReserva(await API.getReserva(id)); }
    catch (err) { CH.toastError(err, err.status === 404 ? 'Reserva não encontrada' : 'Falha na consulta'); }
    finally { CH.setLoading(btn, false); }
  });

  // ---------- Formulários de cadastro ----------
  function validateForm(form, rules) {
    let valid = true;
    form.querySelectorAll('.field-error').forEach((el) => { el.textContent = ''; });
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    Object.entries(rules).forEach(([name, check]) => {
      const input = form.elements[name];
      const msg = check(input.value.trim());
      if (msg) {
        valid = false;
        input.setAttribute('aria-invalid', 'true');
        const err = input.parentElement.querySelector('.field-error');
        if (err) err.textContent = msg;
      }
    });
    if (!valid) { const first = form.querySelector('[aria-invalid="true"]'); if (first) first.focus(); }
    return valid;
  }
  function bindCreate(formId, rules, create, onDone, successMsg) {
    const form = $(formId);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validateForm(form, rules)) return;
      const btn = form.querySelector('button[type="submit"]');
      const data = Object.fromEntries(new FormData(form).entries());
      CH.setLoading(btn, true, 'Salvando...');
      try {
        const created = await create(data);
        form.reset();
        onDone(created);
        updateCounts(); fillSelects();
        CH.toast('success', successMsg(created));
      } catch (err) {
        CH.toastError(err, 'Cadastro não realizado');
      } finally { CH.setLoading(btn, false); }
    });
  }
  const req = (label) => (v) => (v ? '' : `Informe ${label}.`);

  bindCreate('form-unidade', { nome: req('o nome'), endereco: req('o endereço'), cidade: req('a cidade') },
    (d) => API.createUnidade(d), (u) => { state.unidades.push(u); renderUnidades(); }, (u) => `Unidade “${u.nome}” cadastrada`);

  bindCreate('form-sala', {
    unidade_id: (v) => (v ? '' : 'Selecione a unidade.'),
    nome: req('o nome da sala'),
    capacidade: (v) => (Number.isInteger(Number(v)) && Number(v) >= 1 ? '' : 'Informe uma capacidade inteira maior que zero.'),
  }, (d) => API.createSala({ ...d, unidade_id: Number(d.unidade_id), capacidade: Number(d.capacidade) }),
  (s) => { state.salas.push(s); renderSalas(); }, (s) => `Sala “${s.nome}” cadastrada`);

  bindCreate('form-cliente', {
    nome: req('o nome'),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Informe um e-mail válido.'),
  }, (d) => API.createCliente(d), (c) => { state.clientes.push(c); renderClientes(); }, (c) => `Cliente “${c.nome}” cadastrado`);

  // ---------- Listas ----------
  function renderUnidades() {
    $('unidades-list').innerHTML = state.unidades.length ? `<div class="unit-list">${state.unidades.map((u) => {
      const salas = state.salas.filter((s) => s.unidade_id === u.id);
      return `<article class="unit-item"><span class="eyebrow">${escapeHtml(u.cidade)}</span><h3>${escapeHtml(u.nome)}</h3><p>${escapeHtml(u.endereco)}</p>
        <div class="meta"><span><strong>${salas.length}</strong>salas</span><span><strong>${salas.reduce((a, s) => a + s.capacidade, 0)}</strong>lugares</span><span>ID ${escapeHtml(u.id)}</span></div></article>`;
    }).join('')}</div>` : emptyState('Nenhuma unidade cadastrada', 'Use o formulário ao lado.');
  }

  function renderSalas() {
    $('salas-table').innerHTML = state.salas.length ? `<div class="table-wrap"><table class="table" style="min-width:620px">
      <thead><tr><th scope="col">Sala</th><th scope="col">Unidade</th><th scope="col">Capacidade</th><th scope="col">Situação</th><th scope="col"><span class="sr-only">Ações</span></th></tr></thead>
      <tbody>${state.salas.map((s) => `<tr>
        <td><div class="cell-flex"><img class="thumb" src="${roomImage(s)}" alt="" loading="lazy" /><div><span class="strong">${escapeHtml(s.nome)}</span><span class="sub">ID ${escapeHtml(s.id)}</span></div></div></td>
        <td>${escapeHtml((unidadeById(s.unidade_id) || {}).nome || '—')}</td>
        <td>${s.capacidade} pessoas</td>
        <td>${s.situacao === 'DISPONIVEL' ? '<span class="badge badge-ok">Disponível</span>' : '<span class="badge badge-off">Indisponível</span>'}</td>
        <td><div class="actions"><button class="btn btn-ghost btn-xs" data-agenda="${s.id}">Agenda</button>
          ${s.situacao === 'DISPONIVEL' ? `<a class="btn btn-primary btn-xs" href="reservar.html?sala=${s.id}">Reservar</a>` : ''}</div></td>
      </tr>`).join('')}</tbody></table></div>` : emptyState('Nenhuma sala cadastrada', 'Use o formulário ao lado.');
  }
  $('salas-table').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-agenda]');
    if (!btn) return;
    const s = salaById(btn.dataset.agenda);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const end = new Date(today); end.setDate(end.getDate() + 14);
    CH.openModal({ eyebrow: 'Próximos 14 dias', title: `Agenda · ${s.nome}`, body: CH.loadingBlock('Consultando agenda...'), wide: true });
    try {
      const list = await API.reservasDaSala(s.id, { inicio: CH.toISOLocal(today), fim: CH.toISOLocal(end) });
      const body = document.querySelector('.modal-body');
      if (body) { body.innerHTML = reservasTable(list, { actions: false }); }
    } catch (err) {
      const body = document.querySelector('.modal-body');
      if (body) body.innerHTML = emptyState('Falha ao consultar', err.message);
    }
  });

  function renderClientes() {
    const q = $('c-busca').value.trim().toLowerCase();
    const list = state.clientes.filter((c) => !q || `${c.nome} ${c.email} ${c.documento}`.toLowerCase().includes(q));
    $('clientes-table').innerHTML = list.length ? `<div class="table-wrap"><table class="table" style="min-width:620px">
      <thead><tr><th scope="col">Cliente</th><th scope="col">Telefone</th><th scope="col">Documento</th><th scope="col"><span class="sr-only">Ações</span></th></tr></thead>
      <tbody>${list.map((c) => `<tr>
        <td><span class="strong">${escapeHtml(c.nome)}</span><span class="sub">${escapeHtml(c.email)} · ID ${escapeHtml(c.id)}</span></td>
        <td>${escapeHtml(c.telefone || '—')}</td><td>${escapeHtml(c.documento || '—')}</td>
        <td><div class="actions"><button class="btn btn-ghost btn-xs" data-cli="${c.id}">Reservas</button></div></td>
      </tr>`).join('')}</tbody></table></div>` : emptyState('Nenhum cliente encontrado');
  }
  $('c-busca').addEventListener('input', renderClientes);
  $('clientes-table').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-cli]');
    if (!btn) return;
    const c = clienteById(btn.dataset.cli);
    CH.openModal({ eyebrow: 'Histórico do cliente', title: c.nome, body: CH.loadingBlock('Consultando reservas...'), wide: true });
    try {
      const list = await API.reservasDoCliente(c.id);
      const body = document.querySelector('.modal-body');
      if (body) body.innerHTML = `<p class="muted" style="margin:0 0 14px;font-size:13px">${list.length} reserva(s) encontrada(s)</p>` + reservasTable(list, { actions: false });
    } catch (err) {
      const body = document.querySelector('.modal-body');
      if (body) body.innerHTML = emptyState('Falha ao consultar', err.message);
    }
  });

  // ---------- Relatórios ----------
  async function loadRelatorio() {
    const a = $('r-inicio').value, b = $('r-fim').value;
    if (b < a) { CH.toast('error', 'Período inválido', 'A data final deve ser igual ou posterior à inicial.'); return; }
    $('relatorio-table').innerHTML = CH.loadingBlock('Gerando relatório...');
    try {
      state.relatorio = await API.relatorioReservas({ inicio: startOf(a), fim: endOf(b) });
      const total = state.relatorio.reduce((acc, l) => acc + l.total_reservas, 0);
      $('relatorio-table').innerHTML = state.relatorio.length ? `<div class="table-wrap"><table class="table">
        <thead><tr><th scope="col">Sala</th><th scope="col">Unidade</th><th scope="col">Reservas</th><th scope="col">Agendadas</th><th scope="col">Realizadas</th><th scope="col">Canceladas</th><th scope="col">Horas</th></tr></thead>
        <tbody>${state.relatorio.map((l) => `<tr><td class="strong">${escapeHtml(l.sala_nome)}</td><td>${escapeHtml(l.unidade_nome)}</td>
          <td class="strong">${l.total_reservas}</td><td>${l.agendadas}</td><td>${l.realizadas}</td><td>${l.canceladas}</td><td>${l.horas_reservadas}h</td></tr>`).join('')}
        <tr><td class="strong">Total</td><td></td><td class="strong">${total}</td><td colspan="4"></td></tr></tbody></table></div>`
        : emptyState('Sem dados no período');
    } catch (err) {
      $('relatorio-table').innerHTML = emptyState('Falha ao gerar relatório', err.message);
      CH.toastError(err);
    }
  }
  $('r-apply').addEventListener('click', loadRelatorio);
  $('r-export').addEventListener('click', () => {
    if (!state.relatorio.length) { CH.toast('info', 'Nada para exportar', 'Gere o relatório antes de exportar.'); return; }
    CH.downloadCSV(`relatorio-cinehub-${$('r-inicio').value}-a-${$('r-fim').value}.csv`, [
      ['Sala', 'Unidade', 'Reservas', 'Agendadas', 'Realizadas', 'Canceladas', 'Horas reservadas'],
      ...state.relatorio.map((l) => [l.sala_nome, l.unidade_nome, l.total_reservas, l.agendadas, l.realizadas, l.canceladas, l.horas_reservadas]),
    ]);
  });

  $('form-disp').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = $('d-data').value, ini = $('d-ini').value, fim = $('d-fim').value;
    const out = $('disp-results');
    if (!data || !ini || !fim) { CH.toast('error', 'Campos obrigatórios', 'Informe data, início e término.'); return; }
    if (fim <= ini) { CH.toast('error', 'Horário inválido', 'O término deve ser posterior ao início.'); return; }
    out.innerHTML = CH.loadingBlock('Consultando...');
    try {
      const list = await API.salasDisponiveis({ inicio: `${data}T${ini}:00`, fim: `${data}T${fim}:00`, participantes: $('d-part').value });
      out.innerHTML = list.length ? list.map((s) => `<div class="tool-item"><div><strong>${escapeHtml(s.nome)}</strong><br><span>${escapeHtml((unidadeById(s.unidade_id) || {}).nome || '')} · até ${s.capacidade} pessoas</span></div>
        <a class="btn btn-primary btn-xs" href="reservar.html?sala=${s.id}">Reservar</a></div>`).join('')
        : emptyState('Nenhuma sala disponível', 'Tente outro horário ou reduza o número de participantes.');
    } catch (err) { out.innerHTML = emptyState('Falha na consulta', err.message); }
  });

  $('form-agenda').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('a-sala').value, a = $('a-inicio').value, b = $('a-fim').value;
    const out = $('agenda-results');
    if (!id || !a || !b) { CH.toast('error', 'Campos obrigatórios', 'Informe sala e período.'); return; }
    if (b < a) { CH.toast('error', 'Período inválido', 'A data final deve ser igual ou posterior à inicial.'); return; }
    out.innerHTML = CH.loadingBlock('Consultando...');
    try {
      const list = await API.reservasDaSala(id, { inicio: startOf(a), fim: endOf(b) });
      out.innerHTML = list.length ? list.map((r) => {
        const c = clienteById(r.cliente_id);
        return `<div class="tool-item"><div><strong>${CH.fmtDate(r.inicio)} · ${CH.fmtTime(r.inicio)}–${CH.fmtTime(r.fim)}</strong><br><span>${escapeHtml(c ? c.nome : '#' + r.cliente_id)} · ${r.participantes} pessoa(s) · ${escapeHtml(r.codigo)}</span></div>${statusBadge(r.status)}</div>`;
      }).join('') : emptyState('Nenhuma reserva no período');
    } catch (err) { out.innerHTML = emptyState('Falha na consulta', err.message); }
  });

  // ---------- Inicialização ----------
  (async function init() {
    const today = new Date();
    const monthAgo = new Date(); monthAgo.setDate(today.getDate() - 29);
    const in14 = new Date(); in14.setDate(today.getDate() + 14);
    setPeriod('30');
    $('r-inicio').value = dateInput(monthAgo); $('r-fim').value = dateInput(today);
    $('d-data').value = dateInput(today);
    $('a-inicio').value = dateInput(today); $('a-fim').value = dateInput(in14);
    await loadBase();
    showSection(location.hash.slice(1) || 'dashboard');
  })();
})();
