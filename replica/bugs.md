# Bugs: Rumbo

Encontrados con `npm run test:e2e` (Playwright + axe) y `npm run test:db`.
El proyecto aún no está en git, así que "fixed" indica la fecha, no un commit.

Resumen: 3 bugs reales (S3), los 3 corregidos. 0 abiertos. 0 S1/S2.

### BUG-001: el menú de usuario no se puede activar por voz

- Severity: S3
- Flow / case: transversal / A11Y en todas las pantallas del CRM
- Screen: cabecera (todas)
- Build: 2026-11-27  Browser / device: Chromium (Playwright), 1440px

Steps
1. Abrir cualquier pantalla del CRM.
2. Pasar axe (WCAG 2.1 AA).

Expected: el nombre accesible del botón del menú contiene el texto visible.
Actual: `label-content-name-mismatch` (serious). El botón tenía un nombre oculto
«Menú de Lucía Ferrer» y se veía «LF Lucía Ferrer»; quien usa control por voz
no podía activarlo diciendo lo que ve.
Evidence: prueba `A11Y /` y siguientes (primera ejecución).
Suspected cause: `aria-label` en el `<summary>` de `user-menu.tsx`.
Status: fixed 2026-11-27 (se quita el `aria-label`; el nombre visible es el
nombre accesible y en pantallas estrechas queda solo para lectores de pantalla).

### BUG-002: los "Cargando…" no se anuncian

- Severity: S3
- Flow / case: transversal / A11Y (cualquier pantalla mientras carga)
- Screen: esqueletos de carga
- Build: 2026-11-27  Browser / device: Chromium (Playwright), 1440px

Steps
1. Abrir una pantalla y pasar axe mientras aún muestra el esqueleto gris.

Expected: el lector de pantalla anuncia que está cargando.
Actual: `aria-prohibited-attr` (serious): `aria-label="Cargando"` en un `div`
sin rol, que los lectores ignoran.
Evidence: pruebas `A11Y /acceso`, `/equipo` y otras (primera ejecución).
Status: fixed 2026-11-27 (`role="status"` en `Skeleton`, `ui.tsx`).

### BUG-003: abrir un registro borrado registra un error interno en el navegador (intermitente)

- Severity: S3
- Flow / case: F08 / F08-N1
- Screen: fichas y ediciones de lead, contacto, empresa y oportunidad
- Build: 2026-11-28  Browser / device: Chromium (Playwright), 1440px

Steps
1. Borrar una oportunidad.
2. Abrir su antigua dirección (/oportunidades/:id).

Expected: «No encontramos ese registro», sin errores.
Actual: el mensaje sale, pero a veces la página registra «Minified React error #419»
(una sección de la página falló en el servidor y se rehízo en el navegador).
Evidence: prueba `F08-H2 … F08-N1` (1 fallo de 4 ejecuciones completas).
Suspected cause: `notFound()` lanzado dentro de un `<Suspense>` cuya parte ya se había
empezado a enviar.
Status: fixed 2026-11-28 (las fichas devuelven `<RecordMissing>` en lugar de lanzar
`notFound()`; la respuesta ya era 200 en ese caso, así que no cambia nada para buscadores).

## Para revisar (no reproducido como fallo de Rumbo)

- Aviso de "hydration mismatch" en el Chrome del usuario: lo provoca una
  extensión del navegador que añade `data-last-active-input` a los campos.
  No aparece en Chromium limpio (las pruebas fallan con cualquier error de
  consola y pasan).
- Fallos de la primera ejecución que eran de las pruebas, no de la app
  (selectores ambiguos, una prueba que leía la URL antes de navegar): corregidos
  en las pruebas.
