# Architecture: Rumbo (a rebuild of Zoho CRM's core sales features)

Lee `recon.md` y `features.csv`. Nombre provisional: **Rumbo**.

## Stack

| layer | choice | why |
| --- | --- | --- |
| web | Next.js 16 (App Router, Cache Components) + TypeScript | el mismo stack que el otro proyecto del usuario: un solo conjunto de cosas que aprender |
| styling | Tailwind 4, tokens en `@theme` desde `replica/design/tokens.json` | tokens con nombre de rol, sin colores sueltos |
| database | Postgres en Supabase | gestionado, gratis al empezar, RLS para separar empresas |
| auth | Supabase Auth (email + contraseña, enlace mágico) | ya va con la base de datos |
| payments | ninguno en esta fase | Rumbo aún no se vende |
| email | ninguno en esta fase (Resend cuando haga falta) | |
| jobs | ninguno en esta fase (Vercel Cron para recordatorios) | |
| hosting | Vercel | despliegue con un clic desde Git |
| datos ahora | capa local: archivo JSON en `web/.data/db.json` | permite construir y probar sin cuentas; misma firma que la real |

La capa de datos sigue el patrón del otro proyecto:

- `web/src/lib/types.ts` tipos.
- `web/src/lib/rules.ts` reglas puras (validación, mapeo de conversión, totales del embudo). Las usan las dos capas.
- `web/src/lib/backend/local.ts` implementación sobre JSON.
- `web/src/lib/backend/supabase.ts` (pendiente) misma firma sobre Postgres; la conversión llama a `convert_lead()`.
- `web/src/lib/data.ts` elige la capa; las pantallas y `actions.ts` solo importan de aquí.

## Schema

Tables: 12 (`orgs`, `profiles`, `memberships`, `stages`, `accounts`, `contacts`,
`deals`, `stage_changes`, `leads`, `activities`, `notes` + `auth.users` de
Supabase). Access rules: **Row Level Security**; una política por tabla,
"eres miembro de la organización de la fila" (`is_member(org_id)`).

Ver `replica/schema.sql`. Decisiones:

- Las tres clases de actividad (tarea, llamada, reunión) van en **una** tabla
  `activities` con `type`. El original usa tres módulos; para un equipo pequeño
  una tabla simplifica "abiertas / cerradas" en la ficha.
- Actividades y notas apuntan a su registro con `related_type + related_id`
  (polimórfico). Se limpian por trigger al borrar el registro.
- Importes en céntimos (`bigint`) más `currency`.
- Nombre de cuenta único por organización, sin distinguir mayúsculas ni
  acentos: la conversión reutiliza "Acme S.L." en vez de crear otra.
- `convert_lead()` hace la conversión en una sola transacción.

## API

Server actions de Next.js en `web/src/lib/actions.ts`; lecturas en Server
Components a través de `data.ts`. Todas exigen sesión (en local: usuario de
demostración fijo).

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| GET `/` | inicio: mis tareas, reuniones de hoy, cierres próximos | miembro | — | página | — |
| GET `/leads?vista&q&estado&origen` | lista de leads filtrada | miembro | vista, filtros | página | F07 |
| action `createLead` | alta de lead | miembro | campos del lead | redirige a la ficha | F01 |
| GET `/leads/[id]` | ficha | miembro | id | página | F01 |
| action `updateLead` | editar | miembro | id + campos | ficha | — |
| GET `/leads/[id]/convertir` | pantalla de conversión con coincidencias | miembro | id | página | F02 |
| action `convertLead` | convierte (atómico) | miembro | id, crearOportunidad, nombre, importe, cierre, etapa | redirige al contacto u oportunidad | F02 |
| GET `/contactos`, `/contactos/[id]` | lista y ficha | miembro | | | — |
| GET `/cuentas`, `/cuentas/[id]` | lista y ficha | miembro | | | — |
| GET `/oportunidades?vista=kanban\|lista` | embudo | miembro | vista, filtros | página | F03 |
| action `createDeal` | alta de oportunidad | miembro | campos | ficha | — |
| GET `/oportunidades/[id]` | ficha con barra de etapas | miembro | | | F03 |
| action `moveDeal` | cambia de etapa y guarda historial | miembro | id, etapa, motivo de pérdida | — | F03 |
| GET `/actividades?tipo&estado` | todas las actividades | miembro | | | — |
| action `createActivity` | tarea, llamada o reunión ligada a un registro | miembro | tipo, asunto, registro, fechas... | vuelve a la ficha | F04 |
| action `completeActivity` | marca hecha | miembro | id | — | F04 |
| action `addNote` | nota en un registro | miembro | registro, texto | — | F05 |
| GET `/buscar?q` | búsqueda global agrupada por módulo | miembro | q | página | F06 |

Webhooks in: ninguno. Webhooks out: ninguno.
Jobs: (más adelante) `reminders`, cada 5 min, avisa de tareas y reuniones próximas.

## The parts that bite

- **Conversión de lead:** debe ser atómica y no duplicar. En Postgres,
  `convert_lead()` con `select ... for update`; en local, dentro de `mutate()`
  (una escritura a la vez).
- **Kanban accesible:** arrastrar y soltar no sirve con teclado ni lector de
  pantalla. Cada tarjeta tiene además un selector "Mover a…" que hace lo mismo.
- **Zonas horarias:** fechas de cierre son `date` (sin hora). Reuniones y
  vencimientos en `timestamptz`; se muestran en la zona del navegador
  (`Europe/Madrid` por defecto en el servidor).
- **Búsqueda con acentos:** `f_unaccent` + trigramas en Postgres; en local,
  normalización NFD en `rules.ts`.
- **Carreras:** dos personas moviendo la misma oportunidad: gana la última;
  el historial de etapas guarda ambas.
- **Multi-empresa / RGPD:** todo cuelga de `org_id` con `on delete cascade`;
  borrar la organización borra sus datos.
- **Cache Components:** toda página que lea datos o la URL lo hace dentro de
  `<Suspense>`; tras una action, `revalidatePath` / `refresh`.

## Build order

1. **Vertical slice (esta sesión):** capa local + S02, S03, S04, S05, S07,
   S09, S10, S11, S12, S15, S16 y el shell. Tablas: leads, accounts,
   contacts, deals, stages, stage_changes, activities, notes. Acciones:
   createLead, convertLead, moveDeal, createActivity, completeActivity,
   addNote, createDeal.
2. **Must-haves restantes:** editar lead, pulido de listas, estados vacíos.
3. **Should-haves:** vistas guardadas y filtros, inicio, línea de tiempo,
   login real con Supabase (`/replica-backend`), propietarios y equipo.
4. **Fixes from replica-entrepreneur:** cuando se ejecute.
