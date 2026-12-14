# Metodología y criterios del geoportal

DGID – MTDH · diciembre 2026. Esta nota resume los criterios vigentes. Donde difiera de los informes de etapas anteriores, prevalece esta nota.

## 1. Sistema de referencia y tratamiento general

- Análisis espaciales en **WGS 84 / UTM 17 S (EPSG:32717)** con las geometrías originales sin simplificar.
- Visualización en **WGS 84 (EPSG:4326)**. Los límites y las zonas de susceptibilidad se simplifican solo para la web; los resultados numéricos no dependen de esa simplificación.
- Límites territoriales: MDG, Organización Territorial del Estado (17/07/2026). Las UA se cruzan con la parroquia por `cod_cc`, porque la capa del MDG contiene cabeceras cantonales y parroquias rurales, no parroquias urbanas.

## 2. Prevención: exposición de las Unidades de Atención

- **Universo:** 9.869 UA del SIIMTDH con georreferenciación validada, corte octubre 2026 (cinco servicios).
- **Exposición:** una UA está expuesta si un **radio de 100 m** alrededor de su ubicación intersecta:
  - susceptibilidad a **inundaciones** media o alta (MAG–CGINA/SGR, diciembre 2023, 1.ª ed. 2024), o
  - susceptibilidad a **movimientos en masa** media, alta o muy alta (SNGR, 2011).
- En cada amenaza se registra la categoría más alta dentro del radio. «Multiamenaza» = expuesta a cualquiera de las dos amenazas.
- **Resultado:** 5.508 UA expuestas (inundaciones 1.216; movimientos en masa 4.665; 373 con ambas).
- La capa de movimientos en masa se publica como imagen (celda de 100 m) por su tamaño; la exposición se calculó con el vector original.
- Coropletas: número de UA expuestas por provincia, cantón o parroquia, en cortes por cuantiles.
- **Alojamientos vinculados al MTDH:** se identifican por el nombre del alojamiento (CNH, CDI/CIBV, centros gerontológicos, de discapacidad, MIES/MTDH): 77 de 2.852. No se publica su estado operativo, porque no está validado.

## 3. Preparación

- **Advertencia INAMHI n.º 92** (04/12/2026 22:00 – 07/12/2026 22:00): una UA está en un nivel si su punto cae dentro del polígono (punto en polígono, capa original). La zona de crecida se evalúa aparte (3.576 UA).
- **Estado de atención de las UA:** matriz «UA suspendidas y cerradas» (respuesta al 08/12/2026): 114 unidades CDI y CNH (39 cerradas, 75 suspendidas). De ellas, 98 coinciden con el corte de octubre y 16 no constan. Las demás UA de Desarrollo Infantil Integral se presentan como «sin novedad». Para otros servicios no hay estado reportado.

## 4. Respuesta

### 4.1 Eventos SNGR (desde el 29/08/2026)

Fuente: base de eventos peligrosos de la SNGR (Google Sheets), descargada con `08_eventos_sngr.py`. Los criterios siguen `Resumen_depuracion_eventos_SNGR.xlsx`:

1. **Inundaciones:** evento «Inundación».
2. **Movimientos en masa:** aluvión, avalancha, deslizamiento, hundimiento, reptación, socavamiento y subsidencia de origen hidrometeorológico (época lluviosa o lluvias en la causa o la descripción); caídas solo cuando la causa es la lluvia.
3. **Lluvias intensas y granizadas:** se asignan a la amenaza que menciona su descripción (puede ser a ambas).
4. **Duplicados:** misma fecha, parroquia, amenaza y sector; se conserva el de mayor impacto.
5. **Validación espacial:** el evento se dibuja como punto solo si su coordenada cae dentro de la parroquia declarada (MDG 2026; las parroquias urbanas se asignan a su cabecera cantonal). Todos los eventos se cuentan en los indicadores por su parroquia declarada.
6. **Última semana:** siete días hasta la fecha más reciente de la base. El «mayor impacto» ordena por personas afectadas y damnificadas.
7. No se publican descripciones ni acciones, porque son texto libre que puede contener datos personales.

Resultado al 11/12/2026: 2.594 eventos (1.872 de inundaciones y 722 de movimientos en masa); 2.165 con coordenada validada.

### 4.2 Cuerpos de agua en crecida

Son los nombres de ríos, esteros, quebradas y canales citados en la descripción de los eventos de inundación (extracción automática por patrón de texto). No se dibujan, porque no se dispone de la red hídrica completa a nivel nacional. Pueden aparecer variantes de escritura del mismo río.

### 4.3 Viviendas en zonas susceptibles

- **Insumo:** INEC, cartografía censal 2021, capa `viv_p` (5.578.282 puntos).
- **Depuración:** se retiraron 470.573 puntos que no son viviendas: equipamientos del Catálogo de Objetos Censales (templos, establecimientos educativos y de salud, campos deportivos, parques, casas comunales, etc.) y lotes vacíos. Quedan **5.107.525 viviendas** en parroquias.
- **Exposición:** vivienda (punto) dentro de susceptibilidad a inundaciones media o alta, o a movimientos en masa media, alta o muy alta, con las mismas capas del módulo Prevención. **Resultado:** 1.849.869 viviendas expuestas (36,2 %).
- **Diferencia con `resumen_viviendas_amenaza3`:** aquí no se aplica la recurrencia de eventos ni la capa MULTIAMENAZAS_EC.
- **Limitación:** un edificio multifamiliar cuenta como una vivienda y se incluyen viviendas desocupadas, por lo que las cifras son una aproximación. No se recomienda estimar población multiplicando por el tamaño promedio del hogar.

### 4.4 Acciones del MTDH

Brigadas, kits y bono de contingencia por provincia, del 29/08/2026 al 08/12/2026 (hoja «Provincias» de `MTDH_datos_riesgos`). Cada acción conserva su unidad y no se suman entre sí. No hay desagregación cantonal.

### 4.5 Inundación observada y El Niño

- **Copernicus GFM:** extensión observada de inundación del 05/12/2026 (Sentinel-1), solo Manabí y Guayas; en Esmeraldas no hubo detección útil. Una UA está «en zona inundada» si se ubica a menos de 100 m de la mancha (35 UA).
- **CAF:** áreas afectadas por El Niño 1972-73, 1982-83 y 1997-98, como referencia histórica.

## 5. Descargas

Se generan en el navegador con los filtros activos (territorio, selección por polígono y filtros del módulo). Cada Excel incluye una hoja CRITERIOS con la fecha de generación, la fecha de corte, los filtros, las fuentes y las notas. Formato geográfico: GeoJSON (EPSG:4326). Los shapefiles completos de la matriz de UA están en `03_salidas\shp` (no se publican en la web).

## 6. Protección de datos

No se publican nombres ni teléfonos de responsables de alojamientos, el RUC de cooperantes ni las descripciones de eventos. Los insumos de `00_fuentes` no se suben al repositorio.
