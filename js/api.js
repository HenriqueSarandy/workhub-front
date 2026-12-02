/**
 * CINEHUB — Camada de serviço da API REST.
 *
 * Único ponto de contato entre as telas e o back-end. Todas as telas chamam
 * apenas as funções de window.CinehubAPI. Para integrar com a API WorkHub real:
 *   1. Ajuste API_BASE_URL em js/config.js;
 *   2. Defina USE_MOCK = false (ou abra qualquer página com ?api=real);
 *   3. Se os nomes dos campos JSON forem diferentes, ajuste apenas os
 *      "normalizadores" abaixo — nenhuma tela precisa ser alterada.
 */
(function () {
  const cfg = window.CINEHUB_CONFIG;

  class ApiError extends Error {
    constructor(status, message, data) {
      super(message);
      this.status = status;
      this.data = data;
    }
  }

  function extractMessage(status, data) {
    if (data && typeof data.detail === 'string') return data.detail;
    if (data && Array.isArray(data.detail)) {
      return data.detail.map((d) => d.msg || JSON.stringify(d)).join(' ');
    }
    if (data && (data.message || data.erro || data.error)) return data.message || data.erro || data.error;
    const fallback = {
      400: 'Requisição inválida.',
      404: 'Recurso não encontrado.',
      409: 'Conflito: a operação não pôde ser concluída.',
      422: 'Dados inválidos. Verifique os campos informados.',
      500: 'Erro interno no servidor.',
    };
    return fallback[status] || `Erro inesperado (HTTP ${status}).`;
  }

  function buildQuery(query) {
    if (!query) return '';
    const entries = Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '');
    if (!entries.length) return '';
    return '?' + new URLSearchParams(entries).toString();
  }

  async function request(method, path, { body, query, headers } = {}) {
    const allHeaders = { 'Content-Type': 'application/json', Accept: 'application/json', ...(headers || {}) };

    if (cfg.USE_MOCK) {
      const res = await window.CINEHUB_MOCK_SERVER.handle(method, path, { body, query, headers: allHeaders });
      if (res.status >= 400) throw new ApiError(res.status, extractMessage(res.status, res.data), res.data);
      return res.data;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), cfg.REQUEST_TIMEOUT_MS);
    let response;
    try {
      response = await fetch(cfg.API_BASE_URL.replace(/\/$/, '') + path + buildQuery(query), {
        method,
        headers: allHeaders,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (err) {
      if (err.name === 'AbortError') throw new ApiError(0, 'Tempo de resposta da API esgotado. Tente novamente.');
      throw new ApiError(0, `Não foi possível conectar à API em ${cfg.API_BASE_URL}. Verifique se o back-end está em execução.`);
    } finally {
      clearTimeout(timer);
    }

    let data = null;
    const text = await response.text();
    if (text) {
      try { data = JSON.parse(text); } catch (e) { data = { detail: text }; }
    }
    if (!response.ok) throw new ApiError(response.status, extractMessage(response.status, data), data);
    return data;
  }

  // ------------------------------------------------------------------
  // Normalizadores: aceitam variações comuns de nomes de campos.
  // ------------------------------------------------------------------
  function unwrapList(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.items)) return data.items;
    if (data && Array.isArray(data.data)) return data.data;
    if (data && Array.isArray(data.resultados)) return data.resultados;
    return [];
  }
  const pick = (o, ...keys) => { for (const k of keys) if (o && o[k] !== undefined && o[k] !== null) return o[k]; return undefined; };

  function normalizeUnidade(u) {
    return { id: pick(u, 'id', 'unidade_id'), nome: pick(u, 'nome', 'name') || '', endereco: pick(u, 'endereco', 'address') || '', cidade: pick(u, 'cidade', 'city') || '' };
  }
  function normalizeSala(s) {
    const situacaoRaw = String(pick(s, 'situacao', 'status', 'disponivel') ?? 'DISPONIVEL').toUpperCase();
    const disponivel = situacaoRaw === 'TRUE' || situacaoRaw.startsWith('DISPON') || situacaoRaw === 'ATIVA';
    return {
      id: pick(s, 'id', 'sala_id'),
      unidade_id: pick(s, 'unidade_id', 'unidadeId', 'unidade') && typeof pick(s, 'unidade') === 'object' ? s.unidade.id : pick(s, 'unidade_id', 'unidadeId', 'unidade'),
      nome: pick(s, 'nome', 'name') || '',
      capacidade: Number(pick(s, 'capacidade', 'capacidade_maxima', 'capacity') || 0),
      situacao: disponivel ? 'DISPONIVEL' : 'INDISPONIVEL',
      descricao: pick(s, 'descricao', 'description') || '',
    };
  }
  function normalizeCliente(c) {
    return { id: pick(c, 'id', 'cliente_id'), nome: pick(c, 'nome', 'name') || '', email: pick(c, 'email') || '', telefone: pick(c, 'telefone', 'phone') || '', documento: pick(c, 'documento', 'cpf_cnpj', 'cnpj', 'cpf') || '' };
  }
  function normalizeReserva(r) {
    const id = pick(r, 'id', 'reserva_id');
    return {
      id,
      codigo: pick(r, 'codigo', 'code') || `CH-${String(id).padStart(6, '0')}`,
      cliente_id: pick(r, 'cliente_id', 'clienteId'),
      sala_id: pick(r, 'sala_id', 'salaId'),
      inicio: pick(r, 'inicio', 'data_inicio', 'horario_inicio', 'start'),
      fim: pick(r, 'fim', 'data_fim', 'horario_fim', 'end'),
      participantes: Number(pick(r, 'participantes', 'quantidade_participantes', 'qtd_participantes') || 0),
      status: String(pick(r, 'status', 'situacao') || 'AGENDADA').toUpperCase(),
      criado_em: pick(r, 'criado_em', 'created_at'),
      cancelado_em: pick(r, 'cancelado_em', 'cancelled_at') || null,
    };
  }
  function normalizeRelatorio(l) {
    return {
      sala_id: pick(l, 'sala_id', 'id'),
      sala_nome: pick(l, 'sala_nome', 'sala', 'nome') || '',
      unidade_nome: pick(l, 'unidade_nome', 'unidade') || '',
      total_reservas: Number(pick(l, 'total_reservas', 'quantidade', 'total') || 0),
      agendadas: Number(pick(l, 'agendadas') || 0),
      realizadas: Number(pick(l, 'realizadas') || 0),
      canceladas: Number(pick(l, 'canceladas') || 0),
      horas_reservadas: Number(pick(l, 'horas_reservadas', 'horas') || 0),
    };
  }

  function newIdempotencyKey() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'idem-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  window.CinehubAPI = {
    ApiError,
    newIdempotencyKey,
    isMock: () => cfg.USE_MOCK,

    // Unidades
    listUnidades: async () => unwrapList(await request('GET', '/unidades')).map(normalizeUnidade),
    createUnidade: async (payload) => normalizeUnidade(await request('POST', '/unidades', { body: payload })),

    // Salas
    listSalas: async () => unwrapList(await request('GET', '/salas')).map(normalizeSala),
    createSala: async (payload) => normalizeSala(await request('POST', '/salas', { body: payload })),
    salasDisponiveis: async ({ inicio, fim, participantes, unidade_id }) =>
      unwrapList(await request('GET', '/salas/disponiveis', { query: { inicio, fim, participantes, unidade_id } })).map(normalizeSala),
    reservasDaSala: async (salaId, { inicio, fim } = {}) =>
      unwrapList(await request('GET', `/salas/${salaId}/reservas`, { query: { inicio, fim } })).map(normalizeReserva),

    // Clientes
    listClientes: async () => unwrapList(await request('GET', '/clientes')).map(normalizeCliente),
    createCliente: async (payload) => normalizeCliente(await request('POST', '/clientes', { body: payload })),
    reservasDoCliente: async (clienteId) => unwrapList(await request('GET', `/clientes/${clienteId}/reservas`)).map(normalizeReserva),

    // Reservas
    listReservas: async ({ inicio, fim, status } = {}) =>
      unwrapList(await request('GET', '/reservas', { query: { inicio, fim, status } })).map(normalizeReserva),
    getReserva: async (id) => normalizeReserva(await request('GET', `/reservas/${id}`)),
    createReserva: async (payload, idempotencyKey) =>
      normalizeReserva(await request('POST', '/reservas', {
        body: payload,
        headers: { [cfg.IDEMPOTENCY_HEADER]: idempotencyKey },
      })),
    cancelReserva: async (id) => normalizeReserva(await request('PATCH', `/reservas/${id}/cancelar`)),

    // Relatórios
    relatorioReservas: async ({ inicio, fim } = {}) =>
      unwrapList(await request('GET', '/relatorios/reservas', { query: { inicio, fim } })).map(normalizeRelatorio),

    resetMock: () => { if (cfg.USE_MOCK) window.CINEHUB_MOCK_SERVER.reset(); },
  };
})();
