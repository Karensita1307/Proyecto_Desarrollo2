/* =====================================================
   Ilustraciones de las habitaciones (SVG)
   Son ilustraciones provisionales. Para usar fotos reales, agrega
   la ruta en `photo` de cada tipo (ver README) y se mostrará la foto.
   ===================================================== */
(function () {
  const K = window.Kajuol;
  let uid = 0;

  const PAL = {
    estandar: { wall: '#F2D3C3', wall2: '#E4B9A6', floor: '#9B6A4E', blanket: '#B82B55', head: '#6B2D4B', rug: '#F5B83D' },
    familiar: { wall: '#CFE3DF', wall2: '#AFCFC9', floor: '#8B7458', blanket: '#1F6F6B', head: '#2E4F54', rug: '#F2D3C3' },
    suite: { wall: '#3A2459', wall2: '#2A1B3D', floor: '#1B1129', blanket: '#F5B83D', head: '#6B2D4B', rug: '#B82B55' },
  };

  K.roomArt = function (type) {
    const id = 'a' + (++uid);
    const P = PAL[type];

    const windowArch = (x, y, w, h) => `
      <clipPath id="c${id}"><path d="M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z"/></clipPath>
      <g clip-path="url(#c${id})">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#s${id})"/>
        <circle cx="${x + w * .3}" cy="${y + h * .66}" r="${w * .17}" fill="#FFE7A6" opacity=".95"/>
        <path d="M${x} ${y + h * .78}Q${x + w * .3} ${y + h * .56} ${x + w * .62} ${y + h * .74}T${x + w} ${y + h * .66}V${y + h}H${x}z" fill="#6B2D4B"/>
        <path d="M${x} ${y + h * .9}Q${x + w * .4} ${y + h * .72} ${x + w} ${y + h * .88}V${y + h}H${x}z" fill="#2A1B3D"/>
      </g>
      <path d="M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z" fill="none" stroke="#FFFAF6" stroke-width="7"/>
      <path d="M${x + w / 2} ${y}V${y + h}M${x} ${y + h * .5}H${x + w}" stroke="#FFFAF6" stroke-width="3" opacity=".8"/>`;

    const bed = (x, w) => {
      const top = 200; const pw = w > 190 ? (w - 42) / 2 : w - 24;
      const pillows = w > 190
        ? `<rect x="${x + 14}" y="${top + 76}" width="${pw}" height="32" rx="14" fill="#fff"/><rect x="${x + 28 + pw}" y="${top + 76}" width="${pw}" height="32" rx="14" fill="#fff"/>`
        : `<rect x="${x + 12}" y="${top + 76}" width="${pw}" height="32" rx="14" fill="#fff"/>`;
      return `
        <ellipse cx="${x + w / 2}" cy="${top + 186}" rx="${w / 2 + 8}" ry="9" fill="#000" opacity=".18"/>
        <rect x="${x + 6}" y="${top}" width="${w - 12}" height="104" rx="14" fill="${P.head}"/>
        <rect x="${x}" y="${top + 70}" width="${w}" height="80" rx="12" fill="#FFFAF6"/>
        ${pillows}
        <rect x="${x}" y="${top + 112}" width="${w}" height="58" rx="10" fill="${P.blanket}"/>
        <rect x="${x}" y="${top + 106}" width="${w}" height="14" rx="7" fill="#fff" opacity=".38"/>
        <rect x="${x + 5}" y="${top + 166}" width="${w - 10}" height="20" rx="4" fill="#4A2F25"/>`;
    };

    const lamp = (cx) => `
      <circle cx="${cx}" cy="300" r="64" fill="url(#g${id})"/>
      <rect x="${cx - 19}" y="332" width="38" height="52" rx="4" fill="${P.head}"/>
      <rect x="${cx - 2}" y="306" width="4" height="26" fill="#FFFAF6"/>
      <path d="M${cx - 17} 286h34l8 22h-50z" fill="#F5B83D"/>`;

    let scene = '';
    if (type === 'estandar') {
      scene = windowArch(110, 40, 140, 160) + floor() + rug(180, 408, 122) + bed(60, 240) + lamp(32) + lamp(328);
    } else if (type === 'familiar') {
      scene = windowArch(128, 52, 104, 148) + floor() + rug(180, 410, 150) + bed(12, 148) + bed(200, 148) + lamp(180);
    } else {
      scene = windowArch(70, 34, 220, 166)
        + `<path d="M180 0V30" stroke="#FFFAF6" stroke-width="2"/><circle cx="180" cy="22" r="40" fill="url(#g${id})"/><path d="M164 34a16 16 0 0 1 32 0z" fill="#F5B83D"/>`
        + floor() + rug(180, 408, 130) + bed(70, 220) + lamp(34) + lamp(326)
        + `<g><path d="M24 380h34l-4 26H28z" fill="#B82B55"/><path d="M41 380c-18-10-22-34-14-58 14 12 18 36 14 58zM41 380c14-12 24-30 22-54-16 14-24 34-22 54z" fill="#1F6F6B"/></g>`;
    }

    function floor() { return `<rect y="328" width="360" height="112" fill="${P.floor}"/><rect y="324" width="360" height="8" fill="${P.wall2}"/>`; }
    function rug(cx, cy, rx) { return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="20" fill="${P.rug}" opacity=".85"/>`; }

    return `<svg viewBox="0 0 360 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="w${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.wall}"/><stop offset="1" stop-color="${P.wall2}"/></linearGradient>
        <linearGradient id="s${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4B2A5E"/><stop offset=".45" stop-color="#A8456B"/><stop offset=".75" stop-color="#F08A4B"/><stop offset="1" stop-color="#F9C46B"/></linearGradient>
        <radialGradient id="g${id}"><stop offset="0" stop-color="#FFE7A6" stop-opacity=".75"/><stop offset="1" stop-color="#FFE7A6" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="360" height="440" fill="url(#w${id})"/>
      ${scene}
    </svg>`;
  };

  /* Pinta todas las ilustraciones: <div class="arch" data-art="suite"></div> */
  K.paintArt = (root) => (root || document).querySelectorAll('[data-art]').forEach((el) => {
    const type = el.dataset.art;
    const t = K.TYPES[type];
    el.innerHTML = t && t.photo ? `<img src="${t.photo}" alt="${t.name}" style="width:100%;height:100%;object-fit:cover">` : K.roomArt(type);
  });
})();
