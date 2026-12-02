/** CINEHUB — Página inicial */
(function () {
  const API = window.CinehubAPI;
  const { ICONS, escapeHtml, roomImage } = window.CH;

  CH.mountChrome('home');
  document.getElementById('hero-arrow').outerHTML = ICONS.arrow;
  document.getElementById('carousel-prev').innerHTML = ICONS.left;
  document.getElementById('carousel-next').innerHTML = ICONS.right;
  CH.observeReveal();

  function availabilityBadge(sala, livres) {
    if (sala.situacao !== 'DISPONIVEL') return '<span class="badge badge-off">Indisponível</span>';
    return livres.has(sala.id) ? '<span class="badge badge-ok">Disponível agora</span>' : '<span class="badge badge-busy">Em uso agora</span>';
  }

  function roomCard(sala, unidade, livres) {
    const disabled = sala.situacao !== 'DISPONIVEL';
    return `<article class="room-card ${disabled ? 'is-disabled' : ''}">
      <div class="room-card-media">
        <img src="${roomImage(sala)}" alt="Interior da ${escapeHtml(sala.nome)}" loading="lazy" />
        <div class="room-card-badge">${availabilityBadge(sala, livres)}</div>
        <span class="room-card-cap">${ICONS.users} Até ${sala.capacidade} pessoas</span>
      </div>
      <div class="room-card-body">
        <span class="room-card-unit">${escapeHtml(unidade ? unidade.nome : 'Unidade')}</span>
        <h3>${escapeHtml(sala.nome)}</h3>
        <p>${escapeHtml(sala.descricao || 'Ambiente exclusivo com tecnologia audiovisual de cinema e conforto absoluto.')}</p>
        <div class="room-card-foot">
          <span class="muted" style="font-size:12px">${escapeHtml(unidade ? unidade.cidade : '')}</span>
          ${disabled
            ? '<span class="muted" style="font-size:13px">Em manutenção</span>'
            : `<a class="link-arrow" href="reservar.html?sala=${sala.id}">Reservar ${ICONS.arrow.replace('<svg', '<svg width="16" height="16"')}</a>`}
        </div>
      </div>
    </article>`;
  }

  function setupCarousel() {
    const track = document.getElementById('rooms-track');
    const bar = document.getElementById('carousel-bar');
    const scrollBy = (dir) => {
      const card = track.querySelector('.room-card');
      const amount = card ? card.getBoundingClientRect().width + 22 : 360;
      track.scrollBy({ left: dir * amount, behavior: 'smooth' });
    };
    document.getElementById('carousel-prev').addEventListener('click', () => scrollBy(-1));
    document.getElementById('carousel-next').addEventListener('click', () => scrollBy(1));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); scrollBy(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); scrollBy(-1); }
    });
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const visible = track.clientWidth / track.scrollWidth;
      bar.style.width = `${Math.max(visible * 100, 10)}%`;
      bar.style.transform = `translateX(${max > 0 ? (track.scrollLeft / max) * ((1 - visible) / visible) * 100 : 0}%)`;
    };
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();

    let isDown = false, startX = 0, startLeft = 0;
    track.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; isDown = true; startX = e.clientX; startLeft = track.scrollLeft; track.style.scrollSnapType = 'none'; });
    window.addEventListener('pointerup', () => { if (isDown) { isDown = false; track.style.scrollSnapType = ''; } });
    track.addEventListener('pointermove', (e) => { if (isDown) track.scrollLeft = startLeft - (e.clientX - startX); });
  }

  async function load() {
    const track = document.getElementById('rooms-track');
    const unitsGrid = document.getElementById('units-grid');
    try {
      const now = new Date();
      const later = new Date(now.getTime() + 60 * 60000);
      const [unidades, salas, clientes, livres] = await Promise.all([
        API.listUnidades(),
        API.listSalas(),
        API.listClientes().catch(() => []),
        API.salasDisponiveis({ inicio: CH.toISOLocal(now), fim: CH.toISOLocal(later) }).catch(() => []),
      ]);
      const livresSet = new Set(livres.map((s) => s.id));
      const byId = Object.fromEntries(unidades.map((u) => [u.id, u]));

      document.querySelectorAll('[data-count]').forEach((el) => {
        const v = { unidades: unidades.length, salas: salas.length, clientes: clientes.length }[el.dataset.count] || 0;
        CH.countUp(el, v);
      });

      track.innerHTML = salas.length
        ? salas.map((s) => roomCard(s, byId[s.unidade_id], livresSet)).join('')
        : '<div class="empty-state" style="grid-column:1/-1"><h3>Nenhuma sala cadastrada</h3><p>Cadastre salas no painel administrativo.</p></div>';
      setupCarousel();

      unitsGrid.innerHTML = unidades.length ? unidades.map((u, i) => {
        const doUnit = salas.filter((s) => s.unidade_id === u.id);
        const cap = doUnit.reduce((a, s) => a + s.capacidade, 0);
        return `<article class="unit-card reveal ${i % 3 ? 'reveal-delay-' + (i % 3) : ''}">
          <span class="unit-city">${escapeHtml(u.cidade)}</span>
          <h3>${escapeHtml(u.nome)}</h3>
          <p>${escapeHtml(u.endereco)}</p>
          <div class="unit-stat"><div><strong>${doUnit.length}</strong><span>Salas</span></div><div><strong>${cap}</strong><span>Lugares</span></div></div>
        </article>`;
      }).join('') : '<div class="empty-state"><h3>Nenhuma unidade cadastrada</h3></div>';
      CH.observeReveal(unitsGrid);
    } catch (err) {
      const msg = `<div class="empty-state" style="grid-column:1/-1"><h3>Não foi possível carregar</h3><p>${escapeHtml(err.message)}</p></div>`;
      track.innerHTML = msg;
      unitsGrid.innerHTML = msg;
      CH.toastError(err, 'Falha ao carregar as salas');
    }
  }

  load();
})();
