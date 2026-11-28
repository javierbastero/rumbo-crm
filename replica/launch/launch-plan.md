# Plan de lanzamiento (borrador)

Fecha: 2026-11-28. Rumbo es una web (sin apps en tiendas por ahora), así que no hay
ficha de App Store / Google Play: `listing.json` no aplica todavía. Si un día se publica
como app, rellenarla y pasar `listing.py` (el nombre del original no puede aparecer).

## Antes de lanzar (en orden)

1. **Nombre definitivo** (`replica/brand.md`): comprobar marcas (EUIPO/OEPM), `.es` y redes;
   cambiar `PRODUCT_NAME`; pasar `sweep.py`.
2. **Dominio** (~10–15 €/año) y conectarlo en Resend para que las invitaciones lleguen a otros.
3. **Publicar** (`/replica-deploy`): alojamiento que permita uso comercial si se va a vender
   (el plan gratuito de Vercel no lo permite), variables de entorno, URLs de Supabase
   actualizadas al dominio, monitor de errores.
4. **Legal**: aviso legal, política de privacidad (encargados: Supabase, Resend, alojamiento)
   y condiciones. Para vender: alta fiscal / IVA (gestor).
5. **Cobros** (solo si se vende): Stripe en modo prueba → reglas de `pricing.md`.
6. **Exportar CSV**: prometido en `pricing.md` («tus datos son tuyos»); construirlo antes de cobrar.

## Lista de espera / beta

- Antes de abrir: una lista de espera sencilla en `/presentacion` (correo + tamaño del equipo).
- Beta cerrada con **10 equipos pequeños** reales, gratis a cambio de 30 minutos de conversación.

## Los primeros 10 usuarios (a mano)

- Tu red: comerciales y pymes que conozcas que lleven clientes en hojas de cálculo.
- Comunidades donde se habla de CRM en español (grupos de pymes, asociaciones de comerciantes,
  foros de autónomos). Presentarse con lo que resuelve, sin hablar mal de nadie.
- Preguntas para cada conversación: qué usan hoy, qué les frustra, si 9 €/persona les
  parece razonable (validar `pricing.md`), si el soporte en español les importa (validar el ángulo C de `fixes.md`).

## Medir

- Analítica respetuosa con la privacidad (sin cookies de terceros) en `/presentacion` y el registro.
- Monitor de errores en producción (lo deja `/replica-deploy`).
- Tres números: registros por semana, equipos que crean su 1.ª oportunidad, equipos activos a los 30 días.

## Mensaje de lanzamiento

Lidera con la mejora, no con el parecido: «Un CRM para equipos pequeños que encuentras a quien
te llama con solo escribir su número, y que funciona igual en el móvil». Sin el nombre del
original en anuncios ni publicaciones. Una página comparativa sería una consulta para un abogado.
