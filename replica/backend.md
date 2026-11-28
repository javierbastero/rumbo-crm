# Backend de Rumbo

Fecha: 2026-11-27. Supabase (Postgres + Auth), sin pagos ni correo propio todavía.

## Cómo funciona

- **Dos modos, mismo código de pantallas.** `web/src/lib/data.ts` elige:
  - sin claves → capa local (`backend/local.ts`, archivo JSON, usuaria de demostración, sin login);
  - con claves en `web/.env.local` → capa Supabase (`backend/supabase.ts`).
  El compilador comprueba que las dos ofrecen exactamente las mismas funciones.
- **Empresas y equipo.** Cada persona pertenece a una empresa (`orgs` +
  `memberships`). Quien se registra primero crea la empresa y es
  administradora. Invita por correo (`invitations`); quien se registra con ese
  correo (confirmado) entra solo en esa empresa al primer acceso.
- **Seguridad por filas (RLS)** en todas las tablas: solo se ve y se toca lo de
  tu empresa. Además, triggers impiden ligar notas, actividades u
  oportunidades a registros, etapas o cuentas de otra empresa.
- **Conversión de lead** atómica en la base de datos (`convert_lead()`).
- **Sesión** en cookies http-only gestionadas por `@supabase/ssr`; `src/proxy.ts`
  la refresca y manda a `/acceso` a quien no ha entrado. "Salir" cierra la
  sesión en todos los dispositivos.

Archivos: `web/supabase/migrations/0001_init.sql` (igual que `replica/schema.sql`),
`web/src/lib/backend/supabase.ts`, `web/src/lib/supabase/server.ts`,
`web/src/proxy.ts`, `web/src/app/auth/confirm/route.ts`, pantallas en
`web/src/app/(acceso)/` y `web/src/app/(crm)/equipo/`.

## Lo que tiene que hacer el usuario (una vez, unos 15 minutos)

Las cuentas y las claves las creas tú; nadie más.

1. Entra en https://supabase.com y crea una cuenta y un proyecto nuevo.
   Región: **Central EU (Frankfurt)** o la de la UE que prefieras. Guarda la
   contraseña de la base de datos en tu gestor de contraseñas (la app no la usa).
2. En el proyecto, abre **SQL Editor → New query**, pega el contenido entero
   de `web/supabase/migrations/0001_init.sql` y pulsa **Run** (si avisa de
   "destructive operations / RLS", elige "Run and enable RLS"). Después, lo
   mismo con `0002_grants.sql`. Las dos deben terminar con "Success. No rows returned".
3. **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3100`
   - Redirect URLs: añade `http://localhost:3100/auth/confirm`
4. **Project Settings → API** (o el botón **Connect**): copia la *Project URL*
   y la clave *publishable* (o *anon public*). Nunca la *secret/service_role*.
5. En `web/`, copia `.env.example` como `.env.local` y pega los dos valores.
6. Para la app si estaba en marcha y arráncala otra vez (`npm run dev -- -p 3100`).
7. Abre http://localhost:3100 → te lleva a **Entrar** → **Crear una** cuenta →
   confirma el correo que te llega → entra → crea tu empresa →
   en **Equipo**, "Cargar datos de ejemplo" si quieres probar con datos.

Cuando eso esté hecho, avísame y compruebo el flujo completo contra tu proyecto.

## Verificado

- La migración completa se ejecuta en Postgres 17 (PGlite) imitando lo mínimo
  de Supabase (roles `anon`/`authenticated`, `auth.users`, `auth.uid()`).
  `npm run test:db` → **40 comprobaciones, todas correctas**: perfil automático,
  crear empresa, conversión (reutiliza cuenta con "ACME SL" = "Acme, S.L.", no
  dos veces, notas al contacto, historial), una segunda empresa no ve ni toca
  nada de la primera en ninguna tabla, no puede cruzar etapas/cuentas/notas,
  invitaciones (aceptar, no duplicar, solo admin), quitar miembros, y sin
  sesión no se ve nada.
- `tsc`, `eslint` y `next build` sin errores con las dos capas.

## Verificado contra el proyecto real (2026-11-27, en Chrome con la sesión del usuario)

- El usuario creó su cuenta, confirmó el correo y creó su empresa ("TutorIA"): perfil, empresa y admin correctos.
- Equipo: se ve la persona como Administrador; "Cargar datos de ejemplo" cargó todo.
- Lead nuevo → convertir con oportunidad de 18.500 € (función `convert_lead` real) →
  Calificación → Propuesta → Ganada con historial de 3 cambios → tarea registrada.
- Búsqueda «ceramicas» → 4 resultados; 6 cuentas, sin duplicados; kanban con totales correctos.
- Sin sesión: todas las páginas llevan a /acceso y la API no deja leer ni escribir nada.
- Sin errores en el servidor.

## No verificado

- Invitar a una segunda persona real y que entre en la empresa (probado solo en PGlite).
- Recuperar contraseña con correo real.
- PGlite no es Supabase: las pruebas de seguridad entre dos empresas se hicieron allí, no en el proyecto real.

