import { PRODUCT_NAME } from "./rules";

// Envío de correos del producto a través de Resend (https://resend.com).
// Solo servidor: la clave RESEND_API_KEY nunca llega al navegador.
// Sin clave, no se envía nada y se avisa (la app sigue funcionando).

/** En modo de pruebas nunca se envían correos. */
const apiKey = process.env.RUMBO_TEST_MODE === "1" ? "" : (process.env.RESEND_API_KEY ?? "");

export const emailConfigured = Boolean(apiKey);

/** Remitente. Sin dominio propio verificado en Resend solo vale su dirección de pruebas,
 *  que únicamente entrega al correo del dueño de la cuenta de Resend. */
const FROM = process.env.EMAIL_FROM || `${PRODUCT_NAME} <onboarding@resend.dev>`;

export type SendResult = { sent: true; id: string } | { sent: false; reason: string };

export interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /** Evita duplicados si la misma petición se repite (Resend lo respeta 24 h). */
  idempotencyKey?: string;
}

export async function sendEmail(email: Email): Promise<SendResult> {
  const key = apiKey;
  if (!key) return { sent: false, reason: "El envío de correos aún no está configurado (falta la clave de Resend)." };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(email.idempotencyKey ? { "Idempotency-Key": email.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: FROM,
        to: [email.to],
        subject: email.subject,
        html: email.html,
        text: email.text,
        ...(email.replyTo ? { reply_to: email.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (res.ok && body.id) return { sent: true, id: body.id };
    // Sin dominio propio, Resend solo deja enviar al dueño de la cuenta.
    if (res.status === 403 && /testing emails|verify a domain/i.test(body.message ?? ""))
      return {
        sent: false,
        reason: "Resend solo permite enviar a tu propio correo hasta que conectes un dominio. Pásale el enlace a mano por ahora.",
      };
    if (res.status === 401 || res.status === 403) return { sent: false, reason: "La clave de Resend no es válida." };
    if (res.status === 429) return { sent: false, reason: "Demasiados envíos seguidos. Prueba en un minuto." };
    return { sent: false, reason: "El servicio de correo no respondió bien. Inténtalo más tarde." };
  } catch {
    return { sent: false, reason: "No se pudo contactar con el servicio de correo." };
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Correo de invitación al equipo. Texto propio. */
export function invitationEmail(p: {
  to: string;
  inviterName: string;
  inviterEmail: string;
  orgName: string;
  signUpUrl: string;
  invitationId: string;
}): Email {
  const org = escapeHtml(p.orgName);
  const inviter = escapeHtml(p.inviterName);
  const url = escapeHtml(p.signUpUrl);
  return {
    to: p.to,
    replyTo: p.inviterEmail,
    idempotencyKey: `invitation-${p.invitationId}-${new Date().toISOString().slice(0, 13)}`,
    subject: `${p.inviterName} te invita a ${p.orgName} en ${PRODUCT_NAME}`,
    text: [
      `Hola:`,
      ``,
      `${p.inviterName} te ha invitado a trabajar con el equipo de ${p.orgName} en ${PRODUCT_NAME}, el CRM donde llevan sus clientes y ventas.`,
      ``,
      `Para entrar, crea tu cuenta con este mismo correo (${p.to}):`,
      p.signUpUrl,
      ``,
      `Si no esperabas esta invitación, puedes ignorar este mensaje.`,
    ].join("\n"),
    html: `<!doctype html>
<html lang="es"><body style="margin:0;padding:24px;background:#f3f5f4;font-family:Inter,Segoe UI,Roboto,Arial,sans-serif;color:#16211e">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #d9e0dd;border-radius:10px">
    <tr><td style="padding:28px">
      <p style="margin:0 0 20px;font-size:18px;font-weight:700">${PRODUCT_NAME}</p>
      <p style="margin:0 0 12px;font-size:15px;line-height:22px"><strong>${inviter}</strong> te ha invitado a trabajar con el equipo de <strong>${org}</strong> en ${PRODUCT_NAME}, el CRM donde llevan sus clientes y ventas.</p>
      <p style="margin:0 0 20px;font-size:15px;line-height:22px">Para entrar, crea tu cuenta con este mismo correo (${escapeHtml(p.to)}).</p>
      <p style="margin:0 0 24px"><a href="${url}" style="display:inline-block;background:#0f6b5c;color:#ffffff;text-decoration:none;font-weight:600;padding:10px 18px;border-radius:6px">Crear mi cuenta</a></p>
      <p style="margin:0;font-size:13px;line-height:18px;color:#55615d">Si el botón no funciona, copia este enlace: ${url}<br>Si no esperabas esta invitación, puedes ignorar este mensaje.</p>
    </td></tr>
  </table>
</body></html>`,
  };
}

/** Correo de prueba de la configuración. */
export function testEmail(to: string, orgName: string): Email {
  const org = escapeHtml(orgName);
  return {
    to,
    subject: `${PRODUCT_NAME}: el envío de correos funciona`,
    text: `Si lees esto, ${PRODUCT_NAME} ya puede enviar correos para ${orgName} (por ejemplo, las invitaciones al equipo).`,
    html: `<!doctype html><html lang="es"><body style="font-family:Inter,Segoe UI,Roboto,Arial,sans-serif;color:#16211e;padding:24px">
<p style="font-size:18px;font-weight:700;margin:0 0 12px">${PRODUCT_NAME}</p>
<p style="font-size:15px;line-height:22px;margin:0">Si lees esto, ${PRODUCT_NAME} ya puede enviar correos para <strong>${org}</strong> (por ejemplo, las invitaciones al equipo).</p>
</body></html>`,
  };
}
