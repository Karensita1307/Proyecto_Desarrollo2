/* =====================================================
   Habitaciones — catálogo con filtros (RF-01) y disponibilidad (RF-02)
   Filtros: fechas, huéspedes, tipo y precio máximo por noche.
   ===================================================== */
(function () {
  const K = window.Kajuol;
  document.addEventListener('DOMContentLoaded', () => {
    const $ = (id) => document.getElementById(id);
    const inEl = $('f-in'); const outEl = $('f-out'); const gEl = $('f-guests'); const pEl = $('f-price'); const pOut = $('f-price-out');
    const list = $('rooms'); const count = $('count'); const dlg = $('detail'); const dlgBody = $('detail-body');
    const typeInputs = document.querySelectorAll('input[name="tipo"]');

    const d = K.defaults();
    inEl.value = d.in; outEl.value = d.out; gEl.value = String(d.guests);
    const qt = K.query.get('type');
    if (qt && K.TYPES[qt]) document.querySelector(`input[name="tipo"][value="${qt}"]`).checked = true;

    const type = () => document.querySelector('input[name="tipo"]:checked').value;

    async function render() {
      if (!K.API_READY) return;
      pOut.textContent = `Hasta ${K.fmt(+pEl.value)}`;
      const err = K.checkRange(inEl.value, outEl.value);
      $('f-in-err').textContent = err;
      const guests = parseInt(gEl.value, 10);
      const nights = err ? 0 : K.nights(inEl.value, outEl.value);

      const shown = K.TYPE_ORDER.map((id) => K.TYPES[id]).filter((t) =>
        (type() === 'todas' || t.id === type()) && t.capacity >= guests && t.rate <= +pEl.value);

      const cards = await Promise.all(shown.map(async (t) => {
const freeRoomsArray = err ? K.ROOMS.filter((r) => r.type === t.id) : await K.getFreeRooms(t.id, inEl.value, outEl.value);
const free = freeRoomsArray.length;
        const q = nights ? K.quote(t.id, inEl.value, outEl.value) : null;
        const sold = !err && free === 0;
        const href = `reservar.html?type=${t.id}&in=${inEl.value}&out=${outEl.value}&g=${guests}`;
        return { t, free, q, sold, href };
      }));
      cards.sort((a, b) => Number(a.sold) - Number(b.sold));

      if (!cards.length) {
        list.innerHTML = `<div class="empty"><h2>Ninguna habitación coincide</h2><p>Prueba con menos huéspedes o sube el precio máximo por noche.</p><button class="btn btn-ink" type="button" id="reset-empty">Quitar filtros</button></div>`;
        $('reset-empty').addEventListener('click', reset);
        count.textContent = 'Sin resultados.';
        return;
      }
      const avail = cards.filter((c) => !c.sold).length;
      count.textContent = err ? `${K.plural(cards.length, 'tipo de habitación', 'tipos de habitación')}. Elige fechas para ver disponibilidad.`
        : `${K.plural(avail, 'tipo disponible', 'tipos disponibles')} de ${cards.length} para ${K.plural(nights, 'noche', 'noches')}.`;

      list.innerHTML = cards.map(({ t, free, q, sold, href }) => `
        <article class="room${sold ? ' is-soldout' : ''}">
          <div class="arch" data-art="${t.id}" role="img" aria-label="Ilustración de la ${t.name}"></div>
          <div class="room-main">
            <h3>${t.name}</h3>
            <p class="room-desc">${t.blurb}</p>
            <ul class="specs">
              <li>${K.icon('user')}Hasta ${K.plural(t.capacity, 'huésped', 'huéspedes')}</li>
              <li>${K.icon('bed')}${t.beds}</li>
              <li>${K.icon('area')}${t.area} m²</li>
            </ul>
            <ul class="chips">${t.amenities.slice(0, 4).map((a) => `<li>${a[1]}</li>`).join('')}</ul>
          </div>
          <div class="room-buy">
            <p class="price"><strong>${K.fmt(t.rate)}</strong>por noche</p>
            ${q ? `<p class="stay-total">${K.plural(q.nights, 'noche', 'noches')}: <b>${K.fmt(q.total)}</b>${q.highNights ? `<br><small>Incluye recargo de temporada alta en ${K.plural(q.highNights, 'noche', 'noches')}</small>` : ''}</p>` : ''}
            ${err ? '' : `<p class="avail${sold ? ' none' : ''}">${sold ? 'Sin disponibilidad en esas fechas' : `${K.plural(free, 'habitación libre', 'habitaciones libres')}`}</p>`}
            ${sold ? `<button class="btn btn-line btn-sm" type="button" data-focus-dates>Cambiar fechas</button>` : `<a class="btn btn-lamp btn-sm" href="${href}">Reservar</a>`}
            <button class="btn-link" type="button" data-detail="${t.id}">Ver detalle</button>
          </div>
        </article>`).join('');
      K.paintArt(list);
    }

    function reset() {
      pEl.value = pEl.max; gEl.value = '1';
      document.querySelector('input[name="tipo"][value="todas"]').checked = true;
      render();
    }

    /* Detalle en ventana modal */
    list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-detail]');
      if (b) {
        const t = K.TYPES[b.dataset.detail];
        const href = `reservar.html?type=${t.id}&in=${inEl.value}&out=${outEl.value}&g=${gEl.value}`;
        dlgBody.innerHTML = `
          <div><div class="arch" data-art="${t.id}" role="img" aria-label="Ilustración de la ${t.name}"></div></div>
          <div>
            <h2 id="detail-title">${t.name}</h2>
            <p>${t.blurb}</p>
            <ul class="specs"><li>${K.icon('user')}Hasta ${K.plural(t.capacity, 'huésped', 'huéspedes')}</li><li>${K.icon('bed')}${t.beds}</li><li>${K.icon('area')}${t.area} m²</li></ul>
            <h3>Qué incluye</h3>
            <ul class="amen-list">${t.amenities.map((a) => `<li>${K.icon(a[0])}${a[1]}</li>`).join('')}
              <li>${K.icon('cup')}Desayuno incluido</li><li>${K.icon('key')}Recepción 24 horas</li></ul>
            <p><b>${K.fmt(t.rate)}</b> por noche. Temporada alta (15 dic a 15 ene y 15 jun a 15 jul): +20 %.</p>
            <a class="btn btn-lamp" href="${href}">Reservar esta habitación</a>
          </div>`;
        K.paintArt(dlgBody);
        dlg.showModal();
      }
      if (e.target.closest('[data-focus-dates]')) { inEl.focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    $('detail-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

    K.bindDates(inEl, outEl, render);
    [gEl, pEl].forEach((el) => el.addEventListener('input', render));
    typeInputs.forEach((el) => el.addEventListener('change', render));
    $('reset').addEventListener('click', reset);
       // Esperamos a que data.js avise que los datos de Neon llegaron
    document.addEventListener('datosListos', render);
    
    // Lo dibujamos de una vez (por si el backend responde muy rápido)
    render();
  });
})();
