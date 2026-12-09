/* Reservas conectadas al backend NestJS y PostgreSQL en Neon. */
(function () {
  const K = window.Kajuol;
  document.addEventListener('DOMContentLoaded', async () => {
    const $ = (id) => document.getElementById(id);
    const f = { in: $('r-in'), out: $('r-out'), guests: $('r-guests'), type: $('r-type'), name: $('r-name'), email: $('r-email'), phone: $('r-phone'), notes: $('r-notes'), terms: $('r-terms') };
    const d = K.defaults();
    f.in.value = d.in; f.out.value = d.out; f.guests.value = String(d.guests);
    let roomId = K.query.get('room');
    const qType = K.query.get('type');
    if (qType && K.TYPES[qType]) f.type.value = qType;
    const type = () => K.TYPES[f.type.value];

    async function availableRooms() {
      if (K.checkRange(f.in.value, f.out.value)) return [];
      return K.getFreeRooms(f.type.value, f.in.value, f.out.value);
    }
    async function summary() {
      const t = type(); if (!t) return;
      $('sum-art').dataset.art = t.id; K.paintArt($('sum-art').parentNode);
      $('sum-title').textContent = t.name;
      const note = $('sum-note');
      const err = K.checkRange(f.in.value, f.out.value);
      if (err) { $('sum-list').innerHTML = `<li><span>Fechas</span><span>Sin elegir</span></li>`; $('sum-total').textContent = '—'; note.hidden = false; note.className = 'notice'; note.textContent = err; return; }
      const q = K.quote(t.id, f.in.value, f.out.value);
      $('sum-list').innerHTML = `<li><span>Llegada</span><span>${K.shortDate(f.in.value)}</span></li><li><span>Salida</span><span>${K.shortDate(f.out.value)}</span></li><li><span>Huéspedes</span><span>${f.guests.value}</span></li><li><span>${K.plural(q.nights, 'noche', 'noches')} × ${K.fmt(q.rate)}</span><span>${K.fmt(q.subtotal)}</span></li>${q.highNights ? `<li><span>Temporada alta (+20 %)</span><span>${K.fmt(q.surcharge)}</span></li>` : ''}`;
      $('sum-total').textContent = K.fmt(q.total);
      note.hidden = false;
      if (Number(f.guests.value) > t.capacity) { note.className = 'notice bad'; note.textContent = `Esta habitación admite hasta ${t.capacity} huéspedes.`; return; }
      note.className = 'notice'; note.textContent = 'Consultando disponibilidad…';
      const rooms = await availableRooms();
      note.className = rooms.length ? 'notice good' : 'notice bad';
      note.textContent = rooms.length ? `Hay ${rooms.length} habitación(es) disponible(s) para estas fechas.` : 'No hay habitaciones disponibles en esas fechas.';
    }

    function validateFields() {
      let ok = true; let firstBad = null;
      const mark = (el, msg) => { if (!K.setError(el, msg)) { ok = false; firstBad ||= el; } };
      const rangeErr = K.checkRange(f.in.value, f.out.value);
      mark(f.in, rangeErr.includes('llegada') ? rangeErr : '');
      mark(f.out, rangeErr && !rangeErr.includes('llegada') ? rangeErr : '');
      mark(f.guests, !Number.isInteger(Number(f.guests.value)) || Number(f.guests.value) < 1 || Number(f.guests.value) > (type()?.capacity || 0) ? `La capacidad máxima es ${type()?.capacity || 0} huéspedes.` : '');
      const name = f.name.value.trim();
      mark(f.name, name.length < 3 || /\d/.test(name) ? 'Escribe tu nombre completo.' : '');
      mark(f.email, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim()) ? '' : 'Escribe un correo válido.');
      const phone = f.phone.value.replace(/[\s()-]/g, '');
      mark(f.phone, phone && !/^\+?\d{7,15}$/.test(phone) ? 'Escribe un teléfono válido.' : '');
      mark(f.terms, f.terms.checked ? '' : 'Debes aceptar las condiciones.');
      if (firstBad) firstBad.focus();
      return ok;
    }

    function showTicket(res) {
      const t = K.TYPES[res.typeId] || { name: 'Habitación' };
      $('ticket').innerHTML = `<p class="badge">Confirmada</p><h2 style="color:#fff;margin:.4em 0 .5em">Tu reserva está confirmada, ${res.name.split(' ')[0]}</h2><p style="margin:0">Tu código de reserva</p><p class="code">${res.code}</p><dl><div><dt>Habitación</dt><dd>${t.name}, número ${res.roomId}</dd></div><div><dt>Huéspedes</dt><dd>${res.guests}</dd></div><div><dt>Llegada</dt><dd>${K.fullDate(res.in)}</dd></div><div><dt>Salida</dt><dd>${K.fullDate(res.out)}</dd></div><div><dt>Total</dt><dd>${K.fmt(res.total)}</dd></div></dl>`;
      $('flow').hidden = true; $('done').hidden = false; $('done').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    $('reserve-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validateFields()) { K.toast('Revisa los campos marcados.'); return; }
      const submit = $('reserve-form').querySelector('[type="submit"]');
      if (submit) submit.disabled = true;
      try {
        const rooms = await availableRooms();
        if (!rooms.length) throw new Error('No hay habitaciones disponibles para esas fechas.');
        const selected = roomId ? rooms.find((r) => r.id === roomId) : rooms[0];
        if (!selected) throw new Error('La habitación seleccionada ya no está disponible. Actualiza la disponibilidad.');
        const reservation = await K.createReservation({ roomId: selected.id, fechaLlegada: f.in.value, fechaSalida: f.out.value, huespedes: Number(f.guests.value), nombre: f.name.value.trim(), email: f.email.value.trim() });
        showTicket(reservation); K.toast('Reserva guardada correctamente en la base de datos.');
      } catch (error) { K.toast(error.message || 'No fue posible crear la reserva.'); }
      finally { if (submit) submit.disabled = false; }
    });

    $('print').addEventListener('click', () => window.print());
    $('again').addEventListener('click', () => { $('done').hidden = true; $('flow').hidden = false; $('reserve-form').reset(); f.in.value = d.in; f.out.value = d.out; f.guests.value = String(d.guests); roomId = null; summary(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    K.bindDates(f.in, f.out, summary);
    [f.guests, f.type].forEach((el) => el.addEventListener('change', () => { roomId = null; summary(); }));
    $('room-clear').addEventListener('click', () => { roomId = null; summary(); K.toast('Se asignará automáticamente una habitación disponible.'); });
    [f.name, f.email, f.phone].forEach((el) => el.addEventListener('input', () => K.setError(el, '')));
    f.terms.addEventListener('change', () => K.setError(f.terms, ''));
    await K.ready;
    const chosenRoom = K.ROOMS.find((room) => room.id === roomId);
    if (chosenRoom) f.type.value = chosenRoom.type;
    await summary();

    const lookup = $('lookup-result'); let current = null;
    function showFound(res) {
      current = res; const st = res.status; const can = st === 'Confirmada'; lookup.hidden = false;
      lookup.innerHTML = `<p class="badge">${st}</p><h3>${res.code}</h3><dl><div><dt>Titular</dt><dd>${res.name}</dd></div><div><dt>Habitación</dt><dd>${res.roomId}</dd></div><div><dt>Llegada</dt><dd>${K.longDate(res.in)}</dd></div><div><dt>Salida</dt><dd>${K.longDate(res.out)}</dd></div><div><dt>Huéspedes</dt><dd>${res.guests}</dd></div><div><dt>Total</dt><dd>${K.fmt(res.total)}</dd></div></dl>${res.fee ? `<p class="notice">Cargo por cancelación: ${K.fmt(res.fee)}.</p>` : ''}${can ? '<button class="btn btn-line btn-sm" type="button" id="cancel-open">Cancelar reserva</button>' : ''}`;
      const cancelButton = $('cancel-open'); if (cancelButton) cancelButton.addEventListener('click', () => $('cancel-dlg').showModal());
    }
    $('lookup-form').addEventListener('submit', async (e) => {
      e.preventDefault(); const input = $('l-code');
      try { const res = await K.findReservation(input.value.trim()); K.setError(input, ''); showFound(res); }
      catch (error) { lookup.hidden = true; K.setError(input, error.message || 'No encontramos esa reserva.'); }
    });
    $('cancel-no').addEventListener('click', () => $('cancel-dlg').close());
    $('cancel-yes').addEventListener('click', async () => {
      try { const updated = await K.cancelReservation(current.code); $('cancel-dlg').close(); showFound(updated); K.toast('Reserva cancelada.'); }
      catch (error) { K.toast(error.message); }
    });
  });
})();
