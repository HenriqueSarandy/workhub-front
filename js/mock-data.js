/**
 * CINEHUB — Dados simulados (somente para demonstração visual).
 * Este arquivo é isolado da interface: ao integrar com a API real, basta
 * definir USE_MOCK = false em js/config.js. Nenhuma tela depende daqui diretamente.
 */
(function () {
  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
  }
  function at(dayOffset, hour, minute) {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    d.setHours(hour, minute || 0, 0, 0);
    return d;
  }

  function seededRandom(seed) {
    let s = seed;
    return function () {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  window.CINEHUB_MOCK_SEED = function buildSeed() {
    const unidades = [
      { id: 1, nome: 'CINEHUB Paulista', endereco: 'Av. Paulista, 1578', cidade: 'São Paulo — SP' },
      { id: 2, nome: 'CINEHUB Leblon', endereco: 'Av. Ataulfo de Paiva, 1100', cidade: 'Rio de Janeiro — RJ' },
      { id: 3, nome: 'CINEHUB Savassi', endereco: 'Rua Pernambuco, 1000', cidade: 'Belo Horizonte — MG' },
    ];

    const salas = [
      { id: 1, unidade_id: 1, nome: 'Sala Imperial', capacidade: 20, situacao: 'DISPONIVEL', descricao: 'Mesa em mogno, iluminação de palco e tela 4K de 120".' },
      { id: 2, unidade_id: 1, nome: 'Sala Noir', capacidade: 8, situacao: 'DISPONIVEL', descricao: 'Ambiente intimista em couro preto para decisões estratégicas.' },
      { id: 3, unidade_id: 2, nome: 'Sala Première', capacidade: 30, situacao: 'DISPONIVEL', descricao: 'Auditório com poltronas de cinema e projeção laser.' },
      { id: 4, unidade_id: 2, nome: 'Sala Oscar', capacidade: 12, situacao: 'DISPONIVEL', descricao: 'Painéis em bordô, acústica premium e vista panorâmica.' },
      { id: 5, unidade_id: 3, nome: 'Sala Cannes', capacidade: 16, situacao: 'DISPONIVEL', descricao: 'Inspirada na Riviera, com lounge e café exclusivo.' },
      { id: 6, unidade_id: 3, nome: 'Sala Lumière', capacidade: 6, situacao: 'INDISPONIVEL', descricao: 'Estúdio para pitches e gravações. Em manutenção.' },
    ];

    const clientes = [
      { id: 1, nome: 'Helena Duarte', email: 'helena@aurorafilmes.com.br', telefone: '(11) 98877-1020', documento: '12.345.678/0001-90' },
      { id: 2, nome: 'Rafael Monteiro', email: 'rafael@monteiroadv.com.br', telefone: '(21) 99654-3321', documento: '23.456.789/0001-01' },
      { id: 3, nome: 'Marina Castilho', email: 'marina@castilho.design', telefone: '(31) 98123-4455', documento: '34.567.890/0001-12' },
      { id: 4, nome: 'Bruno Albuquerque', email: 'bruno@vertice.capital', telefone: '(11) 97700-8899', documento: '45.678.901/0001-23' },
      { id: 5, nome: 'Juliana Prates', email: 'juliana@pratesmedia.com', telefone: '(21) 98012-6677', documento: '56.789.012/0001-34' },
      { id: 6, nome: 'Eduardo Lacerda', email: 'eduardo@lacerdatech.io', telefone: '(31) 99345-1188', documento: '67.890.123/0001-45' },
    ];

    const rand = seededRandom(42);
    const reservas = [];
    let id = 1;
    const now = new Date();
    const activeRooms = salas.filter((s) => s.situacao === 'DISPONIVEL');

    for (let day = -30; day <= 14; day++) {
      activeRooms.forEach((sala) => {
        const perDay = Math.floor(rand() * 3);
        const usedHours = new Set();
        for (let k = 0; k < perDay; k++) {
          const hour = 8 + Math.floor(rand() * 12);
          const duration = 1 + Math.floor(rand() * 3);
          let clash = false;
          for (let h = hour; h < hour + duration; h++) if (usedHours.has(h)) clash = true;
          if (clash || hour + duration > 22) continue;
          for (let h = hour; h < hour + duration; h++) usedHours.add(h);

          const inicio = at(day, hour, 0);
          const fim = at(day, hour + duration, 0);
          let status = fim < now ? 'REALIZADA' : 'AGENDADA';
          if (rand() < 0.12) status = 'CANCELADA';

          const cliente = clientes[Math.floor(rand() * clientes.length)];
          reservas.push({
            id,
            codigo: 'CH-' + String(100000 + id * 7919).slice(-6),
            cliente_id: cliente.id,
            sala_id: sala.id,
            inicio: iso(inicio),
            fim: iso(fim),
            participantes: Math.max(1, Math.floor(rand() * sala.capacidade)),
            status,
            criado_em: iso(at(day - 3, 10, 0)),
            cancelado_em: status === 'CANCELADA' ? iso(at(day - 1, 15, 0)) : null,
          });
          id++;
        }
      });
    }

    return { unidades, salas, clientes, reservas, idempotency: {} };
  };
})();
