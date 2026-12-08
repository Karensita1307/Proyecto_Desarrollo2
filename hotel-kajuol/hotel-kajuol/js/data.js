/* =====================================================
   Hotel Kajuol — datos y lógica de negocio (solo front-end)
   Aquí viven: tipos de habitación, las 15 habitaciones,
   disponibilidad, precios con temporada alta y reservas.
   Cuando exista backend, estas funciones se reemplazan por llamadas a la API.
   ===================================================== */
(function () {
  const K = (window.Kajuol = {});
  const DAY = 864e5;

  /* ---------- Fechas (todas en hora local, formato AAAA-MM-DD) ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  K.toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  K.parse = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
  const t = new Date();
  K.today = new Date(t.getFullYear(), t.getMonth(), t.getDate());
  K.todayISO = K.toISO(K.today);
  K.addDays = (iso, n) => { const d = K.parse(iso); d.setDate(d.getDate() + n); return K.toISO(d); };
  const utc = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  K.dayIndex = (iso) => Math.round((utc(K.parse(iso)) - utc(K.today)) / DAY);
  K.nights = (a, b) => K.dayIndex(b) - K.dayIndex(a);
  K.longDate = (iso) => K.parse(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'long' });
  K.shortDate = (iso) => K.parse(iso).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  K.fullDate = (iso) => K.parse(iso).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  K.fmt = (n) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);
  K.plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  /* ---------- Tipos y habitaciones (3 tipos, 15 habitaciones) ---------- */
  K.TYPES = {
    estandar: {
      id: 'estandar', name: 'Habitación Estándar', short: 'Estándar', capacity: 2, rate: 180000, beds: '1 cama queen', area: 22,
      blurb: 'Sencilla, silenciosa y bien iluminada. Ideal para una escapada en pareja o un viaje de trabajo.',
      amenities: [['snow', 'Aire acondicionado'], ['wifi', 'Wi-Fi de alta velocidad'], ['tv', 'TV de 43 pulgadas'], ['desk', 'Escritorio'], ['bath', 'Baño privado'], ['cup', 'Minibar']],
    },
    familiar: {
      id: 'familiar', name: 'Habitación Familiar', short: 'Familiar', capacity: 4, rate: 290000, beds: '2 camas dobles', area: 32,
      blurb: 'Dos camas dobles y espacio para moverse. Pensada para familias y grupos pequeños de amigos.',
      amenities: [['snow', 'Aire acondicionado'], ['wifi', 'Wi-Fi de alta velocidad'], ['tv', 'TV de 50 pulgadas'], ['sofa', 'Zona de estar'], ['fridge', 'Nevera'], ['bath', 'Baño amplio con ducha']],
    },
    suite: {
      id: 'suite', name: 'Suite Kajuol', short: 'Suite', capacity: 3, rate: 480000, beds: '1 cama king + sofá cama', area: 48,
      blurb: 'Nuestra mejor vista: balcón privado para ver caer la tarde, tina de baño y todo el tiempo del mundo.',
      amenities: [['sun', 'Balcón privado'], ['snow', 'Aire acondicionado'], ['wifi', 'Wi-Fi de alta velocidad'], ['tv', 'TV de 55 pulgadas'], ['bath', 'Tina de baño'], ['cup', 'Minibar y cafetera']],
    },
  };
  K.TYPE_ORDER = ['estandar', 'familiar', 'suite'];

  // Pisos 1 a 3, cinco habitaciones por piso.
  const layout = {
    1: ['estandar', 'estandar', 'estandar', 'estandar', 'estandar'],
    2: ['estandar', 'estandar', 'familiar', 'familiar', 'familiar'],
    3: ['familiar', 'familiar', 'suite', 'suite', 'suite'],
  };
  K.ROOMS = [];
  [1, 2, 3].forEach((floor) => layout[floor].forEach((type, i) => {
    K.ROOMS.push({ id: floor * 100 + i + 1, floor, type });
  }));

  /* ---------- Temporada alta: 15 dic a 15 ene y 15 jun a 15 jul (+20 %) ---------- */
  K.SURCHARGE = 0.2;
  K.isHighSeason = (iso) => {
    const d = K.parse(iso); const m = d.getMonth() + 1; const day = d.getDate();
    return (m === 12 && day >= 15) || (m === 1 && day <= 15) || (m === 6 && day >= 15) || (m === 7 && day <= 15);
  };

  /* Cotización: noches × tarifa + recargo por cada noche en temporada alta. */
  K.quote = (typeId, inISO, outISO) => {
    const rate = K.TYPES[typeId].rate;
    const total = Math.max(0, K.nights(inISO, outISO));
    let high = 0;
    for (let i = 0; i < total; i++) if (K.isHighSeason(K.addDays(inISO, i))) high++;
    const subtotal = total * rate;
    const surcharge = Math.round(high * rate * K.SURCHARGE);
    return { rate, nights: total, highNights: high, subtotal, surcharge, total: subtotal + surcharge };
  };

  /* Validación de un rango de fechas. Devuelve '' si todo está bien. */
  K.checkRange = (inISO, outISO) => {
    if (!inISO) return 'Elige la fecha de llegada.';
    if (!outISO) return 'Elige la fecha de salida.';
    if (inISO < K.todayISO) return 'La fecha de llegada no puede ser anterior a hoy.';
    if (outISO <= inISO) return 'La salida debe ser al menos un día después de la llegada.';
    if (K.nights(inISO, outISO) > 30) return 'Puedes reservar hasta 30 noches seguidas.';
    return '';
  };

  /* ---------- Ocupación de ejemplo (determinista) ----------
     Genera estadías falsas para cada habitación, relativas a hoy,
     para que la disponibilidad cambie de verdad según las fechas. */
  function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  const seeded = {};
  K.ROOMS.forEach((room, i) => {
    const r = rng(9000 + i * 131); const list = []; let day = -6 + Math.floor(r() * 4);
    while (day < 200) {
      const stay = 2 + Math.floor(r() * 4);
      list.push([day, day + stay]);
      day += stay + 1 + Math.floor(r() * 6);
    }
    seeded[room.id] = list;
  });

  /* ---------- Reservas guardadas en este navegador ---------- */
  const KEY = 'kajuol.reservas';
  K.store = {
    all() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return mem; } },
    save(list) { mem = list; try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* sin almacenamiento */ } },
    find(code) { return this.all().find((r) => r.code === code.trim().toUpperCase()); },
    add(res) { const list = this.all(); list.push(res); this.save(list); },
    update(code, patch) { const list = this.all().map((r) => (r.code === code ? Object.assign({}, r, patch) : r)); this.save(list); },
  };
  let mem = [];

  K.newCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code;
    do { code = 'KAJ-' + Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join(''); } while (K.store.find(code));
    return code;
  };

  /* ---------- Disponibilidad ---------- */
  K.isFree = (room, inISO, outISO) => {
    const s = K.dayIndex(inISO); const e = K.dayIndex(outISO);
    if ((seeded[room.id] || []).some(([a, b]) => s < b && e > a)) return false;
    return !K.store.all().some((r) => r.roomId === room.id && r.status !== 'Cancelada' && s < K.dayIndex(r.out) && e > K.dayIndex(r.in));
  };
  K.freeRooms = (typeId, inISO, outISO) => K.ROOMS.filter((r) => (!typeId || r.type === typeId) && K.isFree(r, inISO, outISO));

  /* Estado de la reserva según la fecha de hoy. */
  K.status = (res) => {
    if (res.status === 'Cancelada') return 'Cancelada';
    if (K.todayISO < res.in) return res.status || 'Confirmada';
    if (K.todayISO < res.out) return 'En curso';
    return 'Finalizada';
  };
  /* Cancelación sin cargo hasta 48 horas antes de la llegada (check-in 3:00 p. m.). */
  K.freeCancel = (res) => {
    const checkIn = K.parse(res.in); checkIn.setHours(15, 0, 0, 0);
    return checkIn.getTime() - Date.now() >= 48 * 36e5;
  };

  /* ---------- Parámetros de la URL ---------- */
  K.query = new URLSearchParams(location.search);
  K.defaults = () => {
    let a = K.query.get('in'); let b = K.query.get('out');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a || '') || a < K.todayISO) a = K.addDays(K.todayISO, 2);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b || '') || b <= a) b = K.addDays(a, 2);
    return { in: a, out: b, guests: Math.min(6, Math.max(1, parseInt(K.query.get('g'), 10) || 2)) };
  };
})();
