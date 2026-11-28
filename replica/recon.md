# Recon map: Zoho CRM (web)

Scope: el núcleo de ventas para un equipo pequeño (2–10 comerciales). Leads,
contactos, cuentas (empresas), oportunidades con embudo en vista kanban y en
lista, actividades (tareas, llamadas, reuniones) ligadas a cada registro,
notas, búsqueda global y filtros por vista.
For: el propio usuario (producto propio, nombre provisional **Rumbo**).
Date: 2026-11-27

> Nombre del clon: **Rumbo** (provisional). Nada de la marca, logos, colores,
> textos ni iconos del original. En este documento "el original" es Zoho CRM.

## Método y límites del recon

- Solo fuentes públicas. El usuario no tiene cuenta y no se ha creado ninguna:
  no hay login, ni lectura del JavaScript de crm.zoho.eu, ni registro de sus
  llamadas de red.
- Las páginas de `www.zoho.com/crm/help/…` devolvieron 403 a la lectura
  automatizada; no se intentó saltar el bloqueo. Se usó el centro de ayuda en
  `help.zoho.com` (público) y la documentación pública de la API v8.
- No se guardaron capturas del original en `replica/screens/` (no había cuenta
  propia y las imágenes del centro de ayuda no se descargan). La disposición de
  pantallas se describe con palabras y es inferida (confianza media).

### Términos de servicio (leído 2026-11-27)

