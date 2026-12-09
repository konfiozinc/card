/* ═══════════════════════════════════════════════════════════════════════
   KONFÍO ZINC · assets/js/main.js
   JavaScript GLOBAL compartido por todas las páginas del sitio.

   Módulos:
     00. Utilidades (selector, escape, rutas relativas, analytics)
     01. Partículas de fondo (canvas del hero)
     02. Header con efecto scroll + menú móvil + desplegable de servicios
     03. Animaciones al hacer scroll (reveal con IntersectionObserver)
     04. Contadores animados para métricas
     05. Modales (caso de portafolio con caso de estudio, video, listado)
     06. FAQ acordeón
     07. Filtros de portafolio
     08. Video promocional "lite" (el iframe se inyecta al hacer clic)
     09. Formulario de contacto (validación + envío al Worker `/leads`)
     10. Botón "volver arriba"
     11. Eventos de tracking (CTA WhatsApp, formulario) para GA4
     12. Agente IA flotante (backend Gemini + respaldo local por reglas)

   No usa librerías externas. Debe cargarse con <script defer>.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── 00. UTILIDADES ────────────────────────────────────────────────── */

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var escapeHtml = function (s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  };

  var normalize = function (s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  };

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Raíz del sitio: "." en la raíz y ".." en subcarpetas (servicios/, blog/, portafolio/).
     Permite que el mismo JS construya enlaces internos correctos desde cualquier página. */
  var BASE = document.documentElement.getAttribute('data-base') || '.';
  var siteUrl = function (p) { return BASE + '/' + String(p).replace(/^\/+/, ''); };

  /* URL absoluta de una página (para canonical, compartir, etc.) */
  var SITE_ORIGIN = 'https://konfiozinc.github.io/card/';
  var absoluteUrl = function (p) { return SITE_ORIGIN + String(p).replace(/^\/+/, ''); };

  /* A3.3 · src de ESTE archivo, capturado mientras se ejecuta. En un script
     `defer`, document.currentScript solo es válido durante la ejecución del
     propio archivo, no más tarde, cuando se crea el banner. Sirve para
     resolver assets/css/consentimiento.css con `new URL(...)`: así la ruta
     sale bien en la raíz, en subcarpetas (blog/, servicios/) y bajo el
     prefijo /card/ de GitHub Pages, sin tocar ningún HTML. */
  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || '';

  var WHATSAPP = 'https://wa.me/573206411340';

  /* ── 11-A. TRACKING (GA4) ───────────────────────────────────────────
     Envía eventos a Google Analytics 4 (gtag.js carga en el <head> de cada
     página con el ID G-0JKTZNMPWX). Nunca envía datos personales: solo la
     etiqueta de origen del clic. Si GA4 no carga, no rompe nada. */
  var track = function (eventName, params) {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, Object.assign({ transport_type: 'beacon' }, params || {}));
      }
    } catch (e) { /* silencioso: el tracking nunca debe romper la página */ }
  };
  window.kzTrack = track;

  /* ── BLOQUE A2 · CONSENTIMIENTO DE MEDICIÓN (GA4) ────────────────────
     KZ-AGENCIA-AUDIT A1 retiró el snippet inline de GA4 de las 36 páginas
     comerciales, porque se ejecutaba antes de cualquier consentimiento.
     Desde aquí, gtag.js es el ÚNICO punto de carga y solo se inyecta cuando
     el usuario acepta. Sin decisión (o con decisión caducada) no se mide y
     se muestra una barra informativa al final del documento, en el flujo
     normal: al ocupar espacio real no puede tapar ningún control.

     Clave de localStorage: `kz_medicion` = {"v":"si"|"no","ts":<epoch ms>}.
     Validez: 365 días; pasado ese plazo se vuelve a preguntar. */
  var CLAVE_MEDICION = 'kz_medicion';
  var DIAS_VALIDEZ_MEDICION = 365;
  var GA4_ID = 'G-0JKTZNMPWX';

  /* ── Rutas AUTORIZADAS a medir: 36 páginas ────────────────────────────
     8 de la raíz + 3 patrones de carpeta (blog/ 10 + portafolio/ 12 +
     servicios/ 6). Las otras 31 páginas del sitio NO miden nunca: paneles,
     demos, 404 y la página legal. La lista vive aquí, no en el HTML, porque
     A1 retiró los snippets y no queda marcador en las páginas.
     Se usan patrones de carpeta a propósito: un artículo nuevo del blog
     hereda la medición sin tocar código. */
  var RUTAS_GA4 = [
    'index.html', 'recursos.html',   /* A3 */
    'aliados.html', 'blog.html',
    'contacto.html', 'gracias.html',
    'nosotros.html', 'portafolio.html',
    'precios.html', 'servicios.html',

    'blog/agentes-ia-atencion-24-7.html', 'blog/catalogos-y-menus-digitales.html',
    'blog/como-elegir-agencia-digital-medellin.html', 'blog/cuanto-cuesta-pagina-web-colombia.html',
    'blog/index.html', 'blog/menu-digital-para-restaurantes.html',
    'blog/que-es-codigo-qr-dinamico.html', 'blog/tarjeta-digital-para-medicos.html',
    'blog/tarjeta-digital-vs-instagram.html', 'blog/tarjetas-digitales-star-pro-elite.html',

    'portafolio/agentes-ia.html', 'portafolio/catalogos-digitales.html',
    'portafolio/codigos-qr.html', 'portafolio/colsabor.html',
    'portafolio/dta-abogados.html', 'portafolio/el-titi.html',
    'portafolio/landing-pages.html', 'portafolio/make-up.html',
    'portafolio/menus-digitales.html', 'portafolio/nandy-nails.html',
    'portafolio/postres-snoopy.html', 'portafolio/tarjetas-digitales.html',

    'servicios/agentes-ia.html', 'servicios/catalogos-digitales.html',
    'servicios/codigos-qr.html', 'servicios/landing-pages.html',
    'servicios/menus-digitales.html', 'servicios/tarjetas-digitales.html',

    /* A4 · las 2 páginas comerciales que hasta ahora no cargaban este archivo.
       Siguen siendo rutas EXACTAS: nada de comodines. Con estas dos la lista
       cubre las 40 páginas comerciales del sitio. */
    'cotizacion.html', 'soluciones.html'
  ];

  /* Normalización de la ruta. El sitio se sirve en /card/ (GitHub Pages de
     proyecto), así que location.pathname llega como '/card/contacto.html'.
     Método elegido: QUITAR EL PREFIJO del subdirectorio y comparar contra la
     lista en forma relativa a la raíz del sitio. No se incluye el prefijo en
     la lista porque en local (http://127.0.0.1:PUERTO/contacto.html) no
     existiría y la comparación fallaría en las pruebas. */
  function rutaNormalizada() {
    var p = (window.location && window.location.pathname) || '';
    p = p.replace(/\/card\//, '/');   /* GitHub Pages de proyecto */
    p = p.replace(/^\/+/, '');        /* raíz relativa */
    if (p === '' || p.slice(-1) === '/') p = p + 'index.html';
    return p;
  }

  /* ¿La página actual tiene permiso para medir? */
  function medicionAutorizada() {
    var ruta = rutaNormalizada();
    for (var i = 0; i < RUTAS_GA4.length; i++) {
      var autorizada = RUTAS_GA4[i];
      if (autorizada.slice(-1) === '/') {
        if (ruta.indexOf(autorizada) === 0) return true;   /* patrón de carpeta */
      } else if (ruta === autorizada) return true;          /* ruta exacta */
    }
    return false;
  }

  /* Idempotente: dos llamadas no duplican la etiqueta. */
  function initGA4() {
    try {
      if (document.querySelector('script[data-kz-ga4]')) return true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      /* KZ-AGENCIA A3.1 · En gracias.html el page_view se apaga: la conversión
         se mide con un evento propio (generate_lead), no con una vista de página
         más. En el resto de rutas la vista se envía como siempre. */
      var esGracias = rutaNormalizada() === 'gracias.html';
      window.gtag('config', GA4_ID, {
        send_page_view: !esGracias,
        cookie_flags: 'SameSite=None;Secure'
      });
      var s = document.createElement('script');
      s.async = true;
      s.setAttribute('data-kz-ga4', '1');
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4_ID);
      document.head.appendChild(s);
      return true;
    } catch (e) { return false; /* la medición nunca debe romper la página */ }
  }

  /* Devuelve 'si', 'no' o null. Null = sin decisión, ilegible, corrupta o
     caducada. Ante CUALQUIER anomalía se devuelve null, que significa «preguntar
     y no medir»: el sitio nunca activa GA4 por un estado dudoso. */
  function leerDecisionMedicion() {
    try {
      var crudo = window.localStorage.getItem(CLAVE_MEDICION);
      if (!crudo) return null;
      var valor = null, ts = null;
      if (crudo.charAt(0) === '{') {
        var o;
        try { o = JSON.parse(crudo); } catch (e) { return null; }   /* JSON roto */
        if (!o || typeof o !== 'object') return null;
        valor = o.v;
        ts = o.ts;
      } else {
        /* compatibilidad con una decisión guardada como texto plano */
        valor = crudo;
      }
      if (valor !== 'si' && valor !== 'no') return null;            /* «quizas», etc. */
      /* A3.3 · F2 · Sin marca de tiempo fiable NO hay decisión válida.
         Antes, un registro con forma de objeto pero SIN `ts` se colaba por la
         rama que solo rechazaba los no numéricos, y valía para siempre sin
         caducidad. Ahora `undefined`, `null`, NaN, ≤0, futuro o más de 365
         días devuelven null: se vuelve a preguntar y GA4 queda bloqueado.
         Esto incluye el formato heredado en texto plano («si» suelto), que
         tampoco trae marca: se preguntará una vez más y se guardará con `ts`. */
      if (typeof ts !== 'number' || !isFinite(ts) || ts <= 0) return null;
      var dias = (Date.now() - ts) / 86400000;
      if (dias < 0) return null;                                    /* futuro: reloj dudoso */
      if (dias > DIAS_VALIDEZ_MEDICION) return null;                /* caducada */
      return valor;
    } catch (e) { return null; }   /* localStorage inaccesible (SecurityError) */
  }

  function guardarDecisionMedicion(valor) {
    try {
      window.localStorage.setItem(CLAVE_MEDICION, JSON.stringify({ v: valor, ts: Date.now() }));
    } catch (e) { /* navegación privada: se pregunta en cada carga */ }
  }

  /* ══ A3.3 · F1 · la hoja del aviso y sus dos respaldos ════════════════
     El bloque `.kz-cookies` vivía en assets/css/styles.css, que la PORTADA no
     carga (usa premium-assets/styles.css). Por eso en la portada el aviso salía
     sin estilar: botones de 27 px y el header fijo interceptando el clic, es
     decir, imposible de aceptar. Ahora el bloque vive en su propia hoja, que se
     inyecta desde aquí, y hay un respaldo en línea por si la hoja no llega. */
  function urlHojaConsentimiento() {
    try {
      var base = SCRIPT_SRC || siteUrl('assets/js/main.js');
      return new URL('../css/consentimiento.css', base).href;
    } catch (e) {
      return siteUrl('assets/css/consentimiento.css');
    }
  }

  function cargarHojaConsentimiento(alFallo) {
    try {
      /* Idempotente: si otra llamada ya la insertó, no se duplica. */
      if (document.querySelector('link[href*="consentimiento.css"]')) return;
      var hoja = document.createElement('link');
      hoja.rel = 'stylesheet';
      hoja.href = urlHojaConsentimiento();
      hoja.setAttribute('data-kz-consentimiento', '');
      hoja.onerror = function () { try { if (alFallo) alFallo(); } catch (e) {} };
      document.head.appendChild(hoja);
    } catch (e) { try { if (alFallo) alFallo(); } catch (x) {} }
  }

  /* Respaldo MÍNIMO, aplicado siempre. Solo propiedades que la hoja NO cambia
     en sus media queries: así no pisa el diseño móvil de las páginas donde ya
     funcionaba, y tapa el hueco de la portada. */
  function respaldoMedicion(barra) {
    try {
      var cabecera = document.querySelector('.site-header, [data-header], header');
      var s = barra.style;
      s.setProperty('position', 'relative');
      s.setProperty('z-index', '1001');            /* por encima del header (1000) */
      s.setProperty('background', 'var(--kz-surface, #101C35)');
      s.setProperty('color', 'var(--kz-text, #ffffff)');
      s.setProperty('border-top', '2px solid var(--kz-cyan, #00E5FF)');
      /* Si la cabecera está fuera del flujo (fixed / sticky / absolute) puede
         taparlo: se mide SU altura real en vez de confiar en --header-h, que la
         portada no define. Si NO hay cabecera flotante (cotizacion.html y
         soluciones.html, las 2 de A4), no hay nada que despejar y el margen se
         anula: sin esto quedaba una banda de 72 px sobre el aviso. */
      var pos = '';
      if (cabecera) { try { pos = window.getComputedStyle(cabecera).position; } catch (e) {} }
      var alto = cabecera ? Math.round(cabecera.getBoundingClientRect().height || 0) : 0;
      if (pos && pos !== 'static' && alto > 0) s.setProperty('margin-top', alto + 'px');
      else s.setProperty('margin-top', '0');
      var botones = barra.querySelectorAll('.kz-cookies__btn');
      for (var i = 0; i < botones.length; i++) {
        botones[i].style.setProperty('min-height', '44px');   /* objetivo táctil */
        botones[i].style.setProperty('min-width', '96px');
      }
    } catch (e) { /* el aviso nunca debe romper la página */ }
  }

  /* Respaldo COMPLETO: solo si la hoja no carga (404, red caída, hosting que la
     bloquee). Reproduce el diseño de consentimiento.css para que el aviso siga
     siendo legible y operable sin ningún archivo externo. */
  function respaldoMedicionCompleto(barra) {
    try {
      var s = barra.style;
      s.setProperty('display', 'flex');
      s.setProperty('flex-wrap', 'wrap');
      s.setProperty('align-items', 'center');
      s.setProperty('justify-content', 'space-between');
      s.setProperty('gap', '12px 20px');
      s.setProperty('padding', '14px 20px');
      s.setProperty('font-size', '.9rem');
      s.setProperty('line-height', '1.5');
      var texto = barra.querySelector('.kz-cookies__texto');
      if (texto) {
        texto.style.setProperty('margin', '0');
        texto.style.setProperty('max-width', '70ch');
        texto.style.setProperty('flex', '1 1 320px');
      }
      var enlace = barra.querySelector('.kz-cookies__texto a');
      if (enlace) {
        enlace.style.setProperty('color', '#00E5FF');
        enlace.style.setProperty('text-decoration', 'underline');
      }
      var acciones = barra.querySelector('.kz-cookies__acciones');
      if (acciones) {
        acciones.style.setProperty('display', 'flex');
        acciones.style.setProperty('gap', '10px');
        acciones.style.setProperty('flex', '0 0 auto');
        acciones.style.setProperty('margin-left', 'auto');
      }
      var botones = barra.querySelectorAll('.kz-cookies__btn');
      for (var i = 0; i < botones.length; i++) {
        var b = botones[i];
        b.style.setProperty('padding', '0 18px');
        b.style.setProperty('border-radius', '999px');
        b.style.setProperty('border', '1.5px solid transparent');
        b.style.setProperty('font', 'inherit');
        b.style.setProperty('font-weight', '700');
        b.style.setProperty('cursor', 'pointer');
        b.style.setProperty('white-space', 'nowrap');
        if (b.getAttribute('data-kz-medicion') === 'si') {
          b.style.setProperty('background', '#00E5FF');
          b.style.setProperty('color', '#050B14');
        } else {
          b.style.setProperty('background', 'transparent');
          b.style.setProperty('color', '#ffffff');
          b.style.setProperty('border-color', '#52678F');
        }
      }
    } catch (e) { /* idem */ }
  }

  /* Barra informativa en el flujo del documento, al PRINCIPIO del <body>. */
  function crearBannerMedicion() {
    var barra = document.createElement('div');
    barra.className = 'kz-cookies';
    barra.setAttribute('role', 'region');
    barra.setAttribute('aria-label', 'Aviso de cookies de medición');

    var p = document.createElement('p');
    p.className = 'kz-cookies__texto';
    p.appendChild(document.createTextNode(
      'Usamos cookies de medición (Google Analytics) para saber cómo se usa el sitio y mejorarlo. ' +
      'No las usamos para publicidad ni para vender datos. '
    ));
    var enlace = document.createElement('a');
    enlace.href = absoluteUrl('politica-privacidad.html');  /* absoluta: vale desde cualquier subcarpeta */
    enlace.textContent = 'Política de privacidad';
    p.appendChild(enlace);
    p.appendChild(document.createTextNode('.'));

    var acciones = document.createElement('div');
    acciones.className = 'kz-cookies__acciones';
    [['no', 'Rechazar', 'kz-cookies__btn kz-cookies__btn--ghost'],
     ['si', 'Aceptar', 'kz-cookies__btn kz-cookies__btn--ok']].forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = d[2];
      b.setAttribute('data-kz-medicion', d[0]);
      b.textContent = d[1];
      acciones.appendChild(b);
    });

    barra.appendChild(p);
    barra.appendChild(acciones);
    /* A3.3 · F1: primero el respaldo mínimo (siempre), y la hoja propia con su
       respaldo completo por si no llega a cargar. */
    respaldoMedicion(barra);
    cargarHojaConsentimiento(function () { respaldoMedicionCompleto(barra); });
    /* Se inserta al PRINCIPIO del <body>, no al final. Medido: al final queda
       por debajo del pie (~19.000 px en contacto.html) y el FAB del chat, que es
       `position: fixed`, interceptaba el clic sobre «Aceptar». Al principio:
       se ve al entrar, empuja el contenido en vez de taparlo y ningún flotante
       puede quedarle encima. */
    document.body.insertBefore(barra, document.body.firstChild);
    return barra;
  }

  /* Dos lógicas SEPARADAS, a propósito:
       · el BANNER respeta la decisión guardada en todo el sitio (si ya
         decidió, no reaparece; si no hay decisión válida, se muestra);
       · la MEDICIÓN (initGA4) solo se activa si `kz_medicion === 'si'` Y la
         ruta está en RUTAS_GA4. En las 31 páginas restantes no se activa
         nunca, ni siquiera con consentimiento guardado. */
  function iniciarConsentimiento() {
    var decision = leerDecisionMedicion();
    if (decision === 'si') {
      if (medicionAutorizada()) initGA4();   /* solo en las 36 autorizadas */
      return;                                /* ya decidió: sin banner */
    }
    if (decision === 'no') return;           /* ya rechazó: ni banner ni medición */

    /* Sin decisión, corrupta, inaccesible o caducada → banner y GA4 bloqueado. */
    var barra = crearBannerMedicion();
    barra.addEventListener('click', function (e) {
      var boton = e.target.closest('[data-kz-medicion]');
      if (!boton) return;
      var valor = boton.getAttribute('data-kz-medicion');
      guardarDecisionMedicion(valor);
      barra.parentNode && barra.parentNode.removeChild(barra);
      if (valor === 'si' && medicionAutorizada()) initGA4();
    });
  }

  /* Etiqueta de origen de un clic de WhatsApp (sin datos personales) */
  function origenWhatsApp(a) {
    try {
      if (a.classList.contains('wa-float')) return 'boton_flotante';
      if (a.classList.contains('kz-wa-btn')) return 'mini_chat';
      if (a.closest('.kz-fab-chat')) return 'mini_chat';
      if (a.closest('.plan')) return 'plan';
      if (a.closest('.hero')) return 'hero';
      if (a.closest('header') || a.closest('.nav')) return 'nav';
      if (a.closest('footer')) return 'footer';
      if (a.closest('[class*="cta"], #contacto')) return 'cta_final';
      return 'otro';
    } catch (e) { return 'otro'; }
  }

  /* Clic en cualquier enlace de WhatsApp. Delegado en document para cubrir
     también el botón que el mini-chat crea en tiempo de ejecución. */
  document.addEventListener('click', function (e) {
    var a = (e.target && e.target.closest) ? e.target.closest('a[href*="wa.me"], .wa-float') : null;
    if (!a) return;
    track('click_whatsapp', {
      event_category: 'engagement',
      event_label: origenWhatsApp(a),
      value: 1
    });
  });

  /* Nombre del plan a partir de su tarjeta */
  function clavePlan(card) {
    try {
      var nombre = card.querySelector('.plan-name');
      var partes = normalize(nombre ? nombre.textContent : '').trim().split(/\s+/).filter(Boolean);
      var ultima = partes.length ? partes[partes.length - 1].replace(/[^a-z0-9]+/g, '_') : '';
      return ultima ? 'plan_' + ultima : 'plan';
    } catch (e) { return 'plan'; }
  }

  /* Botones de los planes: "Hablar con un asesor" y "Solicitar información" */
  $$('.plan').forEach(function (card) {
    var clave = clavePlan(card);
    card.querySelectorAll('a').forEach(function (a) {
      var texto = normalize(a.textContent || '');
      if (texto.indexOf('asesor') !== -1) {
        a.addEventListener('click', function () {
          track('talk_advisor', { event_category: 'conversion', event_label: clave, value: 1 });
        });
      } else if (texto.indexOf('solicitar') !== -1 || texto.indexOf('informaci') !== -1) {
        a.addEventListener('click', function () {
          track('request_info', { event_category: 'conversion', event_label: clave, value: 1 });
        });
      }
    });
  });

  /* ── 01. PARTÍCULAS DE FONDO ───────────────────────────────────────── */
  var canvas = $('#particles');
  if (canvas && !reducedMotion) {
    var ctx = canvas.getContext('2d');
    var W, H, particles = [];
    var COLORS = ['rgba(240,180,41,', 'rgba(0,229,255,', 'rgba(249,115,22,'];

    function resize() {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    }
    function init() {
      resize();
      var count = Math.min(70, Math.floor(W / 18));
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: Math.random() * 1.6 + 0.4,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          c: COLORS[Math.floor(Math.random() * COLORS.length)],
          a: Math.random() * 0.5 + 0.15
        });
      }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.c + p.a + ')';
        ctx.fill();
      }
      requestAnimationFrame(draw);
    }
    init();
    window.addEventListener('resize', init);
    draw();
  }

  /* ── 02. HEADER, MENÚ MÓVIL Y SUBMENÚ DE SERVICIOS ─────────────────── */
  var header = $('#header');
  var navToggle = $('#navToggle');
  var navLinks = $('#navLinks');

  function onScroll() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 20);
    var backTop = $('#backTop');
    if (backTop) backTop.classList.toggle('show', window.scrollY > 500);
    programarProteccionCta();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* KZ-FIX-004 · Un control fijo no debe interceptar un CTA que pasa por
     debajo. La clase solo cambia visibilidad/puntero, no la geometría; así la
     medición sigue siendo estable mientras se desplaza la página. El chat
     abierto es un diálogo iniciado por la persona y se mantiene visible. */
  var ajusteCtaPendiente = false;
  function seVeParaProteccion(el) {
    if (!el) return false;
    var s = window.getComputedStyle(el);
    var r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
  }
  function intersecan(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }
  function protegerCtaDeFlotantes() {
    ajusteCtaPendiente = false;
    var acciones = $$('a.btn, a.button, button.btn, button.button, form button[type="submit"], input[type="submit"]')
      .filter(function (el) { return !el.closest('.kz-fab-wrapper') && seVeParaProteccion(el); });
    $$('.kz-fab-wrapper, .back-top').forEach(function (flotante) {
      var chatAbierto = flotante.classList.contains('kz-fab-wrapper') && !!flotante.querySelector('.kz-fab-chat.open');
      var conFoco = flotante.matches(':focus-within');
      var caja = flotante.getBoundingClientRect();
      var invade = !chatAbierto && !conFoco && acciones.some(function (accion) {
        return intersecan(caja, accion.getBoundingClientRect());
      });
      flotante.classList.toggle('kz-fab-evitar-cta', invade);
    });
  }
  function programarProteccionCta() {
    if (ajusteCtaPendiente) return;
    ajusteCtaPendiente = true;
    window.requestAnimationFrame(protegerCtaDeFlotantes);
  }
  window.addEventListener('resize', programarProteccionCta);
  window.addEventListener('load', programarProteccionCta, { once: true });
  programarProteccionCta();

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      /* KZ-AI-004N · marca el menú abierto en el body para que el widget del
         chat se oculte (misma convención que la portada premium). */
      document.body.classList.toggle('menu-open', open);
      var icon = navToggle.querySelector('i');
      if (icon) icon.className = open ? 'fas fa-times' : 'fas fa-bars';
    });
    /* Cierra el menú al elegir un enlace (excepto el que abre el submenú) */
    $$('#navLinks a').forEach(function (a) {
      a.addEventListener('click', function () {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('menu-open');
        var icon = navToggle.querySelector('i');
        if (icon) icon.className = 'fas fa-bars';
      });
    });
    /* KZ-AI-004N · Escape cierra el menú y devuelve el foco al botón. */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !navLinks.classList.contains('open')) return;
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('menu-open');
      var icon = navToggle.querySelector('i');
      if (icon) icon.className = 'fas fa-bars';
      navToggle.focus();
    });
  }

  /* Desplegable de servicios: en móvil se abre con el botón de la flecha */
  $$('.nav-sub-toggle').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var item = btn.closest('.nav-item');
      if (!item) return;
      var isOpen = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      /* En escritorio el submenú se muestra con hover; aquí forzamos visibilidad */
      var sub = item.querySelector('.nav-sub');
      if (sub && window.innerWidth >= 1024) sub.classList.toggle('kz-sub-abierto', !!isOpen);
    });
  });
  /* Cierra el submenú de escritorio al hacer clic fuera */
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.nav-item')) return;
    $$('.nav-sub').forEach(function (s) { s.classList.remove('kz-sub-abierto'); });
  });

  /* ── 03. REVEAL ON SCROLL ──────────────────────────────────────────── */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('vis'); revealObs.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { revealObs.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('vis'); });
  }

  /* ── 04. CONTADORES ANIMADOS ───────────────────────────────────────── */
  function animateCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var dur = 1600, start = performance.now();
    function step(now) {
      var p = Math.min((now - start) / dur, 1);
      el.textContent = Math.floor((1 - Math.pow(1 - p, 3)) * target).toLocaleString('es-CO');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var counterObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { animateCounter(e.target); counterObs.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    $$('.counter').forEach(function (el) { counterObs.observe(el); });
  } else {
    $$('.counter').forEach(function (el) {
      el.textContent = (parseInt(el.getAttribute('data-count'), 10) || 0).toLocaleString('es-CO');
    });
  }

  /* ── 05. MODALES ───────────────────────────────────────────────────── */
  var modal = $('#modal');
  var modalTitle = $('#modalTitle');
  var modalBody = $('#modalBody');
  var modalClose = $('#modalClose');
  var lastFocused = null;

  function openModal(html, title) {
    if (!modal) return;
    lastFocused = document.activeElement;
    modalBody.innerHTML = html;
    modalTitle.textContent = title || 'Proyecto';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('kz-scroll-lock');
    if (modalClose) modalClose.focus();
  }
  function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modalBody.innerHTML = '';
    document.body.classList.remove('kz-scroll-lock');
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }
  /* Expone openModal para otros módulos del propio archivo */
  window.kzOpenModal = openModal;

  /* Casos de portafolio: ficha de caso de estudio completa.
     Atributos soportados en el botón:
       data-title, data-img, data-url   (básicos)
       data-sector, data-challenge, data-solution, data-result, data-testimonial, data-metrics */
  $$('[data-open-modal]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var title = btn.getAttribute('data-title') || 'Proyecto';
      var img = btn.getAttribute('data-img') || '';
      var url = btn.getAttribute('data-url') || '';
      var sector = btn.getAttribute('data-sector') || '';
      var challenge = btn.getAttribute('data-challenge') || '';
      var solution = btn.getAttribute('data-solution') || '';
      var result = btn.getAttribute('data-result') || '';
      var testimonial = btn.getAttribute('data-testimonial') || '';
      var metrics = (btn.getAttribute('data-metrics') || '').split('|').filter(Boolean);

      var html = '';
      if (img) html += '<img src="' + escapeHtml(img) + '" alt="' + escapeHtml(title) + '" loading="lazy">';

      if (challenge || solution || result || testimonial || metrics.length) {
        html += '<div class="modal-case">';
        if (sector) html += '<p class="case-study-sector">' + escapeHtml(sector) + '</p>';
        if (metrics.length) {
          html += '<div class="case-metrics">';
          metrics.forEach(function (m) { html += '<span class="chip">' + escapeHtml(m.trim()) + '</span>'; });
          html += '</div>';
        }
        if (challenge) html += '<h4>El desafío</h4><p>' + escapeHtml(challenge) + '</p>';
        if (solution) html += '<h4>La solución</h4><p>' + escapeHtml(solution) + '</p>';
        if (result) html += '<h4>El resultado</h4><p>' + escapeHtml(result) + '</p>';
        if (testimonial) html += '<blockquote>“' + escapeHtml(testimonial) + '”</blockquote>';
        html += '</div>';
      }

      if (url) {
        html += '<div class="modal-actions"><a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Ver proyecto en vivo <i class="fas fa-arrow-up-right-from-square"></i></a></div>';
      }
      openModal(html, title);
    });
  });

  /* Video promocional en modal (botones con id="videoBtn" o [data-video]) */
  function videoModal() {
    openModal(
      '<iframe src="https://www.youtube.com/embed/ndRhGLFUlLA?autoplay=1" title="Video promocional KONFÍO ZINC" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture" allowfullscreen></iframe>',
      'Video promocional'
    );
  }
  $$('#videoBtn, [data-video]').forEach(function (b) { b.addEventListener('click', videoModal); });

  /* Listado completo de proyectos publicados (botón "Ver todos") */
  var PROJECTS = [
    /* [AUTO] Generado desde datos/proyectos-corporativa.json (41 fichas).
       No editar a mano: se regenera con docs/misiones/RECONCILIACION-CORPORATIVA/17-sincronizar-listado.mjs */
    ['Carolina Carelli — Decoración de fiestas y eventos', 'https://konfiozinc.github.io/decoradora_de_fiestas/'],
    ['Dra. Amanda Méndez — Cirujana dentista', 'https://konfiozinc.github.io/cirujana_dentista/'],
    ['EL TITI — Restaurante de comidas rápidas', 'https://konfiozinc.github.io/eltiti/'],
    ['Colsabor — Comida saludable', 'https://konfiozinc.github.io/colsabor/'],
    ['Abogados DTA — Firma jurídica', 'https://konfiozinc.github.io/abogados-dta/'],
    ['Nandy Nails — Uñas y manicure', 'https://konfiozinc.github.io/nandy-nails/'],
    ['NP Style — Salón de belleza', 'https://konfiozinc.github.io/np-style/'],
    ['Mega Express — Demostración de internet', 'https://konfiozinc.github.io/mega-express/'],
    ['Calixto Acordeón Mágico — Música y espectáculos', 'https://konfiozinc.github.io/calixto_acordeon_magico/'],
    ['Quiromasajes GAP — Salud y bienestar', 'https://konfiozinc.github.io/quiromasajes-gap/'],
    ['NBC Company — Comercio de utensilios', 'https://konfiozinc.github.io/nbc-company/'],
    ['NutrDrink — Productos nutricionales', 'https://konfiozinc.github.io/nutridrink/'],
    ['Adopta Pets — Adopción responsable de mascotas', 'https://konfiozinc.github.io/adopta/'],
    ['DTA Chanclas — Catálogo digital y emprendimiento', 'https://konfiozinc.github.io/proyecto-dta/'],
    ['SAMEM — Seguridad en el hogar', 'https://konfiozinc.github.io/samem/'],
    ['Deicy Buitrago — Administración de propiedad horizontal', 'https://konfiozinc.github.io/deicy-buitrago/'],
    ['Make-up — Nicole Montalvo · Belleza integral', 'https://konfiozinc.github.io/make-up/'],
    ['UneFibra — Internet por fibra óptica', 'https://konfiozinc.github.io/unefibra/'],
    ['UneFibra SAS — Tarjeta digital del equipo comercial', 'https://konfiozinc.github.io/unefibra-card/'],
    ['Konfio Sports — Demostración deportiva', 'https://konfiozinc.github.io/konfio-sports/'],
    ['Postres Snoopy — Postres artesanales con pedido por WhatsApp', 'https://konfiozinc.github.io/postres/'],
    ['PlatoScan — Calorías y macros con una foto (app web instalable)', 'https://konfiozinc.github.io/platoscan/'],
    ['Pangea — Coordinación sin conexión para comunidades aisladas', 'https://konfiozinc.github.io/pangea/'],
    ['Tarjeta Pre — La tarjeta digital de KONFÍO ZINC', 'https://konfiozinc.github.io/tarjetapre/'],
    ['Red CaliNet — Landing page de streaming, tecnología, seguros y trámites', 'https://konfiozinc.github.io/redcalinet/'],
    ['BIG MAIK — Menú digital de parrilla con carrito', 'https://konfiozinc.github.io/bigmaik/'],
    ['Brosty Papas — Hamburguesas y salchipapas artesanales', 'https://konfiozinc.github.io/brosty-papas/'],
    ['Calzados ISA Arenas — Catálogo mayorista de calzado', 'https://konfiozinc.github.io/isa-arenas/'],
    ['Carnicería La Milagrosa — Tarjeta digital con servicios', 'https://konfiozinc.github.io/carniceria_la_milagrosa/'],
    ['Carranga — Agrupación musical profesional', 'https://konfiozinc.github.io/the-big-bang-carranga/'],
    ['COMANDO — Sonido y pickup para eventos', 'https://konfiozinc.github.io/comando/'],
    ['David Andrés Gutiérrez — Ventas y avalúos', 'https://konfiozinc.github.io/dg_ventas_avaluos/'],
    ['DondeCompro — Centro de acceso comercial', 'https://konfiozinc.github.io/dondecompro/'],
    ['Fabián Rincón C. — Abogado · FRC Alianza Legal', 'https://konfiozinc.github.io/fcr_alianza_legal/'],
    ['Fumig Master — Manejo integrado de plagas', 'https://konfiozinc.github.io/fumig_master/'],
    ['Fumigación Monterrey — Control de plagas', 'https://konfiozinc.github.io/fumigaciones-monterrey/'],
    ['Gael Pineda — Multiservicios y lotes campestres', 'https://konfiozinc.github.io/gp/'],
    ['Juliana Zapata A. — Century 21 Radial', 'https://konfiozinc.github.io/century_21_radial/'],
    ['La Cañada Style — Peluquería profesional', 'https://konfiozinc.github.io/ca-ada_style/'],
    ['Lizeth Lozano — Contadora pública', 'https://konfiozinc.github.io/lizeth_lozano/'],
    ['PRORED · FEDPAZCO — Red de profesionales', 'https://konfiozinc.github.io/prored_fedpazco/'],
  ];

  $$('#verTodosBtn, [data-all-projects]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var html = '<div style="display:grid;gap:.5rem;">';
      PROJECTS.forEach(function (p) {
        html += '<a href="' + p[1] + '" target="_blank" rel="noopener noreferrer" style="display:flex;justify-content:space-between;align-items:center;gap:1rem;padding:.7rem 1rem;border:1px solid var(--border);border-radius:10px;background:rgba(255,255,255,.02);font-size:.9rem;color:var(--fg);">' +
          escapeHtml(p[0]) + ' <i class="fas fa-arrow-up-right-from-square" style="color:var(--kz-cyan);flex-shrink:0;"></i></a>';
      });
      html += '</div>';
      openModal(html, 'Todos los proyectos (' + PROJECTS.length + ')');
    });
  });

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    modal.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab') {
        var focusable = modal.querySelectorAll('button, [href], iframe');
        if (!focusable.length) return;
        var first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ── 06. FAQ ACORDEÓN ──────────────────────────────────────────────── */
  $$('.faq-question').forEach(function (q) {
    q.addEventListener('click', function () {
      var item = q.closest('.faq-item');
      if (!item) return;
      var wasOpen = item.classList.contains('open');
      $$('.faq-item.open').forEach(function (i) {
        i.classList.remove('open');
        var iq = i.querySelector('.faq-question');
        if (iq) iq.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) { item.classList.add('open'); q.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ── 07. FILTROS DE PORTAFOLIO ─────────────────────────────────────── */
  var filterBtns = $$('[data-filter]');
  if (filterBtns.length) {
    var items = $$('[data-category]');
    var empty = $('.portfolio-empty');

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter');
        filterBtns.forEach(function (b) { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');

        var visible = 0;
        items.forEach(function (it) {
          var cats = (it.getAttribute('data-category') || '').split(/\s+/);
          var show = (f === 'all' || cats.indexOf(f) !== -1);
          it.hidden = !show;
          if (show) visible++;
        });
        if (empty) empty.hidden = visible !== 0;
        track('filter_portfolio', { filter: f, results: visible });
      });
    });
  }

  /* ── 08. VIDEO PROMOCIONAL "LITE" ──────────────────────────────────────
     El iframe de YouTube solo se carga cuando el usuario hace clic en el
     póster: mejora el rendimiento (Core Web Vitals) sin perder el video. */
  $$('.video-poster').forEach(function (poster) {
    poster.addEventListener('click', function () {
      var id = poster.getAttribute('data-video-id') || 'ndRhGLFUlLA';
      var title = poster.getAttribute('data-video-title') || 'Video promocional KONFÍO ZINC';
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube.com/embed/' + id + '?autoplay=1&rel=0';
      iframe.title = title;
      iframe.setAttribute('allow', 'accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture');
      iframe.setAttribute('allowfullscreen', '');
      poster.parentNode.appendChild(iframe);
      poster.remove();
      track('play_video', { video_id: id });
    });
  });

  /* ── 09. FORMULARIO DE CONTACTO ────────────────────────────────────────
     Validación en JS y envío al Worker `/leads` (KZ-SEC-002). El mensaje de
     éxito solo aparece si el Worker confirma `saved:true`; si falla, se avisa
     de que los datos NO se han recibido y se ofrece WhatsApp. No se guarda
     nada en el navegador. */
  var form = $('#contactForm');
  if (form) {
    var successBox = form.querySelector('.form-success');
    var errorBox = form.querySelector('.form-error-box');

    function showBox(box, html) {
      if (!box) return;
      box.innerHTML = html;
      box.classList.add('show');
    }
    function clearErrors() {
      $$('.form-group', form).forEach(function (g) { g.classList.remove('has-error'); });
      $$('.invalid', form).forEach(function (i) { i.classList.remove('invalid'); });
      if (successBox) successBox.classList.remove('show');
      if (errorBox) errorBox.classList.remove('show');
    }

    /* Campos obligatorios y su regla de validación */
    var RULES = [
      { id: 'nombre', test: function (v) { return v.trim().length >= 2; }, msg: 'Escribe tu nombre completo.' },
      { id: 'email', test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }, msg: 'Escribe un correo válido.' },
      { id: 'telefono', test: function (v) { return v.replace(/[^0-9]/g, '').length >= 7; }, msg: 'Escribe un teléfono válido (mínimo 7 dígitos).' },
      { id: 'servicio', test: function (v) { return v.trim().length > 0; }, msg: 'Selecciona el servicio que te interesa.' },
      { id: 'mensaje', test: function (v) { return v.trim().length >= 10; }, msg: 'Cuéntanos un poco más (mínimo 10 caracteres).' }
    ];

    /* Validación en vivo: limpia el error en cuanto el campo es correcto */
    RULES.forEach(function (r) {
      var el = document.getElementById(r.id);
      if (!el) return;
      el.addEventListener('input', function () {
        var group = el.closest('.form-group');
        if (r.test(el.value)) {
          el.classList.remove('invalid');
          if (group) group.classList.remove('has-error');
        }
      });
      el.addEventListener('blur', function () {
        if (el.value.trim() === '') return;
        var group = el.closest('.form-group');
        var ok = r.test(el.value);
        el.classList.toggle('invalid', !ok);
        if (group) group.classList.toggle('has-error', !ok);
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearErrors();

      var valid = true, firstBad = null;
      RULES.forEach(function (r) {
        var el = document.getElementById(r.id);
        if (!el) return;
        var ok = r.test(el.value);
        el.classList.toggle('invalid', !ok);
        var group = el.closest('.form-group');
        if (group) {
          group.classList.toggle('has-error', !ok);
          var err = group.querySelector('.field-error');
          if (err) err.textContent = r.msg;
        }
        if (!ok) { valid = false; if (!firstBad) firstBad = el; }
      });

      if (!valid) {
        if (firstBad) firstBad.focus();
        showBox(errorBox, '⚠️ Revisa los campos marcados en rojo para poder enviar tu mensaje.');
        track('form_error', { form: 'contacto' });
        return;
      }

      var btn = form.querySelector('button[type="submit"]');
      var original = btn ? btn.innerHTML : '';
      if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando…'; }

      var next = form.getAttribute('data-thanks') || siteUrl('gracias.html');

      /* KZ-QA-001 · El formulario estándar tiene UN SOLO destino: el Worker
         `/leads`. Antes existía aquí una rama «Formspree» que enviaba los datos
         a cualquier `action` del HTML que no fuera un marcador, y `contacto.html`
         declaraba un endpoint FICTICIO: sin JavaScript, o si el marcador
         cambiaba, los datos personales se habrían enviado a un tercero. Se
         eliminó la rama entera: no hay ninguna vía que saque los datos del
         circuito seguro (Worker → cuenta de servicio). */
      /* KZ-CRM-032 · Sin autorización del titular no se envía nada. La casilla
         llega vacía y el formulario no la reclama: se corta aquí, antes de
         cualquier petición. */
      var casilla = document.getElementById('consentimiento');
      if (!casilla || casilla.checked !== true) {
        if (casilla) casilla.focus();
        /* El botón ya se había deshabilitado arriba: se devuelve a su estado. */
        if (btn) { btn.disabled = false; btn.innerHTML = original; }
        showBox(errorBox, '⚠️ Marca la autorización para poder enviar tu solicitud.');
        track('form_error', { form: 'contacto' });
        return;
      }

      var lead = {
        fecha: new Date().toISOString(),
        nombre: (document.getElementById('nombre') || {}).value || '',
        email: (document.getElementById('email') || {}).value || '',
        telefono: (document.getElementById('telefono') || {}).value || '',
        servicio: (document.getElementById('servicio') || {}).value || '',
        mensaje: (document.getElementById('mensaje') || {}).value || '',
        consentimiento: !!((document.getElementById('consentimiento') || {}).checked)
      };

      /* KZ-SEC-002: el formulario estándar también pasa por el Worker `/leads`
         (límite por IP + dedup + escritura con cuenta de servicio). El mensaje
         de éxito solo aparece si el Worker confirma `saved:true`. */
      var WORKER_LEADS = 'https://calm-heart-6828.konfiozinc.workers.dev/leads';
      var envio = fetch(WORKER_LEADS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: lead.nombre, email: lead.email, telefono: lead.telefono,
          servicio: lead.servicio, mensaje: lead.mensaje, website: '',
          consentimiento: lead.consentimiento === true
        })
      }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      }).then(function (j) {
        if (!j || j.saved !== true) throw new Error('no-confirmado');
        track('form_submit', { event_category: 'conversion', event_label: 'contacto', value: 1, form: 'contacto', method: 'worker' });
        /* KZ-AGENCIA A3.1 · Señal de conversión para gracias.html: un TOKEN
           único de un solo uso (no un flag booleano), para poder distinguir
           varios envíos dentro de la misma sesión. Se escribe SOLO aquí, cuando
           el Worker ya confirmó saved:true. Si el almacenamiento falla (cuota,
           SecurityError), el envío y el redirect siguen y solo se pierde la
           conversión: el formulario NUNCA se rompe por esto. */
        try {
          var tok = (window.crypto && typeof window.crypto.randomUUID === 'function')
            ? window.crypto.randomUUID()
            : 'kz-' + Date.now() + '-' + Math.random().toString(36).slice(2);
          window.sessionStorage.setItem('kz_lead_pending', JSON.stringify({ token: tok, ts: Date.now() }));
        } catch (e) { /* conversión perdida: almacenamiento inaccesible */ }
      });

      envio.then(function () {
        setTimeout(function () {
          if (btn) { btn.disabled = false; btn.innerHTML = original; }
          showBox(successBox, '✅ ¡Mensaje enviado! Te contactaremos muy pronto. También puedes escribirnos ya por <a href="' + WHATSAPP + '" target="_blank" rel="noopener noreferrer">WhatsApp</a>.');
          form.reset();
          /* Redirige a la página de confirmación (configurable con data-redirect="false") */
          if (form.getAttribute('data-redirect') !== 'false') {
            setTimeout(function () { window.location.href = next; }, 1400);
          }
        }, 500);
      }).catch(function () {
        if (btn) { btn.disabled = false; btn.innerHTML = original; }
        /* KZ-QA-001 · Si el envío falla NO se guarda nada en el navegador.
           Antes se acumulaba cada solicitud fallida —nombre, correo, teléfono y
           mensaje— en `localStorage['kz_leads']`, donde quedaba indefinidamente
           en el equipo del visitante y contradecía lo que promete
           `politica-privacidad.html`. El mensaje es explícito: los datos no se
           dan por recibidos, y se ofrece el canal directo. */
        showBox(errorBox, 'No pudimos registrar tu solicitud: <strong>tus datos no se han guardado</strong>. Escríbenos por <a href="' + WHATSAPP + '" target="_blank" rel="noopener noreferrer" style="color:var(--kz-cyan);text-decoration:underline;">WhatsApp</a> o al correo konfiozinc@gmail.com.');
        track('form_error', { form: 'contacto', reason: 'worker' });
      });
    });
  }

  /* ── 10. VOLVER ARRIBA ─────────────────────────────────────────────── */
  $$('#backTop, [data-back-top]').forEach(function (b) {
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }); });
  });

  /* ── 12. AGENTE IA FLOTANTE ────────────────────────────────────────── */
  var chat = $('#kzFabChat');
  var toggleBtn = $('#kzFabToggle');
  var closeBtn = $('#kzFabClose');
  var chatBody = $('#kzFabBody');
  var chatInput = $('#kzFabInput');
  var chatSend = $('#kzFabSend');
  var chatChips = $('#kzFabChips');
  /* KZ-AI-004N · puntero fino = ratón de escritorio. En táctil no se enfoca el
     campo al abrir (el teclado virtual taparía parte del panel). */
  var esPunteroFino = !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);

  /* KZ-AI-004O · pantalla completa en móvil. La altura y el desplazamiento
     reales los aporta `visualViewport`, que en Android e iOS sí cambia cuando
     aparece el teclado; `dvh` queda sólo como respaldo. Se escriben dos
     variables CSS en el documento (no estilos en línea), así que no se choca
     con la CSP de la portada. */
  var vvChat = window.visualViewport || null;
  function esPantallaCompleta() {
    return !!(window.matchMedia && window.matchMedia('(max-width: 640px)').matches);
  }
  function ajustarViewport() {
    if (!esPantallaCompleta()) {
      document.documentElement.style.removeProperty('--kz-vv-height');
      document.documentElement.style.removeProperty('--kz-vv-top');
      return;
    }
    var alto = (vvChat && vvChat.height) ? vvChat.height : window.innerHeight;
    var arriba = (vvChat && typeof vvChat.offsetTop === 'number') ? vvChat.offsetTop : 0;
    document.documentElement.style.setProperty('--kz-vv-height', Math.round(alto) + 'px');
    document.documentElement.style.setProperty('--kz-vv-top', Math.round(arriba) + 'px');
  }
  if (vvChat) {
    vvChat.addEventListener('resize', ajustarViewport);
    vvChat.addEventListener('scroll', ajustarViewport);
  }
  window.addEventListener('resize', ajustarViewport);
  window.addEventListener('orientationchange', ajustarViewport);

  /* KZ-AI-004O · el fondo no se desplaza con el chat abierto y la página vuelve
     exactamente a su posición al cerrarlo. */
  var posicionGuardada = 0;
  var bloqueoAplicado = false;
  function bloquearFondo() {
    posicionGuardada = window.scrollY || window.pageYOffset || 0;
    if (!esPantallaCompleta() || bloqueoAplicado) return;
    bloqueoAplicado = true;
    document.body.classList.add('kz-scroll-lock', 'kz-scroll-fijo');
    document.body.style.setProperty('--kz-scroll-y', (-posicionGuardada) + 'px');
  }
  function liberarFondo() {
    if (!bloqueoAplicado) return;
    bloqueoAplicado = false;
    document.body.classList.remove('kz-scroll-lock', 'kz-scroll-fijo');
    document.body.style.removeProperty('--kz-scroll-y');
    window.scrollTo(0, posicionGuardada);
  }

  if (chat && toggleBtn && chatBody) {
    var isOpen = false;
    var history = [];
    var WA_URL = WHATSAPP + '?text=Hola%2C%20quiero%20una%20cotizaci%C3%B3n%20gratis%20para%20mi%20negocio';
    var BACKEND_URL = 'https://calm-heart-6828.konfiozinc.workers.dev';
    var INACTIVIDAD_MS = 5 * 60 * 1000; // borrar historial por inactividad

    /* ── Identidad del widget · KZ-AI-004O: nombre oficial ZINC ── */
    var NOMBRE_AGENTE = 'ZINC · Asesor virtual';
    var nameEl = document.querySelector('#kzFabChat .kz-name');
    if (nameEl) nameEl.innerHTML = NOMBRE_AGENTE;
    var statusEl = document.querySelector('#kzFabChat .kz-status');
    if (statusEl) statusEl.innerHTML = '<span class="kz-dot" aria-hidden="true"></span> En línea';
    var avatarEl = document.querySelector('#kzFabChat .kz-avatar');
    if (avatarEl) avatarEl.textContent = 'KZ';
    /* Etiquetas accesibles del cierre y del disparador: también dicen ZINC. */
    if (closeBtn) closeBtn.setAttribute('aria-label', 'Cerrar el chat de ZINC');
    if (toggleBtn) toggleBtn.setAttribute('aria-label', 'Abrir el chat de ZINC');
    chat.setAttribute('aria-label', NOMBRE_AGENTE);

    /* Chips de respuesta rápida: etiqueta corta visible, mensaje completo en
       data-msg y una clave corta en data-key para el evento agent_chip_click. */
    var CHIPS = [
      { label: '💰 Ver precios',      msg: 'Ver precios y planes',       key: 'ver_precios' },
      { label: '🪪 Mini Web',         msg: 'Quiero una Mini Web',        key: 'mini_web' },
      { label: '🍽️ Menú digital',     msg: 'Quiero un menú digital',     key: 'menu_digital' },
      { label: '📖 Catálogo',          msg: 'Quiero un catálogo digital', key: 'catalogo' },
      { label: '🚀 Landing page',      msg: 'Quiero una landing page',    key: 'landing_page' },
      { label: '📱 Código QR',         msg: 'Quiero un código QR',        key: 'codigo_qr' },
      { label: '🤖 Agente IA',         msg: 'Quiero un agente IA',        key: 'agente_ia' },
      { label: '👤 Asesor humano',     msg: 'Hablar con un asesor humano', key: 'asesor_humano' }
    ];
    /* KZ-AI-004N · un único control «Explorar servicios» abre las ocho opciones
       en un panel flotante sobre el historial. Ninguna opción se elimina y la
       conversación conserva todo el alto que antes ocupaban los botones fijos. */
    var SERVICIOS_PANEL_ID = 'kzServiciosPanel';
    function renderChips() {
      if (!chatChips) return;
      chatChips.innerHTML =
        '<div class="kz-chips-barra">' +
          '<button type="button" class="kz-explorar" data-explorar aria-expanded="false" aria-controls="' + SERVICIOS_PANEL_ID + '">' +
            '<span>Explorar servicios</span><span class="kz-explorar-flecha" aria-hidden="true">▾</span>' +
          '</button>' +
        '</div>' +
        '<div class="kz-servicios" id="' + SERVICIOS_PANEL_ID + '">' +
          '<div class="kz-servicios-cab"><span>Servicios y opciones</span><button type="button" data-cerrar-servicios aria-label="Cerrar opciones">✕</button></div>' +
          '<div class="kz-servicios-lista">' +
            CHIPS.map(function (c) {
              return '<button type="button" data-msg="' + c.msg + '" data-key="' + c.key + '">' + c.label + '</button>';
            }).join('') +
          '</div>' +
        '</div>';
      /* Etiqueta accesible con el número de opciones disponibles. */
      updateChips();
    }
    function abrirServicios(si) {
      if (!chatChips) return;
      var panel = chatChips.querySelector('.kz-servicios');
      var boton = chatChips.querySelector('[data-explorar]');
      var abierto = (typeof si === 'boolean') ? si : !(panel && panel.classList.contains('is-open'));
      if (panel) panel.classList.toggle('is-open', abierto);
      if (boton) boton.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      if (abierto) {
        var primero = chatChips.querySelector('.kz-servicios-lista button');
        if (primero) primero.focus();
      } else if (boton && document.activeElement && chatChips.contains(document.activeElement)) {
        boton.focus();
      }
    }
    function updateChips() {
      if (!chatChips) return;
      var left = chatChips.querySelectorAll('.kz-servicios-lista button[data-msg]').length;
      var boton = chatChips.querySelector('[data-explorar]');
      if (boton) {
        boton.disabled = left === 0;
        boton.setAttribute('aria-label', left ? ('Explorar servicios, ' + left + ' opciones') : 'Sin opciones disponibles');
      }
    }
    renderChips();

    /* Anillo pulsante + burbuja "¿Te ayudo?" */
    if (toggleBtn) {
      var ring = document.createElement('span');
      ring.className = 'kz-ring';
      ring.setAttribute('aria-hidden', 'true');
      toggleBtn.appendChild(ring);
      var bubble = document.createElement('span');
      bubble.className = 'kz-bubble';
      bubble.textContent = '¿Te ayudo?';
      toggleBtn.appendChild(bubble);
      var bubbleShowing = false;
      function showBubble() {
        if (bubbleShowing) return;
        bubbleShowing = true;
        bubble.classList.add('show');
        setTimeout(function () { bubble.classList.remove('show'); bubbleShowing = false; }, 3000);
      }
      setTimeout(showBubble, 800);
      setInterval(showBubble, 10000);
    }

    /* Historial sin persistencia: vive solo en memoria y se borra al cerrar
       el widget, al recargar la página o tras 5 minutos de inactividad. */
    var lastActivity = Date.now();
    function resetConversacion() {
      history = [];
      chatBody.innerHTML = '';
      if (chat) chat.classList.remove('is-teclado');
      /* KZ-AI-004P · una respuesta que llegue después ya no pertenece a esta
         conversación: se invalida la petición en curso y se libera el estado. */
      peticionActual++;
      enviando = false;
      if (chatSend) chatSend.disabled = false;
      renderChips();
      lastActivity = Date.now();
    }

    function formatBotText(text) {
      var s = escapeHtml(text);
      s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/\n/g, '<br>');
      s = s.replace(/(^|<br>)\s*[-•]\s+/g, '$1• ');
      s = s.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
      return s;
    }
    /* KZ-AI-004N · desplazamiento inteligente: una respuesta nueva baja el
       historial SOLO si el visitante está al final. Si está releyendo mensajes
       anteriores, su posición no se le mueve de golpe. */
    function cercaDelFinal() {
      if (!chatBody) return true;
      return (chatBody.scrollHeight - chatBody.scrollTop - chatBody.clientHeight) < 48;
    }
    function alFinal(forzar) {
      if (chatBody && (forzar || cercaDelFinal())) chatBody.scrollTop = chatBody.scrollHeight;
    }
    function addMessage(text, sender) {
      var pegado = cercaDelFinal();
      var div = document.createElement('div');
      div.className = 'kz-msg ' + (sender === 'user' ? 'kz-msg-user' : 'kz-msg-bot');
      if (sender === 'bot') { div.innerHTML = formatBotText(text); }
      else { div.textContent = text; }
      var t = document.createElement('div');
      t.className = 'kz-msg-time';
      t.textContent = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
      div.appendChild(t);
      chatBody.appendChild(div);
      alFinal(sender === 'user' ? true : pegado);
    }
    function showTyping() {
      var pegado = cercaDelFinal();
      var div = document.createElement('div');
      div.className = 'kz-msg-typing';
      div.id = 'kzTyping';
      div.innerHTML = '<span></span><span></span><span></span>';
      chatBody.appendChild(div);
      alFinal(pegado);
    }
    function hideTyping() { var el = document.getElementById('kzTyping'); if (el) el.remove(); }
    function showWhatsAppButton() {
      if (document.querySelector('.kz-wa-btn')) return;
      var a = document.createElement('a');
      a.href = WA_URL; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.className = 'kz-wa-btn'; a.textContent = '💬 CONTINUAR POR WHATSAPP';
      var wrap = document.createElement('div');
      wrap.classList.add('kz-fila-acciones');
      wrap.appendChild(a);
      chatBody.appendChild(wrap);
      /* KZ-AI-004N · respeta la posición: si el visitante está releyendo
         mensajes anteriores, este CTA no le mueve la vista. */
      alFinal(false);
      track('ia_whatsapp_cta');
    }

    /* Respaldo local por reglas si el backend no responde */
    function getLocalResponse(userMsg) {
      var q = normalize(userMsg);
      var has = function (arr) { return arr.some(function (k) { return q.indexOf(k) !== -1; }); };

      /* Responder los plazos antes de detectar productos o sectores. */
      if (has(['entrega', 'tiempo', 'cuanto tarda', 'cuanto tardan', 'tardan', 'tarda', 'cuando', 'demora', 'rapido'])) {
        if (has(['landing', 'pagina web', 'paginas web'])) {
          if (has(['eco'])) return { text: 'Las landing pages ECO tardan de 5 a 7 días hábiles; SMART y POWER, de 7 a 10 días hábiles, tras recibir toda la información y el pago.', cta: true };
          if (has(['smart', 'power'])) return { text: 'Las landing pages SMART y POWER tardan de 7 a 10 días hábiles, tras recibir toda la información y el pago.', cta: true };
          return { text: 'Las landing pages tardan de 5 a 10 días hábiles (ECO: 5–7; SMART y POWER: 7–10), tras recibir toda la información y el pago.', cta: true };
        }
        if (has(['agente ia', 'agentes ia', 'asistente ia', 'asistentes ia', 'chatbot']) || /\bia\b/.test(q)) {
          return { text: 'Los agentes IA se entregan según el plan: Esencial 3–5 días hábiles, Negocio 5–7 días hábiles, Premium hasta 10 días hábiles, tras recibir toda la información y el pago.', cta: true };
        }
        if (has(['tarjeta', 'tarjetas', 'menu', 'menus', 'catalogo', 'catalogos', 'qr', 'codigo qr'])) {
          return { text: 'Las Mini Webs, menús, catálogos y códigos QR tardan de 24 a 48 horas hábiles, tras recibir toda la información y el pago.', cta: true };
        }
        return { text: 'Tarjetas, menús, catálogos y códigos QR: 24–48 horas hábiles. Agentes IA: 3–10 días hábiles según el plan. Landing pages: 5–10 días hábiles. En todos los casos, tras recibir la información completa y el pago.', cta: true };
      }

      if (/(^|\s)unas(\s|$)/.test(q) && !/dudas/.test(q)) {
        return { text: '¡Perfecto! 👋 Para tu sector tenemos este ejemplo real:\nhttps://konfiozinc.github.io/nandy-nails/\n\n📌 ¿Ya manejas redes sociales para tu negocio?', cta: false };
      }
      /* ── Intencion de precios (el cliente tambien dice "paquete") ───────────────────────────────────────
         Debe ir ANTES de la regla de tarjetas: "cuánto cuesta" + "tarjeta"
         es una pregunta de precio, no de producto. */
      if (has(['cuanto cuesta', 'cuanto vale', 'precio', 'precios', 'cuesta', 'costo', 'valor', 'tarifa', 'presupuesto'])
          && has(['tarjeta', 'tarjetas'])) {
        return { text: 'Las Mini Web van desde $49.900 💳:\n\n• Mini Web Básica $49.900 — tu presentación: contacto, WhatsApp, redes, ubicación y QR.\n• Mini Web Pro $99.900 — añade catálogo o menú, precios y galería.\n\nLas dos tienen precio de desarrollo acordado; publicación y dominio propio se especifican antes de contratar. ¿Te recomiendo una según tu negocio?', cta: true };
      }
      if (has(['paquete', 'paquetes', 'todo en uno', 'combo'])) { // verificar-precios:ok (es la palabra que escribe el cliente, no una oferta)
        return { text: 'Tenemos 2 Mini Webs 🎯:\n\n• Mini Web Básica $49.900 — contacto, redes, ubicación y QR.\n• Mini Web Pro $99.900 ⭐ la más pedida — catálogo o menú, galería y botón de pedido.\n\n\nPrecio por desarrollo; publicación, dominio y servicios externos se detallan en la propuesta. Otros servicios (landing, catálogo, menú, QR o agente IA) se cotizan.\n\n¿Cuál encaja mejor con tu negocio?', cta: true };
      }

      /* ── Programa de aliados ────────────────────────────────────────
         Va DESPUÉS de las reglas de producto (para no secuestrar consultas
         de cliente) pero ANTES de las de sector: así "quiero ganar
         recomendando tarjetas" o "cuánto gano si vendo una tarjeta" caen
         aquí y no en la ficha del producto.
         Fuente: PROGRAMA_ALIADOS.md. Las tablas públicas están en aliados.html.
         Regla del documento: las comisiones NO se negocian en el chat; toda
         negociación se deriva a Darwin por WhatsApp. */
      if (has(['aliado', 'aliados', 'distribuidor', 'distribuidores', 'revender', 'reventa',
               'referido', 'referidos', 'comision', 'comisiones', 'ingreso extra',
               'ganar dinero', 'gano dinero', 'ganar plata', 'ganar con', 'ser socio',
               'marca blanca', 'afiliado', 'afiliados',
               'comprar al por mayor', 'al por mayor', 'por mayor'])
          || (has(['ganar', 'ganancia', 'gano', 'margen']) && has(['tarjeta', 'tarjetas', 'vender', 'venda', 'vendo', 'vendiendo']))) {
        return { text: '¡Sí! Tenemos un programa de aliados para que ganes vendiendo nuestras Mini Webs 🤝\n\n*Opción 1 · Distribuidor* (la más rentable)\nCompras a precio de aliado y vendes al precio que quieras:\n• Bronce (1 a 4 ventas/mes) · 30% → Básica $34.930 · Pro $69.930\n• Plata (5 a 9) · 40% → Básica $29.940 · Pro $59.940\n• Oro (10 o más) · 50% → Básica $24.950 · Pro $49.950\n\n*Opción 2 · Referido* (sin invertir nada)\nSolo presentas el cliente y ganas el 20%: $9.980 (Básica) o $19.980 (Pro).\n\nLa agencia desarrolla la Mini Web; la publicación y el soporte dependen del alcance acordado.\n\nVer tablas completas: https://konfiozinc.github.io/card/aliados.html\n\n¿Quieres que te active como aliado?', cta: true };
      }

      /* ── Mini Webs (producto) ─────────────────────────────── */
      if (has(['tarjeta', 'tarjetas'])) {
        return { text: 'La Mini Web es tu presentación en un solo enlace (antes se llamaba tarjeta digital) 💳: contacto, WhatsApp, redes, ubicación, servicios y galería. Los contenidos pueden actualizarse al publicar cambios y sustituir materiales impresos.\n\nHay dos planes: Mini Web Básica $49.900 y Mini Web Pro $99.900, las dos de pago único.\n\n¿Quieres ver un ejemplo o cotizarla?', cta: true };
      }
      if (has(['landing', 'pagina', 'landing page', 'landing pages'])) {
        return { text: 'Creamos landing pages profesionales en 3 planes 🚀:\n\n• *ECO $699.000* — diseño estándar, banner estático y hasta 5 bloques.\n• *SMART $1.099.000* — diseño profesional, hasta 10 bloques y SEO técnico básico.\n• *POWER $1.399.000* — diseño personalizado y opciones de medición sujetas a configuración.\n\nLa publicación puede realizarse en GitHub Pages; dominio propio, correo empresarial y formularios con servidor se cotizan por separado.\n\n¿Cuál encaja mejor con tu negocio?', cta: true };
      }
      if (has(['catalogo', 'catalogos'])) {
        return { text: 'Tu catálogo digital te permite mostrar productos con fotos y precios actualizables, y compartirlo por WhatsApp o redes 📖. Desde $120.000.\n\n¿Qué tipo de productos o servicios ofreces?', cta: true };
      }
      if (has(['menu', 'menus'])) {
        return { text: 'Los menús digitales con QR son perfectos para restaurantes 🍽️: tus clientes ven platos, precios y promociones, y piden directo por WhatsApp. Desde $150.000.\n\n¿Quieres un menú digital para tu negocio?', cta: true };
      }
      if (has(['asistente', 'asistentes', 'agente ia', 'agentes ia', 'agente con ia', 'chatbot']) || /\bia\b/.test(q)) {
        return { text: 'Creamos agentes IA que atienden a tus clientes 24/7 🤖: responden precios, horarios, disponibilidad y agendan citas, entrenados con la información de tu negocio. Desde $250.000.\n\n¿Quieres uno para tu negocio?', cta: true };
      }
      if (has(['qr', 'codigo qr', 'codigos qr'])) {
        return { text: 'Creamos códigos QR personalizados con tu logo y tus colores 📱 desde $50.000, para imprimir en mesas, vitrinas, empaques o facturas.\n\nLlevan a tus clientes directo a tu menú, catálogo, WhatsApp o reseñas de Google.\n\n¿Para qué lo necesitas?', cta: true };
      }


      /* ── Consultas generales ──────────────────────────────────────── */
      /* KZ-AI-003 · SEO con distinción obligatoria: sí optimización técnica
         básica; no campañas, posicionamiento garantizado ni gestión mensual. */
      if (has(['seo', 'posicionamiento'])) {
        return { text: 'Sobre SEO te aclaro la diferencia 🙂: SÍ hacemos *optimización técnica básica* —estructura HTML, metadatos y buenas prácticas de indexación—, y va incluida en las landing SMART y POWER. Lo que NO hacemos son campañas SEO, posicionamiento garantizado, consultoría continua ni gestión mensual de posicionamiento.\n\n¿Quieres que te cuente qué incluye la optimización técnica de tu página?', cta: true };
      }
      if (has(['google ads', 'pauta', 'publicidad', 'redes sociales',
               'community manager', 'branding', 'email marketing', 'diseno de marca'])) {
        return { text: 'Esos servicios no los ofrecemos directamente 🙌. Lo que sí hacemos son seis soluciones digitales:\n\n• Mini Webs (Básica y Pro)\n• Catálogos Digitales\n• Menús Digitales con QR\n• Landing Pages\n• Códigos QR personalizados\n• Agentes IA de atención 24/7\n\n¿Cuál te interesa?', cta: true };
      }
      if (has(['servicio', 'servicios', 'producto', 'productos', 'que ofrecen', 'que hacen', 'que venden'])) {
        return { text: 'Estas son nuestras seis soluciones 📱:\n\n• Mini Webs (Básica y Pro)\n• Catálogos Digitales\n• Menús Digitales con QR\n• Landing Pages\n• Códigos QR personalizados\n• Agentes IA de atención 24/7\n\n¿Cuál te interesa?', cta: true };
      }
      if (has(['precio', 'cuesta', 'costo', 'valor', 'tarifa', 'presupuesto', 'cotiza', 'cotizacion', 'cotizar'])) {
        return { text: 'Nuestros precios arrancan así 📊:\n\n• Códigos QR: desde $50.000\n• Mini Web Básica: $49.900 · Mini Web Pro: $99.900\n• Catálogos Digitales: desde $120.000\n• Menús Digitales: desde $150.000\n• Agentes IA: desde $250.000\n• Landing Pages: desde $699.000\n\nEscríbeme por WhatsApp y te preparo la cotización exacta, sin compromiso.', cta: true };
      }
      var sectores = [
        [['restaurante', 'restaurantes', 'comida', 'comidas', 'cafeteria', 'pizzeria', 'hamburgues'], ['https://konfiozinc.github.io/eltiti/', 'https://konfiozinc.github.io/colsabor/']],
        [['pasteleria', 'reposteria', 'tortas', 'postres'], ['https://konfiozinc.github.io/pasteleria_artesanal/']],
        [['carniceria', 'carnes'], ['https://konfiozinc.github.io/carniceria_la_milagrosa/']],
        [['abogado', 'abogados', 'juridico', 'legal', 'derecho', 'firma'], ['https://konfiozinc.github.io/abogados-dta/', 'https://konfiozinc.github.io/fcr_alianza_legal/']],
        [['belleza', 'salon', 'peluqueria', 'estilista'], ['https://konfiozinc.github.io/np-style/']],
        [['barberia', 'barbero'], ['https://konfiozinc.github.io/ca-ada_style/']],
        [['manicure', 'pedicure', 'nail'], ['https://konfiozinc.github.io/nandy-nails/']],
        [['maquillaje', 'makeup'], ['https://konfiozinc.github.io/make-up/']],
        [['contador', 'contadora', 'contabilidad'], ['https://konfiozinc.github.io/lizeth_lozano/']],
        [['nutricion funcional'], ['https://konfiozinc.github.io/nutricion_funcional/']],
        [['productos nutricionales', 'suplementos'], ['https://konfiozinc.github.io/nutridrink/']],
        [['nutricionista', 'nutricion', 'dietista'], ['https://konfiozinc.github.io/nutricionista/']],
        [['odontologo', 'odontologia', 'dentista', 'dental'], ['https://konfiozinc.github.io/servicios_odontologicos/', 'https://konfiozinc.github.io/cirujana_dentista/']],
        [['diseno', 'disenador', 'diseno grafico'], ['https://konfiozinc.github.io/diseno_grafico/']],
        [['eventos', 'decoracion', 'fiestas'], ['https://konfiozinc.github.io/decoradora_de_fiestas/']],
        [['fumigacion', 'plagas'], ['https://konfiozinc.github.io/fumigaciones-monterrey/', 'https://konfiozinc.github.io/fumig_master/']],
        [['inmobiliaria', 'bienes raices', 'finca raiz', 'avaluos'], ['https://konfiozinc.github.io/century_21_radial/', 'https://konfiozinc.github.io/dg_ventas_avaluos/']],
        [['tienda', 'comercio', 'almacen'], ['https://konfiozinc.github.io/dondecompro/', 'https://konfiozinc.github.io/nbc-company/']],
        [['internet', 'fibra', 'telecomunicaciones'], ['https://konfiozinc.github.io/unefibra/', 'https://konfiozinc.github.io/mega-express/']],
        [['musica', 'cantante', 'cantar', 'voz', 'artista', 'banda'], ['https://konfiozinc.github.io/calixto_acordeon_magico/', 'https://konfiozinc.github.io/the-big-bang-carranga/']],
        [['masaje', 'masajes', 'quiromasaje', 'terapia'], ['https://konfiozinc.github.io/quiromasajes-gap/']]
      ];
      for (var si = 0; si < sectores.length; si++) {
        if (has(sectores[si][0])) {
          var enlaces = sectores[si][1];
          return { text: '¡Perfecto! 👋 Para tu sector tenemos ' + (enlaces.length > 1 ? 'estos ejemplos reales:' : 'este ejemplo real:') + '\n' + enlaces.join('\n') + '\n\n📌 ¿Quieres que te arme algo parecido para tu negocio?', cta: false };
        }
      }
      if (has(['portafolio', 'ejemplo', 'ejemplos', 'trabajo', 'trabajos', 'casos', 'resultados', 'proyectos'])) {
        return { text: 'Tenemos proyectos en restaurantes, salud, belleza, inmobiliaria, internet, música y más 💼.\n\nPuedes ver el portafolio completo aquí:\nhttps://konfiozinc.github.io/card/portafolio.html\n\n¿De qué sector es tu negocio? Así te muestro un ejemplo parecido.', cta: false };
      }
      if (has(['contacto', 'whatsapp', 'telefono', 'numero', 'correo', 'email', 'hablar'])) {
        return { text: '📞 Contáctanos por:\n• WhatsApp: +57 320 641 1340\n• Email: konfiozinc@gmail.com\n\nO usa el botón verde de WhatsApp. ¡Te respondemos al instante!', cta: true };
      }
      if (has(['hola', 'buenas', 'buenos dias', 'saludo', 'hey'])) {
        return { text: '¡Hola! 👋 Soy ZINC, el asesor virtual de KONFÍO ZINC.\n\nTe ayudo con nuestras seis soluciones:\n• Mini Webs (Básica y Pro)\n• Catálogos Digitales\n• Menús Digitales con QR\n• Landing Pages\n• Códigos QR personalizados\n• Agentes IA de atención 24/7\n\nY si quieres ganar dinero recomendándonos, tengo el programa de aliados.\n\nCuéntame, ¿qué necesitas?', cta: false };
      }
      return { text: 'Buena pregunta 😊. Para darte una respuesta exacta, escríbeme por WhatsApp y te atiendo al instante.\n\nAquí puedo ayudarte con: servicios, precios, programa de aliados, portafolio o cotizar tu proyecto. Toca un botón de abajo 👇', cta: true };
    }

    /* KZ-AI-004P · CONFIABILIDAD DEL ENVÍO.
       Antes, si el navegador no tenía `AbortController`, el constructor lanzaba
       una excepción no capturada: el indicador «Escribiendo…» quedaba para
       siempre y no llegaba ninguna respuesta. Ahora:
        · se usa AbortController SÓLO si existe (si no, carrera con temporizador);
        · la petición y el refresco de la interfaz van con try/finally, de modo
          que el indicador se libera siempre;
        · no se admiten envíos duplicados mientras hay uno pendiente;
        · un token identifica cada petición: una respuesta tardía no puede
          alterar una conversación posterior;
        · si no hay respuesta, se avisa con claridad y se mantiene el respaldo. */
    /* KZ-AI-005 · 35 s: el motor Workers AI (Llama 3.3) puede tardar hasta 23,5 s
       medidos en pruebas reales, y la versión candidata del Worker se autoimpone
       35 s. Este plazo debe ir SIEMPRE por encima del del Worker, o el navegador
       se cansa antes de que el Worker conteste. Antes eran 25 s (y 20 s antes de
       eso). Sólo afecta al chat: el resto de peticiones del sitio no lo usan. */
    var ESPERA_MAX_MS = 35000;
    var enviando = false;
    var peticionActual = 0;

    function errorConMotivo(motivo, detalle) {
      var e = new Error(detalle || motivo);
      e.kzMotivo = motivo;
      return e;
    }

    function callBackend(message) {
      var chatHistory = history.slice(-8);
      while (chatHistory.length && chatHistory[0].role === 'assistant') { chatHistory = chatHistory.slice(1); }
      var cuerpo = JSON.stringify({ message: message, history: chatHistory });
      var peticion = function (signal) {
        return fetch(BACKEND_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: cuerpo,
          signal: signal
        });
      };
      var respuesta;
      if (typeof AbortController === 'function') {
        var ctrl = new AbortController();
        var timer = setTimeout(function () { ctrl.abort(); }, ESPERA_MAX_MS);
        respuesta = peticion(ctrl.signal).then(function (res) {
          clearTimeout(timer);
          return res;
        }, function (e) {
          clearTimeout(timer);
          var motivo = (e && e.name === 'AbortError') ? 'tiempo' : 'red';
          throw errorConMotivo(motivo, e && e.message);
        });
      } else {
        /* Sin AbortController: la carrera garantiza que nunca se quede colgado. */
        respuesta = Promise.race([
          peticion(undefined).then(null, function () { throw errorConMotivo('red'); }),
          new Promise(function (_, rechazar) {
            setTimeout(function () { rechazar(errorConMotivo('tiempo')); }, ESPERA_MAX_MS);
          })
        ]);
      }
      return respuesta.then(function (res) {
        if (!res || !res.ok) throw errorConMotivo('http', 'HTTP ' + (res ? res.status : '?'));
        return res.json();
      }).then(function (data) {
        var reply = (data && data.reply ? String(data.reply) : '').trim();
        if (!reply) throw errorConMotivo('vacia');
        return reply;
      }, function (e) {
        if (e && e.kzMotivo) throw e;
        throw errorConMotivo('http', e && e.message);
      });
    }

    function liberarEnvio() {
      enviando = false;
      if (chatSend) chatSend.disabled = false;
    }

    function sendMessage(text) {
      if (!text || !text.trim()) return;
      /* Un segundo envío mientras el primero está pendiente se ignora: el texto
         escrito se conserva en el campo para no perderlo. */
      if (enviando) return;
      enviando = true;
      if (chatSend) chatSend.disabled = true;
      var miPeticion = ++peticionActual;
      var userMsg = text.trim();
      addMessage(userMsg, 'user');
      chatInput.value = '';
      history.push({ role: 'user', content: userMsg });
      lastActivity = Date.now();
      /* Privacidad: nunca se envía el texto que escribe el usuario a GA4 */
      track('ia_message', { length: userMsg.length });
      showTyping();

      var exito = function (reply) {
        try {
          if (miPeticion !== peticionActual) return; /* respuesta de una conversación anterior */
          hideTyping();
          addMessage(reply, 'bot');
          history.push({ role: 'assistant', content: reply });
          showWhatsAppButton();
        } catch (e) {
          /* nunca se deja el indicador colgado por un fallo de pintado */
        } finally {
          liberarEnvio();
        }
      };
      var fallo = function (err) {
        try {
          if (miPeticion !== peticionActual) return;
          hideTyping();
          var motivo = err && err.kzMotivo;
          var caidaDeRed = (motivo === 'tiempo' || motivo === 'red');
          if (caidaDeRed) {
            addMessage('No pude conectar con el asesor en este momento. Te respondo con lo esencial y, si quieres, seguimos por WhatsApp.', 'bot');
          }
          var res = getLocalResponse(userMsg);
          addMessage(res.text, 'bot');
          /* KZ-AI-IDENTIDAD-003 · CORRECCIÓN DEL DESFASE DE TURNOS.
             Si la petición se cayó por tiempo o por red, el mensaje del usuario
             quedó sin respuesta. Se retira del historial (y no se guarda el
             respaldo local como turno del asistente, porque solo es un texto de
             pantalla): así la siguiente pregunta se envía con el historial
             limpio y el modelo contesta a lo que se acaba de preguntar, no a la
             pregunta anterior. */
          if (caidaDeRed) {
            if (history.length && history[history.length - 1].role === 'user') history.pop();
          } else {
            history.push({ role: 'assistant', content: res.text });
          }
          if (res.cta) showWhatsAppButton();
        } catch (e) {
          /* garantía: el respaldo nunca deja el indicador vivo */
        } finally {
          liberarEnvio();
        }
      };

      var pendiente;
      try {
        pendiente = callBackend(userMsg);
      } catch (e) {
        pendiente = Promise.reject(e);
      }
      pendiente.then(exito, fallo);
    }

    function showWelcome() {
      var welcome = '¡Hola! 👋 Soy ZINC, el asesor virtual de KONFÍO ZINC. Creamos Mini Webs, menús, catálogos, landing pages, códigos QR y agentes IA. ¿En qué te ayudo?';
      addMessage(welcome, 'bot');
      history.push({ role: 'assistant', content: welcome });
    }

    function toggleChat(force) {
      isOpen = (typeof force === 'boolean') ? force : !isOpen;
      chat.classList.toggle('open', isOpen);
      chat.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
      toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      /* KZ-AI-004N · recalcula la protección anti-CTA al abrir o cerrar: con el
         panel abierto se retira la clase que ocultaba el botón flotante (y con
         ella el `visibility:hidden` que heredaba el panel). */
      programarProteccionCta();
      if (isOpen) {
        /* Si pasó más de 5 minutos sin actividad, empieza de cero. */
        if (Date.now() - lastActivity > INACTIVIDAD_MS) resetConversacion();
        /* KZ-AI-004O · pantalla completa: mide el área visible y congela el
           fondo de la página hasta que se cierre el chat. */
        ajustarViewport();
        bloquearFondo();
        /* KZ-AI-004N · en el móvil NO se abre el teclado al abrir el panel: el
           teclado reduce el área visible y dejaba el campo bajo él. Sólo se
           enfoca con puntero fino (escritorio), donde no hay teclado virtual. */
        if (chatInput && esPunteroFino) chatInput.focus();
        if (chatBody.children.length === 0) showWelcome();
        track('open_agent_ia', { event_category: 'engagement', event_label: 'widget_agente', value: 1 });
      } else {
        /* KZ-AI-004O · al cerrar se CONSERVA la conversación (requisito de la
           misión): el historial sigue en memoria y reaparece al reabrir. Se
           libera el fondo y se restaura la posición exacta de la página. */
        liberarFondo();
        if (chat) chat.classList.remove('is-teclado');
        /* KZ-AI-004P · si había una petición en curso, al cerrar se descarta:
           su respuesta no debe aparecer en una conversación posterior. */
        peticionActual++;
        liberarEnvio();
        hideTyping();
        lastActivity = Date.now();
      }
    }

    toggleBtn.addEventListener('click', function () { toggleChat(); });
    if (closeBtn) closeBtn.addEventListener('click', function () { toggleChat(false); });
    if (chatInput) {
      chatInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(chatInput.value); }
      });
      /* KZ-AI-004N · con el teclado abierto el panel se ajusta al área visible
         mediante la clase `is-teclado` (nunca estilos en línea: la portada
         premium tiene una CSP que los prohíbe). */
      chatInput.addEventListener('focus', function () {
        if (!esPunteroFino) chat.classList.add('is-teclado');
        setTimeout(function () { if (chatBody) chatBody.scrollTop = chatBody.scrollHeight; }, 150);
      });
      chatInput.addEventListener('blur', function () { chat.classList.remove('is-teclado'); });
    }
    if (chatSend) chatSend.addEventListener('click', function () { sendMessage(chatInput.value); });
    if (chatChips) {
      chatChips.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!btn) return;
        if (btn.hasAttribute('data-explorar')) { abrirServicios(); return; }
        if (btn.hasAttribute('data-cerrar-servicios')) { abrirServicios(false); return; }
        var msg = btn.getAttribute('data-msg');
        if (!msg) return;
        track('agent_chip_click', {
          event_category: 'engagement',
          event_label: btn.getAttribute('data-key') || 'otro',
          value: 1
        });
        if (!isOpen) toggleChat(true);
        btn.remove();
        updateChips();
        abrirServicios(false);
        setTimeout(function () { sendMessage(msg); }, 300);
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      /* Escape cierra primero el panel de servicios; si ya está cerrado, el chat. */
      if (chatChips && chatChips.querySelector('.kz-servicios.is-open')) { abrirServicios(false); return; }
      if (isOpen) toggleChat(false);
    });
  }

  /* ── BLOQUE A2 · arranque del consentimiento de medición ────────────
     Se ejecuta al final para que el DOM exista (main.js va con `defer`).
     Decide en un solo sitio: banner + gate, o medición directa si ya aceptó. */
  iniciarConsentimiento();
})();
