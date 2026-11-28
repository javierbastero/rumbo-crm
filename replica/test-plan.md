# Test plan: Rumbo

Date: 2026-11-27  Resultado: 48/48 e2e (2 ejecuciones seguidas) y 48/48 test:db.  Env: **modo de pruebas** (`RUMBO_TEST_MODE=1`): capa local con
datos inventados que se reinician en cada ejecución, sin Supabase y sin correos.
Base de datos y seguridad entre empresas: `npm run test:db` (PGlite).

Automático: `npm run test:e2e` (Playwright + axe). Cada prueba falla si hay un
error en la consola, una respuesta 5xx o un fallo de accesibilidad (axe, WCAG A/AA)
en las pantallas que visita.

| case | flow | type | steps | expected | auto | result |
| --- | --- | --- | --- | --- | --- | --- |
| F01-H1 | Alta de lead | happy | /leads/nuevo, rellenar nombre, apellidos, empresa, correo; Crear lead | ficha con «Lead creado.», aparece en la lista | e2e | pass |
| F01-E1 | | edge: vacío | Crear lead sin rellenar | errores en apellidos y empresa, no se crea | e2e | pass |
| F01-E2 | | edge: acentos y emoji | nombre «Íñigo 😀 Ñúñez» | se guarda y se muestra igual | e2e | pass |
| F01-E3 | | edge: texto muy largo | empresa de 300 caracteres | se guarda recortado (máx. 120), la ficha no se rompe | e2e | pass |
| F01-E4 | | edge: doble clic en guardar | dos clics seguidos en Crear lead | un solo lead | e2e | pass |
| F01-N1 | | negative: correo mal escrito | correo «hola@» | error en el correo, no se crea | e2e | pass |
| F02-H1 | Convertir lead | happy | lead nuevo → Convertir con oportunidad de 18.500 € | ficha de oportunidad; contacto y empresa creados | e2e | pass |
| F02-E1 | | edge: empresa ya existe | convertir lead de «Talleres Arrieta» sin oportunidad | contacto dentro de la empresa existente; sigue habiendo una sola | e2e | pass |
| F02-E2 | | edge: actividades y notas del lead | nota en el lead y convertir | la nota aparece en el contacto | e2e | pass |
| F02-N1 | | negative: convertir dos veces | abrir /leads/:id/convertir de un convertido | redirige a la ficha | e2e | pass |
| F02-N2 | | negative: oportunidad sin nombre | vaciar nombre y convertir | error, nada creado | e2e | pass |
| F03-H1 | Mover por el embudo | happy | ficha → pulsar Propuesta, luego Ganada | aviso «Ganada», historial con 2 cambios | e2e | pass |
| F03-H2 | | happy: kanban sin ratón | selector «Mover» de la tarjeta + Mover | tarjeta en la nueva columna, totales recalculados | e2e | pass |
| F03-E1 | | edge: arrastrar y soltar | arrastrar tarjeta a otra columna | se mueve y se guarda | e2e | pass |
| F03-E2 | | edge: perder con motivo | Marcar como perdida… → motivo → confirmar | aviso «Perdida: motivo» | e2e | pass |
| F03-E3 | | edge: recargar a mitad | mover y recargar | el cambio sigue | e2e | pass |
| F04-H1 | Registrar actividad | happy | ficha → Registrar actividad → tarea | aparece en abiertas | e2e | pass |
| F04-E1 | | edge: llamada ya hecha | tipo Llamada, «ya se hizo» | aparece en cerradas | e2e | pass |
| F04-E2 | | edge: reunión que acaba antes de empezar | fin < inicio | error en «Termina» | e2e | pass |
| F04-H2 | | happy: completar tarea | marcar la casilla | pasa a hechas | e2e | pass |
| F05-H1 | Nota | happy | escribir nota, Añadir | aparece con autor y fecha | e2e | pass |
| F05-N1 | | negative: nota vacía | Añadir sin texto | error, no se crea | e2e | pass |
| F06-H1 | Búsqueda global | happy | buscar «ceramicas» (sin tilde) tras crear «Cerámicas …» | resultados agrupados | e2e | pass |
| F06-E1 | | edge: sin resultados | buscar «zzzz» | mensaje «No hay nada que coincida» | e2e | pass |
| F07-H1 | Filtros de lista | happy | leads con Estado=Nuevo | solo nuevos | e2e | pass |
| F07-E1 | | edge: filtros sin resultados | Contiene «zzzz» | estado vacío con «Quitar filtros» | e2e | pass |
| F08-H1 | Editar y reasignar | happy | editar contacto, cambiar cargo y «Asignado a» | «Cambios guardados.», valores nuevos | e2e | pass |
| F08-H2 | Borrar | happy | Eliminar… → Sí, eliminar en una oportunidad | aviso «Registro borrado», ya no está en la lista | e2e | pass |
| F08-E1 | | edge: borrar empresa | eliminar empresa con contactos | contactos siguen, sin empresa | e2e | pass |
| F08-N1 | | negative: registro borrado | abrir la URL de un registro borrado | página «No encontramos ese registro» | e2e | pass |
| F08-N2 | | negative: comercial borra lo de otro | (segundo usuario) | denegado | db (test:db) | pass |
| F09-H1 | Equipo | happy | /equipo en modo local | lista de personas, aviso de modo local | e2e | pass |
| F09-M1 | | manual: invitación por correo real | invitar con Resend + dominio | correo llega con enlace de registro | manual | pendiente |
| F10-H1 | Acceso | happy | /acceso en modo local | aviso de modo local y enlace a la demo | e2e | pass |
| F10-M1 | | manual: registro, confirmación, recuperar contraseña | proyecto Supabase real | — | manual | parcial: registro y confirmación OK el 27-11 |
| X-E1 | Transversal | edge: móvil 390 px | inicio, leads, kanban, ficha | sin desbordes horizontales | e2e | pass |
| X-E2 | | edge: solo teclado | crear lead solo con Tab/Enter | se crea | e2e | pass |
| X-E3 | | edge: dos pestañas | mover la misma oportunidad en dos pestañas | gana la última; historial con ambas | manual | pendiente |
| X-E4 | | edge: segunda empresa | ver datos de otra empresa | nada visible | db (test:db) | pass |
