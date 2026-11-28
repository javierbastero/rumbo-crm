# Build log: Rumbo (réplica del núcleo de ventas de Zoho CRM)

Fecha: 2026-11-27. Nombre provisional: **Rumbo**. Interfaz en español.

## Cómo arrancarlo

```powershell
cd "C:\Users\Lenovo\REPLICA - BUILD\zoho-crm\web"
npm run dev -- -p 3100
```

Abrir http://localhost:3100. (En la app de Claude hay una configuración
`zoho-crm` en `.claude/launch.json` que hace lo mismo.)

Los datos viven en `web/.data/db.json`. Para volver a los datos de prueba
iniciales, borra la carpeta `web/.data` y recarga. Ahora mismo contiene, además
de los datos de prueba, lo que se creó durante la verificación (la lead
«Begoña Núñez Ortega» de Cerámicas Levante convertida, etc.).

## Qué se hizo en esta sesión

| fase | archivo | estado |
| --- | --- | --- |
| Recon | `recon.md`, `features.csv` | hecho, solo fuentes públicas; términos de Zoho anotados |
| Arquitectura | `architecture.md`, `schema.sql` | hecho; el SQL **no se ha ejecutado** contra un Postgres real |
| Diseño | `design/tokens.json`, `tokens.css`, `components.md`, `contrast-report.txt` | hecho; 28 pares, 0 fallos AA |
| Build | `web/` | primera versión con capa de datos local |

### Pantallas

| ID | pantalla | estado | notas |
| --- | --- | --- | --- |
| S01 | Inicio | hecho | pendiente de hoy, embudo abierto, cierres en 30 días |
| S02 | Lista de leads | hecho | vista, estado, origen, texto; vacío y "sin resultados" |
| S03 | Crear / editar lead | hecho | errores por campo, conserva lo escrito |
| S04 | Ficha de lead | hecho | aviso con enlaces cuando está convertido |
| S05 | Convertir lead | hecho | avisa si la cuenta o el contacto ya existen y los reutiliza |
| S06 | Lista de contactos | hecho | |
| S07 | Ficha de contacto | hecho | |
| S08 | Lista de cuentas | hecho | con nº de oportunidades abiertas |
| S09 | Ficha de cuenta | hecho | reúne actividades de la cuenta, sus contactos y sus oportunidades |
| S10 | Kanban | hecho | arrastrar y soltar + selector «Mover» por tarjeta; totales por columna; motivo al perder |
| S11 | Lista de oportunidades | hecho | |
| S12 | Ficha de oportunidad | hecho | barra de etapas, historial de etapas |
| S13 | Crear oportunidad | hecho | desde menú, cuenta o contacto |
| S14 | Actividades | hecho | pestañas por tipo, pendientes / hechas |
| S15 | Nueva actividad | hecho | diálogo: tarea, llamada o reunión |
| S16 | Búsqueda global | hecho | sin distinguir acentos |
| S17 | Ajustes | no empezado | |

Matriz de funciones: imprescindibles 25 de 25 hechas; deseables 6 hechas,
5 parciales, 2 sin hacer; opcionales 0 de 7. Detalle en `features.csv`.

## Verificado en el navegador (http://localhost:3100)

Camino principal, de punta a punta:

1. Crear lead vacío → errores en apellido y empresa. Crear «Begoña Núñez
   Ortega», Cerámicas Levante → ficha con aviso «Lead creado».
2. Registrar una llamada hecha (12 min) en el lead → aparece en cerradas.
   Añadir una nota → aparece.
3. Convertir con oportunidad de 18.500 € → se crean cuenta, contacto y
   oportunidad; la llamada y la nota pasan al contacto.
4. Kanban: mover de Calificación a Propuesta (soltando) y de Propuesta a
   Negociación (selector «Mover»); se guarda al recargar; los totales cambian.
5. Ficha de la oportunidad: pulsar «Ganada» → aviso de ganada e historial
   Calificación → Propuesta → Negociación → Ganada.
6. Tarea nueva en la oportunidad → aparece en la ficha y en la de la cuenta;
   completarla la pasa a "Hechas" y se puede reabrir.
7. Ficha del contacto y de la cuenta muestran todo lo anterior.
8. Buscar «ceramicas» (sin tilde) → 4 resultados, uno por módulo.
9. Convertir un lead de una empresa existente (Talleres Arrieta) sin
   oportunidad → contacto dentro de la cuenta existente; sigue habiendo 6
   cuentas. Volver a abrir «Convertir» de ese lead → redirige a la ficha.
