# CINEHUB — Exclusive Meeting Experience

Front-end do sistema de reservas de salas da **WorkHub**, com identidade cinematográfica premium
(Preto `#000000` 60% · Bordô `#800020` 25% · Bege `#ECD3B5` 15%).

Feito com **HTML5, CSS3 e JavaScript puro**: sem framework, sem build e sem dependências para instalar.

## Como executar no Visual Studio Code

**Opção 1: Live Server (recomendada)**
1. Abra a pasta do projeto no VS Code.
2. Instale a extensão sugerida **Live Server** (`ritwickdey.LiveServer`).
3. Clique com o botão direito em `index.html` e escolha **Open with Live Server**. A página abre em `http://127.0.0.1:5500`.

**Opção 2: terminal**
```bash
npm start                 # usa "npx serve" na porta 5500
# ou
python -m http.server 5500
```

**Opção 3:** abra o `index.html` direto no navegador. Os scripts não usam módulos ES, então também funcionam via `file://`.

## Páginas

| Página | Descrição |
|---|---|
| `index.html` | Página inicial: banner, carrossel de salas, unidades e CTA |
| `reservar.html` | Reserva no estilo bilheteria: unidade → sala → data (calendário) → grade de horários → participantes/cliente → ingresso |
| `admin.html` | Painel: KPIs, gráficos, ocupação, reservas (filtros, consulta por ID, cancelamento), cadastros, relatórios |
| `testes.html` | Testes de integração do contrato da API (20 cenários) |

## Estrutura

```
css/styles.css     Design system e páginas públicas
css/admin.css      Painel administrativo
js/config.js       Configuração (URL da API, modo mock/real, horário de funcionamento)
js/api.js          Camada de serviço REST (único ponto de contato com o back-end)
js/mock-data.js    Dados simulados (somente demonstração)
js/mock-api.js     Servidor REST simulado com as mesmas regras e códigos HTTP
js/ui.js           Toasts, modais, formatação, cabeçalho e rodapé
js/calendar.js     Calendário interativo
js/home.js · js/reservar.js · js/admin.js · js/tests.js
assets/img/        Imagens das salas e do banner
```

## Integração com a API WorkHub (Python + SQLite)

Os dados simulados ficam **isolados** em `mock-data.js` e `mock-api.js`. As telas só chamam
`window.CinehubAPI` (`js/api.js`).

**API pronta para uso:** o repositório [workhub-api](https://github.com/HenriqueSarandy/workhub-api)
(FastAPI + SQLite) implementa este contrato e passa nos 20 cenários de `testes.html?api=real`.
O README dele explica a instalação no Windows e a lista de endpoints.

1. Em `js/config.js`, ajuste `API_BASE_URL` (padrão: `http://localhost:8000`).
2. Defina `USE_MOCK: false` **ou** abra qualquer página com `?api=real` (use `?api=mock` para voltar).
3. Se os nomes dos campos JSON da API forem outros, ajuste só os normalizadores em `js/api.js`.
4. Libere CORS no back-end. Exemplo com FastAPI:
   ```python
   from fastapi.middleware.cors import CORSMiddleware
   app.add_middleware(CORSMiddleware, allow_origins=["http://127.0.0.1:5500", "http://localhost:5500"],
                      allow_methods=["*"], allow_headers=["*"])
   ```

### Endpoints utilizados

| Método | Rota | Uso no front-end |
|---|---|---|
| POST | `/unidades` | Cadastro de unidade |
| POST | `/salas` | Cadastro de sala |
| POST | `/clientes` | Cadastro de cliente (painel e modal da reserva) |
| POST | `/reservas` | Confirmação da reserva (header `Idempotency-Key`) |
| PATCH | `/reservas/{id}/cancelar` | Cancelamento |
| GET | `/reservas/{id}` | Consulta por ID |
| GET | `/clientes/{id}/reservas` | Histórico do cliente |
| GET | `/salas/{id}/reservas?inicio=&fim=` | Grade de horários em tempo real e agenda da sala |
| GET | `/salas/disponiveis?inicio=&fim=&participantes=` | Disponibilidade e carrossel |
| GET | `/relatorios/reservas?inicio=&fim=` | Gráficos, ocupação e relatório |
| GET | `/unidades`, `/salas`, `/clientes`, `/reservas?inicio=&fim=` | Listagens (necessárias para selects e tabelas) |

### Formato esperado (ajustável em `api.js`)

```json
// POST /reservas  (header: Idempotency-Key: <uuid>)
{ "cliente_id": 1, "sala_id": 2, "inicio": "2026-12-01T14:00:00", "fim": "2026-12-01T16:00:00", "participantes": 6 }

// Resposta 201
{ "id": 10, "codigo": "CH-079190", "cliente_id": 1, "sala_id": 2, "inicio": "...", "fim": "...",
  "participantes": 6, "status": "AGENDADA" }

// Erros: { "detail": "mensagem" } com 404, 409 (conflito/indisponível) ou 422 (validação)
```

## Regras tratadas na interface

- Grade de horários: **verde** livre, **vermelho** ocupado, **bordô** selecionado, **cinza** indisponível (passado ou sala inativa).
- Não deixa selecionar intervalos que passam por horários ocupados.
- Não deixa informar mais participantes do que a capacidade da sala.
- Bloqueia salas indisponíveis e valida se o horário final vem depois do inicial.
- Reservas canceladas liberam o horário para novos agendamentos.
- Uma chave de idempotência por tentativa. Ao reenviar, a mesma chave é usada, então a reserva não é duplicada.
- O botão fica bloqueado durante o envio. A grade atualiza a cada 15 s e ao voltar para a aba. Um `409` (reserva simultânea) mostra uma mensagem clara e recarrega a grade.
- As validações definitivas continuam no back-end. O front-end apenas antecipa e exibe as mensagens da API.

## Testes de integração

Abra `testes.html` e clique em **Executar testes**. São 20 cenários contra a API configurada (mock ou real):
cadastros, reserva válida, idempotência, conflito (409), concorrência (2 requisições simultâneas),
capacidade, horário inválido, cliente/sala inexistentes, sala indisponível, consultas, cancelamento,
novo agendamento após cancelar e relatório.

No modo demonstração, o botão **Restaurar demonstração** no painel volta os dados simulados ao estado inicial.
