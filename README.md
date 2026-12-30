# Geoportal MTDH · Respuesta, preparación y prevención ante el Fenómeno de El Niño

Ministerio de Trabajo y Desarrollo Humano (MTDH) · Subsecretaría de Gestión de Datos y Estudios · Dirección de Gestión de Información y Datos (DGID).

Geoportal estático (HTML, CSS y JavaScript, sin servidor de aplicaciones) para la gestión del riesgo en las Unidades de Atención (UA) del MTDH frente a inundaciones y movimientos en masa. Está diseñado para publicarse en **GitHub Pages**.

## Módulos

| Módulo | Contenido |
|---|---|
| **Respuesta** | **Afectación territorial** (inundación GFM, eventos SNGR con 10 o más familias damnificadas, alojamientos activos, UA y cifras del SITREP) y cinco módulos: Capacidad institucional, Asistencia humanitaria entregada, Disponibilidad de bienes, Movilización y distribución, Brechas y alertas estratégicas. |
| **Preparación** | Advertencia meteorológica INAMHI n.º 95 (capa digital; nivel crítico según el PDF oficial); UA por nivel, servicio y modalidad. |
| **Prevención** | UA de noviembre 2026: exposición a inundaciones y movimientos en masa (susceptibilidad oficial y recurrencia de eventos, radio de 200 m), lluvia pronosticada y prioridad de alerta; UA agrupadas, filtro por servicio y por clic en el mapa; coropletas por provincia, cantón y parroquia; alojamientos calificados. |

Todos los módulos tienen filtros territoriales dependientes (provincia → cantón → parroquia), leyenda, notas técnicas y fuentes al pie, y descargas en Excel (con coordenadas) y del mapa como imagen (PNG). Cada módulo y submódulo conserva sus propios filtros. Al pasar el mouse por los títulos y las opciones de la columna izquierda aparece su explicación; en el celular, al tocar la «i» (`assets/js/ayuda.js`). Los ajustes para laptop y celular están en `assets/css/adaptable.css`.

## Estructura

```
GEOPORTAL_MTDH_UNIFICADO/
├── index.html              página única
├── config/capas.json       rutas de datos, colores y opacidades (se edita sin tocar el código)
├── assets/
│   ├── css/estilos.css
│   ├── img/                logotipos
│   └── js/                 módulos ES (main, mapa, capas, filtros, descargas…) y modulos/ (prevención, preparación, respuesta)
├── respuesta/              cinco módulos de respuesta (se abren dentro de la misma página)
├── data/                   capas optimizadas (GeoJSON, JSON compacto y PNG)
└── docs/                   inventario de capas, metodología, guía de uso y publicación, informes de etapas
```

## Uso rápido (local)

```powershell
cd "C:\ruta\a\la\carpeta\que\contiene\GEOPORTAL_MTDH_UNIFICADO"
python -m http.server 8765 --bind 127.0.0.1
```

Abrir http://127.0.0.1:8765/GEOPORTAL_MTDH_UNIFICADO/ en el navegador. No se puede abrir `index.html` con doble clic.

## Documentación

- [Guía paso a paso: uso local, publicación en GitHub Pages y actualización](docs/GUIA_USUARIA.md)
- [Metodología y criterios](docs/METODOLOGIA.md)
- [Inventario de capas](docs/inventario_capas.csv)
- [Arquitectura y datos (Etapa 2)](docs/ETAPA2_arquitectura_y_datos.md)
- [Pruebas y rendimiento (Etapa 8)](docs/ETAPA8_pruebas.md)

## Librerías (cargadas desde cdnjs)

Leaflet 1.9.4, Leaflet.draw 1.0.4, Leaflet.markercluster 1.5.3, ExcelJS 4.4.0 y html2canvas 1.4.1. Mapas base: OpenStreetMap, CARTO y Esri. El geoportal requiere conexión a internet.

## Protección de datos

No se publican datos personales: se excluyen los nombres y teléfonos de responsables de alojamientos, el RUC de los cooperantes, los correos y teléfonos de las UA, y las descripciones de los eventos SNGR (texto libre). El repositorio no contiene contraseñas, tokens ni credenciales.

## Fuentes

MTDH (SIIMTDH, corte noviembre 2026; matriz UA_NOV26_AMENAZAS_1; datos de riesgos al 08/12/2026) · SNGR (SITREP 173; matriz de eventos peligrosos; alojamientos temporales; susceptibilidad a movimientos en masa 2011) · MAG–CGINA/SGR 2024 (inundaciones) · INAMHI (advertencia n.º 95; pronóstico de lluvia) · Copernicus EMS – GFM · CAF · INEC (cartografía censal 2021) · MDG (Organización Territorial del Estado, 17/07/2026).
