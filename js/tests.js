/**
 * CINEHUB — Testes de integração do contrato da API.
 * Executa o fluxo completo contra a API configurada (simulada ou real).
 */
(function () {
  const API = window.CinehubAPI;
  const out = document.getElementById('results');
  const summary = document.getElementById('summary');

  function futureSlot(dayOffset, hour, durationH) {
    const s = new Date(); s.setDate(s.getDate() + dayOffset); s.setHours(hour, 0, 0, 0);
    const e = new Date(s); e.setHours(hour + durationH);
    return { inicio: CH.toISOLocal(s), fim: CH.toISOLocal(e) };
  }

  async function expectError(fn, status) {
    try { await fn(); } catch (err) {
      if (!status || err.status === status || (Array.isArray(status) && status.includes(err.status))) return err;
      throw new Error(`Esperado HTTP ${status}, recebido ${err.status}: ${err.message}`);
    }
    throw new Error('A operação deveria ter sido rejeitada pela API.');
  }

  async function run() {
    out.innerHTML = '';
    let passed = 0, failed = 0;
    const ctx = {};
    const uniq = Date.now().toString(36);
    const day = 20 + Math.floor(Math.random() * 40);
    const slot = futureSlot(day, 10, 2);

    const tests = [
      ['POST /unidades — cadastra unidade', async () => { ctx.unidade = await API.createUnidade({ nome: `Unidade Teste ${uniq}`, endereco: 'Rua Teste, 1', cidade: 'Teste — SP' }); if (!ctx.unidade.id) throw new Error('ID não retornado'); }],
      ['POST /salas — cadastra sala (capacidade 4)', async () => { ctx.sala = await API.createSala({ unidade_id: ctx.unidade.id, nome: `Sala Teste ${uniq}`, capacidade: 4, situacao: 'DISPONIVEL' }); if (!ctx.sala.id) throw new Error('ID não retornado'); }],
      ['POST /salas — sala indisponível', async () => { ctx.salaOff = await API.createSala({ unidade_id: ctx.unidade.id, nome: `Sala Off ${uniq}`, capacidade: 4, situacao: 'INDISPONIVEL' }); }],
      ['POST /clientes — cadastra cliente', async () => { ctx.cliente = await API.createCliente({ nome: 'Cliente Teste', email: `teste.${uniq}@cinehub.dev`, telefone: '', documento: '' }); if (!ctx.cliente.id) throw new Error('ID não retornado'); }],
      ['POST /reservas — cria reserva válida', async () => {
        ctx.key = API.newIdempotencyKey();
        ctx.reserva = await API.createReserva({ cliente_id: ctx.cliente.id, sala_id: ctx.sala.id, ...slot, participantes: 3 }, ctx.key);
        if (ctx.reserva.status !== 'AGENDADA') throw new Error(`Status inesperado: ${ctx.reserva.status}`);
      }],
      ['Idempotência — mesma chave não duplica reserva', async () => {
        const again = await API.createReserva({ cliente_id: ctx.cliente.id, sala_id: ctx.sala.id, ...slot, participantes: 3 }, ctx.key);
        if (String(again.id) !== String(ctx.reserva.id)) throw new Error('Uma segunda reserva foi criada com a mesma chave.');
      }],
      ['Conflito de horário — rejeita sobreposição (409)', () => expectError(() => API.createReserva({ cliente_id: ctx.cliente.id, sala_id: ctx.sala.id, ...futureSlot(day, 11, 2), participantes: 2 }, API.newIdempotencyKey()), 409)],
      ['Concorrência — duas requisições simultâneas, apenas uma confirmada', async () => {
        const s = futureSlot(day, 15, 1);
        const results = await Promise.allSettled([1, 2].map(() => API.createReserva({ cliente_id: ctx.cliente.id, sala_id: ctx.sala.id, ...s, participantes: 1 }, API.newIdempotencyKey())));
        const ok = results.filter((r) => r.status === 'fulfilled').length;
        if (ok !== 1) throw new Error(`${ok} reservas confirmadas para o mesmo horário.`);
      }],
      ['Capacidade — rejeita participantes acima do limite', () => expectError(() => API.createReserva({ cliente_id: ctx.cliente.id, sala_id: ctx.sala.id, ...futureSlot(day, 18, 1), participantes: 10 }, API.newIdempotencyKey()), [400, 422])],
      ['Horários — rejeita fim anterior ao início', () => expectError(() => API.createReserva({ cliente_id: ctx.cliente.id, sala_id: ctx.sala.id, inicio: futureSlot(day, 19, 1).fim, fim: futureSlot(day, 19, 1).inicio, participantes: 1 }, API.newIdempotencyKey()), [400, 422])],
      ['Cliente inexistente — rejeita', () => expectError(() => API.createReserva({ cliente_id: 99999999, sala_id: ctx.sala.id, ...futureSlot(day, 20, 1), participantes: 1 }, API.newIdempotencyKey()), [404, 422])],
      ['Sala inexistente — rejeita', () => expectError(() => API.createReserva({ cliente_id: ctx.cliente.id, sala_id: 99999999, ...futureSlot(day, 20, 1), participantes: 1 }, API.newIdempotencyKey()), [404, 422])],
      ['Sala indisponível — rejeita', () => expectError(() => API.createReserva({ cliente_id: ctx.cliente.id, sala_id: ctx.salaOff.id, ...futureSlot(day, 9, 1), participantes: 1 }, API.newIdempotencyKey()), [400, 409, 422])],
      ['GET /reservas/{id} — consulta reserva', async () => { const r = await API.getReserva(ctx.reserva.id); if (String(r.id) !== String(ctx.reserva.id)) throw new Error('Reserva diferente retornada'); }],
      ['GET /clientes/{id}/reservas — lista do cliente', async () => { const l = await API.reservasDoCliente(ctx.cliente.id); if (!l.some((r) => String(r.id) === String(ctx.reserva.id))) throw new Error('Reserva não listada'); }],
      ['GET /salas/{id}/reservas — lista por período', async () => { const l = await API.reservasDaSala(ctx.sala.id, { inicio: slot.inicio.slice(0, 10) + 'T00:00:00', fim: slot.fim.slice(0, 10) + 'T23:59:00' }); if (!l.length) throw new Error('Nenhuma reserva retornada'); }],
      ['GET /salas/disponiveis — sala ocupada não aparece', async () => { const l = await API.salasDisponiveis(slot); if (l.some((s) => String(s.id) === String(ctx.sala.id))) throw new Error('Sala ocupada listada como disponível'); }],
      ['PATCH /reservas/{id}/cancelar — cancela', async () => { const r = await API.cancelReserva(ctx.reserva.id); if (r.status !== 'CANCELADA') throw new Error(`Status: ${r.status}`); }],
      ['Horário cancelado — permite novo agendamento', async () => { await API.createReserva({ cliente_id: ctx.cliente.id, sala_id: ctx.sala.id, ...slot, participantes: 2 }, API.newIdempotencyKey()); }],
      ['GET /relatorios/reservas — relatório por sala', async () => { const l = await API.relatorioReservas({ inicio: slot.inicio.slice(0, 10) + 'T00:00:00', fim: slot.fim.slice(0, 10) + 'T23:59:00' }); const row = l.find((x) => String(x.sala_id) === String(ctx.sala.id)); if (!row || row.total_reservas < 1) throw new Error('Sala sem contagem no relatório'); }],
    ];

    for (const [name, fn] of tests) {
      const li = document.createElement('li');
      li.className = 'test running';
      li.innerHTML = `<span class="t-icon"><span class="spinner"></span></span><span class="t-name">${CH.escapeHtml(name)}</span><span class="t-msg"></span>`;
      out.appendChild(li);
      const t0 = performance.now();
      try {
        await fn();
        passed++;
        li.className = 'test pass';
        li.querySelector('.t-icon').innerHTML = CH.ICONS.check;
        li.querySelector('.t-msg').textContent = `${Math.round(performance.now() - t0)} ms`;
      } catch (err) {
        failed++;
        li.className = 'test fail';
        li.querySelector('.t-icon').innerHTML = CH.ICONS.alert;
        li.querySelector('.t-msg').textContent = err.message;
      }
    }
    summary.innerHTML = `<strong>${passed}</strong> aprovados · <strong>${failed}</strong> reprovados · ${tests.length} testes`;
    summary.className = 'test-summary ' + (failed ? 'has-fail' : 'all-pass');
  }

  document.getElementById('mode').innerHTML = CH.modePill() + ` <code>${CH.escapeHtml(window.CINEHUB_CONFIG.USE_MOCK ? 'mock-api.js' : window.CINEHUB_CONFIG.API_BASE_URL)}</code>`;
  document.getElementById('run').addEventListener('click', async (e) => {
    CH.setLoading(e.currentTarget, true, 'Executando...');
    await run();
    CH.setLoading(e.currentTarget, false);
  });
})();
