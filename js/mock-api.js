/**
 * CINEHUB — Servidor REST simulado (apenas para demonstração).
 *
 * Reproduz os mesmos endpoints, códigos HTTP e formato de erro ({ detail })
 * esperados da API WorkHub (FastAPI + SQLite). A camada js/api.js decide se
 * usa este simulador ou a API real — as telas nunca acessam este arquivo.
 *
 * Os dados ficam no localStorage apenas para que a demonstração se mantenha
 * entre as páginas. Em produção, a persistência é responsabilidade do back-end.
 */
(function () {
  const STORAGE_KEY = 'cinehub_mock_db_v1';
  const ACTIVE = (r) => r.status !== 'CANCELADA';

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignora dados corrompidos */ }
    const seed = window.CINEHUB_MOCK_SEED();
    save(seed);
    return seed;
  }
  function save(db) { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); }

  function httpError(status, detail) {
    return { status, data: { detail } };
  }
  function ok(data, status) { return { status: status || 200, data }; }

  function nextId(list) { return list.reduce((m, x) => Math.max(m, x.id), 0) + 1; }
  function toDate(v) { const d = new Date(v); return isNaN(d) ? null : d; }
  function overlaps(aStart, aEnd, bStart, bEnd) { return aStart < bEnd && bStart < aEnd; }

  function refreshStatuses(db) {
    const now = new Date();
    let changed = false;
    db.reservas.forEach((r) => {
      if (r.status === 'AGENDADA' && new Date(r.fim) < now) { r.status = 'REALIZADA'; changed = true; }
    });
    if (changed) save(db);
  }

  function inPeriod(r, inicio, fim) {
    const s = new Date(r.inicio), e = new Date(r.fim);
    if (inicio && e <= inicio) return false;
    if (fim && s >= fim) return false;
    return true;
  }

  function required(body, fields) {
    const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
    if (missing.length) return httpError(422, `Campos obrigatórios ausentes: ${missing.join(', ')}.`);
    return null;
  }

  const routes = [
    // ---------- Unidades ----------
    ['GET', /^\/unidades$/, (db) => ok(db.unidades)],
    ['POST', /^\/unidades$/, (db, m, body) => {
      const err = required(body, ['nome', 'endereco', 'cidade']);
      if (err) return err;
      if (db.unidades.some((u) => u.nome.toLowerCase() === String(body.nome).trim().toLowerCase())) {
        return httpError(409, 'Já existe uma unidade com este nome.');
      }
      const unidade = { id: nextId(db.unidades), nome: body.nome.trim(), endereco: body.endereco.trim(), cidade: body.cidade.trim() };
      db.unidades.push(unidade);
      save(db);
      return ok(unidade, 201);
    }],

    // ---------- Salas ----------
    ['GET', /^\/salas$/, (db) => ok(db.salas)],
    ['GET', /^\/salas\/disponiveis$/, (db, m, body, q) => {
      const inicio = toDate(q.inicio), fim = toDate(q.fim);
      if (!inicio || !fim) return httpError(422, 'Informe os parâmetros "inicio" e "fim" no formato ISO 8601.');
      if (fim <= inicio) return httpError(422, 'O horário final deve ser posterior ao horário inicial.');
      const participantes = q.participantes ? Number(q.participantes) : 0;
      const lista = db.salas.filter((s) => {
        if (s.situacao !== 'DISPONIVEL') return false;
        if (q.unidade_id && String(s.unidade_id) !== String(q.unidade_id)) return false;
        if (participantes && s.capacidade < participantes) return false;
        return !db.reservas.some((r) => r.sala_id === s.id && ACTIVE(r) &&
          overlaps(new Date(r.inicio), new Date(r.fim), inicio, fim));
      });
      return ok(lista);
    }],
    ['GET', /^\/salas\/(\d+)\/reservas$/, (db, m, body, q) => {
      const id = Number(m[1]);
      if (!db.salas.some((s) => s.id === id)) return httpError(404, 'Sala não encontrada.');
      const inicio = toDate(q.inicio), fim = toDate(q.fim);
      const lista = db.reservas.filter((r) => r.sala_id === id && inPeriod(r, inicio, fim));
      return ok(lista.sort((a, b) => a.inicio.localeCompare(b.inicio)));
    }],
    ['POST', /^\/salas$/, (db, m, body) => {
      const err = required(body, ['unidade_id', 'nome', 'capacidade']);
      if (err) return err;
      if (!db.unidades.some((u) => u.id === Number(body.unidade_id))) return httpError(404, 'Unidade não encontrada.');
      const capacidade = Number(body.capacidade);
      if (!Number.isInteger(capacidade) || capacidade < 1) return httpError(422, 'A capacidade deve ser um número inteiro maior que zero.');
      const situacao = body.situacao === 'INDISPONIVEL' ? 'INDISPONIVEL' : 'DISPONIVEL';
      const sala = { id: nextId(db.salas), unidade_id: Number(body.unidade_id), nome: body.nome.trim(), capacidade, situacao, descricao: body.descricao || '' };
      db.salas.push(sala);
      save(db);
      return ok(sala, 201);
    }],

    // ---------- Clientes ----------
    ['GET', /^\/clientes$/, (db) => ok(db.clientes)],
    ['GET', /^\/clientes\/(\d+)\/reservas$/, (db, m) => {
      const id = Number(m[1]);
      if (!db.clientes.some((c) => c.id === id)) return httpError(404, 'Cliente não encontrado.');
      return ok(db.reservas.filter((r) => r.cliente_id === id).sort((a, b) => b.inicio.localeCompare(a.inicio)));
    }],
    ['POST', /^\/clientes$/, (db, m, body) => {
      const err = required(body, ['nome', 'email']);
      if (err) return err;
      const email = String(body.email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return httpError(422, 'E-mail inválido.');
      if (db.clientes.some((c) => c.email.toLowerCase() === email)) return httpError(409, 'Já existe um cliente com este e-mail.');
      const cliente = { id: nextId(db.clientes), nome: body.nome.trim(), email, telefone: body.telefone || '', documento: body.documento || '' };
      db.clientes.push(cliente);
      save(db);
      return ok(cliente, 201);
    }],

    // ---------- Reservas ----------
    ['GET', /^\/reservas$/, (db, m, body, q) => {
      const inicio = toDate(q.inicio), fim = toDate(q.fim);
      let lista = db.reservas.filter((r) => inPeriod(r, inicio, fim));
      if (q.status) lista = lista.filter((r) => r.status === q.status);
      return ok(lista.sort((a, b) => b.inicio.localeCompare(a.inicio)));
    }],
    ['GET', /^\/reservas\/(\d+)$/, (db, m) => {
      const r = db.reservas.find((x) => x.id === Number(m[1]));
      return r ? ok(r) : httpError(404, 'Reserva não encontrada.');
    }],
    ['PATCH', /^\/reservas\/(\d+)\/cancelar$/, (db, m) => {
      const r = db.reservas.find((x) => x.id === Number(m[1]));
      if (!r) return httpError(404, 'Reserva não encontrada.');
      if (r.status === 'CANCELADA') return httpError(409, 'Esta reserva já está cancelada.');
      if (r.status === 'REALIZADA') return httpError(409, 'Reservas realizadas não podem ser canceladas.');
      r.status = 'CANCELADA';
      r.cancelado_em = new Date().toISOString().slice(0, 19);
      save(db);
      return ok(r);
    }],
    ['POST', /^\/reservas$/, (db, m, body, q, headers) => {
      const key = headers[window.CINEHUB_CONFIG.IDEMPOTENCY_HEADER] || body.idempotency_key;
      if (key && db.idempotency[key]) {
        const existente = db.reservas.find((r) => r.id === db.idempotency[key]);
        if (existente) return ok(existente, 200);
      }
      const err = required(body, ['cliente_id', 'sala_id', 'inicio', 'fim', 'participantes']);
      if (err) return err;
      const cliente = db.clientes.find((c) => c.id === Number(body.cliente_id));
      if (!cliente) return httpError(404, 'Cliente não encontrado.');
      const sala = db.salas.find((s) => s.id === Number(body.sala_id));
      if (!sala) return httpError(404, 'Sala não encontrada.');
      if (sala.situacao !== 'DISPONIVEL') return httpError(409, 'A sala está temporariamente indisponível.');
      const inicio = toDate(body.inicio), fim = toDate(body.fim);
      if (!inicio || !fim) return httpError(422, 'Datas inválidas. Utilize o formato ISO 8601.');
      if (fim <= inicio) return httpError(422, 'O horário final deve ser posterior ao horário inicial.');
      if (inicio < new Date()) return httpError(422, 'Não é possível reservar um horário no passado.');
      const participantes = Number(body.participantes);
      if (!Number.isInteger(participantes) || participantes < 1) return httpError(422, 'Informe ao menos 1 participante.');
      if (participantes > sala.capacidade) return httpError(422, `A sala comporta no máximo ${sala.capacidade} pessoas.`);
      const conflito = db.reservas.some((r) => r.sala_id === sala.id && ACTIVE(r) &&
        overlaps(new Date(r.inicio), new Date(r.fim), inicio, fim));
      if (conflito) return httpError(409, 'Conflito de horário: já existe uma reserva ativa para esta sala no período solicitado.');

      const id = nextId(db.reservas);
      const reserva = {
        id,
        codigo: 'CH-' + String(100000 + id * 7919).slice(-6),
        cliente_id: cliente.id,
        sala_id: sala.id,
        inicio: body.inicio,
        fim: body.fim,
        participantes,
        status: 'AGENDADA',
        criado_em: new Date().toISOString().slice(0, 19),
        cancelado_em: null,
      };
      db.reservas.push(reserva);
      if (key) db.idempotency[key] = id;
      save(db);
      return ok(reserva, 201);
    }],

    // ---------- Relatórios ----------
    ['GET', /^\/relatorios\/reservas$/, (db, m, body, q) => {
      const inicio = toDate(q.inicio), fim = toDate(q.fim);
      const linhas = db.salas.map((s) => {
        const rs = db.reservas.filter((r) => r.sala_id === s.id && inPeriod(r, inicio, fim));
        const unidade = db.unidades.find((u) => u.id === s.unidade_id);
        const horas = rs.filter(ACTIVE).reduce((acc, r) => acc + (new Date(r.fim) - new Date(r.inicio)) / 3600000, 0);
        return {
          sala_id: s.id,
          sala_nome: s.nome,
          unidade_nome: unidade ? unidade.nome : '—',
          total_reservas: rs.filter(ACTIVE).length,
          agendadas: rs.filter((r) => r.status === 'AGENDADA').length,
          realizadas: rs.filter((r) => r.status === 'REALIZADA').length,
          canceladas: rs.filter((r) => r.status === 'CANCELADA').length,
          horas_reservadas: Math.round(horas * 10) / 10,
        };
      });
      return ok(linhas.sort((a, b) => b.total_reservas - a.total_reservas));
    }],
  ];

  window.CINEHUB_MOCK_SERVER = {
    handle(method, path, { body, query, headers } = {}) {
      const db = load();
      refreshStatuses(db);
      const latency = window.CINEHUB_CONFIG.MOCK_LATENCY_MS;
      return new Promise((resolve) => {
        setTimeout(() => {
          for (const [verb, pattern, handler] of routes) {
            if (verb !== method) continue;
            const match = path.match(pattern);
            if (match) {
              const fresh = load();
              resolve(handler(fresh, match, body || {}, query || {}, headers || {}));
              return;
            }
          }
          resolve(httpError(404, `Rota não encontrada: ${method} ${path}`));
        }, latency + Math.random() * latency * 0.6);
      });
    },
    reset() { localStorage.removeItem(STORAGE_KEY); load(); },
  };
})();