10. Editar un lead (estado → Contactado) → «Cambios guardados».
11. Crear oportunidad a mano con importe «12.500,50» → se guarda.
12. Móvil (375 px): ficha de lead y kanban sin desbordes. Sin errores en la
    consola ni en el servidor. `tsc`, `eslint` y `next build` sin errores.

Capturas en `replica/clone-screens/`.

## No verificado

- **Arrastrar con el ratón de verdad.** La herramienta de pruebas no genera
  arrastres nativos; el código de soltar se probó con eventos de arrastre
  sintéticos y funcionó, pero falta que una persona arrastre una tarjeta a mano.
- Crear una **reunión** (sí se probaron llamada y tarea) y el diálogo de
  **motivo de pérdida** del kanban.
- `schema.sql` no se ha ejecutado en Postgres (no hay ninguno instalado). Se
  probará al conectar Supabase.
- Lector de pantalla real (sí hay etiquetas, `aria-live` y foco visible).
- Funcionamiento sin JavaScript: los formularios son de servidor y deberían ir,
  pero no se probó.

## Pendiente / siguiente

- **Backend real (`/replica-backend`)**: Supabase con `schema.sql`, login y
  equipo. Hará falta que **el usuario cree la cuenta de Supabase** y pegue sus
  claves en `web/.env.local`; nadie más debe crearla.
- Editar y borrar contactos, cuentas y oportunidades.
- Reasignar propietario; vistas guardadas propias; más filtros.
- Línea de tiempo completa por registro.
- Al fallar la validación, el foco vuelve al primer campo del formulario, no
  al primer campo con error.
- Ajustes del embudo (S17), importar/exportar CSV, recordatorios.
- `/replica-test` para un plan de pruebas completo y pruebas automáticas.

## Lo que costó más de lo previsto

- Cache Components de Next 16: el menú lateral que marca la página actual
  tenía que ir en `<Suspense>` con un respaldo que no lea la URL.
- Los textos ocultos para lectores de pantalla dentro del kanban ensanchaban
  la página entera; se arregló haciendo `relative` el contenedor con scroll.

## 2026-11-27 (2): backend Supabase

Detalle completo en `backend.md`.

- Hecho: capa Supabase con las mismas funciones que la local; acceso (entrar,
  registro, recuperar contraseña, confirmar correo), empresa, equipo e
  invitaciones, carga de datos de ejemplo; RLS y triggers entre empresas.
- Verificado: `npm run test:db` (40 comprobaciones en PGlite, todas bien);
  `tsc`, `eslint`, `next build` limpios; en el navegador, el modo local sigue
  igual (inicio, menú de usuaria, Equipo, aviso de modo local en /acceso), sin
  errores de consola.
- Proyecto real conectado: migraciones `0001` y `0002_grants` ejecutadas y
  URLs configuradas (por Claude, con la sesión de Chrome del usuario y a
  petición suya). El usuario se registró y creó su empresa; probado en Chrome
  el camino completo con datos reales (ver `backend.md`).
- No verificado: invitación a una segunda persona real y recuperar contraseña.

## 2026-11-27 (3): editar, reasignar y borrar

- Hecho: páginas de edición de contactos, empresas y oportunidades; selector
  "Asignado a" en las cuatro (también en leads); "Eliminar…" con
  confirmación en las cuatro fichas, solo visible si tienes permiso.
- Verificado en Chrome contra Supabase: editar contacto, reasignar, borrar
  oportunidad (aviso y desaparece del embudo). `next build` y `eslint` limpios.
- No verificado en el navegador: editar empresa y oportunidad, borrar lead,
  contacto y empresa (la lógica está cubierta por `npm run test:db` y es la misma
  pantalla y acción que lo probado); un comercial sin permiso intentando borrar
  (no hay segundo usuario real).
- Nota: el aviso "1 issue" de Next en desarrollo es un atributo que añade una
  extensión de Chrome del usuario, no un fallo de Rumbo.

## 2026-11-27 (4): invitaciones por correo

- Hecho: envío de invitaciones con Resend, reenviar, correo de prueba, aviso claro si no se envía.
- Verificado: Resend aceptó el correo de prueba; aviso correcto al invitar sin dominio; `next build` limpio; la clave secreta no está en el código del navegador.
- Pendiente: dominio propio en Resend para invitar a otras personas (lo hace el usuario con sus DNS).

## 2026-11-27 (5): pruebas automáticas (paso 2)

