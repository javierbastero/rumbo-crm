# Qué odian, qué falta y qué no resuelve Zoho CRM, y qué hace Rumbo al respecto

Fecha: 2026-11-27.

## La muestra (honesta)

- **775 reseñas y comentarios únicos**, recogidos solo de fuentes oficiales y públicas:
  - **681 de la App Store** (canal público de reseñas de Apple), app id 444908810, en 7 países:
    EE. UU. 410, Canadá 58, Reino Unido 53, India 45, México 41, España 40, Australia 34.
  - **94 comentarios de Hacker News** (API pública de Algolia) que mencionan Zoho.
- No se leyeron G2, Capterra, Trustpilot ni Google Play: no hay canal oficial y sus
  términos no permiten extraer reseñas de forma automática. Reddit tampoco.
- **Sesgos a tener en cuenta**:
  - Las reseñas de la App Store hablan sobre todo de la **app móvil**, no de la web.
  - Van de 2011 a 2026 y **solo 47 son de los últimos 18 meses**: parte de las quejas pueden estar ya resueltas.
  - Los comentarios de Hacker News son pocos, antiguos y a menudo tangenciales.
- Todos los datos están en `reviews.csv` (texto literal y enlace). El ranking completo,
  en `feedback.md` (generado con `reviews.py` y los temas de `themes-crm.json`).
- Las citas son **literales**. Son material de investigación: **no** se usan en la web de Rumbo.

## 1. Lo que odian (quejas sobre lo que el producto hace)

| # | problema | reseñas | fuentes | media ★ |
| --- | --- | --- | --- | --- |
| 1 | Fallos y cierres inesperados | 154 (20 %) | 8 | 1,7 |
| 2 | Sincronización y datos que desaparecen | 53 | 7 | 2,5 |
| 3 | Precio y funciones de pago | 63 | 7 | 3,1 |
| 4 | Una actualización o rediseño lo empeoró | 39 | 7 | 2,3 |
| 5 | Búsqueda, filtros y vistas | 39 | 6 | 2,4 |
| 6 | Problemas para entrar (contraseña, verificación) | 30 | 7 | — (23 de 1-2★) |
| 7 | Complicado o torpe de usar | 29 | 7 | 1,9 |
| 8 | Lento | 22 | 6 | 1,9 |
| 9 | Soporte que no responde | 20 | 6 | 2,5 |

Citas:
- «Any time you open the app and it tells you it needs to update there’s a pit in your stomach as you never know when you’ll be able to actually get it into it and access your contacts or accounts.» (App Store EE. UU., 1★) https://itunes.apple.com/us/rss/customerreviews/page=1/id=444908810/sortBy=mostRecent/json
- «Search function still terrible» (App Store EE. UU., 1★) https://itunes.apple.com/us/rss/customerreviews/page=5/id=444908810/sortBy=mostRecent/json
- «Not easy to set up! Messed with this app for over an hour and still can’t figure out how to add a new account. Doesn’t need to be this difficult.» (App Store EE. UU., 2★) https://itunes.apple.com/us/rss/customerreviews/page=2/id=444908810/sortBy=mostRecent/json
- «Desde cuando los usuarios tenemos que ser betatesters de algo.» (App Store España, 1★) https://itunes.apple.com/es/rss/customerreviews/page=1/id=444908810/sortBy=mostRecent/json

## 2. Lo que falta (piden por su nombre)

| # | petición | reseñas | fuentes |
| --- | --- | --- | --- |
| 1 | Que el móvil haga lo mismo que el ordenador | 118 (tema plataformas); 10 dicen literalmente que tienen que ir al ordenador | 7 / 3 |
| 2 | Correo, importar y exportar | 118 | 8 |
| 3 | Tareas, llamadas, reuniones y calendario que funcionen | 93 | 8 |
| 4 | Personalización | 60 | 6 |
| 5 | Encontrar un cliente por su número de teléfono | 9 | 2 (fino) |
| 6 | Recuperar algo borrado | 4 | 3 (fino) |

Citas:
- «Creating a task and leaving a note need to be the easiest things to access on someone’s contact/meeting page.» (App Store EE. UU., 2★) https://itunes.apple.com/us/rss/customerreviews/page=1/id=444908810/sortBy=mostRecent/json
- «you cannot find a lead using just the phone number. So if you get a phone number, that’s a missed call, you’d have to go back to the desktop to find the actual lead that’s tied into.» (App Store EE. UU., 2★) https://itunes.apple.com/us/rss/customerreviews/page=1/id=444908810/sortBy=mostRecent/json
- «I have to use my desktop computer. So disappointing.» (App Store EE. UU., 1★) https://itunes.apple.com/us/rss/customerreviews/page=1/id=444908810/sortBy=mostRecent/json
- «You can’t recover closed out customers information.» (App Store EE. UU., 1★) https://itunes.apple.com/us/rss/customerreviews/page=2/id=444908810/sortBy=mostRecent/json

