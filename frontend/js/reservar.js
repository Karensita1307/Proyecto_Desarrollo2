/* =====================================================
   Reservar — validación, cotización, asignación de habitación (RF-03)
   y consulta / cancelación con código único.
   Estados: Confirmada, En curso, Finalizada y Cancelada.
   Cancelación sin cargo hasta 48 h antes de la llegada.
   ===================================================== */
(function () {
  const K = window.Kajuol;
  document.addEventListener('DOMContentLoaded', () => {
    const $ = (id) => document.getElementById(id);
    const f = { in: $('r-in'), out: $('r-out'), guests: $('r-guests'), type: $('r-type'), name: $('r-name'), email: $('r-email'), phone: $('r-phone'), notes: $('r-notes'), terms: $('r-terms') };

    /* Estado inicial desde la URL */
    const d = K.defaults();
    f.in.value = d.in; f.out.value = d.out; f.guests.value = String(d.guests);
    let roomId = null;
    const qRoom = parseInt(K.query.get('room'), 10);
    const qType = K.query.get('type');
    const found = K.ROOMS.find((r) => r.id === qRoom);
    if (found) { roomId = found.id; f.type.value = found.type; } else if (qType && K.TYPES[qType]) f.type.value = qType;

    const type = () => K.TYPES[f.type.value];

    /* ---------- Resumen en vivo ---------- */
    function summary() {
      const t = type();
      const err = K.checkRange(f.in.value, f.out.value);
      $('sum-art').dataset.art = t.id; K.paintArt($('sum-art').parentNode);
      $('sum-title').textContent = t.name;
      const note = $('sum-note'); const roomNote = $('room-note');
      roomNote.hidden = !roomId;
      if (roomId) $('room-note-text').textContent = `Habitación ${roomId} seleccionada (piso ${Math.floor(roomId / 100)}).`;

      if (err) {
        $('sum-list').innerHTML = `<li><span>Fechas</span><span>Sin elegir</span></li>`;
        $('sum-total').textContent = '—'; note.hidden = false; note.className = 'notice'; note.textContent = err; return;
      }
      const q = K.quote(t.id, f.in.value, f.out.value);
      const g = parseInt(f.guests.value, 10);
      $('sum-list').innerHTML = `
        <li><span>Llegada</span><span>${K.shortDate(f.in.value)}<br><small>desde las 3:00 p. m.</small></span></li>
        <li><span>Salida</span><span>${K.shortDate(f.out.value)}<br><small>hasta las 12:00 m.</small></span></li>
        <li><span>Huéspedes</span><span>${g}</span></li>
        <li><span>${K.plural(q.nights, 'noche', 'noches')} × ${K.fmt(q.rate)}</span><span>${K.fmt(q.subtotal)}</span></li>
        ${q.highNights ? `<li><span>Temporada alta (+20 %) en ${K.plural(q.highNights, 'noche', 'noches')}</span><span>${K.fmt(q.surcharge)}</span></li>` : ''}`;
      $('sum-total').textContent = K.fmt(q.total);

      // Disponibilidad
      const free = roomId ? (K.isFree(K.ROOMS.find((r) => r.id === roomId), f.in.value, f.out.value) ? 1 : 0) : K.freeRooms(t.id, f.in.value, f.out.value).length;
      note.hidden = false;
      if (g > t.capacity) { note.className = 'notice bad'; note.textContent = `La ${t.short.toLowerCase() === 'suite' ? 'Suite' : 'habitación ' + t.short.toLowerCase()} admite hasta ${t.capacity} huéspedes.`; }
      else if (!free) { note.className = 'notice bad'; note.textContent = roomId ? `La habitación ${roomId} está ocupada en esas fechas.` : 'No quedan habitaciones de este tipo en esas fechas.'; }
      else { note.className = 'notice good'; note.textContent = roomId ? `La habitación ${roomId} está libre en tus fechas.` : `Quedan ${K.plural(free, 'habitación libre', 'habitaciones libres')} de este tipo.`; }
    }

    /* ---------- Validación ---------- */
    function validate() {
      let ok = true; let firstBad = null;
      const mark = (el, msg) => { const good = K.setError(el, msg); if (!good && !firstBad) firstBad = el; ok = ok && good; };
      const t = type(); const g = parseInt(f.guests.value, 10);

      const rangeErr = K.checkRange(f.in.value, f.out.value);
      mark(f.in, rangeErr.includes('llegada') ? rangeErr : '');
      mark(f.out, rangeErr && !rangeErr.includes('llegada') ? rangeErr : '');
      mark(f.guests, g > t.capacity ? `Esta habitación admite hasta ${t.capacity} huéspedes. Reduce el número o elige otro tipo.` : '');

      if (!rangeErr && g <= t.capacity) {
        const free = roomId ? K.isFree(K.ROOMS.find((r) => r.id === roomId), f.in.value, f.out.value) : K.freeRooms(t.id, f.in.value, f.out.value).length > 0;
        mark(f.type, free ? '' : (roomId ? `La habitación ${roomId} está ocupada. Cambia las fechas o quita la habitación elegida.` : 'No hay habitaciones libres de este tipo en esas fechas. Prueba otras fechas u otro tipo.'));
      } else mark(f.type, '');

      const name = f.name.value.trim();
      mark(f.name, name.length < 3 ? 'Escribe tu nombre completo.' : (/\d/.test(name) ? 'El nombre no debe llevar números.' : ''));
      mark(f.email, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim()) ? '' : 'Escribe un correo válido, por ejemplo nombre@correo.com.');
      const ph = f.phone.value.replace(/[\s()-]/g, '');
      mark(f.phone, ph && !/^\+?\d{7,15}$/.test(ph) ? 'Escribe solo números, entre 7 y 15 dígitos.' : '');
      mark(f.terms, f.terms.checked ? '' : 'Marca la casilla para continuar.');
      if (firstBad) firstBad.focus();
      return ok;
    }

    /* ---------- Confirmar ---------- */
    $('reserve-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validate()) { K.toast('Revisa los campos marcados en rojo.'); return; }
      const t = type(); const q = K.quote(t.id, f.in.value, f.out.value);
      let room = roomId && K.ROOMS.find((r) => r.id === roomId);
      if (!room || !K.isFree(room, f.in.value, f.out.value)) room = K.freeRooms(t.id, f.in.value, f.out.value)[0];
      if (!room) { validate(); return; }
      const res = {
        code: K.newCode(), roomId: room.id, typeId: t.id, in: f.in.value, out: f.out.value, guests: parseInt(f.guests.value, 10),
        name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), notes: f.notes.value.trim(),
        nights: q.nights, total: q.total, status: 'Confirmada', createdAt: new Date().toISOString(),
      };
      K.store.add(res);
      showTicket(res);
    });

    function showTicket(res) {
      const t = K.TYPES[res.typeId];
      $('ticket').innerHTML = `
        <p class="badge">${K.status(res)}</p>
        <h2 style="color:#fff;margin:.4em 0 .5em">Tu reserva está confirmada, ${res.name.split(' ')[0]}</h2>
        <p style="margin:0">Tu código de reserva</p>
        <p class="code" aria-label="Código ${res.code}">${res.code}</p>
        <dl>
          <div><dt>Habitación</dt><dd>${t.name}, número ${res.roomId}</dd></div>
          <div><dt>Huéspedes</dt><dd>${res.guests}</dd></div>
          <div><dt>Llegada</dt><dd>${K.fullDate(res.in)}, desde las 3:00 p. m.</dd></div>
          <div><dt>Salida</dt><dd>${K.fullDate(res.out)}, hasta las 12:00 m.</dd></div>
          <div><dt>Noches</dt><dd>${res.nights}</dd></div>
          <div><dt>Total a pagar en el hotel</dt><dd>${K.fmt(res.total)}</dd></div>
        </dl>`;
      $('flow').hidden = true; $('done').hidden = false;
      $('done').scrollIntoView({ behavior: 'smooth', block: 'start' });
      $('done').focus();
      K.toast('Reserva confirmada');
    }
    $('print').addEventListener('click', () => window.print());
    $('again').addEventListener('click', () => { $('done').hidden = true; $('flow').hidden = false; $('reserve-form').reset(); f.in.value = d.in; f.out.value = d.out; f.guests.value = String(d.guests); roomId = null; summary(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

    /* ---------- Eventos del formulario ---------- */
    K.bindDates(f.in, f.out, summary);
    f.guests.addEventListener('change', () => { K.setError(f.guests, ''); summary(); });
    f.type.addEventListener('change', () => { roomId = null; K.setError(f.type, ''); summary(); });
    $('room-clear').addEventListener('click', () => { roomId = null; K.setError(f.type, ''); summary(); K.toast('Te asignaremos una habitación libre de este tipo.'); });
    [f.name, f.email, f.phone].forEach((el) => el.addEventListener('input', () => K.setError(el, '')));
    f.terms.addEventListener('change', () => K.setError(f.terms, ''));
    summary();

    /* ---------- Consultar y cancelar ---------- */
    const out = $('lookup-result'); let current = null;
    function showFound(res) {
      current = res; const t = K.TYPES[res.typeId]; const st = K.status(res);
      const cls = { Cancelada: 'cancel', 'En curso': 'run', Finalizada: 'done' }[st] || '';
      const can = st === 'Confirmada';
      out.hidden = false;
      out.innerHTML = `
        <p class="badge ${cls}">${st}</p>
        <h3 style="margin:.4em 0 0">${res.code}</h3>
        <dl>
          <div><dt>Titular</dt><dd>${res.name}</dd></div>
          <div><dt>Habitación</dt><dd>${t.short}, número ${res.roomId}</dd></div>
          <div><dt>Llegada</dt><dd>${K.longDate(res.in)}</dd></div>
          <div><dt>Salida</dt><dd>${K.longDate(res.out)}</dd></div>
          <div><dt>Huéspedes</dt><dd>${res.guests}</dd></div>
          <div><dt>Total</dt><dd>${K.fmt(res.total)}</dd></div>
        </dl>
        ${res.fee ? `<p class="notice">Cancelada con cargo de la primera noche: ${K.fmt(res.fee)}.</p>` : ''}
        ${can ? `<p class="notice${K.freeCancel(res) ? ' good' : ''}">${K.freeCancel(res) ? 'Puedes cancelar sin cargo hasta 48 horas antes de la llegada.' : 'Faltan menos de 48 horas: si cancelas se cobra la primera noche.'}</p><button class="btn btn-line btn-sm" type="button" id="cancel-open">Cancelar reserva</button>` : ''}`;
      const b = $('cancel-open'); if (b) b.addEventListener('click', () => $('cancel-dlg').showModal());
    }
    $('lookup-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('l-code'); const code = input.value.trim();
      out.hidden = true;
      if (!code) { K.setError(input, 'Escribe el código que recibiste, por ejemplo KAJ-7H2Q9M.'); return; }
      const res = K.store.find(code);
      if (!res) { K.setError(input, 'No encontramos ese código en este navegador. Revisa que esté completo.'); return; }
      K.setError(input, ''); showFound(res);
    });
    $('cancel-no').addEventListener('click', () => $('cancel-dlg').close());
    $('cancel-yes').addEventListener('click', () => {
      const free = K.freeCancel(current); const rate = K.TYPES[current.typeId].rate;
      K.store.update(current.code, { status: 'Cancelada', fee: free ? 0 : rate });
      $('cancel-dlg').close(); showFound(K.store.find(current.code));
      K.toast(free ? 'Reserva cancelada sin cargo' : 'Reserva cancelada con cargo de una noche');
      summary();
    });
  });
})();
