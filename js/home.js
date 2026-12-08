/* =====================================================
   Inicio — la fachada: 15 ventanas = 15 habitaciones.
   Una ventana encendida es una habitación libre para las
   fechas y huéspedes elegidos. Al hacer clic, se reserva.
   ===================================================== */
(function () {
  const K = window.Kajuol;
  document.addEventListener('DOMContentLoaded', () => {
    const list = document.getElementById('windows');
    const form = document.getElementById('book');
    const inEl = document.getElementById('b-in');
    const outEl = document.getElementById('b-out');
    const gEl = document.getElementById('b-guests');
    const live = document.getElementById('live');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Ventanas: piso 3 arriba, piso 1 abajo
    const rows = [3, 2, 1];
    const items = [];
    rows.forEach((floor) => K.ROOMS.filter((r) => r.floor === floor).forEach((room) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="win"><span class="tip"></span></span>';
      list.appendChild(li);
      items.push({ room, li, win: li.firstChild });
    }));

    const d = K.defaults();
    inEl.value = d.in; outEl.value = d.out; gEl.value = String(d.guests);

    let booted = false;

    function refresh() {
      const err = K.checkRange(inEl.value, outEl.value);
      if (err) { live.textContent = err; return; }
      const g = parseInt(gEl.value, 10);
      let count = 0;
      items.forEach((it) => {
        const t = K.TYPES[it.room.type];
        const free = K.isFree(it.room, inEl.value, outEl.value);
        const fits = t.capacity >= g;
        const lit = free && fits;
        if (lit) count++;
        const tip = it.win.querySelector('.tip');
        let label;
        if (lit) label = `Hab. ${it.room.id}, ${t.short}: libre, ${K.fmt(t.rate)} por noche`;
        else if (!fits) label = `Hab. ${it.room.id}, ${t.short}: capacidad máxima de ${t.capacity}`;
        else label = `Hab. ${it.room.id}, ${t.short}: ocupada en esas fechas`;
        tip.textContent = label;

        // Sustituye el contenedor por enlace (libre) o por figura (no disponible)
        const wantLink = lit;
        const isLink = it.win.tagName === 'A';
        if (wantLink !== isLink) {
          const el = document.createElement(wantLink ? 'a' : 'span');
          el.className = it.win.className; el.innerHTML = it.win.innerHTML;
          if (!wantLink) el.setAttribute('role', 'img');
          it.li.replaceChild(el, it.win); it.win = el;
        }
        if (wantLink) {
          it.win.href = `reservar.html?room=${it.room.id}&in=${inEl.value}&out=${outEl.value}&g=${g}`;
          it.win.removeAttribute('role');
        }
        it.win.setAttribute('aria-label', label);
        const setLit = () => it.win.classList.toggle('lit', lit);
        if (!booted && !reduce) { it.pending = lit; } else { setLit(); }
      });
      const n = K.nights(inEl.value, outEl.value);
      live.innerHTML = `<strong>${count} de ${items.length}</strong> habitaciones libres para ${K.plural(g, 'huésped', 'huéspedes')}, del ${K.longDate(inEl.value)} al ${K.longDate(outEl.value)} (${K.plural(n, 'noche', 'noches')}).`;

      if (!booted) {
        booted = true;
        if (!reduce) {
          // Secuencia de encendido, una sola vez al cargar
          const order = items.map((_, i) => i).sort((a, b) => ((a * 7 + 3) % 15) - ((b * 7 + 3) % 15));
          order.forEach((idx, step) => setTimeout(() => { items[idx].win.classList.toggle('lit', !!items[idx].pending); }, 500 + step * 110));
        }
      }
    }

    K.bindDates(inEl, outEl, refresh);
    gEl.addEventListener('change', refresh);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = K.checkRange(inEl.value, outEl.value);
      if (err) { live.textContent = err; K.toast(err); return; }
      location.href = `habitaciones.html?in=${inEl.value}&out=${outEl.value}&g=${gEl.value}`;
    });
  });
})();