## Decisiones y límites

- Las listas y la búsqueda se filtran en el servidor de la app tras leer hasta
  2.000–5.000 filas por tabla. Suficiente para un equipo pequeño; con más
  datos, pasar a funciones SQL con `f_unaccent` + trigramas (índices ya creados).
- Las invitaciones **no envían correo** todavía: el admin pasa el enlace de
  registro. Enviar correos propios necesita Resend con tu dominio.
- El correo de Supabase de serie tiene un límite bajo de envíos por hora:
  vale para probar; antes de lanzar, configurar SMTP propio (Resend).
- Un usuario pertenece a una sola empresa.
- `moveDeal` y `createDeal` hacen dos escrituras (oportunidad + historial) sin
  transacción; si la segunda fallara, faltaría una línea de historial.
- Borrar la cuenta de usuario: pendiente (necesita una función de servidor con
  clave secreta; se hará al preparar el lanzamiento, junto con la política de privacidad).
- Sin pagos (Stripe) ni tareas programadas: Rumbo aún no se vende.

## Lista de seguridad

- [x] secretos solo en variables de entorno; `.env*` en `.gitignore` (salvo `.env.example`); solo la clave publishable llega al navegador
- [x] entrada validada en el servidor en cada acción (rules.ts + acciones); sin zod, validación propia
- [x] autorización en cada lectura y escritura (RLS) y probada con un segundo usuario (`npm run test:db`)
- [~] límites de intentos: los de Supabase Auth (entrar, registrarse, correos); sin límites propios en las acciones del CRM
- [—] webhooks: no hay
- [—] subidas de archivos: no hay
- [x] sin datos personales en URLs ni en registros (solo ids; las contraseñas no vuelven al navegador al fallar un formulario)
- [x] dependencias auditadas (`npm audit`: 0 vulnerabilidades)
- [ ] política de privacidad con los encargados (Supabase y el alojamiento): pendiente para el lanzamiento

## Estado del proyecto real (2026-11-27)

Proyecto `uvnufqrxheqmejlmdnqy` (UE). Hecho por Claude con la sesión del
usuario en Chrome y a petición suya: ejecutadas `0001_init.sql` y
`0002_grants.sql` ("Success"), Site URL `http://localhost:3100` y redirect
`http://localhost:3100/auth/confirm`. Comprobado desde fuera: las 12 tablas
existen y sin sesión no se puede leer, escribir ni crear empresa.

Descubierto aquí: los proyectos nuevos de Supabase **no dan permisos
automáticos** a las tablas; sin `0002_grants.sql` nadie con sesión podría usar
la app. La prueba `npm run test:db` ya imita esos permisos estrictos (40/40).

## 2026-11-27 (3): editar, reasignar y borrar

- Migración `0003_delete_and_owner.sql` (ejecutada en el proyecto real, "Success"):
  borrar leads, contactos, empresas y oportunidades solo lo puede hacer quien
  lo tiene asignado o un administrador; el propietario debe ser de la misma
  empresa. `replica/schema.sql` = 0001 + 0002 + 0003.
- `npm run test:db`: 48 comprobaciones, todas correctas (8 nuevas de borrado y reasignación).
- Probado en el proyecto real: editar un contacto y dejarlo sin asignar; borrar
  una oportunidad desde su ficha con confirmación.
- Al borrar: actividades y notas del registro se borran; contactos y
  oportunidades de una empresa borrada se conservan sin empresa.

## 2026-11-27 (4): invitaciones por correo (Resend)

- `web/src/lib/email.ts`: envío por la API de Resend (`POST https://api.resend.com/emails`),
  solo en servidor, con clave de idempotencia; textos propios en español.
- Al invitar se envía el correo (responder llega al administrador). En Equipo:
  "Reenviar" por invitación y "Enviarme un correo de prueba". No se puede
  invitar a alguien que ya está en el equipo.
- Sin clave o si Resend rechaza el envío, la invitación se guarda igual y la
  pantalla dice por qué no salió el correo.
- Variables: `RESEND_API_KEY` (secreta, la pegó el usuario en `.env.local`),
  `EMAIL_FROM` (vacía = `onboarding@resend.dev`).
- Verificado (Chrome, proyecto real): el correo de prueba lo aceptó Resend
  (el usuario confirmó que le llegó); invitar a otra dirección muestra
  el aviso de "conecta un dominio"; la clave no aparece en el código del navegador.

### Pendiente para invitar a otras personas

Resend, sin dominio propio verificado, solo entrega a la dirección de la
cuenta. Para invitar a compañeros: Resend > Domains > Add domain (p. ej.
`rumbo.tudominio.com`), añadir sus registros DNS (SPF, DKIM) donde esté el
dominio, esperar la verificación y poner `EMAIL_FROM="Rumbo <hola@tudominio.com>"`.
Opcional: usar la misma clave como SMTP en Supabase (Authentication > Emails > SMTP)
para que los correos de alta y contraseña salgan también por Resend; ese
campo lo rellena el usuario.
