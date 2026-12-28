// Descargas (Etapa 7): Excel (ExcelJS) generados en el navegador con los filtros activos
// (territorio, selección por polígono y filtros propios de cada módulo). Cada Excel incluye una hoja
// CRITERIOS con la fecha de generación, la fecha de corte, los filtros aplicados y las fuentes.
import { esc, $, cargando } from './nucleo.js';
import { nombreTerritorio, territorioActual } from './interfaz.js';
import { haySeleccion } from './seleccion.js';
import { UA_META } from './ua.js';

const MORADO = 'FF454193';
const hoy = () => new Date().toLocaleString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const sello = () => new Date().toISOString().slice(0, 10).replace(/-/g, '');
const nombreArchivo = (base) => {
  const t = territorioActual();
  return `${base}_${t ? t.codigo : 'nacional'}${haySeleccion() ? '_seleccion' : ''}_${sello()}`;
};

function guardar(blob, nombre) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// criterios comunes + los del módulo
export const criteriosBase = () => [
  ['Fecha de generación', hoy()],
  ['Territorio', `${nombreTerritorio()}${territorioActual() ? ` (${territorioActual().ruta})` : ''}`],
  ['Selección por polígono', haySeleccion() ? 'Sí: solo registros dentro del polígono dibujado' : 'No'],
];

/**
 * hojas: [{ nombre, columnas: [[campo | fn(fila), etiqueta, ancho?]], filas }]
 * criterios: [[etiqueta, valor]]; fuentes: [[nombre, texto]]; notas: [texto]
 */
