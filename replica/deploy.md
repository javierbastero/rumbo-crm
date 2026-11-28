# Publicación de Rumbo

Fase: **gratis y solo para el equipo del usuario**, sin dominio propio.

**En línea:** https://rumbo-crm-xa547.netlify.app (desde 2026-11-28; `/presentacion`, `/acceso`, `/registro`, `/privacidad` responden 200; `/` y las páginas del CRM llevan a `/acceso` si no hay sesión).

## Control previo (2026-11-28)

| comprobación | resultado |
| --- | --- |
| `npx playwright test` | ✅ 61/61 |
| `npm run test:db` (seguridad entre empresas) | ✅ todo correcto (48 comprobaciones) |
| `parity.py` | ✅ 90,5/100, imprescindibles 24/24 |
| `sweep.py --config replica/brand.json` | ✅ limpio (tras quitar falsos positivos: «bigint», carpetas generadas) |
| `listing.py` | — no aplica (web, sin tiendas de apps) |
| `next build` | ✅ |
| `npm audit --omit=dev` | ✅ 0 vulnerabilidades |
| bugs S1/S2 abiertos | ✅ ninguno (`bugs.md`: 3 S3, corregidos) |
| privacidad | ⚠️ `/privacidad` publicada como **borrador** con huecos [ ] (responsable, contacto, plazos; región ya completada: UE, Irlanda). Vale para uso interno; completar y revisar antes de abrir al público |
| aviso legal / condiciones | ⚠️ pendiente (necesario antes de abrir al público o vender) |
| banner de cookies | ✅ no hace falta: solo cookies de sesión, sin analítica ni publicidad |
| borrar cuenta de usuario | ⚠️ **no construido**. Hoy: un admin quita a la persona del equipo y la cuenta se borra a mano en Supabase > Authentication > Users. Aceptable para uso interno; construir antes de abrir al público |
| favicon, títulos, imagen para redes | ⚠️ favicon por defecto de Next y sin imagen para redes: cambiar con la marca definitiva |
| nombre | ⚠️ «Rumbo» provisional (en `PRODUCT_NAME`). La carpeta del proyecto se llama `zoho-crm`: renombrarla con la marca (no se publica, pero mejor no arrastrarlo) |

## Decisiones

- **Alojamiento: Netlify, plan gratuito.** Soporta oficialmente Next.js con Cache Components; si se
  llega al límite mensual, la web se **pausa** hasta el mes siguiente (no cobra). Vercel se
  descartó: su plan gratuito prohíbe el uso comercial (un CRM de empresa lo es).
- **Base de datos de producción:** el proyecto de Supabase actual (`uvnufqrxheqmejlmdnqy`) pasa a
  ser el de producción. Contiene los datos de ejemplo y el lead de prueba de la verificación:
  borrarlos cuando se empiece a usar de verdad. El desarrollo local y las pruebas usan la capa
  local o el modo de pruebas, nunca esta base.
- **Publicación desde GitHub** (repositorio privado `javierbastero/rumbo-crm`, rama `main`):
  Netlify compila en sus servidores. La publicación local con la herramienta de Netlify falla en
  Windows al empaquetar el proxy de Next. La configuración está en `web/netlify.toml` (Netlify la
  lee de la carpeta base `web`) con el adaptador `@netlify/plugin-nextjs`.
- **Protección de Netlify** (pedir inicio de sesión de Netlify para ver la web): quitada en
  producción, se mantiene en las versiones de prueba.
- **Autoría de los cambios:** el plan gratuito con repositorio privado solo publica cambios cuyos
  autores sean miembros de la cuenta de Netlify. Por eso los cambios de este proyecto **no llevan**
  la línea de coautor «Claude» (decisión del usuario, 2026-11-28). La cuenta de Netlify debe tener
  GitHub conectado en el perfil **y** en Equipo > Git Contributors (si no, «Unrecognized Git
  contributor»).
- **Correo:** Resend con la dirección de pruebas: solo entrega al dueño de la cuenta hasta
  conectar un dominio. Mientras tanto, las invitaciones se envían a mano (Rumbo lo avisa).

## Pasos

1. (usuario) Crear cuenta gratuita en https://app.netlify.com.
2. (usuario) Iniciar sesión en la herramienta de Netlify desde el ordenador: `npx netlify-cli login`
   en `zoho-crm\web` (abre el navegador para autorizar).
3. (Claude, con el visto bueno) Crear el sitio, importar las variables de `.env.local` sin
   mostrarlas (`netlify env:import`), fijar `NEXT_PUBLIC_SITE_URL` y publicar.
4. (Claude, con la sesión de Chrome del usuario) En Supabase > Authentication > URL Configuration:
   cambiar Site URL a la dirección de Netlify y añadir `https://…netlify.app/auth/confirm`.
5. Probar en la web publicada: entrar, crear un lead, convertirlo, moverlo. El usuario lo prueba en su móvil.

## Primera semana

- Netlify > Logs (errores de funciones) y uso del plan gratuito.
- Supabase > Reports (peticiones) y que el proyecto no se pause por inactividad (plan gratis).
- Resend > Logs si alguien no recibe correos.
