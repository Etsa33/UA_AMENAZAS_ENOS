// Ajustes de los submódulos cuando se ven dentro del Geoportal MTDH: explicaciones y uso en el celular.
import { ponerAyudas, iniciarAyuda } from '../assets/js/ayuda.js';

const $ = (id) => document.getElementById(id), B = document.body.classList, angosta = () => innerWidth < 760;
const margen = () => {
  const P = L.Popup.prototype.options, a = !angosta(), lg = document.querySelector('.legend.centro'), ley = lg && innerWidth > 1200 && !lg.classList.contains('min') ? lg.offsetWidth + 10 : 0;
  P.autoPanPaddingTopLeft = L.point(a && B.contains('panel-abierto') ? $('panelIzq').offsetWidth + 60 : 10, a ? 50 : 64);
  P.autoPanPaddingBottomRight = L.point(a && B.contains('info-abierta') ? $('panelDer').offsetWidth + 14 + ley : 10, 14);
};
margen(); addEventListener('resize', margen);
['btnPanel', 'btnInfo'].forEach((id) => $(id).addEventListener('click', () => setTimeout(() => {
  if (angosta() && B.contains(id === 'btnPanel' ? 'panel-abierto' : 'info-abierta')) B.remove(id === 'btnPanel' ? 'info-abierta' : 'panel-abierto'); // un solo panel a la vez
  margen();
})));
$('map').addEventListener('click', (e) => { // tocar el mapa cierra el panel abierto
  if (!angosta() || !(B.contains('panel-abierto') || B.contains('info-abierta'))) return;
  e.stopPropagation(); B.remove('panel-abierto', 'info-abierta');
}, true);

// las casillas de amenaza y la leyenda se crean cuando terminan de cargar los datos
const espera = setInterval(() => {
  const c = { inundaciones: 'sinund', movmasa: 'smovma', advertencia: 'adv' };
  if (!document.querySelector('#capasAmenaza [data-capa]')) return;
  clearInterval(espera); setTimeout(margen, 800);
  document.querySelectorAll('#capasAmenaza [data-capa]').forEach((i) => {
    const k = c[i.dataset.capa]; if (!k) return;
    i.closest('.capa-grupo').dataset.ayuda = k;
  });
  ponerAyudas();
  const lg = document.querySelector('.legend.centro');
  if (angosta() && lg && !lg.classList.contains('min')) lg.querySelector('.lg-h').click();
}, 200);
// explicaciones de cada tarjeta y opción de la columna izquierda
const TIT = { 'Filtros territoriales': 'terr', 'Centros de acopio': 'centros', 'Mapa coroplético': 'dem', 'Origen de los bienes': 'orig', 'Despachos programados': 'desp', 'Mapa de brechas': 'bre', 'Ruta óptima': 'ruta', Capas: 'capas', 'Mapa base': 'base' };
document.querySelectorAll('#panelIzq h2').forEach((h) => { const k = Object.keys(TIT).find((t) => h.textContent.trim().startsWith(t)); if (k) h.dataset.ayuda = TIT[k]; });
const op = (sel, k) => { const e = document.querySelector(sel); if (e) (e.closest('.chk') || e).dataset.ayuda = k; };
[['#cCentros', 'centros'], ['#cBodegas', 'bod'], ['#cDirecciones', 'dirp'], ['#cTras', 'tras'], ['#cCoro', 'stockt'], ['#cEntr', 'entr'], ['#opDem', 'dem'], ['#opBie', 'orig'], ['#opBre', 'bre'],
  ['[name=rBie][value=comp]', 'comp'], ['[name=rBie][value=senae]', 'senae'], ['[data-sub=juntos] input', 'disp'], ['#btnXlsx', 'desc'], ['#expMapa', 'desc']].forEach(([s, k]) => op(s, k));
iniciarAyuda();