export async function descargarExcel({ base, titulo, hojas, criterios = [], fuentes = [], notas = [] }) {
  if (!window.ExcelJS) { alert('No se pudo cargar la librería de Excel (ExcelJS). Revise la conexión a internet.'); return; }
  cargando(true, 'Generando Excel…');
  try {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'MTDH – DGID'; wb.created = new Date();
    // hoja de criterios
    const c = wb.addWorksheet('CRITERIOS', { views: [{ showGridLines: false }] });
    c.columns = [{ width: 30 }, { width: 110 }];
    c.addRow([titulo]).font = { bold: true, size: 14, color: { argb: MORADO } };
    c.addRow(['Ministerio de Trabajo y Desarrollo Humano · Subsecretaría de Gestión de Datos y Estudios · Dirección de Gestión de Información y Datos']).font = { size: 9, color: { argb: 'FF5A6072' } };
    c.addRow([]);
    const sec = (t) => { const r = c.addRow([t]); r.font = { bold: true, color: { argb: 'FFFFFFFF' } }; r.getCell(1).fill = r.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MORADO } }; };
    const par = (k, v) => { const r = c.addRow([k, v]); r.getCell(1).font = { bold: true }; r.getCell(2).alignment = { wrapText: true, vertical: 'top' }; r.getCell(1).alignment = { vertical: 'top' }; };
    sec('Criterios y filtros aplicados');
    [...criteriosBase(), ...criterios].forEach(([k, v]) => par(k, v));
    hojas.forEach((h) => par(`Registros en «${h.nombre}»`, h.filas.length));
    if (fuentes.length) { c.addRow([]); sec('Fuentes'); fuentes.forEach(([k, v]) => par(k, v)); }
    if (notas.length) { c.addRow([]); sec('Notas técnicas'); notas.forEach((n) => par('', n.replace(/<[^>]+>/g, ''))); }
    // hojas de datos
    hojas.forEach((h) => {
      const ws = wb.addWorksheet(h.nombre.slice(0, 31), { views: [{ state: 'frozen', ySplit: 1 }] });
      ws.columns = h.columnas.map(([, et, an]) => ({ header: et, width: an || Math.min(40, Math.max(10, et.length + 2)) }));
      h.filas.forEach((f) => ws.addRow(h.columnas.map(([k]) => {
        const v = typeof k === 'function' ? k(f) : f[k];
        return v == null || v === '-' ? '' : v;
      })));
      const cab = ws.getRow(1);
      cab.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cab.alignment = { wrapText: true, vertical: 'middle' };
      cab.height = 32;
      cab.eachCell((x) => (x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MORADO } }));
      if (h.filas.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: h.columnas.length } };
    });
    const buf = await wb.xlsx.writeBuffer();
    guardar(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${nombreArchivo(base)}.xlsx`);
  } finally { cargando(false); }
}

// tarjeta de descargas: items = [{ id, txt, tipo: 'xlsx' | 'geojson' }]
export const tarjetaDescargas = (items, nota = '') => `
  <section class="card">
    <h2><span class="dot"></span>Descargas</h2>
    <div class="descargas">${items.map((i) => `<button type="button" class="btn-desc" id="${i.id}"><span class="ext ${i.tipo}">${i.tipo === 'xlsx' ? 'XLSX' : 'GeoJSON'}</span>${esc(i.txt)}</button>`).join('')}</div>
    <p class="note">Las descargas respetan el territorio, la selección por polígono y los filtros activos del módulo. ${nota}</p>
  </section>`;

export function conectarDescargas(acciones) {
  Object.entries(acciones).forEach(([id, fn]) => {
    const b = $(id);
    if (b) b.onclick = async () => {
      b.disabled = true;
      try { await fn(); } catch (e) { console.error(e); alert(`No se pudo generar la descarga: ${e.message}`); } finally { b.disabled = false; }
    };
  });
}

// ---------- columnas de las capas ----------
export const COLS_UA = [
  ['co_siimdh', 'Código UA', 11], ['nombre', 'Nombre de la Unidad de Atención', 38],
  ['zon_plan', 'Zona de planificación', 20], ['dis_sen', 'Distrito', 10], ['uni_des', 'Distrito MTDH', 30],
  ['dpa_prov', 'Código provincia', 9], ['dpa_despro', 'Provincia', 16], ['dpa_can', 'Código cantón', 9], ['dpa_descan', 'Cantón', 18],
  ['dpa_par', 'Código parroquia', 10], ['dpa_despar', 'Parroquia', 20], ['region', 'Región', 10],
  ['servicio', 'Servicio', 30], ['mod', 'Modalidad', 30], ['dir', 'Dirección', 36], ['ref', 'Referencia', 30],
  ['tipo_admin', 'Tipo de administración', 22], ['cooperante', 'Cooperante', 24], ['tipo', 'Tipo de atención', 14], ['area', 'Área (urbana/rural)', 11],
  ['hombre', 'Usuarios hombres', 10], ['mujer', 'Usuarias mujeres', 10], ['total', 'Total de usuarios', 10],
  ['susc_inund', 'Susceptibilidad a inundaciones', 16], ['susc_movma', 'Susceptibilidad a movimientos en masa', 18], ['multiamena', 'Expuesta (inundaciones o movimientos en masa)', 18],
  ['ppt_ene', 'Precipitación pronosticada enero 2027 (mm)', 15], ['niv_ene', 'Nivel de precipitación enero', 13],
  ['ppt_feb', 'Precipitación pronosticada febrero 2027 (mm)', 15], ['niv_feb', 'Nivel de precipitación febrero', 13],
  ['prioridad', 'Prioridad de alerta', 13],
  ['adv_nivel', 'Nivel de advertencia INAMHI', 16], ['adv_crecida', 'En zona de crecida (INAMHI)', 13],
  ['gfm_inund', 'A menos de 100 m de inundación (GFM 27/12/2026; Santa Elena, 23/12)', 14], ['estado_ua', 'Estado de atención (08/12/2026)', 15], ['atencion_ua', 'Detalle de atención', 18],
  ['x', 'X (UTM 17S)', 12], ['y', 'Y (UTM 17S)', 12], ['lat', 'Latitud', 11], ['lon', 'Longitud', 11], [() => UA_META.corte, 'Corte', 15],
];

export const COLS_ALOJ = [
  ['cod', 'Código', 13], ['nom', 'Nombre del alojamiento', 40], ['modal', 'Modalidad', 14], ['categ', 'Categoría', 13],
  ['calif', 'Calificación', 12], ['f_calif', 'Fecha de calificación', 13], ['zona', 'Zona', 9],
  ['prov', 'Provincia', 16], ['canton', 'Cantón', 18], ['parroq', 'Parroquia', 20], ['sector', 'Sector', 24],
  ['cap_pers', 'Capacidad (personas)', 11], ['cap_fam', 'Capacidad (familias)', 11],
  [(p) => (p.mtdh === 1 ? 'Sí' : 'No'), 'Vinculado al MTDH', 11], ['lat', 'Latitud', 11], ['lon', 'Longitud', 11],
];

export const COLS_ACT = [
  ['nom', 'Nombre del alojamiento', 44], ['tipo', 'Tipo', 18], ['prov', 'Provincia', 16], ['canton', 'Cantón', 18], ['parroq', 'Parroquia', 22],
  [(a) => a.apertura.split('-').reverse().join('/'), 'Fecha de apertura', 12], ['fam', 'Familias alojadas', 10], ['per', 'Personas alojadas', 10],
  ['ubic', 'Ubicación', 24], ['lat', 'Latitud', 11], ['lon', 'Longitud', 11],
];

const fechaEv = (e) => e.f.split('-').reverse().join('/');
export const COLS_EV = [
  ['id', 'N.º de evento SNGR', 10], [fechaEv, 'Fecha del evento', 11],
  [(e) => (e.am === 'I' ? 'Inundaciones' : 'Movimientos en masa'), 'Amenaza', 18], ['tipo', 'Tipo de evento', 18],
  ['prov', 'Provincia', 16], ['can', 'Cantón', 18], ['par', 'Parroquia', 22], ['cod_cc', 'Código parroquia (MDG)', 11], ['sector', 'Sector', 30],
  ['af', 'Personas afectadas', 10], ['fd', 'Familias damnificadas', 11], ['dm', 'Personas damnificadas', 11], ['fa', 'Personas fallecidas', 10],
  ['ev', 'Personas evacuadas', 10], ['al', 'Personas albergadas', 10], ['va', 'Viviendas afectadas', 10], ['vd', 'Viviendas destruidas', 10],
  [(e) => (e.ca || []).join('; '), 'Cuerpos de agua citados', 26],
  [(e) => (e.lat != null ? 'Sí' : 'No'), 'Coordenada validada en la parroquia', 13],
  [(e) => (e.ult ? 'Sí' : 'No'), 'Última semana', 9], ['lat', 'Latitud', 10], ['lon', 'Longitud', 10],
];