Los términos generales de Zoho (https://www.zoho.com/terms.html), en la lista
de usos prohibidos, incluyen:

- (ii) prestar un servicio basado en los Servicios sin permiso escrito;
- (iv) desensamblar, hacer ingeniería inversa o descompilar los Servicios;
- (xv) usar los Servicios con fines competitivos o de benchmarking.

**Consecuencia:** quien tenga una cuenta de Zoho CRM no debería usarla para
construir este clon. Por eso este recon se hizo solo con documentación pública
y sin cuenta, y así debe seguir. Rumbo reimplementa ideas de producto comunes a
todo CRM (leads → contactos/cuentas/oportunidades, embudo, actividades), no
código, textos ni diseño de Zoho. Antes de comercializarlo conviene una
consulta con un abogado; esto no es asesoría legal.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | API docs: Convert Lead (v8) | https://www.zoho.com/crm/developer/docs/api/v8/convert-lead.html | conversión lead → contacto + cuenta + oportunidad; campos obligatorios de la oportunidad (nombre, fecha de cierre, embudo, etapa); errores de duplicado y "ya convertido" |
| 2 | API docs: índice de módulos v8 | https://www.zoho.com/crm/developer/docs/api/v8/modules-api.html | lista de módulos estándar, vistas personalizadas, etiquetas, related lists |
| 3 | Ayuda: Standard Fields in Leads | https://help.zoho.com/portal/en/kb/crm/sales-force-automation/leads/articles/standard-fields-leads | campos estándar del lead (obligatorios: apellido y empresa) |
| 4 | Ayuda: Converting Leads | https://help.zoho.com/portal/en/kb/crm/sales-force-automation/leads/articles/convert-leads | tabla de mapeo de campos lead → contacto/cuenta/oportunidad |
| 5 | Ayuda: Creating Deals | https://help.zoho.com/portal/en/kb/crm/sales-force-automation/deal-management/articles/create-deals | etapas por defecto, probabilidad por etapa, categorías abierta / ganada / perdida |
| 6 | Ayuda: Multiple Sales Pipeline | https://help.zoho.com/portal/en/kb/crm/customize-crm-account/pipelines/articles/multiple-sales-pipeline | probabilidad por etapa, categoría de previsión |
| 7 | Ayuda: Sales Activities overview | https://help.zoho.com/portal/en/kb/crm/sales-force-automation/activities/articles/activities | tareas, reuniones, llamadas; actividades abiertas / cerradas en la ficha |
| 8 | Ayuda: FAQs Activities | https://help.zoho.com/portal/en/kb/crm/faqs/activity-management/articles/faqs-on-activities | related list "actividades cerradas" |
| 9 | Ayuda: FAQs Kanban View | https://help.zoho.com/portal/en/kb/crm/faqs/kanban-view/articles/faqs-on-kanban-view | kanban: "categorizar por" un campo de lista + "agregar por" un campo numérico |
| 10 | Página de precios | https://www.zoho.com/crm/zohocrm-pricing.html | qué está en cada edición (ver abajo) |
| 11 | Términos de servicio | https://www.zoho.com/terms.html | cláusulas (ii), (iv), (xv) |

### Lo que dice el precio (qué importa)

- **Gratis (3 usuarios):** gestión de contactos, recordatorios, tareas /
  reuniones / llamadas, importar y exportar, informes estándar, apps móviles.
  → Es exactamente el núcleo que clonamos: si es gratis, es la base que todo
  CRM debe tener.
- **Standard (~14 $/usuario/mes):** integración de email, llamadas
  integradas, múltiples embudos, integración de calendario, formularios de
  captura, previsión de ventas, módulos personalizados.
- **Professional (~23 $):** IA, gestión de procesos, inventario, CPQ, portales.
- **Enterprise (~40 $):** multi-equipo, jerarquía, botones y funciones,
  aprobaciones, sandbox.

## Core loop

Un comercial apunta un lead, lo trabaja con llamadas y tareas, lo convierte en
contacto + empresa + oportunidad, y empuja la oportunidad por las etapas del
embudo hasta ganarla o perderla, con todo el historial en la ficha.

## Screens

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Inicio | `/` tras entrar | resumen del día: mis tareas abiertas, reuniones de hoy, oportunidades que cierran pronto | tarjetas, lista compacta | vacío, con datos |
| S02 | Lista de leads | menú → Leads | ver y filtrar leads | tabla, selector de vista, filtros laterales, búsqueda, paginación | vacío, con datos, sin resultados de filtro |
| S03 | Crear / editar lead | botón "Crear lead" en S02 | alta de lead | formulario por secciones, validación | vacío, error de validación, guardando |
| S04 | Ficha de lead | clic en fila de S02 | todo sobre un lead | cabecera con acciones (Convertir, Editar), detalles, notas, actividades abiertas / cerradas, línea de tiempo | con datos, convertido (solo lectura) |
| S05 | Convertir lead | botón "Convertir" en S04 | crear contacto + cuenta (+ oportunidad opcional) | modal/página con resumen, casilla "crear oportunidad", campos de la oportunidad, aviso de coincidencias | por defecto, cuenta ya existe, error |
| S06 | Lista de contactos | menú → Contactos | | tabla, vistas, filtros | vacío, con datos |
| S07 | Ficha de contacto | clic en contacto | | detalles, cuenta vinculada, oportunidades, actividades, notas | |
| S08 | Lista de cuentas | menú → Cuentas | | tabla | vacío, con datos |
| S09 | Ficha de cuenta | clic en cuenta | | detalles, contactos, oportunidades, actividades, notas | |
| S10 | Oportunidades: kanban | menú → Oportunidades, vista kanban | ver el embudo por etapas y mover tarjetas | columnas por etapa con total de importe, tarjetas arrastrables | vacío, con datos, arrastrando |
| S11 | Oportunidades: lista | conmutador lista / kanban | | tabla con etapa, importe, cierre | |
| S12 | Ficha de oportunidad | clic en tarjeta o fila | | barra de etapas (clic para cambiar), detalles, contacto, cuenta, actividades, notas, historial de etapas | abierta, ganada, perdida |
| S13 | Crear / editar oportunidad | botón en S10/S11/S09 | | formulario | |
| S14 | Actividades (tareas / llamadas / reuniones) | menú → Actividades | ver todas las actividades, filtrar por tipo y estado | pestañas por tipo, tabla, casilla "completar" | vacío, con datos |
| S15 | Crear actividad | botón en cualquier ficha o en S14 | registrar tarea, llamada o reunión ligada a un registro | modal con selector de tipo y campos por tipo | |
| S16 | Búsqueda global | caja de búsqueda en la barra superior | encontrar cualquier registro | resultados agrupados por módulo | sin resultados |
| S17 | Ajustes mínimos | icono de engranaje | etapas del embudo, usuarios | lista editable | — (fuera del primer build) |

## Flows

```
F01 Dar de alta un lead
    S02 -> S03 -> S04
    happy path clicks: 3 (Crear lead, rellenar, Guardar)
    edge: falta apellido o empresa (obligatorios), email mal escrito, lead duplicado por email

F02 Convertir un lead en contacto + cuenta + oportunidad
    S04 -> S05 -> S07 (o S12 si se creó oportunidad)
    happy path clicks: 3 (Convertir, rellenar oportunidad, Convertir)
    edge: la empresa ya existe como cuenta (se asocia, no se duplica), el email ya existe
          como contacto (se asocia), lead ya convertido (no se puede repetir), sin oportunidad

F03 Mover una oportunidad por el embudo
    S10 (arrastrar tarjeta) o S12 (clic en etapa)
    happy path clicks: 1 arrastre
    edge: mover a Ganada (probabilidad 100, cierra), a Perdida (pide motivo), volver atrás desde
          cerrada, el total de cada columna se recalcula

F04 Registrar una actividad ligada a un registro
    S04/S07/S09/S12 -> S15 -> ficha (actividad en "abiertas")
    happy path clicks: 3
    edge: llamada ya hecha (va directa a "cerradas"), reunión con fin antes del inicio,
          tarea vencida (se marca en rojo), completar una tarea la mueve a "cerradas"

F05 Escribir una nota en un registro
    ficha -> caja de nota -> Guardar
    happy path clicks: 2

F06 Buscar cualquier cosa
    barra superior -> S16 -> ficha
    happy path clicks: 2
    edge: sin resultados, búsqueda con acentos

F07 Filtrar una lista
    S02/S06/S08/S11 -> selector de vista ("Mis leads", "Leads de hoy", ...) o filtros laterales
    happy path clicks: 1–3
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Button | primario, secundario, fantasma, peligro | normal, hover, foco, deshabilitado, cargando | todas |
| Barra superior | — | — | todas (pestañas de módulos, búsqueda, crear rápido, usuario) |
| Barra lateral de módulos | — | activo | todas |
| Tabla de registros | con selección, ordenable | vacía, cargando, con datos | S02, S06, S08, S11, S14 |
| Selector de vista | lista desplegable | — | listas |
| Panel de filtros | casillas por campo | aplicado / sin aplicar | listas |
| Tarjeta kanban | — | normal, arrastrando, destino | S10 |
| Columna kanban | — | vacía, con datos | S10 |
| Barra de etapas | — | actual, pasada, futura, ganada, perdida | S12 |
| Formulario | secciones, campos texto / email / tel / número / moneda / fecha / lista / texto largo | normal, error, deshabilitado | S03, S05, S13, S15 |
| Modal | — | abierto | S05, S15 |
| Etiqueta de estado (badge) | neutral, info, éxito, aviso, peligro | — | listas y fichas |
| Lista de actividades | abiertas, cerradas | vacía, con datos, vencida | fichas |
| Notas | caja + lista | vacía, con datos | fichas |
| Línea de tiempo | — | — | fichas |
| Toast | éxito, error | — | todas |
| Avatar / iniciales | — | — | propietario |

## Inferred data model

```
User        id, name, email, role (admin | comercial)
            evidence: "Lead Owner" lookup en todos los módulos (fuente 3)
            confidence: high

Lead        id, owner_id, salutation, first_name, last_name*, company*, title, email,
            phone, mobile, website, lead_source, lead_status, industry, rating,
            annual_revenue, employees, street, city, state, postal_code, country,
            description, email_opt_out, converted_at, converted_contact_id,
            converted_account_id, converted_deal_id
            evidence: fuentes 3, 4, 1 (ID_ALREADY_CONVERTED)
            confidence: high (campos), medium (columnas de "convertido")

Account     id, owner_id, name*, website, phone, industry, employees, annual_revenue,
            street, city, state, postal_code, country, description
            evidence: fuente 4 (Company → Account Name; Website, Annual Revenue, No of Employees)
            confidence: high

Contact     id, owner_id, account_id, first_name, last_name*, title, email, phone, mobile,
            lead_source, street, city, state, postal_code, country, description, email_opt_out
            evidence: fuente 4 (First/Last Name, Designation → Title, Email, Mobile)
            confidence: high

Deal        id, owner_id, account_id, contact_id, name*, amount, closing_date*, pipeline*,
            stage*, probability, lead_source, next_step, description, lost_reason, closed_at
            evidence: fuente 1 (Deal_Name, Closing_Date, Pipeline, Stage, Amount), fuente 5
            confidence: high

Stage       id, pipeline, name, position, probability, category (open | won | lost)
            evidence: fuentes 5, 6 ("Map Stage-Probability values", categorías)
            confidence: high
            defaults (inferido de fuente 5, probabilidades: guess): Calificación 10,
            Análisis de necesidades 20, Propuesta 40, Negociación 75, Ganada 100, Perdida 0

Activity    id, owner_id, type (task | call | meeting), subject*, related_type
            (lead | contact | account | deal), related_id, status, priority, due_at,
            start_at, end_at, location, call_direction (in | out), call_duration_min,
            call_result, description, completed_at
            evidence: fuentes 7, 8 (abiertas/cerradas por registro), API "What_Id"/"Who_Id"
            confidence: medium (el original usa tres módulos; Rumbo los une en una tabla)

Note        id, owner_id, related_type, related_id, body, created_at
            evidence: related list "Notes" (API, vídeos públicos)
            confidence: high

StageChange id, deal_id, from_stage, to_stage, changed_by, changed_at
            evidence: "Stage History" related list en oportunidades (API related lists)
            confidence: medium
```

Relationships: User 1-n todo lo demás (propietario). Account 1-n Contact,
Account 1-n Deal, Contact 1-n Deal (contacto principal). Lead 0-1 Contact /
Account / Deal tras convertir. Activity y Note n-1 polimórfico a Lead /
Contact / Account / Deal. Deal 1-n StageChange.

## Feature matrix

See `features.csv`. Must: 25, should: 13, could: 7, skip: 9.

## Out of scope (cannot or should not be cloned)

- Marketplace y extensiones de terceros (su red de partners).
- Automatizaciones avanzadas: blueprints, flujos de trabajo, aprobaciones, funciones.
- IA (asistente, predicciones, enriquecimiento de datos).
- Telefonía integrada y campañas de email masivo.
- Integraciones de terceros (correo, calendario, redes sociales).
- Analítica avanzada, previsiones, paneles personalizables.
- Inventario, presupuestos, CPQ, portales de clientes.
- Personalización de módulos, campos y diseños (en Rumbo los campos son fijos).
- La marca, el diseño visual, los textos y los iconos de Zoho.

## Size

Screens 17, flows 7, entities 9. Hard parts: la conversión de lead (atómica,
sin duplicar cuentas/contactos), el kanban con arrastrar y soltar accesible
por teclado, y la búsqueda global con acentos. Size: el CRM completo es **XL**;
el núcleo acotado aquí es **M** (unas semanas para una versión pulida). La
primera versión de esta sesión cubre el camino principal sin backend real.
