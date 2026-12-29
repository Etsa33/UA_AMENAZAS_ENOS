// Selección espacial por polígono o rectángulo (leaflet.draw). La selección se suma a los filtros territoriales:
// las UA fuera del polígono no entran en indicadores, puntos ni descargas. «Limpiar» la quita.
import { estado, on, emitir } from './nucleo.js';
import { map } from './mapa.js';

let dibujo = null;   // capa dibujada
let anillos = null;  // [[ [lon, lat], ... ], ...]

export const haySeleccion = () => !!anillos;

// punto en polígono (par-impar); admite varios anillos
export function enSeleccion(lat, lon) {
  if (!anillos) return true;
  if (lat == null || lon == null) return false;
  let dentro = false;
  for (const r of anillos) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dentro = !dentro;
    }
  }
  return dentro;
}

function quitar(avisar = true) {
  if (dibujo) map.removeLayer(dibujo);
  dibujo = null; anillos = null;
  estado.seleccion = false;
  document.body.classList.remove('con-seleccion');
  if (avisar) emitir('filtros');
}

// cada módulo guarda y recupera su propio polígono
export const tomarSeleccion = () => (anillos ? { dibujo, anillos } : null);
export function ponerSeleccion(s) {
  quitar(false);
  if (!s) return;
  dibujo = s.dibujo.addTo(map); anillos = s.anillos; estado.seleccion = true;
  document.body.classList.add('con-seleccion');
}

export function iniciarSeleccion() {
  const estilo = { color: '#FFC60A', weight: 3, fillColor: '#FFC60A', fillOpacity: 0.08, dashArray: '6 4' };
  L.drawLocal.draw.toolbar.buttons.polygon = 'Seleccionar UA con un polígono';
  L.drawLocal.draw.toolbar.buttons.rectangle = 'Seleccionar UA con un rectángulo';
  L.drawLocal.draw.toolbar.actions = { title: 'Cancelar', text: 'Cancelar' };
  L.drawLocal.draw.toolbar.finish = { title: 'Terminar el polígono', text: 'Terminar' };
  L.drawLocal.draw.toolbar.undo = { title: 'Borrar el último punto', text: 'Borrar último punto' };
  L.drawLocal.draw.handlers.polygon.tooltip = { start: 'Haga clic para empezar el polígono.', cont: 'Haga clic para seguir dibujando.', end: 'Haga clic en el primer punto para cerrar.' };
  L.drawLocal.draw.handlers.rectangle.tooltip = { start: 'Haga clic y arrastre para dibujar el rectángulo.' };
  L.drawLocal.draw.handlers.simpleshape.tooltip = { end: 'Suelte el mouse para terminar.' };
  new L.Control.Draw({
    position: 'topleft',
    draw: { polygon: { shapeOptions: estilo, allowIntersection: false, showArea: false }, rectangle: { shapeOptions: estilo, showArea: false },
      polyline: false, circle: false, marker: false, circlemarker: false },
  }).addTo(map);

  // botón para quitar la selección (visible solo cuando hay una)
  const Quitar = L.Control.extend({
    options: { position: 'topleft' },
    onAdd() {
      const b = L.DomUtil.create('button', 'btn-quitar-sel');
      b.type = 'button'; b.title = 'Quitar la selección por polígono'; b.textContent = '✕ Selección';
      L.DomEvent.on(b, 'click', (e) => { L.DomEvent.stop(e); quitar(); });
      return b;
    },
  });
  new Quitar().addTo(map);

  map.on(L.Draw.Event.CREATED, (e) => {
    quitar(false);
    dibujo = e.layer.addTo(map);
    const ll = dibujo.getLatLngs();
    const lista = Array.isArray(ll[0]) ? ll : [ll];
    anillos = lista.map((r) => r.map((p) => [p.lng, p.lat]));
    estado.seleccion = true;
    document.body.classList.add('con-seleccion');
    emitir('filtros');
  });
  on('limpiar', () => quitar(false));
}
