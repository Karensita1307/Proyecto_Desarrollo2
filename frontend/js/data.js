/* =====================================================
   Hotel Kajuol — datos y lógica de negocio (Conectado a NestJS)
   ===================================================== */
(function () {
  const K = (window.Kajuol = {});
  const DAY = 864e5;
  const API_URL = 'http://localhost:3000';

  /* ---------- Fechas ---------- */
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

  /* ---------- Variables que se llenarán desde la API ---------- */
  K.TYPES = {}; 
  K.TYPE_ORDER = ['estandar', 'familiar', 'suite'];
  K.ROOMS = [];
  K.API_READY = false;

  /* ---------- Cargar datos desde el backend ---------- */
  K.init = async function() {
    try {
      // 1. Cargar Tipos
      const resTypes = await fetch(`${API_URL}/rooms/types`);
      const tiposDB = await resTypes.json();
      
      const mapaIds = { 'Estándar': 'estandar', 'Familiar': 'familiar', 'Suite': 'suite' };
      
      // Datos estáticos de diseño (amenidades, camas, etc.)
      const diseno = {
        estandar: { name: 'Habitación Estándar', short: 'Estándar', beds: '1 cama queen', area: 22, blurb: 'Sencilla, silenciosa y bien iluminada.', amenities: [['snow', 'Aire acondicionado'], ['wifi', 'Wi-Fi de alta velocidad'], ['tv', 'TV de 43 pulgadas'], ['desk', 'Escritorio'], ['bath', 'Baño privado'], ['cup', 'Minibar']] },
        familiar: { name: 'Habitación Familiar', short: 'Familiar', beds: '2 camas dobles', area: 32, blurb: 'Dos camas dobles y espacio para moverse.', amenities: [['snow', 'Aire acondicionado'], ['wifi', 'Wi-Fi de alta velocidad'], ['tv', 'TV de 50 pulgadas'], ['sofa', 'Zona de estar'], ['fridge', 'Nevera'], ['bath', 'Baño amplio con ducha']] },
        suite: { name: 'Suite Kajuol', short: 'Suite', beds: '1 cama king + sofá cama', area: 48, blurb: 'Nuestra mejor vista: balcón privado.', amenities: [['sun', 'Balcón privado'], ['snow', 'Aire acondicionado'], ['wifi', 'Wi-Fi de alta velocidad'], ['tv', 'TV de 55 pulgadas'], ['bath', 'Tina de baño'], ['cup', 'Minibar y cafetera']] },
      };

      tiposDB.forEach(t => {
        const id = mapaIds[t.nombre] || t.nombre.toLowerCase();
        K.TYPES[id] = {
          id: id,
          capacity: t.capacidad,
          rate: Number(t.tarifaBase),
          ...diseno[id] // Mezclamos con el diseño
        };
      });

      // 2. Cargar Habitaciones físicas
      const resRooms = await fetch(`${API_URL}/rooms`);
      const roomsDB = await resRooms.json();
      
      K.ROOMS = roomsDB.map(r => ({
        id: r.id, // El ID de la base de datos (UUID)
        numero: r.numero,
        floor: parseInt(r.numero.charAt(0)), // Asumimos que 101 es piso 1
        type: mapaIds[r.type.nombre] || r.type.nombre.toLowerCase(),
        estadoOperativo: r.estado
      }));

      K.API_READY = true;
      console.log('✅ Catálogo conectado a Neon');
      document.dispatchEvent(new Event('datosListos'));

    } catch (error) {
      console.error('❌ Error al conectar con la API:', error);
    }
  };

  // Ejecutamos la carga automáticamente
  K.init();

  /* ---------- Temporada alta: 15 dic a 15 ene y 15 jun a 15 jul (+20 %) ---------- */
  K.SURCHARGE = 0.2;
  K.isHighSeason = (iso) => {
    const d = K.parse(iso); const m = d.getMonth() + 1; const day = d.getDate();
    return (m === 12 && day >= 15) || (m === 1 && day <= 15) || (m === 6 && day >= 15) || (m === 7 && day <= 15);
  };

  /* Cotización: noches × tarifa + recargo por cada noche en temporada alta. */
  K.quote = (typeId, inISO, outISO) => {
    if (!K.TYPES[typeId]) return { rate: 0, nights: 0, highNights: 0, subtotal: 0, surcharge: 0, total: 0 };
    const rate = K.TYPES[typeId].rate;
    const total = Math.max(0, K.nights(inISO, outISO));
    let high = 0;
    for (let i = 0; i < total; i++) if (K.isHighSeason(K.addDays(inISO, i))) high++;
    const subtotal = total * rate;
    const surcharge = Math.round(high * rate * K.SURCHARGE);
    return { rate, nights: total, highNights: high, subtotal, surcharge, total: subtotal + surcharge };
  };

  /* Validación de un rango de fechas. */
  K.checkRange = (inISO, outISO) => {
    if (!inISO) return 'Elige la fecha de llegada.';
    if (!outISO) return 'Elige la fecha de salida.';
    if (inISO < K.todayISO) return 'La fecha de llegada no puede ser anterior a hoy.';
    if (outISO <= inISO) return 'La salida debe ser al menos un día después de la llegada.';
    if (K.nights(inISO, outISO) > 30) return 'Puedes reservar hasta 30 noches seguidas.';
    return '';
  };

  /* ---------- Disponibilidad (Consulta al backend) ---------- */
  K.getFreeRooms = async (typeId, inISO, outISO) => {
    try {
      const res = await fetch(`${API_URL}/rooms/available?in=${inISO}&out=${outISO}&type=${typeId}`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn("Fallback a cálculo local por error de red");
    }
    
    // Fallback: Si la API falla, asumimos que todas están libres
    return K.ROOMS.filter(r => r.type === typeId);
  };

  /* ---------- Reservas (localStorage de respaldo) ---------- */
  const KEY = 'kajuol.reservas';
  let mem = [];
  K.store = {
    all() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return mem; } },
    save(list) { mem = list; try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} },
    find(code) { return this.all().find((r) => r.code === code.trim().toUpperCase()); },
    add(res) { const list = this.all(); list.push(res); this.save(list); },
    update(code, patch) { const list = this.all().map((r) => (r.code === code ? Object.assign({}, r, patch) : r)); this.save(list); },
  };

  K.newCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return 'KAJ-' + Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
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