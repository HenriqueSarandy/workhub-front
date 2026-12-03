/**
 * CINEHUB — Configuração global do front-end.
 *
 * USE_MOCK = true  -> usa o servidor simulado (js/mock-api.js) com dados de demonstração.
 * USE_MOCK = false -> envia requisições HTTP reais para API_BASE_URL (API WorkHub em Python + PostgreSQL, publicada no Render).
 *
 * Padrão: API real. Para testar com a API local, troque API_BASE_URL por http://localhost:8000.
 * Também é possível alternar sem editar o arquivo, pela URL:
 *   ?api=real  -> força a API real   |   ?api=mock -> força o modo demonstração
 * A escolha fica salva no navegador até ser alterada novamente.
 */
(function () {
  const params = new URLSearchParams(window.location.search);
  const forced = params.get('api');
  if (forced === 'real' || forced === 'mock') {
    localStorage.setItem('cinehub_api_mode', forced);
  }
  const savedMode = localStorage.getItem('cinehub_api_mode');

  window.CINEHUB_CONFIG = {
    API_BASE_URL: 'https://workhub-api-ihkj.onrender.com',
    USE_MOCK: savedMode ? savedMode === 'mock' : false,
    REQUEST_TIMEOUT_MS: 10000,
    MOCK_LATENCY_MS: 280,

    OPENING_HOUR: 8,
    CLOSING_HOUR: 22,
    SLOT_MINUTES: 30,

    REALTIME_REFRESH_MS: 15000,
    IDEMPOTENCY_HEADER: 'Idempotency-Key',
  };
})();
