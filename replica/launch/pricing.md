# Precio de Rumbo (propuesta)

Fecha: 2026-11-28. Precios sin IVA, por usuario y mes, leídos hoy en las páginas
oficiales (desde España). **Los precios cambian: revisarlos antes de publicar.**

## Lo que cobran los demás

| producto | gratis | planes de pago (anual) | prueba | fuente |
| --- | --- | --- | --- | --- |
| Zoho CRM | sí, 3 usuarios | Estándar 14 €, Profesional 23 €, Empresa 40 €, Ultimate 52 € | — | https://www.zoho.com/es-xl/crm/zohocrm-pricing.html |
| Pipedrive | no | Lite 14 €, Growth 39 €, Premium 59 €, Ultimate 79 € (precio mensual no mostrado) | 14 días | https://www.pipedrive.com/es/pricing |
| HubSpot Sales Hub | sí (herramientas gratis) | Starter 7 €, Professional 90 €, Enterprise 175 € | — | https://www.hubspot.es/pricing/sales |
| Bigin (CRM sencillo de Zoho) | sí, 1 usuario | Express 7, Premier 12, Bigin 360 18 (mensual: 9, 15, 21); **moneda no confirmada en la lectura** | 15 días | https://www.bigin.com/pricing.html |

Lectura: para un equipo pequeño, el listón está entre **7 € y 14 €** por usuario en el primer
plan de pago. Por encima de eso se paga por automatizaciones, IA e informes que Rumbo no tiene.

## Lo que dicen los usuarios sobre precio y cobros (de `feedback.md`)

- Precio y funciones de pago: **63 reseñas, 7 fuentes** (media 3,1★).
- Cobros, cancelar y reembolsos: **12 reseñas, 5 fuentes** (media 1,7★).
- Lo concreto: cancelar es difícil («Tried canceling. Next to impossible», App Store EE. UU., 1★, 2026);
  cobran por más usuarios de los que hay (App Store EE. UU., 1★, 2025); al empezar la
  prueba no dice cuánto costará después (App Store México, 2★, 2026).
  Enlaces y textos completos en `reviews.csv`.

## Propuesta

**Modelo:** por usuario, pocos planes, todo lo esencial desde el primer euro. Anual = 2 meses gratis.

| plan | para quién | precio | incluye |
| --- | --- | --- | --- |
| **Gratis** | quien trabaja solo o prueba | 0 €, hasta **2 usuarios** | todo Rumbo, con hasta 500 registros |
| **Equipo** | equipos de ventas de 3 a 20 personas | **9 €/usuario/mes** anual (108 €/año) · **11 €** mensual | todo Rumbo, sin límite de registros, invitaciones por correo, soporte por correo en español |
| (tercer plan) | cuando haya automatizaciones o informes | sin precio todavía | — |

Por qué 9 €: por debajo del primer plan de Zoho CRM y de Pipedrive (14 €), por encima del de
entrada de HubSpot (7 €, que limita mucho y empuja a planes de 90 €). Rumbo compite por ser
sencillo y fiable, no por ser el más barato. Es una **hipótesis**: validarla con los 10
primeros clientes (ver `launch-plan.md`).

## Cobros sin trampas (las quejas, convertidas en reglas del producto)

1. **Cancelar en un clic**, desde Equipo, sin llamar ni escribir a nadie (portal de clientes de Stripe).
2. **El precio se ve antes de empezar**: la página de precios y la propia prueba dicen cuánto se pagará después.
3. **Aviso por correo 7 días antes** de cada renovación anual.
4. **Solo se cobra por quien entra**: las invitaciones pendientes no cuentan; añadir o quitar
   personas se prorratea y se ve en la factura.
5. **Tus datos son tuyos**: exportar todo en CSV en cualquier momento, también tras cancelar
   (pendiente de construir: `features.csv`, «Importar y exportar CSV»).

## Lo que crearás en Stripe (cuando toque; lo creas tú, en modo de prueba primero)

- Producto «Rumbo Equipo» (el nombre se cambia con la marca).
  - Precio mensual: 11,00 EUR por unidad (usuario), recurrente mensual.
  - Precio anual: 108,00 EUR por unidad, recurrente anual.
- Portal de clientes activado con: cancelar, cambiar de plan, actualizar tarjeta, ver facturas.
- Impuestos: Stripe Tax o IVA configurado según tu situación fiscal (consultarlo con tu gestor).

El cobro aún **no está construido** en Rumbo: es trabajo de `/replica-backend` (pagos) cuando decidas venderlo.
