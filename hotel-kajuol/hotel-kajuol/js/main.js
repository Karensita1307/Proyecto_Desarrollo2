/* =====================================================
   Hotel Kajuol — comportamiento común a todas las páginas
   ===================================================== */
(function () {
  const K = window.Kajuol;

  /* Icono desde el sprite del HTML */
  K.icon = (name) => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;

  /* Aviso emergente */
  let toastEl; let toastTimer;
  K.toast = (msg) => {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3800);
  };

  /* Campos de fecha enlazados: la salida siempre es posterior a la llegada */
  K.bindDates = (inEl, outEl, onChange) => {
    inEl.min = K.todayISO;
    const sync = (fromIn) => {
      if (inEl.value) outEl.min = K.addDays(inEl.value, 1);
      if (fromIn && inEl.value && (!outEl.value || outEl.value <= inEl.value)) outEl.value = K.addDays(inEl.value, 2);
      if (onChange) onChange();
    };
    inEl.addEventListener('change', () => sync(true));
    outEl.addEventListener('change', () => sync(false));
    sync(false);
  };

  /* Mensajes de error accesibles en un campo */
  K.setError = (input, msg) => {
    const box = document.getElementById(input.id + '-err');
    if (box) box.textContent = msg || '';
    if (msg) { input.setAttribute('aria-invalid', 'true'); } else { input.removeAttribute('aria-invalid'); }
    return !msg;
  };

  document.addEventListener('DOMContentLoaded', () => {
    K.paintArt();

    /* Cabecera: se vuelve sólida al bajar (solo en páginas con hero) */
    const header = document.querySelector('.site-header');
    const hasHero = document.body.classList.contains('has-hero');
    const nav = document.getElementById('nav');
    const toggle = document.querySelector('.nav-toggle');
    const update = () => {
      const open = nav && nav.classList.contains('open');
      header.classList.toggle('is-solid', !hasHero || window.scrollY > 24 || open);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });

    /* Menú móvil */
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
        update();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('open')) { toggle.click(); toggle.focus(); }
      });
      nav.addEventListener('click', (e) => { if (e.target.closest('a') && nav.classList.contains('open')) toggle.click(); });
    }
  });
})();
