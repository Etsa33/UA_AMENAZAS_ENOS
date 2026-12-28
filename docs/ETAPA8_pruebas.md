# Etapa 8: pruebas locales, correcciones y rendimiento

> **Documento histórico** de la versión anterior (diciembre 2026). Los criterios y datos vigentes están en [METODOLOGIA.md](METODOLOGIA.md).

Fecha: 11/12/2026 · Navegador: Chromium (panel del navegador de Claude) · Servidor local: `python -m http.server`

## 1. Cómo probar el geoportal en la computadora

Los navegadores no permiten abrir `index.html` con doble clic (bloquean la lectura de los datos con `file://`). Hay que usar un servidor local:

```powershell
cd "C:\Users\ANAI\OneDrive\Desktop\EABG\01_procesos\03_geoportal"
python -m http.server 8765 --bind 127.0.0.1
```

Luego abrir **http://127.0.0.1:8765/GEOPORTAL_MTDH/**. Esta ruta, con el geoportal dentro de una subcarpeta, es equivalente a la de GitHub Pages (`https://etsa33.github.io/<repositorio>/`): todas las rutas del código son relativas.

Para detener el servidor: `Ctrl + C` en la ventana de PowerShell.

Tras actualizar archivos, recargar sin caché con `Ctrl + Shift + R`.

## 2. Revisión de archivos y rutas

| Prueba | Resultado |
|---|---|
| Rutas relativas (sin `/` inicial) en HTML, JS, CSS y `config/capas.json` | OK |
| 22 archivos de datos referenciados existen con las mismas mayúsculas y minúsculas (GitHub Pages distingue mayúsculas) | OK |
| Importaciones entre módulos JS con nombre exacto | OK |
| Tamaño por archivo (límite de GitHub: 100 MB; recomendado < 50 MB) | OK: el mayor es `susc_inundaciones.geojson` (8 MB) |
| Tamaño total del geoportal | 36,5 MB |

## 3. Rendimiento de carga inicial

Al abrir se cargan solo: configuración, límites de provincias y cantones, UA, lista DPA y advertencia INAMHI. Las demás capas se descargan al activarlas.

| Medida | Local | Estimado en GitHub Pages (gzip) |
|---|---|---|
| Datos iniciales | 10,0 MB | ≈ 2,2 MB |
| Mayor archivo inicial (`ua_oct2026.json`) | 5,7 MB · 140 ms | ≈ 0,9 MB |
| Página lista (DOMContentLoaded) | 0,1 s | depende de la conexión (≈ 2–4 s con 10 Mbps) |

Capas bajo demanda (gzip estimado): susceptibilidad a inundaciones 2,0 MB; GFM Guayas 1,1 MB; parroquias 1,3 MB; eventos SNGR 0,13 MB; alojamientos 0,2 MB.

## 4. Pruebas funcionales

| Prueba | Resultado |
|---|---|
| Prevención nacional: 9.869 UA, 5.508 expuestas | OK |
| Filtros dependientes: Azuay (15 cantones, 426 UA / 303 expuestas) → Cuenca (22 parroquias, 167 / 112) → Baños (10 / 9) | OK |
| Filtro de servicio (Acompañamiento Familiar: 176 / 72) | OK |
| «Limpiar filtros» restablece territorio, servicio y modalidad | OK |
| Preparación nacional: 9.310 UA dentro de la advertencia, 5.214 expuestas | OK |
| Respuesta: 2.594 eventos; Manabí 279; última semana 46 | OK |
| «Limpiar filtros» en Respuesta restablece período y tipos de evento | **Corregido** (antes conservaba «Última semana») |
| Capas: susceptibilidad (inundaciones y movimientos en masa), advertencia, GFM Manabí y Guayas, El Niño (CAF) | OK, con leyenda |
| Leyenda al cambiar de módulo (no quedan capas ni leyendas del módulo anterior) | OK |
| Ventana emergente de evento SNGR y de UA | OK |
| Clic en «Mayor impacto en la última semana» acerca el mapa al evento | OK |
| Selección por polígono (Etapa 4: 1.188 UA en Guayaquil) | OK; las descargas usan el mismo filtro |
| Descargas Excel y GeoJSON (Guayas: 1.820 UA, 1.816 en advertencia, 29 eventos de la última semana) | OK |
| Errores en la consola | Ninguno |

## 5. Tamaños de pantalla

| Pantalla | Resultado |
|---|---|
| Escritorio (≥ 1100 px) | Filtros e indicadores abiertos a los lados del mapa |
| Tableta (760–1100 px) | **Corregido:** abre solo con filtros; los indicadores se abren con el botón › |
| Celular (< 760 px) | **Corregido:** los paneles ocultos ensanchaban la página (698 px en un teléfono de 375 px). Ahora el ancho es exacto y abrir un panel cierra el otro |

## 6. Correcciones de esta etapa

1. `respuesta.js`: «Limpiar filtros» restablece período y tipos de evento.
2. `estilos.css`: `.escena{overflow:hidden}` y `html,body{overflow-x:hidden}` (desborde horizontal en celular).
3. `interfaz.js`: en celular un solo panel abierto a la vez; en tableta se inicia solo con el panel de filtros.
4. Protección de datos: se quitó el campo **RUC** de `data/ua_oct2026.json` (y de `04_capas_web.py`), porque cuando el cooperante es persona natural contiene su cédula.

## 7. Limitaciones conocidas

- Las librerías (Leaflet, ExcelJS, etc.) se cargan desde cdnjs: el geoportal necesita internet.
- En conexiones lentas, la capa de susceptibilidad a inundaciones (≈ 2 MB comprimidos) puede tardar unos segundos.
- La capa GFM solo cubre Manabí y Guayas (no hubo detección útil en Esmeraldas).
- Pendiente: resumen ejecutivo (se esperan las capturas de referencia).
