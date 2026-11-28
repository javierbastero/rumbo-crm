# Rumbo: componentes

Sistema propio. Lo que se reconstruye del original es el **patrón** (barra de
módulos, listas con vistas, ficha con listas relacionadas, kanban por etapa),
no su aspecto. Iconos: ninguno de terceros en esta fase; se usan iniciales y
texto. Si se añaden, Lucide (licencia ISC). Fuente: Inter o la del sistema.

Tokens en `tokens.json` / `tokens.css`. Contraste: `contrast-report.txt`,
28 pares, 0 fallos AA.

## Layout

```
Shell
  sidebar   224px, nav-bg; nombre del producto arriba; un enlace por módulo
            (Inicio, Leads, Contactos, Cuentas, Oportunidades, Actividades);
            activo = nav-active-bg + nav-text-active + aria-current="page"
  header    56px, bg, borde inferior; búsqueda global (form GET /buscar) y botón "+ Crear"
  main      canvas, padding 24px, ancho máximo 1440px
  móvil     <768px: la barra lateral pasa a una fila de enlaces desplazable arriba
  a11y      enlace "Saltar al contenido" como primer elemento enfocable
```

## Primitivas

```
Button
  variants  primary (accent / on-accent), secondary (bg, borde border-input, text),
            ghost (sin borde, text-muted → text al hover), danger (danger / on-accent)
  sizes     sm 28px, md 34px
  states    default, hover (accent-hover), focus-visible (anillo 2px focus, separación 2px),
            disabled (opacidad 50%, cursor no permitido), loading (texto "Guardando…", aria-busy)
  tokens    radius md, text base/600
  a11y      <button> real o <a> si navega
  used on   todas

Input / Select / Textarea
  height    34px (textarea 96px)
  tokens    bg, borde 1px border-input, radius md, text base
  states    focus-visible (anillo focus), error (borde danger + mensaje danger debajo, aria-invalid,
            aria-describedby), disabled (surface-2)
  label     siempre visible encima, text-sm/600; obligatorio con " *" y required
  used on   S03, S05, S13, S15

Badge
  variants  neutral (surface-2/text), info, success, warning, danger (fondo *-soft, texto del rol),
            accent (accent-soft/accent-strong)
  tokens    radius pill, text xs/600, padding 2px 8px
  used on   estado de lead, etapa, tipo de actividad

Card / Panel
  tokens    surface, borde border, radius lg, shadow card
  header    título text-md, acciones a la derecha

Tabla de registros
  head      text-xs/600 mayúsculas, text-muted, fondo surface-2
  row       48px, borde inferior border, hover canvas; la primera columna es un enlace a la ficha
  states    vacía (mensaje + botón crear), sin resultados de filtro (mensaje + "Quitar filtros")
  a11y      <table> con <th scope="col">; contador "N registros" en un aria-live polite
  used on   S02, S06, S08, S11, S14

Selector de vista / filtros
  vista     <select> con vistas fijas (Todos, Mis registros, Creados esta semana...), envía GET
  filtros   panel con <select> por campo (estado, origen); botón "Aplicar"; "Quitar filtros"
  used on   listas

Modal (diálogo)
  <dialog> nativo con showModal(); título en h2; Esc cierra; foco al primer campo;
  fondo rgba(18,48,43,.4)
  used on   S15

Toast
  rol status, aria-live polite; éxito (success-soft) o error (danger-soft); se va a los 4 s
  en esta fase: mensaje "flash" en la página tras redirigir (?ok=...)
```

## Específicos del CRM

```
Columna kanban
  280px, surface-2, radius lg; cabecera: nombre de etapa, nº de tarjetas, total de importe
  (y ponderado por probabilidad); zona de soltar resaltada con borde accent discontinuo
  states    vacía ("Sin oportunidades"), con datos, destino activo

Tarjeta kanban
  surface, borde border, radius md, shadow card; nombre (enlace), cuenta, importe, fecha de cierre
  draggable; mientras se arrastra opacidad 50%
  a11y      cada tarjeta lleva un <select> "Mover a…" + botón, que funciona sin ratón ni JS

Barra de etapas (ficha de oportunidad)
  segmentos en fila, uno por etapa; pasada = accent-soft, actual = accent/on-accent,
  futura = surface-2; ganada = success, perdida = danger
  cada segmento es un <button> (formulario) con aria-current="step" en la actual
  al pulsar "Perdida" pide motivo

Ficha de registro
  cabecera  nombre (h1 text-xl), subtítulo (empresa / cuenta), badges, acciones
  cuerpo    2 columnas ≥1024px: izquierda Detalles (lista dt/dd en 2 columnas) + Notas;
            derecha Actividades abiertas, Actividades cerradas, Relacionados (contactos,
            oportunidades), Historial
  convertido  lead convertido muestra un aviso info con enlaces al contacto, la cuenta y la oportunidad

Lista de actividades
  fila: casilla "completar" (formulario), tipo (badge), asunto, fecha; vencida = texto danger + "Vencida"
  vacía: "Sin actividades abiertas"

Notas
  textarea + botón "Añadir nota"; lista con autor, fecha relativa y texto

Avatar
  círculo 28px, accent-soft / accent-strong, iniciales del propietario
```
