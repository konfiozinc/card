/* ═══════════════════════════════════════════════════════════════════════
   KONFÍO ZINC · assets/js/kz-carrusel.js
   KZ-WEB-003 · Carrusel de proyectos accesible.
   KZ-FASE-2-BLOQUE-3 · Navegación POR PÁGINAS y contador honesto.

   QUÉ CAMBIA Y POR QUÉ
   Antes el contador decía «1 / 4» y las flechas avanzaban de UNA tarjeta en UNA,
   mientras la vista enseñaba tres a la vez. Resultado: se llegaba al final en un
   clic, el contador se quedaba en «2 / 4» y la última tarjeta nunca se alineaba.
   Ahora la unidad de navegación es la PÁGINA (el grupo de tarjetas que cabe en la
   vista): 3 en escritorio, 2 en tablet, 1 en móvil. El contador dice exactamente
   cuántas páginas hay y en cuál estás, y «siguiente» llega siempre a la última.

   LO QUE SE CONSERVA
     · Flechas con estado deshabilitado y teclado (← → Inicio Fin) en la pista.
     · Swipe por scroll-snap del navegador: aquí solo se lee la posición.
     · aria-live para anunciar el cambio sin robar el foco.
     · Sin movimiento automático, y con prefers-reduced-motion no se anima el salto.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var raiz = document.querySelector('[data-carrusel]');
  if (!raiz) return;

  var pista = raiz.querySelector('[data-pista]');
  var slides = pista ? Array.prototype.slice.call(pista.children) : [];
  if (!pista || slides.length === 0) return;

  var btnPrev = raiz.querySelector('[data-prev]');
  var btnNext = raiz.querySelector('[data-next]');
  var elActual = raiz.querySelector('[data-actual]');
  var elTotal = raiz.querySelector('[data-total]');
  var contenedorPuntos = raiz.querySelector('[data-puntos]');
  var anuncio = raiz.querySelector('[data-anuncio]');
  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)');

  function suave() { return reducido.matches ? 'auto' : 'smooth'; }

  /* ── Cuántas tarjetas caben en la vista (según el ancho real) ──────── */
  function porVista() {
    var anchoSlide = slides[0].getBoundingClientRect().width;
    if (!anchoSlide) return 1;
    return Math.max(1, Math.round(pista.clientWidth / anchoSlide));
  }

  function totalPaginas() {
    return Math.max(1, Math.ceil(slides.length / porVista()));
  }

  /* ── Posición: se calcula por scrollLeft, venga de flecha, teclado o dedo ── */
  function paginaActual() {
    var n = porVista();
    var anchoSlide = slides[0].getBoundingClientRect().width;
    var hueco = parseFloat(getComputedStyle(pista).columnGap || getComputedStyle(pista).gap) || 0;
    var paso = (anchoSlide + hueco) * n;
    /* con la última página, el desplazamiento máximo puede ser menor: se compara
       contra el destino real de cada página, recortado al máximo permitido */
    var maximo = Math.max(0, pista.scrollWidth - pista.clientWidth);
    var mejor = 0, menor = Infinity;
    for (var i = 0; i < totalPaginas(); i++) {
      var destino = Math.min(maximo, i * paso);
      var d = Math.abs(destino - pista.scrollLeft);
      if (d < menor) { menor = d; mejor = i; }
    }
    return mejor;
  }

  function destinoDe(pagina) {
    var n = porVista();
    var anchoSlide = slides[0].getBoundingClientRect().width;
    var hueco = parseFloat(getComputedStyle(pista).columnGap || getComputedStyle(pista).gap) || 0;
    var maximo = Math.max(0, pista.scrollWidth - pista.clientWidth);
    return Math.min(maximo, pagina * (anchoSlide + hueco) * n);
  }

  /* ── Puntos: uno por PÁGINA ─────────────────────────────────────────── */
  var puntos = [];
  function construirPuntos() {
    if (!contenedorPuntos) return;
    contenedorPuntos.innerHTML = '';
    puntos = [];
    var total = totalPaginas();
    for (var i = 0; i < total; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'kz-carrusel__punto';
      b.setAttribute('aria-label', 'Ir a la página ' + (i + 1) + ' de ' + total);
      (function (destino) {
        b.addEventListener('click', function () { irA(destino); });
      })(i);
      contenedorPuntos.appendChild(b);
      puntos.push(b);
    }
  }

  function pintarEstado() {
    var i = paginaActual();
    var total = totalPaginas();
    if (elActual) elActual.textContent = String(i + 1);
    if (elTotal) elTotal.textContent = String(total);
    puntos.forEach(function (p, k) {
      if (k === i) p.setAttribute('aria-current', 'true');
      else p.removeAttribute('aria-current');
    });
    if (btnPrev) btnPrev.disabled = i <= 0;
    if (btnNext) btnNext.disabled = i >= total - 1;
    if (anuncio) {
      anuncio.textContent = 'Página ' + (i + 1) + ' de ' + total +
        '. Proyectos ' + (i * porVista() + 1) + ' a ' +
        Math.min(slides.length, (i + 1) * porVista()) + ' de ' + slides.length + '.';
    }
  }

  function irA(pagina) {
    var total = totalPaginas();
    var destino = Math.max(0, Math.min(total - 1, pagina));
    pista.scrollTo({ left: destinoDe(destino), behavior: suave() });
  }

  /* ── Controles ─────────────────────────────────────────────────────── */
  if (btnPrev) btnPrev.addEventListener('click', function () { irA(paginaActual() - 1); });
  if (btnNext) btnNext.addEventListener('click', function () { irA(paginaActual() + 1); });

  pista.setAttribute('tabindex', '0');
  pista.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); irA(paginaActual() + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); irA(paginaActual() - 1); }
    else if (e.key === 'Home') { e.preventDefault(); irA(0); }
    else if (e.key === 'End') { e.preventDefault(); irA(totalPaginas() - 1); }
  });

  /* El swipe y el teclado no pasan por los botones: se lee el scroll. */
  var pendiente = null;
  pista.addEventListener('scroll', function () {
    if (pendiente) cancelAnimationFrame(pendiente);
    pendiente = requestAnimationFrame(pintarEstado);
  }, { passive: true });

  var temporizador = null;
  window.addEventListener('resize', function () {
    if (temporizador) clearTimeout(temporizador);
    temporizador = setTimeout(function () { construirPuntos(); pintarEstado(); }, 150);
  });

  construirPuntos();
  pintarEstado();
})();
