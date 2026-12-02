/** CINEHUB — Fluxo de reserva (bilheteria). */
(function () {
  const API = window.CinehubAPI;
  const cfg = window.CINEHUB_CONFIG;
  const { escapeHtml, roomImage, ICONS } = window.CH;

  CH.mountChrome('reservar');

  const OPEN = cfg.OPENING_HOUR * 60;
  const CLOSE = cfg.CLOSING_HOUR * 60;
  const SLOT = cfg.SLOT_MINUTES;
  const SLOT_COUNT = (CLOSE - OPEN) / SLOT;

  const state = {
    unidades: [], salas: [], clientes: [],
    unidadeId: null, salaId: null, date: CH.toDateKey(new Date()),
    start: null, end: null, // índices de slot (inclusivos)
    participantes: 1, clienteId: '',
    reservasDia: [], lastSync: null, submitting: false,
    idemKey: API.newIdempotencyKey(),
  };

  const $ = (id) => document.getElementById(id);
  const sala = () => state.salas.find((s) => s.id === state.salaId) || null;
  const unidade = () => state.unidades.find((u) => u.id === state.unidadeId) || null;
  const cliente = () => state.clientes.find((c) => String(c.id) === String(state.clienteId)) || null;

  function slotDate(idx, endOfSlot) {
    const d = CH.parseDateKey(state.date);
    const min = OPEN + idx * SLOT + (endOfSlot ? SLOT : 0);
    d.setHours(Math.floor(min / 60), min % 60, 0, 0);
    return d;
  }

  function slotStatus(idx) {
    const s = sala();
    if (!s || s.situacao !== 'DISPONIVEL') return 'off';
    const start = slotDate(idx), end = slotDate(idx, true);
    if (start <= new Date()) return 'off';
    const busy = state.reservasDia.some((r) => r.status !== 'CANCELADA' && new Date(r.inicio) < end && start < new Date(r.fim));
    return busy ? 'busy' : 'free';
  }

  function rangeFree(a, b) {
    for (let i = a; i <= b; i++) if (slotStatus(i) !== 'free') return false;
    return true;
  }

  function resetIdempotency() { state.idemKey = API.newIdempotencyKey(); }

  // ---------- Unidades ----------
  function renderUnidades() {
    const list = $('unidades-list');
    if (!state.unidades.length) { list.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><h3>Nenhuma unidade</h3><p>Cadastre unidades no painel.</p></div>'; return; }
    list.innerHTML = state.unidades.map((u) => {
      const count = state.salas.filter((s) => s.unidade_id === u.id).length;
      return `<button type="button" class="choice" data-unidade="${u.id}" aria-pressed="${u.id === state.unidadeId}">
        <strong>${escapeHtml(u.nome)}</strong><span>${escapeHtml(u.cidade)}</span><span>${count} ${count === 1 ? 'sala' : 'salas'} · ${escapeHtml(u.endereco)}</span>
      </button>`;
    }).join('');
  }
  $('unidades-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-unidade]');
    if (!btn) return;
    const id = Number(btn.dataset.unidade);
    if (id === state.unidadeId) return;
    state.unidadeId = id;
    state.salaId = null; state.start = state.end = null; state.reservasDia = [];
    resetIdempotency();
    renderAll();
    $('step-sala').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ---------- Salas ----------
  function renderSalas() {
    const list = $('salas-list');
    const salas = state.salas.filter((s) => s.unidade_id === state.unidadeId);
    $('salas-count').textContent = state.unidadeId ? `${salas.length} ${salas.length === 1 ? 'sala' : 'salas'} nesta unidade` : 'Selecione uma unidade';
    if (!state.unidadeId) { list.innerHTML = ''; return; }
    if (!salas.length) { list.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><h3>Sem salas</h3><p>Esta unidade ainda não possui salas.</p></div>'; return; }
    list.innerHTML = salas.map((s) => {
      const off = s.situacao !== 'DISPONIVEL';
      return `<button type="button" class="room-choice" data-sala="${s.id}" aria-pressed="${s.id === state.salaId}" ${off ? 'disabled aria-disabled="true"' : ''}>
        <div class="rc-media"><img src="${roomImage(s)}" alt="" loading="lazy" />${off ? '<span class="badge badge-off">Indisponível</span>' : '<span class="badge badge-ok">Disponível</span>'}</div>
        <div class="rc-body"><strong>${escapeHtml(s.nome)}</strong><span>Capacidade: até ${s.capacidade} pessoas</span></div>
      </button>`;
    }).join('');
  }
  $('salas-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sala]');
    if (!btn || btn.disabled) return;
    const id = Number(btn.dataset.sala);
    if (id === state.salaId) return;
    state.salaId = id;
    state.start = state.end = null;
    const s = sala();
    if (state.participantes > s.capacidade) state.participantes = s.capacidade;
    resetIdempotency();
    renderAll();
    loadReservasDia();
    $('step-horario').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ---------- Calendário ----------
  const calendar = window.CinehubCalendar($('calendar'), {
    value: state.date,
    onChange(key) {
      state.date = key;
      state.start = state.end = null;
      resetIdempotency();
      renderAll();
      loadReservasDia();
    },
  });

  // ---------- Disponibilidade em tempo real ----------
  async function loadReservasDia(silent) {
    if (!state.salaId) return;
    const rt = $('realtime');
    rt.classList.add('syncing');
    $('realtime-text').textContent = 'Sincronizando...';
    if (!silent) $('slots').innerHTML = `<div style="grid-column:1/-1">${CH.loadingBlock('Consultando disponibilidade...')}</div>`;
    const salaId = state.salaId, date = state.date;
    try {
      const dia = CH.parseDateKey(date);
      const fimDia = new Date(dia); fimDia.setDate(fimDia.getDate() + 1);
      const reservas = await API.reservasDaSala(salaId, { inicio: CH.toISOLocal(dia), fim: CH.toISOLocal(fimDia) });
      if (salaId !== state.salaId || date !== state.date) return;
      state.reservasDia = reservas;
      state.lastSync = new Date();
      if (state.start !== null && !rangeFree(state.start, state.end)) {
        state.start = state.end = null;
        CH.toast('info', 'Horário atualizado', 'O intervalo selecionado acabou de ser reservado por outra pessoa. Escolha outro horário.');
      }
    } catch (err) {
      CH.toastError(err, 'Falha ao consultar disponibilidade');
    } finally {
      rt.classList.remove('syncing');
      renderSlots(); renderSummary();
    }
  }
  setInterval(() => { if (state.salaId && !state.submitting && document.visibilityState === 'visible') loadReservasDia(true); }, cfg.REALTIME_REFRESH_MS);
  setInterval(() => {
    if (!state.lastSync) return;
    const s = Math.round((Date.now() - state.lastSync) / 1000);
    $('realtime-text').textContent = s < 5 ? 'Atualizado agora' : `Atualizado há ${s}s`;
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') loadReservasDia(true); });

  // ---------- Grade de horários ----------
  function renderSlots() {
    const grid = $('slots');
    $('slots-title').textContent = state.date ? `Horários · ${CH.fmtDateLong(CH.parseDateKey(state.date))}` : 'Horários';
    if (!state.salaId) { grid.innerHTML = '<p class="muted" style="grid-column:1/-1">Selecione uma sala para ver os horários.</p>'; renderSelects(); return; }
    let html = '';
    for (let i = 0; i < SLOT_COUNT; i++) {
      const st = slotStatus(i);
      const selected = state.start !== null && i >= state.start && i <= state.end;
      const edge = selected && (i === state.start || i === state.end);
      const label = CH.minutesToLabel(OPEN + i * SLOT);
      const stLabel = selected ? 'selecionado' : { free: 'disponível', busy: 'ocupado', off: 'indisponível' }[st];
      html += `<button type="button" class="slot ${selected ? 'selected' : st} ${edge ? 'edge' : ''}" data-slot="${i}"
        ${st !== 'free' && !selected ? 'disabled' : ''} aria-pressed="${selected}" aria-label="${label} — ${stLabel}">${label}</button>`;
    }
    grid.innerHTML = html;
    renderSelects();
  }

  $('slots').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-slot]');
    if (!btn || btn.disabled) return;
    const i = Number(btn.dataset.slot);
    if (state.start === null || state.end !== state.start) {
      state.start = state.end = i;
    } else if (i === state.start) {
      state.start = state.end = null;
    } else if (i > state.start) {
      if (rangeFree(state.start, i)) state.end = i;
      else { CH.toast('error', 'Intervalo indisponível', 'O período escolhido passa por um horário ocupado. Selecione um intervalo contínuo livre.'); return; }
    } else {
      state.start = state.end = i;
    }
    resetIdempotency();
    renderSlots(); renderSummary(); updateSteps();
  });
  $('slots').addEventListener('mouseover', (e) => {
    const btn = e.target.closest('[data-slot]');
    $('slots').querySelectorAll('.preview').forEach((el) => el.classList.remove('preview'));
    if (!btn || state.start === null || state.start !== state.end) return;
    const i = Number(btn.dataset.slot);
    if (i <= state.start || !rangeFree(state.start, i)) return;
    for (let k = state.start + 1; k <= i; k++) {
      const el = $('slots').querySelector(`[data-slot="${k}"]`);
      if (el) el.classList.add('preview');
    }
  });
  $('slots').addEventListener('mouseleave', () => $('slots').querySelectorAll('.preview').forEach((el) => el.classList.remove('preview')));

  function renderSelects() {
    const selIni = $('sel-inicio'), selFim = $('sel-fim');
    if (!state.salaId) {
      selIni.innerHTML = '<option value="">—</option>'; selFim.innerHTML = '<option value="">—</option>';
      selIni.disabled = selFim.disabled = true; return;
    }
    selIni.disabled = false;
    let ini = '<option value="">Selecione</option>';
    for (let i = 0; i < SLOT_COUNT; i++) {
      if (slotStatus(i) === 'free') ini += `<option value="${i}" ${i === state.start ? 'selected' : ''}>${CH.minutesToLabel(OPEN + i * SLOT)}</option>`;
    }
    selIni.innerHTML = ini;
    if (state.start === null) { selFim.innerHTML = '<option value="">Escolha o início</option>'; selFim.disabled = true; return; }
    selFim.disabled = false;
    let fim = '';
    for (let i = state.start; i < SLOT_COUNT; i++) {
      if (slotStatus(i) !== 'free') break;
      fim += `<option value="${i}" ${i === state.end ? 'selected' : ''}>${CH.minutesToLabel(OPEN + (i + 1) * SLOT)}</option>`;
    }
    selFim.innerHTML = fim;
  }
  $('sel-inicio').addEventListener('change', (e) => {
    const v = e.target.value;
    state.start = state.end = v === '' ? null : Number(v);
    resetIdempotency(); renderSlots(); renderSummary(); updateSteps();
  });
  $('sel-fim').addEventListener('change', (e) => {
    state.end = Number(e.target.value);
    resetIdempotency(); renderSlots(); renderSummary(); updateSteps();
  });

  // ---------- Participantes e cliente ----------
  const partInput = $('participantes');
  function setParticipantes(v) {
    const s = sala();
    const n = Math.max(1, Math.floor(Number(v) || 1));
    state.participantes = n;
    renderParticipantes();
    renderSummary();
  }
  function renderParticipantes() {
    const s = sala();
    partInput.value = state.participantes;
    const cap = s ? s.capacidade : 0;
    partInput.max = cap || '';
    $('part-minus').disabled = state.participantes <= 1;
    $('part-plus').disabled = !s || state.participantes >= cap;
    const over = s && state.participantes > cap;
    partInput.setAttribute('aria-invalid', over ? 'true' : 'false');
    const bar = $('cap-bar');
    bar.style.width = s ? `${Math.min(100, (state.participantes / cap) * 100)}%` : '0';
    bar.classList.toggle('over', !!over);
    $('cap-hint').textContent = !s ? 'Selecione uma sala' : over ? `Excede a capacidade máxima de ${cap} pessoas.` : `${state.participantes} de ${cap} lugares`;
    $('cap-hint').style.color = over ? '#f08b8b' : '';
  }
  $('part-minus').addEventListener('click', () => setParticipantes(state.participantes - 1));
  $('part-plus').addEventListener('click', () => setParticipantes(state.participantes + 1));
  partInput.addEventListener('input', () => setParticipantes(partInput.value));

  function renderClientes() {
    const sel = $('cliente');
    sel.innerHTML = '<option value="">Selecione o cliente</option>' + state.clientes
      .slice().sort((a, b) => a.nome.localeCompare(b.nome))
      .map((c) => `<option value="${c.id}" ${String(c.id) === String(state.clienteId) ? 'selected' : ''}>${escapeHtml(c.nome)} — ${escapeHtml(c.email)}</option>`).join('');
  }
  $('cliente').addEventListener('change', (e) => { state.clienteId = e.target.value; renderSummary(); updateSteps(); });

  $('novo-cliente').addEventListener('click', () => {
    const form = document.createElement('form');
    form.noValidate = true;
    form.innerHTML = `<div class="form-grid">
      <div class="field full"><label for="nc-nome">Nome completo</label><input class="input" id="nc-nome" name="nome" required autocomplete="name" /></div>
      <div class="field full"><label for="nc-email">E-mail</label><input class="input" id="nc-email" name="email" type="email" required autocomplete="email" /></div>
      <div class="field"><label for="nc-tel">Telefone</label><input class="input" id="nc-tel" name="telefone" autocomplete="tel" placeholder="(11) 90000-0000" /></div>
      <div class="field"><label for="nc-doc">CPF / CNPJ</label><input class="input" id="nc-doc" name="documento" /></div>
    </div><p class="field-error" id="nc-error" role="alert"></p>`;
    const footer = document.createElement('div');
    footer.style.display = 'contents';
    footer.innerHTML = '<button type="button" class="btn btn-ghost btn-sm" data-close>Cancelar</button><button type="button" class="btn btn-primary btn-sm" id="nc-save">Cadastrar cliente</button>';
    CH.openModal({ title: 'Novo cliente', eyebrow: 'Cadastro', body: form, footer });
    const save = async () => {
      const data = Object.fromEntries(new FormData(form).entries());
      const errEl = form.querySelector('#nc-error');
      form.querySelectorAll('.input').forEach((i) => i.removeAttribute('aria-invalid'));
      if (!data.nome.trim()) { form.querySelector('#nc-nome').setAttribute('aria-invalid', 'true'); errEl.textContent = 'Informe o nome do cliente.'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { form.querySelector('#nc-email').setAttribute('aria-invalid', 'true'); errEl.textContent = 'Informe um e-mail válido.'; return; }
      const btn = document.getElementById('nc-save');
      CH.setLoading(btn, true, 'Salvando...');
      try {
        const novo = await API.createCliente(data);
        state.clientes.push(novo);
        state.clienteId = String(novo.id);
        renderClientes(); renderSummary(); updateSteps();
        CH.closeModal();
        CH.toast('success', 'Cliente cadastrado', `${novo.nome} já pode realizar reservas.`);
      } catch (err) {
        errEl.textContent = err.message;
        CH.setLoading(btn, false);
      }
    };
    footer.querySelector('#nc-save').addEventListener('click', save);
    form.addEventListener('submit', (e) => { e.preventDefault(); save(); });
  });

  // ---------- Resumo / validação ----------
  function validationErrors() {
    const errs = [];
    const s = sala();
    if (!state.unidadeId) errs.push('Selecione uma unidade.');
    if (!s) errs.push('Selecione uma sala.');
    else if (s.situacao !== 'DISPONIVEL') errs.push('A sala selecionada está indisponível.');
    if (state.start === null) errs.push('Selecione o horário inicial e final.');
    else {
      if (slotDate(state.end, true) <= slotDate(state.start)) errs.push('O horário final deve ser posterior ao inicial.');
      if (!rangeFree(state.start, state.end)) errs.push('O intervalo escolhido possui conflito com outra reserva.');
    }
    if (s && state.participantes > s.capacidade) errs.push(`A sala comporta no máximo ${s.capacidade} pessoas.`);
    if (state.participantes < 1) errs.push('Informe ao menos 1 participante.');
    if (!state.clienteId) errs.push('Selecione o cliente responsável.');
    return errs;
  }

  function renderSummary() {
    const s = sala(), u = unidade(), c = cliente();
    const hasTime = state.start !== null;
    const minutes = hasTime ? (state.end - state.start + 1) * SLOT : 0;
    const row = (label, value) => `<li class="${value ? '' : 'pending'}"><span>${label}</span><span>${value ? escapeHtml(value) : 'pendente'}</span></li>`;
    $('summary-list').innerHTML = [
      row('Unidade', u && u.nome),
      row('Sala', s && s.nome),
      row('Data', state.date && s ? CH.fmtDate(CH.parseDateKey(state.date)) : ''),
      row('Horário', hasTime ? `${CH.fmtTime(slotDate(state.start))} – ${CH.fmtTime(slotDate(state.end, true))}` : ''),
      row('Duração', hasTime ? CH.fmtDuration(minutes) : ''),
      row('Participantes', s ? `${state.participantes} de ${s.capacidade}` : ''),
      row('Cliente', c && c.nome),
    ].join('');
    $('summary-title').textContent = s ? s.nome : 'Resumo da reserva';
    $('summary-img').src = s ? roomImage(s) : 'assets/img/hero.png';

    const errs = validationErrors();
    const alert = $('summary-alert');
    const showErr = s && state.participantes > s.capacidade;
    alert.textContent = showErr ? errs.find((e) => e.includes('comporta')) : '';
    alert.classList.toggle('show', !!showErr);
    $('confirmar').disabled = errs.length > 0 || state.submitting;
    renderParticipantes();
  }

  function updateSteps() {
    const done = [
      !!state.unidadeId,
      !!state.salaId,
      state.start !== null,
      !!state.clienteId && validationErrors().length === 0,
    ];
    $('step-sala').classList.toggle('locked', !done[0]);
    $('step-horario').classList.toggle('locked', !done[1]);
    $('step-detalhes').classList.toggle('locked', !done[1]);
    ['step-unidade', 'step-sala', 'step-horario', 'step-detalhes'].forEach((id, i) => {
      $(id).classList.toggle('active', !done[i] && (i === 0 || done[i - 1]));
    });
    const current = done.findIndex((d) => !d);
    document.querySelectorAll('#progress li').forEach((li, i) => {
      li.classList.toggle('done', i < 4 && done[i]);
      li.classList.toggle('current', current === -1 ? i === 4 : i === current);
      if (li.classList.contains('current')) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }

  function renderAll() {
    renderUnidades(); renderSalas(); renderSlots(); renderClientes(); renderSummary(); updateSteps();
  }

  // ---------- Confirmação ----------
  $('confirmar').addEventListener('click', async () => {
    const errs = validationErrors();
    if (errs.length) { CH.toast('error', 'Revise a reserva', errs[0]); return; }
    const s = sala(), u = unidade(), c = cliente();
    const inicio = slotDate(state.start), fim = slotDate(state.end, true);
    const ok = await CH.confirmDialog({
      eyebrow: 'Confirmar reserva',
      title: s.nome,
      confirmLabel: 'Confirmar e emitir ingresso',
      message: `<strong style="color:var(--beige)">${escapeHtml(u.nome)}</strong><br>
        ${CH.fmtDateLong(inicio)} · ${CH.fmtTime(inicio)} às ${CH.fmtTime(fim)}<br>
        ${state.participantes} participante(s) · Responsável: ${escapeHtml(c.nome)}`,
    });
    if (!ok) return;

    const btn = $('confirmar');
    state.submitting = true;
    CH.setLoading(btn, true, 'Emitindo ingresso...');
    const payload = {
      cliente_id: c.id,
      sala_id: s.id,
      inicio: CH.toISOLocal(inicio),
      fim: CH.toISOLocal(fim),
      participantes: state.participantes,
    };
    try {
      const reserva = await API.createReserva(payload, state.idemKey);
      resetIdempotency();
      showTicket(reserva, s, u, c);
      CH.toast('success', 'Reserva confirmada', `Código ${reserva.codigo}`);
      state.start = state.end = null;
    } catch (err) {
      if (err.status === 409) {
        CH.toast('error', 'Horário indisponível', err.message);
      } else if (err.status === 0) {
        CH.toast('error', 'Falha de conexão', `${err.message} Sua solicitação pode ser reenviada com segurança.`);
      } else {
        CH.toastError(err, 'Reserva não realizada');
      }
    } finally {
      state.submitting = false;
      CH.setLoading(btn, false);
      await loadReservasDia(true);
    }
  });

  function showTicket(r, s, u, c) {
    const body = `
      <div class="ticket">
        <div class="ticket-main">
          <span class="eyebrow">Admit · Exclusive Meeting</span>
          <h3>${escapeHtml(s.nome)}</h3>
          <div class="ticket-unit">${escapeHtml(u.nome)} · ${escapeHtml(u.cidade)}</div>
          <div class="ticket-grid">
            <div><span>Data</span><strong>${CH.fmtDate(r.inicio)}</strong></div>
            <div><span>Início</span><strong>${CH.fmtTime(r.inicio)}</strong></div>
            <div><span>Término</span><strong>${CH.fmtTime(r.fim)}</strong></div>
            <div><span>Lugares</span><strong>${r.participantes}</strong></div>
            <div><span>Status</span><strong>${escapeHtml(r.status)}</strong></div>
            <div><span>Cliente</span><strong>${escapeHtml(c.nome.split(' ')[0])}</strong></div>
          </div>
        </div>
        <div class="ticket-stub">
          <span class="eyebrow" style="font-size:9px">Código</span>
          <span class="ticket-code">${escapeHtml(r.codigo)}</span>
          ${CH.barcode(r.codigo)}
          <span style="font-size:10px;opacity:.7">Reserva nº ${escapeHtml(r.id)}</span>
        </div>
      </div>
      <p class="muted" style="font-size:13px;margin:18px 0 0">Apresente este código na recepção da unidade. Você pode consultar ou cancelar a reserva no painel administrativo.</p>`;
    CH.openModal({
      eyebrow: 'Reserva confirmada',
      title: 'Seu ingresso está pronto',
      body,
      wide: true,
      footer: `<a class="btn btn-ghost btn-sm" href="admin.html#reservas">Ver no painel</a><button class="btn btn-primary btn-sm" data-close>Nova reserva</button>`,
    });
  }

  // ---------- Inicialização ----------
  async function init() {
    try {
      const [unidades, salas, clientes] = await Promise.all([API.listUnidades(), API.listSalas(), API.listClientes()]);
      state.unidades = unidades; state.salas = salas; state.clientes = clientes;
      const pre = Number(new URLSearchParams(location.search).get('sala'));
      const preSala = salas.find((s) => s.id === pre && s.situacao === 'DISPONIVEL');
      if (preSala) { state.unidadeId = preSala.unidade_id; state.salaId = preSala.id; }
      renderAll();
      if (preSala) loadReservasDia();
    } catch (err) {
      $('unidades-list').innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>Não foi possível carregar</h3><p>${escapeHtml(err.message)}</p></div>`;
      CH.toastError(err, 'Falha ao carregar dados');
    }
  }
  renderSlots(); renderSummary(); updateSteps();
  init();
})();
