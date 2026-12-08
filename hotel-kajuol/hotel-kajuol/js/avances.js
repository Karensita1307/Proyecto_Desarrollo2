/* =====================================================
   Avances — copiar el código de un color al tocarlo
   ===================================================== */
(function () {
  const K = window.Kajuol;
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((ok, fail) => {
      const t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy') ? ok() : fail(); } catch (e) { fail(e); }
      document.body.removeChild(t);
    });
  }
  document.addEventListener('DOMContentLoaded', () => {
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-copy]');
      if (!b) return;
      const code = b.dataset.copy;
      copy(code).then(() => K.toast(`Copiado ${code}`)).catch(() => K.toast(`No se pudo copiar. El código es ${code}`));
    });
  });
})();
