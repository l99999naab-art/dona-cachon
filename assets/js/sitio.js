(() => {
  const D = window.DATOS || {}, raiz = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mezcla = (a, b, t) => a + (b - a) * t;
  /* Quien desactivó las animaciones en su equipo ve el sitio quieto.
     Para previsualizar el movimiento igual, abrir con ?movimiento=si */
  let forzar = new URLSearchParams(location.search).get('movimiento') === 'si';
  try { if (forzar) sessionStorage.movimiento = 'si'; forzar = forzar || sessionStorage.movimiento === 'si'; } catch {}
  const quieto = !forzar && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- datos de contacto ---------- */
  $$('[data-dato]').forEach(el => {
    const k = el.dataset.dato, v = (D[k] || '').trim();
    if (!v) { el.textContent = 'A confirmar'; el.classList.add('falta'); return; }
    const href = { telefono: 'tel:' + v.replace(/[^\d+]/g, ''), whatsapp: 'https://wa.me/' + v.replace(/\D/g, ''), email: 'mailto:' + v }[k];
    if (href) { const a = document.createElement('a'); a.href = href; a.textContent = k === 'whatsapp' ? 'Escribir por WhatsApp' : v; el.replaceChildren(a); }
    else el.textContent = v;
  });

  /* ---------- menú y velo desenfocado ---------- */
  const cab = $('.cabecera'), menu = $('.menu'), velo = $('.velo'), ancho = matchMedia('(min-width:1101px)');
  /* las fotos de los desplegables se cargan antes de abrirlos, sin demorar la página */
  addEventListener('load', () => { if (ancho.matches) setTimeout(() => $$('.panel img').forEach(i => { i.loading = 'eager'; }), 300); });
  const items = $$('.cabecera nav>ul>li');
  let lenis = null, reloj;
  const pintar = () => {
    const si = cab.classList.contains('movil') || items.some(i => i.classList.contains('abierto'));
    cab.classList.toggle('abierta', si); velo.classList.toggle('visible', si);
    encabezado();
  };
  const abrirMenu = si => {
    cab.classList.toggle('movil', si);
    menu.setAttribute('aria-expanded', si);
    $('span', menu).textContent = si ? 'Cerrar' : 'Menú';
    lenis ? (si ? lenis.stop() : lenis.start()) : (document.body.style.overflow = si ? 'hidden' : '');
    pintar();
  };
  const abrirPanel = item => { items.forEach(i => i.classList.toggle('abierto', i === item)); pintar(); };
  const cerrarTodo = () => { clearTimeout(reloj); abrirPanel(null); if (cab.classList.contains('movil')) abrirMenu(false); };
  items.forEach(item => {
    item.addEventListener('pointerenter', e => {
      if (!ancho.matches || e.pointerType === 'touch') return;
      clearTimeout(reloj); reloj = setTimeout(() => abrirPanel(item), items.some(i => i.classList.contains('abierto')) ? 40 : 130);
    });
    item.addEventListener('focusin', e => { if (ancho.matches && e.target.matches(':focus-visible')) abrirPanel(item); });
  });
  cab.addEventListener('pointerleave', () => { if (ancho.matches) { clearTimeout(reloj); reloj = setTimeout(() => abrirPanel(null), 180); } });
  cab.addEventListener('focusout', e => { if (ancho.matches && !cab.contains(e.relatedTarget)) abrirPanel(null); });
  menu.addEventListener('click', () => abrirMenu(!cab.classList.contains('movil')));
  velo.addEventListener('click', cerrarTodo);
  $$('nav a', cab).forEach(a => a.addEventListener('click', cerrarTodo));
  addEventListener('keydown', e => { if (e.key === 'Escape' && cab.classList.contains('abierta')) { const m = cab.classList.contains('movil'); cerrarTodo(); if (m) menu.focus(); } });
  ancho.addEventListener('change', cerrarTodo);
  addEventListener('pageshow', e => e.persisted && cerrarTodo());

  /* ---------- formulario → WhatsApp ---------- */
  const form = $('form');
  if (form) {
    const pide = new URLSearchParams(location.search).get('necesita');
    const op = pide && $$('[name=necesita]', form).find(i => i.dataset.clave === pide);
    if (op) op.checked = true;
    /* una pregunta por vez; sin JavaScript se ve el formulario entero */
    const tramos = $$('.tramo', form), marcas = $$('.avance i', form), aviso = $('.estado', form);
    const atras = $('.atras', form), sigue = $('.siguiente', form), envia = $('.enviar', form), ultimo = tramos.length - 1;
    let tramo = 0, espera;
    const ir = (n, foco = true) => {
      clearTimeout(espera);
      form.style.setProperty('--lado', n < tramo ? -1 : 1);
      tramo = lim(n, 0, ultimo);
      tramos.forEach((t, i) => { t.classList.toggle('actual', i === tramo); t.inert = i !== tramo; });
      marcas.forEach((m, i) => m.classList.toggle('hecho', i <= tramo));
      $('.avance', form).setAttribute('aria-label', `Pregunta ${tramo + 1} de ${tramos.length}`);
      atras.hidden = !tramo; sigue.hidden = tramo === ultimo; envia.hidden = tramo !== ultimo;
      aviso.textContent = '';
      if (!foco) return;
      const campo = $('input[type=text],textarea', tramos[tramo]);
      (campo && matchMedia('(pointer:fine)').matches ? campo : tramos[tramo]).focus({ preventScroll: true });
    };
    const sinNombre = () => {
      if (form.elements.nombre.value.trim()) return false;
      if (tramo !== 2) ir(2);
      $('.falta-nombre', form).textContent = 'Escribí tu nombre para que sepamos quién consulta.'; form.elements.nombre.focus({ preventScroll: true });
      return true;
    };
    form.elements.nombre.addEventListener('input', () => { $('.falta-nombre', form).textContent = ''; });
    const avanzar = () => { if (tramo === 2 && sinNombre()) return; ir(tramo + 1); };
    form.noValidate = true; form.classList.add('por-pasos');
    tramos.forEach(t => { t.tabIndex = -1; });
    $('.avance', form).hidden = false;
    atras.addEventListener('click', () => ir(tramo - 1));
    sigue.addEventListener('click', avanzar);
    /* al tocar una opción pasa sola a la siguiente; con teclado se avanza con el botón */
    form.addEventListener('click', e => {
      if (e.detail && e.target.closest('.opciones label')) { clearTimeout(espera); espera = setTimeout(avanzar, 380); }
    });
    ir(0, false);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (tramo < ultimo) { avanzar(); return; }
      if (sinNombre()) return;
      const f = new FormData(form);
      f.set('nombre', f.get('nombre').trim()); f.set('mensaje', f.get('mensaje').trim());
      const estado = $('.estado', form), num = (D.whatsapp || '').replace(/\D/g, '');
      if (!num) { estado.textContent = 'El WhatsApp de la residencia todavía no está disponible en esta página.'; console.warn('Falta cargar el WhatsApp en assets/js/datos.js'); return; }
      const texto = [`Hola, soy ${f.get('nombre')}.`, 'Quiero coordinar una visita a la Residencia Doña Cachón.',
        f.get('persona') && `Es para: ${f.get('persona')}.`, f.get('necesita') && `Necesita: ${f.get('necesita')}.`, f.get('mensaje')].filter(Boolean).join('\n');
      estado.textContent = 'Abrimos WhatsApp con tu mensaje listo. Solo falta que lo envíes.';
      window.open(`https://wa.me/${num}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
    });
  }

  /* ---------- encabezado ---------- */
  const nocturna = cab.classList.contains('en-noche');
  let previo = scrollY;
  function encabezado() {
    const y = scrollY, firme = y > 60;
    cab.classList.toggle('firme', firme);
    cab.classList.toggle('en-noche', nocturna && !firme && !cab.classList.contains('abierta'));
    if (Math.abs(y - previo) > 6) { cab.classList.toggle('oculta', y > previo && y > innerHeight * .6); previo = y; }
  }

  if (quieto) { addEventListener('scroll', encabezado, { passive: true }); encabezado(); return; }

  /* ---------- movimiento ---------- */
  raiz.classList.add('anima', 'arranque'); // sin transiciones hasta el primer cuadro
  requestAnimationFrame(() => requestAnimationFrame(() => raiz.classList.remove('arranque')));
  if (window.Lenis) {
    lenis = new Lenis({ lerp: .085, wheelMultiplier: .95 });
    const paso = t => { lenis.raf(t); requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  }

  const ojo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); ojo.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  $$('.sube').forEach(el => ojo.observe(el));

  const abrir = $('.abrir');
  const ingreso = $('.ingreso'), pasos = $$('.paso');
  const cuidados = $$('.cuidado'), deriva = $$('[data-deriva]');
  const avance = el => { const r = el.getBoundingClientRect(); return lim(-r.top / (r.height - innerHeight)); };
  const suave = t => t * t * (3 - 2 * t);

  const dibujar = () => {
    const H = innerHeight, W = raiz.clientWidth;
    encabezado();

    deriva.forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > H + 100) return;
      el.style.transform = `translate3d(0,${((r.top + r.height / 2 - H / 2) * +el.dataset.deriva).toFixed(1)}px,0)`;
    });

    if (abrir) {
      const p = avance(abrir), t = suave(lim(p / .72));
      const w = Math.min(W * .78, H * .66), h = Math.min(H * .62, w * 1.05), base = H * .95, techo = w * .31;
      const x1 = mezcla((W - w) / 2, 0, t), x2 = W - x1, b = mezcla(base, H, t);
      const ap = mezcla(base - h, -1, t), ho = mezcla(base - h + techo, -1, t);
      $('.abrir-foto', abrir).style.clipPath = `polygon(${W / 2}px ${ap}px,${x2}px ${ho}px,${x2}px ${b}px,${x1}px ${b}px,${x1}px ${ho}px)`;
      const e0 = Math.max(w / W, h / H) * 1.04, y0 = base - h / 2 - H / 2;
      $('.abrir-foto img', abrir).style.transform = `translateY(${mezcla(y0, 0, t)}px) scale(${mezcla(e0, 1, t)})`;
      const antes = $('.abrir-antes', abrir); antes.style.opacity = 1 - lim(p / .22); antes.style.transform = `translateY(${-p * 160}px)`;
      abrir.style.setProperty('--velo', lim((p - .45) / .25));
      const tx = lim((p - .62) / .2); abrir.style.setProperty('--texto', tx);
      $('.abrir-despues', abrir).style.visibility = tx > 0 ? 'visible' : 'hidden';
    }

    if (ingreso) {
      const p = avance(ingreso), v = $('.pasos').getBoundingClientRect();
      const t = pasos.map((_, i) => i ? suave(lim((p - (i === 1 ? .06 : .54)) / .4)) : 1);
      pasos.forEach((c, i) => {
        const borde = (v.width - c.offsetWidth) / 2; // ancho que asoma de cada tarjeta en espera
        c.style.setProperty('--x', ((1 - t[i]) * (v.width - borde * 3)).toFixed(1) + 'px');
        c.classList.toggle('tapada', (t[i + 1] || 0) > .6 || t[i] < .4);
      });
    }

    cuidados.forEach((c, i) => {
      const sig = cuidados[i + 1]; if (!sig) return;
      const r = sig.getBoundingClientRect(), cerca = lim(1 - (r.top - 88) / (H - 88));
      c.style.setProperty('--e', (1 - cerca * .045).toFixed(4));
    });
  };
  /* enlaces a una parte de la página: las secciones fijas necesitan su posición real */
  const destino = id => {
    const el = id && document.getElementById(id); if (!el) return null;
    const tope = e => e.getBoundingClientRect().top + scrollY;
    if (pasos.includes(el)) return tope(ingreso) + (ingreso.offsetHeight - innerHeight) * pasos.indexOf(el) / 2;
    if (cuidados.includes(el)) { const i = cuidados.indexOf(el); return tope(el.parentElement) - 88 + cuidados.slice(0, i).reduce((s, c) => s + c.offsetHeight + 24, 0); }
    if (id === 'formulario' && ancho.matches) return 0; // en escritorio ya se ve entero desde arriba
    return tope(el) - 70;
  };
  const viajar = (id, ya) => { const y = destino(id); if (y === null) return false; lenis ? lenis.scrollTo(y, { immediate: ya, force: true }) : scrollTo(0, y); return true; };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const u = new URL(a.href); if (u.pathname !== location.pathname || a.classList.contains('saltar')) return;
    if (viajar(u.hash.slice(1))) { e.preventDefault(); history.pushState(null, '', u.hash); }
  });
  /* tarjetas del ingreso: borde visible, dedo y teclado */
  if (ingreso) {
    const ir = (i, ya) => pasos[i] && viajar(pasos[i].id, ya);
    pasos.forEach((c, i) => {
      c.addEventListener('click', e => { if (c.classList.contains('tapada')) { e.preventDefault(); ir(i); } });
      c.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) ir(i, true); });
    });
    let x0, y0;
    const zona = $('.pasos');
    zona.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    zona.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      ir(Math.round(avance(ingreso) * 2) + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }
  if (location.hash) addEventListener('load', () => requestAnimationFrame(() => viajar(location.hash.slice(1), true)));

  let pendiente = false;
  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(() => { pendiente = false; dibujar(); }); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  addEventListener('load', pedir);
  dibujar();
})();
