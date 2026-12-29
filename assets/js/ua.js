// Unidades de Atención (corte en data/ua.json): decodifica el JSON compacto y filtra por territorio.
import { estado, cargar } from './nucleo.js';
import { enSeleccion } from './seleccion.js';

export let UA = [];
export let UA_META = {};

export async function cargarUA() {
  const d = await cargar('ua');
  UA_META = { corte: d.corte, fuente: d.fuente, adv: d.adv_no, gfm: d.gfm };
  UA = d.rows.map((r) => Object.fromEntries(d.fields.map((f, i) => [f, r[i]])));
  UA.forEach((u) => { u.expuesta = u.multiamena === 'Sí'; });
  return UA;
}

// la parroquia se cruza por cod_cc: la capa MDG solo tiene cabeceras cantonales y parroquias rurales
export const enTerritorio = (u) =>
  (!estado.prov || u.dpa_prov === estado.prov) &&
  (!estado.can || u.dpa_can === estado.can) &&
  (!estado.par || u.cod_cc === estado.par) &&
  enSeleccion(u.lat, u.lon); // selección por polígono, si la hay

// servicio y modalidad elegidos
export const enServicio = (u) => (!estado.serv || u.servicio === estado.serv) && (!estado.mod || u.mod === estado.mod);

// fecha de la imagen satelital (y las provincias con otra fecha), escrita por 05_gfm.py
export const fechaGfm = () => { const o = Object.entries(UA_META.gfm.otras); return UA_META.gfm.fecha + (o.length ? ` (${o.map(([p, f]) => `${p}, ${f}`).join('; ')})` : ''); };
// UA con inundación detectada a 200 m o menos, y a 400 m o menos (podría afectar el acceso)
export const gfm200 = (u) => u.gfm_inund === 'Hasta 200 m';
export const gfm400 = (u) => gfm200(u) || u.gfm_inund === 'De 200 a 400 m';

export const suma = (lista, campo) => lista.reduce((s, u) => s + (+u[campo] || 0), 0);
