# Paridad: Rumbo frente a Zoho CRM (núcleo de ventas)

Fecha: 2026-11-27. Herramienta: `parity.py` sobre `replica/features.csv`.

## Cifras

| medida | resultado |
| --- | --- |
| **Paridad de funciones** | **90,5 / 100** (44 funciones puntuadas; imprescindible ×3, deseable ×2, opcional ×1, parcial = ½) |
| Imprescindibles | **24 de 24** hechas |
| Bugs abiertos | 0 S1, 0 S2 (ver `bugs.md`) |
| Pruebas | e2e 48/48, base de datos 48/48 |
| Paridad de diseño (layout) | **no medida** (ver abajo) |

Ojo: la cifra es sobre el **alcance acordado** (el núcleo de ventas para un
equipo pequeño). Frente a Zoho CRM completo, con automatizaciones, IA,
telefonía, informes, inventario y personalización, Rumbo cubre una parte
pequeña, y es a propósito: esas 9 áreas están fuera de alcance y no se puntúan.

## Por área (de más débil a más fuerte)

| área | puntuación | qué falta |
| --- | --- | --- |
| ajustes | 0 | configurar las etapas del embudo |
| datos | 0 | importar y exportar CSV |
| vistas | 40 | vistas guardadas propias, más filtros, acciones masivas |
| registros | 60 | línea de tiempo completa, etiquetas |
| actividades | 93 | recordatorios |
| leads | 96 | detección de duplicados al crear |
| oportunidades | 96 | varios embudos |
| resto (contactos, cuentas, notas, búsqueda, inicio, equipo, acceso, interfaz) | 100 | — |

## Lo que falta, en orden de construcción

1. [deseable] Línea de tiempo completa de cada registro (hoy solo historial de etapas).
2. [deseable] Filtros por más campos en las listas.
3. [deseable] Vistas guardadas propias (hoy fijas: Todos, Míos, Creados esta semana).
4. [opcional] Recordatorios de actividades.
5. [opcional] Importar y exportar CSV.
6. [opcional] Varios embudos.
7. [opcional] Detección de duplicados al crear.
8. [opcional] Etiquetas.
9. [opcional] Configurar etapas.
10. [opcional] Acciones masivas.

Este orden se revisará con lo que digan los usuarios reales de Zoho (paso
siguiente, `/replica-entrepreneur`): lo que más se queja la gente va primero.

## Paridad de diseño: por qué no se mide

`imgdiff.py` compara capturas del original y del clon en la misma pantalla y
estado. No hay capturas del original: el recon se hizo **sin cuenta** de Zoho,
solo con documentación pública, y los términos de Zoho prohíben usar el servicio
con fines competitivos o de benchmarking (cláusula xv). Por eso no se ha abierto
una cuenta para sacarlas, y no se hará. Además, el aspecto exacto del original
es su imagen de marca: Rumbo no debe parecerse visualmente, solo hacer el mismo trabajo.

Las capturas del clon están en `replica/clone-screens/` para comparaciones
de Rumbo consigo mismo (regresiones) con `--mode pixel`.

## Diferencias de comportamiento (según la documentación pública del original)

| recorrido | Zoho CRM hace | Rumbo hace | decisión |
| --- | --- | --- | --- |
| Convertir lead | diálogo de conversión; empareja por correo y empresa; mueve adjuntos | página de conversión que **avisa antes** si la empresa o el contacto ya existen; empareja ignorando mayúsculas, acentos, puntos y comas | mantener (más claro) |
| Mover oportunidad | kanban con arrastrar | arrastrar **y** selector «Mover» con teclado; pide motivo al perder | mantener (accesible) |
| Actividades | tres módulos (Tareas, Llamadas, Reuniones) | una lista con pestañas; abiertas/cerradas en cada ficha | mantener (más simple para equipos pequeños) |
| Campos | personalizables (módulos, diseños) | fijos | mantener por ahora; revisar si los usuarios lo piden |
| Borrar | permisos por perfil | solo quien lo tiene asignado o un admin, impuesto por la base de datos | mantener |
| Clics del camino principal (crear lead → convertir con oportunidad) | ~3 + 3 (diálogo) | 3 + 3 | igual |

## Veredicto

**Publicable en su alcance**: las 24 imprescindibles hechas, paridad 90,5 (más
de 80), ningún bug S1 ni S2 abierto. Aún no es «mejor que el original»: para
eso faltan las mejoras que salgan de las quejas reales de sus usuarios.

Antes de lanzarlo de verdad faltan también la marca propia (`/replica-brand`),
el dominio para enviar correos y la publicación (`/replica-deploy`).