## 3. Lo que no resuelven (grupos o trabajos que se quedan fuera)

- **Equipos pequeños que solo quieren lo esencial.** El tema "complicado o torpe" tiene 29
  reseñas de 7 fuentes, y en Hacker News hay comentarios como «UI is crap, complex,
  overdone for our purposes» (2010, https://news.ycombinator.com/item?id=1515785).
  **La evidencia directa sobre el tamaño del equipo es fina**: pocos comentarios y antiguos.
- **El comercial que trabaja desde el móvil**: los temas de plataformas y de "tengo que ir
  al ordenador" muestran que la app móvil es una versión recortada de la web.
- **Hispanohablantes**: «No entiendo como una empresa como Zoho no dispone de atención al
  cliente y cursos de formación para usar sus herramientas en español.» (App Store España, 1★, 2021).
  **Es una sola reseña: es una hipótesis, no una tendencia.**

## Plan de mejoras para Rumbo (evidencia × lo barato que es)

| # | qué hacer en Rumbo | tamaño | quién lo hace | evidencia |
| --- | --- | --- | --- | --- |
| M1 | ✅ **hecho** · **Buscar por teléfono**: la búsqueda global encuentra leads y contactos por cualquier número, con o sin espacios ni prefijo | S | /replica-build | 9 reseñas, 2 fuentes (fino pero muy concreto) + búsqueda 39/6 |
| M2 | ✅ **hecho** · **Acciones rápidas en cada ficha**: botones visibles «Llamar» (abre el teléfono), «Registrar llamada», «Tarea» y «Nota» a un toque, también en el móvil | S | /replica-build | actividades 93/8 + cita literal |
| M3 | **Nada «solo en el ordenador»**: todo lo que se hace en la web se hace igual en el móvil (Rumbo es una web adaptable; añadir que se pueda instalar en el móvil como app) | M | /replica-build | plataformas 118/7; «tengo que ir al ordenador» 10/3 |
| M4 | **Papelera**: lo borrado se puede recuperar durante 30 días | M | /replica-build + /replica-backend | recuperar 4/3 (fino) + datos que desaparecen 53/7 |
| M5 | **Entrar sin líos**: enlace mágico por correo además de la contraseña, mensajes de error claros | S | /replica-backend | acceso 30/7 (23 de 1-2★) |
| M6 | **Actualizaciones que no rompen**: pruebas automáticas antes de cada cambio (ya hechas: 96), registro de cambios público y monitor de errores al publicar | S | /replica-deploy | fallos 154/8; actualizaciones 39/7 |
| M7 | **Búsqueda y vistas mejores**: filtros por más campos y vistas guardadas | M | /replica-build | búsqueda y vistas 39/6 (coincide con el hueco de paridad) |

Precio (63 reseñas, 7 fuentes) y cobros (12/5) → `/replica-launch`.

Las siete se han añadido a `features.csv` con `original = no`.

## El enfoque (posicionamiento)

**A. Lo esencial, que funciona en cualquier sitio (recomendado)**
> Para equipos de ventas pequeños que se pierden en CRMs enormes que fallan y obligan a
> volver al ordenador, Rumbo hace solo lo esencial (leads, empresas, oportunidades,
> actividades) y lo hace igual de bien en el móvil que en el ordenador.
> Evidencia: fallos 154 reseñas / 8 fuentes; plataformas 118 / 7; complicado 29 / 7.

**B. Fiable: tu CRM no se rompe con cada actualización**
> Para quien teme abrir la app después de cada actualización, Rumbo no publica nada que no
> pase sus pruebas automáticas y avisa de cada cambio.
> Evidencia: fallos 154 / 8; «una actualización lo empeoró» 39 / 7.

**C. En español de verdad** (hipótesis, evidencia fina)
> Para equipos que venden en español y reciben soporte y formación en inglés, Rumbo está
> pensado, escrito y atendido en español.
> Evidencia: 1 reseña. Validar antes de apostar por ello (hablar con 10 posibles clientes).

**Recomendación: A**, con B como promesa de apoyo. A es la que tiene más evidencia y la
que Rumbo ya cumple en parte (web adaptable al móvil, sin módulos de más). C puede ser el
acento del mercado (Rumbo ya está en español), pero no el argumento principal hasta validarlo.

Nada de esto usa el nombre de Zoho en el producto, los anuncios ni la ficha de las tiendas.
Una página comparativa con el original es una cuestión legal para un abogado.