- `replica/test-plan.md`: 40 casos numerados (camino feliz, límites, errores) para F01–F10 y transversales.
- `npm run test:e2e` (Playwright + axe): 48 pruebas en Chromium contra una copia en
  **modo de pruebas** (`RUMBO_TEST_MODE=1`, puerto 3200, datos en `.data-test`,
  compilación en `.next-test`): nunca toca Supabase, Resend ni tus datos de `.data`.
  Cada prueba falla ante errores de consola, 5xx o fallos de accesibilidad WCAG 2.1 AA.
  Resultado: **48/48, dos ejecuciones seguidas** (≈1 min cada una).
- `npm run test:db`: 48/48 (base de datos y seguridad entre empresas, PGlite).
- `replica/bugs.md`: 2 bugs reales de accesibilidad (S3), corregidos. 0 S1/S2 abiertos.
- Manual pendiente: invitación a una persona real (requiere dominio en Resend),
  recuperar contraseña con correo real, misma oportunidad movida en dos pestañas.

## 2026-11-27 (6): paridad y lo que dicen los usuarios (paso 3)

- `parity.md`: paridad de funciones **90,5/100**, imprescindibles 24/24, 0 bugs S1/S2
  → «publicable en su alcance». Paridad visual no medida (sin cuenta del original, por sus términos).
- `reviews.csv` (775 reseñas reales: 681 App Store en 7 países y 94 de Hacker News, solo
  fuentes oficiales), `feedback.md` (ranking), `themes-crm.json`, `fixes.md` (tres listas,
  plan M1–M7 y posicionamiento). Recomendado: «lo esencial, que funciona en cualquier sitio».
- `features.csv`: 6 filas nuevas de mejoras (original = no). M7 coincide con filas que ya existían.

## 2026-11-27 (7): mejoras M1 y M2 (de las reseñas de usuarios)

- M1 buscar por teléfono: `matchesRecord` / `matchesPhone` en `rules.ts`, usado en la
  búsqueda global y en las listas de leads, contactos y empresas (las dos capas de datos).
- M2 acciones rápidas: `components/quick-actions.tsx` en las fichas de lead, contacto,
  empresa y oportunidad (llamar al contacto de la oportunidad). El diálogo de actividad
  admite tipo inicial y ya no repite ids si hay varios en la página.
- Verificado: `npm run test:e2e` 56/56 (8 pruebas nuevas en `e2e/m-quick-wins.spec.ts`);
  en el proyecto Supabase real, «+34 944 00 01 01» encuentra a Iker Arrieta y su ficha muestra la barra.

## 2026-11-28 (8): nombre en un solo sitio y estabilidad de pruebas

- El nombre del producto vive solo en `PRODUCT_NAME` (`web/src/lib/rules.ts`): pantallas,
  título y correos lo leen de ahí. Cambiar de nombre = cambiar esa línea (y pasar `sweep.py`).
- BUG-003 (S3) corregido: abrir un registro borrado ya no deja un error #419 en el navegador.
- Pruebas más robustas ante el streaming (esperan al `<title>` y a que la página sea interactiva
  antes de arrastrar). `npm run test:e2e`: 56/56 tres ejecuciones seguidas.

## 2026-11-28 (9): precio y presentación (paso 4, parte 2)

- `launch/pricing.md`: precios oficiales leídos hoy (Zoho CRM, Pipedrive, HubSpot, Bigin) y
  propuesta: Gratis (2 usuarios) y Equipo 9 €/usuario/mes anual (11 € mensual), con cobros sin
  trampas (cancelar en un clic, aviso de renovación, solo se paga por quien entra). Hipótesis a validar.
- `launch/landing.md` y página pública `/presentacion` (sin pruebas sociales inventadas, sin el
  nombre del original). `launch/launch-plan.md`. Sin ficha de tiendas: Rumbo es web.
- `npm run test:e2e`: 59/59 (3 pruebas nuevas de la página: accesibilidad, móvil, sin «proof» falso).
- Pendiente: nombre definitivo, dominio, publicación (`/replica-deploy`), legal, cobros y exportar CSV.

## 10. Publicación en Netlify (2026-11-28)

- En línea en https://rumbo-crm-xa547.netlify.app, compilado por Netlify desde GitHub.
- 404 en todas las páginas: Netlify no leía `netlify.toml` de la raíz con base `web` → movido a `web/netlify.toml` con `@netlify/plugin-nextjs`.
- «Unrecognized Git contributor» (plan gratis + repositorio privado): GitHub conectado en el perfil y en Git Contributors del equipo; los commits ya no llevan coautor «Claude».
- Pendiente: que el usuario entre con su cuenta y pruebe el flujo principal en el móvil.
