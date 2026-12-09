/* =====================================================
   Contacto — formulario con validación (nombre, correo, asunto y mensaje).
   Aún no hay backend: el mensaje se guarda en este navegador.
   Para enviarlo de verdad, reemplaza el bloque "GUARDAR" por un fetch() a tu API.
   ===================================================== */
(function () {
  const K = window.Kajuol;
  document.addEventListener('DOMContentLoaded', () => {
    const $ = (id) => document.getElementById(id);
    const form = $('contact-form');
    const f = { name: $('c-name'), email: $('c-email'), subject: $('c-subject'), msg: $('c-msg') };

    Object.values(f).forEach((el) => el.addEventListener('input', () => K.setError(el, '')));
    f.subject.addEventListener('change', () => K.setError(f.subject, ''));
    const counter = $('c-count');
    f.msg.addEventListener('input', () => { counter.textContent = `${f.msg.value.length} de 600 caracteres`; });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let first = null;
      const mark = (el, msg) => { const ok = K.setError(el, msg); if (!ok && !first) first = el; };
      const name = f.name.value.trim();
      mark(f.name, name.length < 3 ? 'Escribe tu nombre completo.' : '');
      mark(f.email, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim()) ? '' : 'Escribe un correo válido, por ejemplo nombre@correo.com.');
      mark(f.subject, f.subject.value ? '' : 'Elige el motivo de tu mensaje.');
      const m = f.msg.value.trim();
      mark(f.msg, m.length < 10 ? 'Cuéntanos un poco más: el mensaje necesita al menos 10 caracteres.' : (m.length > 600 ? 'El mensaje puede tener hasta 600 caracteres.' : ''));
      if (first) { first.focus(); K.toast('Revisa los campos marcados en rojo.'); return; }

      /* GUARDAR (reemplazar por fetch a tu backend) */
      try {
        const key = 'kajuol.mensajes';
        const list = JSON.parse(localStorage.getItem(key) || '[]');
        list.push({ name, email: f.email.value.trim(), subject: f.subject.value, message: m, at: new Date().toISOString() });
        localStorage.setItem(key, JSON.stringify(list));
      } catch (err) { /* sin almacenamiento */ }

      $('form-wrap').hidden = true; $('form-ok').hidden = false;
      $('ok-name').textContent = name.split(' ')[0];
      $('form-ok').focus();
      K.toast('Mensaje enviado');
    });
    $('send-another').addEventListener('click', () => { form.reset(); counter.textContent = '0 de 600 caracteres'; $('form-ok').hidden = true; $('form-wrap').hidden = false; f.name.focus(); });
  });
})();
