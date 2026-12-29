// Descarga del mapa como imagen PNG: encabezado, datos generales, mapa tal como se ve, leyenda y fuentes.
import { $, cargando } from './nucleo.js';
import { map, baseActual } from './mapa.js';
import { nombreTerritorio, territorioActual } from './interfaz.js';

const S = 2, F = 'Montserrat, Arial, sans-serif', AZUL = '#454193';
const ATRIB = { osm: '© colaboradores de OpenStreetMap', oscuro: '© Esri, HERE, Garmin, © colaboradores de OpenStreetMap', sat: 'imágenes © Esri, Maxar, Earthstar Geographics' };
const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));
const cargarImg = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });

// espera a que terminen el acercamiento y las teselas del mapa base (máximo 10 s)
async function mapaListo() {
  const fin = Date.now() + 10000; let antes = '';
  while (Date.now() < fin) {
    await pausa(350);
    const ahora = `${map.getCenter()}|${map.getZoom()}`, t = [...map.getPane('tilePane').querySelectorAll('img')];
    if (ahora === antes && t.length && t.every((i) => i.complete)) return;
    antes = ahora;
  }
}

// símbolos de los puntos y grupos, dibujados con los mismos colores que en pantalla
function dibujarIcono(ctx, h, pos) {
  const [x, y, w, a] = pos(h), cx = x + w / 2, cy = y + a / 2, cs = getComputedStyle(h), cl = h.classList;
  const circ = (r, relleno, borde, g = 0) => { ctx.beginPath(); ctx.arc(cx, cy, Math.max(r - g / 2, 0.5), 0, 7); ctx.fillStyle = relleno; ctx.fill(); if (g) { ctx.strokeStyle = borde; ctx.lineWidth = g; ctx.stroke(); } };
  const num = (t, px, color) => { ctx.fillStyle = color; ctx.font = `700 ${px * S}px ${F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, cx, cy + S * 0.5); ctx.textAlign = 'left'; };
  const T = h.textContent.trim();
  if (cl.contains('ua-gr')) {
    circ(w / 2 + 2 * S, '#fff');
    let d = -Math.PI / 2;
    h.dataset.arcos.split(';').forEach((s) => { const [c, p] = s.split('|'), f = d + (2 * Math.PI * p) / 100; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, w / 2, d, f); ctx.fillStyle = c; ctx.fill(); d = f; });
    circ(w / 2 - 4 * S, '#fff'); num(T, 11.5, '#1d2240');
  } else if (cl.contains('gr')) { circ(w / 2 + 4 * S, 'rgba(255,255,255,.6)'); circ(w / 2, cs.backgroundColor, '#fff', 2 * S); num(T, 12, '#fff');
  } else if (cl.contains('act')) {
    ctx.beginPath(); ctx.roundRect(x + S, y + S, w - 2 * S, a - 2 * S, 5 * S); ctx.fillStyle = cs.backgroundColor; ctx.fill(); ctx.strokeStyle = cs.borderTopColor; ctx.lineWidth = 2 * S; ctx.stroke();
    if (T) num(T, 12, '#fff'); else { ctx.save(); ctx.translate(cx - 7 * S, cy - 7 * S); ctx.scale((14 * S) / 24, (14 * S) / 24); ctx.fillStyle = cl.contains('act-ref') ? '#00796B' : '#fff'; ctx.fill(new Path2D('M12 4 3 12h3v8h5v-5h2v5h5v-8h3z')); ctx.restore(); }
  } else if (cl.contains('aloj-ic')) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
    [[13, AZUL], [10, '#fff'], [7, AZUL]].forEach(([l, c]) => { ctx.fillStyle = c; ctx.fillRect((-l * S) / 2, (-l * S) / 2, l * S, l * S); }); ctx.restore();
  } else circ(w / 2, cs.backgroundColor, cs.borderTopColor, (parseFloat(cs.borderTopWidth) || 0) * S);
}

async function dibujarMapa(ctx, area) {
  const pos = (el) => { const r = el.getBoundingClientRect(); return [(r.left - area.left) * S, (r.top - area.top) * S, r.width * S, r.height * S]; };
  ctx.fillStyle = baseActual() === 'oscuro' ? '#2b2b2f' : '#dfe7f1'; ctx.fillRect(0, 0, area.width * S, area.height * S);
  const orden = (e) => Number(getComputedStyle(e).zIndex) || 0;
  const panes = Object.entries(map.getPanes()).filter(([n, p]) => p.parentNode === map.getPane('mapPane') && !['tooltipPane', 'popupPane', 'shadowPane'].includes(n)).map((p) => p[1]).sort((a, b) => orden(a) - orden(b));
  for (const pane of panes) {
    for (const el of pane.querySelectorAll('img, canvas, svg')) {
      if (el.closest('.leaflet-marker-icon')) continue; // los símbolos van después
      if (el.tagName === 'IMG') {
        if (!el.complete || !el.naturalWidth) continue;
        const [x, y, w, h] = pos(el);
        ctx.globalAlpha = Number(getComputedStyle(el).opacity);
        if (el.classList.contains('leaflet-tile')) ctx.drawImage(el, Math.floor(x), Math.floor(y), Math.ceil(w) + 1, Math.ceil(h) + 1);
        else { ctx.imageSmoothingEnabled = false; ctx.drawImage(el, x, y, w, h); ctx.imageSmoothingEnabled = true; }
        ctx.globalAlpha = 1;
      } else if (el.tagName === 'CANVAS') { if (el.width) ctx.drawImage(el, ...pos(el)); } else {
        if (!el.childElementCount) continue;
        const c = el.cloneNode(true); c.removeAttribute('style');
        const ray = c.querySelectorAll('.crecida-rayado');
        if (ray.length) { c.insertBefore($('rayado-crecida').closest('defs').cloneNode(true), c.firstChild); ray.forEach((p) => p.setAttribute('fill', 'url(#rayado-crecida)')); }
        const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(c)], { type: 'image/svg+xml' }));
        try { ctx.drawImage(await cargarImg(url), ...pos(el)); } finally { URL.revokeObjectURL(url); }
      }
    }
    [...pane.querySelectorAll('.leaflet-marker-icon')].sort((a, b) => orden(a) - orden(b)).forEach((m) => {
      const h = m.firstElementChild; if (!h) return;
      const r = h.getBoundingClientRect(); // solo los que están a la vista
      if (r.right > area.left && r.left < area.left + area.width && r.bottom > area.top && r.top < area.top + area.height) dibujarIcono(ctx, h, pos);
    });
  }
}

function partir(ctx, txt, ancho) {
  const out = []; let l = '';
  txt.split(/\s+/).forEach((w) => { const t = l ? `${l} ${w}` : w; if (l && ctx.measureText(t).width > ancho) { out.push(l); l = w; } else l = t; });
  return l ? [...out, l] : out;
}

// base: nombre del archivo · titulo: módulo · fuente: instituciones · filtros: servicio, modalidad u otros filtros activos
export async function descargarMapa({ base, titulo, fuente, filtros = '' }) {
  cargando(true, 'Generando la imagen del mapa…');
  try {
    map.closePopup(); await document.fonts?.ready; await mapaListo();
    const m = $('map').getBoundingClientRect(), ancha = innerWidth >= 760, B = document.body.classList, pad = 16 * S;
    const iz = ancha && B.contains('panel-abierto') ? $('panelIzq').offsetWidth : 0, de = ancha && B.contains('info-abierta') ? $('panelDer').offsetWidth : 0;
    const area = { left: m.left + iz, top: m.top, width: m.width - iz - de, height: m.height };
    const W = Math.round(area.width * S), Mh = Math.round(area.height * S), cab = 62 * S;

    // leyenda completa, debajo del mapa
    const t = document.querySelector('.legend.centro').cloneNode(true);
    t.classList.remove('min'); t.querySelector('button').remove();
    t.style.cssText = `position:absolute;left:-10000px;top:0;right:auto;bottom:auto;transform:none;transition:none;width:${area.width}px;max-width:none;max-height:none;border-radius:0;box-shadow:none;padding:8px 16px;`;
    t.querySelector('.lg-b').style.cssText = 'display:flex;flex-wrap:wrap;gap:6px 22px;align-items:flex-start';
    t.querySelectorAll('.lg-grupo').forEach((g) => { g.style.margin = '0'; g.style.maxWidth = '240px'; });
    t.querySelectorAll('.ua-gr').forEach((g) => { g.style.cssText = `background:#fff;border:3px solid ${g.dataset.col || '#c026a3'};padding:0`; }); // html2canvas no dibuja el degradado del aro
    document.body.appendChild(t);
    let cLeg; try { cLeg = await html2canvas(t, { scale: S, logging: false, backgroundColor: '#ffffff' }); } finally { t.remove(); }

    // datos generales
    const K = [...document.querySelectorAll('#franja .fr')].map((f) => [f.querySelector('b').textContent, f.querySelector('small').textContent]);
    const col = Math.min(K.length, Math.max(2, Math.floor(area.width / 112))), kw = (W - 2 * pad - (col - 1) * 8 * S) / col, kh = 53 * S, filas = Math.ceil(K.length / col), altoK = filas * (kh + 8 * S) + 8 * S;

    const cv = document.createElement('canvas'), ctx = cv.getContext('2d'), fPie = `500 ${9 * S}px ${F}`; ctx.font = fPie;
    const lineas = [`Fuentes: ${fuente}; límites, MDG, DPA 2026. Mapa base: ${ATRIB[baseActual()]}.`,
      `Elaboración: DGID – SGDE – Ministerio de Trabajo y Desarrollo Humano. Generado: ${new Date().toLocaleDateString('es-EC')}.`].flatMap((p) => partir(ctx, p, W - 2 * pad));
    cv.width = W; cv.height = cab + altoK + Mh + cLeg.height + lineas.length * 13 * S + 14 * S;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, cv.height);

    // encabezado institucional
    ctx.fillStyle = AZUL; ctx.fillRect(0, 0, W, cab);
    [['#FFC60A', 0, 0.5], [AZUL, 0.5, 0.25], ['#ED1C26', 0.75, 0.25]].forEach(([c, x, w]) => { ctx.fillStyle = c; ctx.fillRect(W * x, cab - 5 * S, W * w, 5 * S); });
    const logo = document.querySelector('.logo-gob'), lh = 36 * S, lw = logo.naturalWidth && area.width > 480 ? (lh * logo.naturalWidth) / logo.naturalHeight : 0;
    if (lw) ctx.drawImage(logo, W - pad - lw, (cab - 5 * S - lh) / 2, lw, lh);
    const texto = (s, peso, px, y) => { const libre = W - lw - (lw ? 3 : 2) * pad; ctx.font = `${peso} ${px * S}px ${F}`; const a = ctx.measureText(s).width; if (a > libre) ctx.font = `${peso} ${(px * S * libre) / a}px ${F}`; ctx.fillText(s, pad, y * S); };
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'alphabetic';
    const T = territorioActual();
    texto(`Geoportal MTDH · ${titulo}`, 700, 16, 25); texto(`${nombreTerritorio()}${T ? ` (${T.ruta})` : ''}${filtros ? ` · ${filtros}` : ''}`, 500, 11, 43);

    // datos generales
    K.forEach(([v, l], i) => {
      const x = pad + (i % col) * (kw + 8 * S), y = cab + 8 * S + Math.floor(i / col) * (kh + 8 * S);
      ctx.fillStyle = '#F6F5FC'; ctx.beginPath(); ctx.roundRect(x, y, kw, kh, 6 * S); ctx.fill();
      ctx.fillStyle = AZUL; ctx.font = `800 ${15 * S}px ${F}`; ctx.fillText(v, x + 8 * S, y + 17 * S);
      ctx.fillStyle = '#5a6072'; ctx.font = `600 ${8.5 * S}px ${F}`; partir(ctx, l, kw - 14 * S).slice(0, 3).forEach((s, j) => ctx.fillText(s, x + 8 * S, y + (28 + 10 * j) * S));
    });

    // mapa, norte y escala
    const y0 = cab + altoK;
    ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, Mh); ctx.clip(); ctx.translate(0, y0);
    await dibujarMapa(ctx, area);
    const n = await cargarImg(`data:image/svg+xml,${encodeURIComponent(document.querySelector('.north svg').outerHTML.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="44" height="68"'))}`);
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(12 * S, 12 * S, 34 * S, 40 * S); ctx.drawImage(n, 18 * S, 15 * S, 22 * S, 34 * S);
    const e = document.querySelector('.leaflet-control-scale-line'), ew = e.offsetWidth * S;
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(12 * S, 60 * S, ew, 17 * S); ctx.strokeStyle = '#444'; ctx.lineWidth = 2 * S;
    ctx.beginPath(); ctx.moveTo(12 * S, 60 * S); ctx.lineTo(12 * S, 77 * S); ctx.lineTo(12 * S + ew, 77 * S); ctx.lineTo(12 * S + ew, 60 * S); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.font = `600 ${10 * S}px ${F}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(e.textContent, 16 * S, 68 * S);
    ctx.restore();

    ctx.drawImage(cLeg, 0, y0 + Mh);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#5a6072'; ctx.font = fPie;
    lineas.forEach((l, i) => ctx.fillText(l, pad, y0 + Mh + cLeg.height + (14 + 13 * i) * S));

    const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png')), a = document.createElement('a');
    const lugar = nombreTerritorio().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_');
    a.href = URL.createObjectURL(blob); a.download = `${base}_${lugar}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } finally { cargando(false); }
}
