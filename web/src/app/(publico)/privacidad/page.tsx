import type { Metadata } from "next";
import { PRODUCT_NAME } from "@/lib/rules";

export const metadata: Metadata = { title: "Privacidad" };

// BORRADOR. Base para uso interno del equipo. Antes de abrir el producto al público,
// completar los datos marcados [ ] y que lo revise un profesional (RGPD/LOPDGDD).

const PROCESSORS: [string, string, string][] = [
  ["Supabase", "Base de datos e inicio de sesión: guarda las cuentas y todos los datos del CRM.", "Región elegida al crear el proyecto [completar]"],
  ["Resend", "Envío de correos (invitaciones al equipo y avisos).", "Estados Unidos [comprobar garantías de transferencia]"],
  ["Netlify", "Alojamiento de la web: sirve las páginas y procesa las peticiones.", "Estados Unidos y red global [comprobar garantías de transferencia]"],
];

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-xl font-bold">Privacidad</h1>
      <p className="mt-2 text-sm text-muted">Borrador · última revisión: 28 de noviembre de 2026</p>

      <h2 className="mt-8 text-md font-semibold">Quién es responsable</h2>
      <p className="mt-2">
        El responsable de los datos es [nombre de la empresa, NIF y dirección] («nosotros»). Puedes escribirnos a
        [correo de contacto] para cualquier asunto de privacidad.
      </p>

      <h2 className="mt-8 text-md font-semibold">Qué datos tratamos y para qué</h2>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        <li>
          <strong>Tu cuenta</strong> (nombre, correo y contraseña cifrada): para que puedas entrar en {PRODUCT_NAME}.
        </li>
        <li>
          <strong>Los datos que tu equipo introduce</strong> (leads, contactos, empresas, oportunidades, actividades y
          notas): para prestar el servicio. Solo los ve tu equipo.
        </li>
        <li>
          <strong>Datos técnicos</strong> (dirección IP y registros de errores): para mantener el servicio seguro y
          funcionando.
        </li>
      </ul>
      <p className="mt-2">
        Base legal: la ejecución del servicio que usas y nuestro interés legítimo en mantenerlo seguro. No vendemos
        datos ni los usamos para publicidad. No usamos cookies de publicidad ni de seguimiento: solo las necesarias
        para mantener tu sesión iniciada.
      </p>

      <h2 className="mt-8 text-md font-semibold">Quién más trata los datos (encargados)</h2>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-surface-2">
              <th scope="col" className="px-3 py-2 text-sm font-semibold">Servicio</th>
              <th scope="col" className="px-3 py-2 text-sm font-semibold">Para qué</th>
              <th scope="col" className="px-3 py-2 text-sm font-semibold">Dónde</th>
            </tr>
          </thead>
          <tbody>
            {PROCESSORS.map(([name, what, where]) => (
              <tr key={name} className="border-b border-border">
                <td className="px-3 py-2 font-semibold">{name}</td>
                <td className="px-3 py-2">{what}</td>
                <td className="px-3 py-2">{where}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 text-md font-semibold">Cuánto tiempo</h2>
      <p className="mt-2">
        Mientras tu cuenta esté activa. Si tu equipo deja de usar {PRODUCT_NAME}, borramos los datos en [plazo, por
        ejemplo 30 días], salvo lo que la ley obligue a conservar.
      </p>

      <h2 className="mt-8 text-md font-semibold">Tus derechos</h2>
      <p className="mt-2">
        Puedes pedir acceso, rectificación, supresión, oposición, limitación y portabilidad de tus datos escribiendo a
        [correo de contacto]. Si no te atendemos bien, puedes reclamar ante la Agencia Española de Protección de Datos
        (aepd.es).
      </p>
    </article>
  );
}
