# Etapa 2 – Arquitectura y optimización de capas (09/12/2026)

> **Documento histórico** de la versión anterior (diciembre 2026). Los criterios y datos vigentes están en [METODOLOGIA.md](METODOLOGIA.md).

> **Actualización 10/12/2026 – cambio de capas de susceptibilidad (vigente).**
> La Multiamenaza IEE – MAGAP 2015 no cubre las inundaciones de la Sierra ni de la Amazonía; como la alerta es nacional, se reemplazó por las capas separadas:
> - Inundaciones: `zonas_susceptibles_a_inundaciones.shp` – MAG (CGINA) con la SGR, *Mapa de susceptibilidad a inundaciones del Ecuador continental* (diciembre 2023; primera edición 2024). Categorías Media y Alta (campo `sui`).
> - Movimientos en masa: `movma_2011.shp` – SNGR, 2011. Categorías Media, Alta y Muy Alta (campo `movmasa`; mismo criterio de septiembre).
> - Exposición con buffer de 100 m: **5.508 UA expuestas de 9.869**. Inundaciones 1.216 (727 Alta, 489 Media); movimientos en masa 4.665 (785 Muy Alta, 1.513 Alta, 2.367 Media); 373 UA con ambas.
> - Capas web nuevas: `susc_inundaciones.geojson` y `susc_movimientos_masa.geojson` (reemplazan a `multiamenaza_*.geojson`). Ver `inventario_capas.csv`.
> - La matriz `UA_OCT2026_AMENAZAS.xlsx` se rellenó sobre la versión ajustada por Etsa (RESUMEN con columna Muy Alta). Las secciones siguientes que mencionan la multiamenaza quedan como antecedente.

## 1. Estructura del proyecto

```
03_geoportal/
├── 00_fuentes/            insumos originales (no se modifican)
├── 02_procesamiento/
│   ├── scripts/           01_exposicion_ua.py · 02_comparacion_sep_oct.py · 03_matriz_excel_shp.py · 04_capas_web.py
│   └── intermedios/       multiamenaza Media/Alta (GPKG), UA con exposición (GPKG), comparación sep–oct (CSV)
├── 03_salidas/            UA_OCT2026_AMENAZAS.xlsx · shp/ua_oct2026_amenazas.shp · shp/ua_oct2026_expuestas_multiamenaza.shp
└── GEOPORTAL_MTDH/        sitio estático para GitHub Pages (repositorio nuevo en etsa33)
    ├── index.html, assets/css, assets/js, assets/img   (Etapa 3)
    ├── config/capas.json  rutas, fuentes, colores y modo de carga de cada capa
    ├── data/              capas optimizadas (WGS84, GeoJSON RFC 7946 / JSON compacto)
    └── docs/              inventario_capas.csv y esta nota
```

Arquitectura: HTML + CSS + JavaScript modular con Leaflet 1.9.4 (misma base y librerías que el v6: markercluster, leaflet.draw, ExcelJS, html2canvas), sin backend. Las capas se declaran en `config/capas.json`; en la fase institucional se cambia la `url` por un servicio (WFS/OGC API, teselas vectoriales) sin reescribir la aplicación. Capas con `carga: "demanda"` se descargan solo al activarlas.

## 2. Inventario de capas web

| Capa (data/) | Fuente | CRS original | Original (MB) | Web (MB) | Entidades | Tratamiento |
|---|---|---|---:|---:|---:|---|
| dpa_parroquias.geojson | MDG 17.07.2026 | UTM 17S | 214,9 | 4,8 | 1.052 | grilla 1 m; coverage_simplify 100 m; traslapes y vacíos asignados al vecino; cobertura reconstruida en grilla de 5 decimales (sin vacíos, traslapes ni geometrías inválidas). Script `02_procesamiento/scripts/07_dpa_topologia.py` (10/12/2026) |
| dpa_cantones.geojson | MDG (unión de parroquias) | UTM 17S | 91,8 | 2,5 | 226 | ídem, coverage_union_all; límites anidados |
| dpa_provincias.geojson | MDG (unión de parroquias) | UTM 17S | 28,6 | 1,0 | 26 | ídem (incluye zona en estudio Juval e “ISLA”) |
| multiamenaza_inundaciones.geojson | IEE – MAGAP, 2015 | UTM 17S, Polygon ZM | 1.044,1* | 7,7 | 2 clases | solo Media/Alta; 2D; coverage_simplify 60 m; partes < 1 ha fuera |
| multiamenaza_movimientos_masa.geojson | IEE – MAGAP, 2015 | UTM 17S, Polygon ZM | (*) | 8,0 | 2 clases | ídem |
| ua_oct2026.json | SIIMTDH, corte oct. 2026 | UTM 17S | 0,3 (shp) | 5,0 | 9.869 | 43 campos de la matriz + lat/lon; JSON compacto (mapa, fichas y descargas) |
| alojamientos_temporales.geojson | SNGR | WGS84 | 2,0 | 1,3 | 2.852 | sin nombre/teléfono del responsable, recomendaciones ni fecha de cierre; campo `mtdh` |
| advertencia_inamhi_92.geojson | INAMHI n.º 92 | WGS84 | 1,6 | 0,6 | 4 niveles | simplificación 20 m; disuelto por nivel |
| enos_caf_72_82_97.geojson | CAF | UTM 17S | 2,0 | 0,1 | 17 | simplificación 50 m |
| gfm_inundacion_20261205_manabi.geojson | Copernicus GFM | WGS84 | 22,3** | 0,4 | 1 | DN = 1; unión; simplificación 10 m; manchas < 3 píxeles fuera |
| gfm_inundacion_20261205_guayas.geojson | Copernicus GFM | WGS84 | (**) | 8,8 | 1 | ídem |

