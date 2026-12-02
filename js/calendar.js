/** CINEHUB — Componente de calendário interativo reutilizável. */
(function () {
  const DOW = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  window.CinehubCalendar = function createCalendar(container, { value, minDate, onChange }) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const min = minDate ? new Date(minDate) : today;
    min.setHours(0, 0, 0, 0);
    let selected = value ? CH.parseDateKey(value) : null;
    let view = new Date((selected || today).getFullYear(), (selected || today).getMonth(), 1);

    function render() {
      const year = view.getFullYear(), month = view.getMonth();
      const firstDow = new Date(year, month, 1).getDay();
      const days = new Date(year, month + 1, 0).getDate();
      const canPrev = new Date(year, month, 0) >= min;
      let cells = DOW.map((d) => `<span class="dow" aria-hidden="true">${d}</span>`).join('');
      for (let i = 0; i < firstDow; i++) cells += '<span class="calendar-day empty"></span>';
      for (let d = 1; d <= days; d++) {
        const date = new Date(year, month, d);
        const key = CH.toDateKey(date);
        const disabled = date < min;
        const isToday = date.getTime() === today.getTime();
        const isSel = selected && date.getTime() === selected.getTime();
        cells += `<button type="button" class="calendar-day ${isToday ? 'today' : ''}" data-date="${key}"
          aria-pressed="${isSel ? 'true' : 'false'}" ${disabled ? 'disabled' : ''}
          aria-label="${CH.fmtDateLong(date)}${isToday ? ' (hoje)' : ''}">${d}</button>`;
      }
      container.innerHTML = `
        <div class="calendar-head">
          <h3 aria-live="polite">${CH.MONTHS[month]} ${year}</h3>
          <div class="calendar-nav">
            <button type="button" data-nav="-1" aria-label="Mês anterior" ${canPrev ? '' : 'disabled'}>${CH.ICONS.left}</button>
            <button type="button" data-nav="1" aria-label="Próximo mês">${CH.ICONS.right}</button>
          </div>
        </div>
        <div class="calendar-grid">${cells}</div>`;
    }

    container.addEventListener('click', (e) => {
      const nav = e.target.closest('[data-nav]');
      if (nav && !nav.disabled) { view.setMonth(view.getMonth() + Number(nav.dataset.nav)); render(); return; }
      const day = e.target.closest('.calendar-day[data-date]');
      if (day && !day.disabled) {
        selected = CH.parseDateKey(day.dataset.date);
        render();
        const btn = container.querySelector(`[data-date="${day.dataset.date}"]`);
        if (btn) btn.focus();
        if (onChange) onChange(day.dataset.date);
      }
    });

    render();
    return {
      setValue(key) { selected = CH.parseDateKey(key); view = new Date(selected.getFullYear(), selected.getMonth(), 1); render(); },
      getValue() { return selected ? CH.toDateKey(selected) : null; },
    };
  };
})();
