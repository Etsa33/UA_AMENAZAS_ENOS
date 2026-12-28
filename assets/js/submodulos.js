// Submódulos de Respuesta. «Afectación territorial» es el módulo respuesta.js; los otros cinco están en la carpeta respuesta/ de este mismo
// proyecto (generada por 03_modulos_respuesta.py) y se cargan solo al abrirlos. El encabezado y el botón ☰ son los del Geoportal.
import { map } from './mapa.js';

const SUB = [['afe', 'Afectación territorial'], ['cap', 'Capacidad institucional'], ['dem', 'Asistencia humanitaria entregada'], ['bie', 'Disponibilidad de bienes'],
  ['mov', 'Movilización y distribución'], ['bre', 'Brechas y alertas estratégicas']];
let marco = null;

function abrir(id) {
  document.querySelectorAll('#submods button').forEach((b) => { b.classList.toggle('active', b.dataset.sub === id); b.setAttribute('aria-current', b.dataset.sub === id); });
  document.body.classList.toggle('con-sub', id !== 'afe');
  if (id === 'afe') { map.invalidateSize(); return; }
  if (!marco) {
    marco = document.createElement('iframe');
    marco.className = 'marco'; marco.title = 'Módulos de respuesta'; marco.src = `respuesta/index.html#${id}`;
    document.body.appendChild(marco);
  } else marco.contentWindow.location.hash = id;
}

export function iniciarSubmodulos() {
  const nav = document.getElementById('submods');
  nav.innerHTML = SUB.map(([k, t]) => `<button type="button" data-sub="${k}"${k === 'afe' ? ' class="active"' : ''}>${t}</button>`).join('');
  nav.querySelectorAll('button').forEach((b) => (b.onclick = () => abrir(b.dataset.sub)));
  document.querySelectorAll('.mod-btn').forEach((b) => b.addEventListener('click', () => { nav.hidden = b.dataset.mod !== 'resp'; abrir('afe'); }));
  // ☰ muestra u oculta los filtros del submódulo que está a la vista
  document.getElementById('btnPanel').addEventListener('click', (e) => {
    if (!document.body.classList.contains('con-sub')) return;
    e.stopImmediatePropagation(); marco.contentDocument?.getElementById('btnPanel')?.click();
  }, true);
}