\* tamaño del shapefile completo (todos los componentes). \** suma de los seis GeoJSON de ambas provincias.
Total `data/`: 42,1 MB; ningún archivo supera 9 MB (límite de advertencia de GitHub: 50 MiB). GitHub Pages sirve GeoJSON comprimido (gzip), por lo que la transferencia real es aprox. 25–30 % de esos valores.

Pendiente para la Etapa 6 (no se publican completas):
- Ríos IGM `rio_l` (113 MB) y `rio_a` (24 MB): solo se extraerán los tramos que coincidan con el SitRep (por nombre `nam` dentro de la parroquia declarada).
- Eventos SNGR (Google Sheet, lectura gviz CSV), kits/bonos, estado de UA y viviendas por parroquia: tablas JSON pequeñas.

Observaciones de calidad:
- La capa parroquial del MDG no es una cobertura topológicamente perfecta (pequeños traslapes de origen, aprox. 1 km² de 257.215 km²). Tras simplificar quedan 3 provincias con geometría marcada como inválida por el redondeo; no afecta la visualización en Leaflet. Se revisará en la Etapa 3.
- La multiamenaza web es solo para visualización: la exposición de las UA se calculó con la geometría original sin simplificar.

## 3. Matriz UA_OCT2026_AMENAZAS

- Universo: 9.869 registros (9.859 códigos únicos; 10 UA aparecen dos veces, igual que en la base fuente), los cinco servicios, incluido Acompañamiento Familiar (176).
- Fuente de atributos: `ua_coord_validadas_oct2026.xlsx` corregido por Etsa (10/12/2026), que incluye `cod_cc` y `cabe_canto`; los puntos se construyen con sus columnas x, y (idénticas al shapefile).
- Criterio (actualizado 10/12/2026): un **buffer de 100 m** alrededor de la UA intersecta un polígono de MULTIAMENAZAS_EC con `SUSC_TOTAL` Media o Alta de inundaciones o movimientos en masa (IEE – MAGAP, 2015). En cada amenaza se toma la categoría más alta dentro del radio. Sin sequía ni incendios forestales.
- Resultado: **3.056 UA expuestas** (sin buffer eran 2.340). Inundaciones: 1.274 (729 Alta, 545 Media); movimientos en masa: 1.918 (395 Alta, 1.523 Media); 136 UA tienen ambas amenazas.
- Cruce con el MDG: `cod_cc` coincide con `DPA_PARROQ` de la capa parroquial en el 100 % de las UA (con `dpa_par` solo 6.798), porque la capa MDG tiene cabeceras cantonales y parroquias rurales, no parroquias urbanas. El geoportal filtra y agrega por parroquia con `cod_cc`.
- Formato: se tomó el libro de septiembre como plantilla (logos, estilos, hipervínculos). Hojas: ÍNDICE, UA_OCTUBRE_2026 (45 columnas), DICCIONARIO_VARIABLES, RESUMEN y RESUMEN_MULTIA. Se quitaron las columnas de sequía e incendios y la categoría “Muy alta”, que no existe en la multiamenaza.
- Shapefiles (UTM 17S, UTF-8): `ua_oct2026_amenazas` (todas) y `ua_oct2026_expuestas_multiamenaza` (2.340). Campos de exposición abreviados: `sus_inund`, `sus_movmas`, `multiamen`.

### Por qué no coincide con las 6.220 de septiembre
1. **Distinta cobertura de amenaza.** Septiembre usó inundaciones MAGAP 2015 y movimientos en masa SNGR 2011 (con categoría “Muy alta”), y además sequía e incendios. Octubre usa solo la multiamenaza IEE – MAGAP 2015.
2. **Las zonas urbanas son “No aplicable” en la multiamenaza.** 4.748 UA (48 %) tienen su punto en polígonos “NO APLICABLE”, y 3.641 de ellas están en área urbana. Con el buffer de 100 m, 538 de esas UA quedan expuestas por estar cerca de zonas Media/Alta. Aun así baja Guayas (426 frente a 950) y Pichincha (106 frente a 372). De las 9.828 UA comunes a ambos cortes, 3.689 que estaban expuestas en septiembre ya no lo están: 2.037 por estar en “No aplicable” y 1.652 por estar en susceptibilidad baja o muy baja.
3. **Diferente universo de UA.** 32 UA solo están en septiembre y 31 solo en octubre.

Implicación: la exposición de las UA urbanas puede quedar por debajo de la real, porque la capa no evalúa esas áreas (solo 1.301 de 5.995 UA urbanas salen expuestas). Esto se declara en las notas técnicas del geoportal y del Excel.

## 4. Alojamientos vinculados al MTDH
Regla por nombre (reconstruida del v6): CNH; CDI/CIBV/CEI/desarrollo infantil/centro infantil; gerontológico/geriátrico/adulto mayor/tercera edad/centro diurno; discapacidad; MIES/MTDH/MDH. Resultado: 77 alojamientos (los 76 del v6 y uno nuevo: CDI de Pimocha, Los Ríos, código 120154002A).
