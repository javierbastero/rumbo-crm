import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buttonClass } from "@/components/ui";
import { PRODUCT_NAME } from "@/lib/rules";

export const metadata: Metadata = {
  title: "CRM para equipos de ventas pequeños",
  description:
    "Apunta clientes, sigue cada oportunidad y no pierdas ninguna llamada. Lo esencial de un CRM, igual en el móvil que en el ordenador.",
};

// Textos propios. Sin testimonios, cifras de clientes ni valoraciones: no hay todavía y no se inventan.

const STEPS: [string, string][] = [
  ["Apunta el lead", "Nombre, empresa y cómo contactar. En diez segundos, desde el móvil o el ordenador."],
  ["Conviértelo en cliente", "Un clic crea el contacto, la empresa y la oportunidad. Si la empresa ya existe, se usa esa."],
  ["Llévalo hasta el cierre", "Arrastra la oportunidad por el embudo o muévela con el teclado. Cada paso queda en el historial."],
];

const FEATURES: [string, string][] = [
  [
    "Encuentra a quien te llama",
    "Escribe el número de una llamada perdida como venga (con espacios, guiones o prefijo) y aparece su ficha.",
  ],
  [
    "Llamar, tarea o nota a un toque",
    "Cada ficha tiene sus atajos arriba: llamar, registrar la llamada, crear una tarea o dejar una nota.",
  ],
  [
    "El mismo CRM en el móvil",
    "No hay una versión recortada: lo que haces en el ordenador lo haces igual desde el teléfono.",
  ],
  [
    "Probado antes de cada cambio",
    "Más de cien pruebas automáticas revisan los recorridos principales antes de cada actualización.",
  ],
  [
    "Tus datos, solo de tu equipo",
    "Cada empresa ve únicamente lo suyo; la base de datos lo impone, no solo la pantalla.",
  ],
  [
    "Accesible",
    "Se puede usar entero con teclado y lector de pantalla, con contraste suficiente para leer bien.",
  ],
];

const FAQ: [string, string][] = [
  ["¿Necesito tarjeta para empezar?", "No. El plan gratuito no pide tarjeta."],
  [
    "¿Puedo cancelar cuando quiera?",
    "Sí, con un clic desde la pantalla de Equipo, sin llamar ni escribir a nadie. Y te avisamos por correo antes de cada renovación.",
  ],
  ["¿Funciona en el móvil?", "Sí, en el navegador del móvil, con las mismas funciones que en el ordenador."],
  [
    "¿Puedo traer mis contactos de otro sitio?",
    "Todavía no hay importación desde archivo. Está en camino; mientras tanto, los datos se crean a mano o desde la conversión de leads.",
  ],
  ["¿Dónde están mis datos?", "En servidores de la Unión Europea, separados de los de cualquier otra empresa."],
];

export default function LandingPage() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-2">
        <div>
          <h1 className="text-3xl leading-tight font-bold md:text-4xl">
            El CRM para equipos de ventas pequeños: lo esencial, en el móvil y en el ordenador
          </h1>
          <p className="mt-4 text-md text-muted">
            Apunta clientes, sigue cada oportunidad y no pierdas ninguna llamada. Sin módulos que no vas a usar.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/registro" className={buttonClass("primary")}>
              Empezar gratis
            </Link>
            <Link href="/acceso" className={buttonClass("secondary")}>
              Ya tengo cuenta
            </Link>
          </div>
          <p className="mt-3 text-sm text-muted">Gratis hasta 2 personas. Sin tarjeta.</p>
        </div>
        <Image
          src="/presentacion/embudo.jpg"
          alt={`El embudo de ventas de ${PRODUCT_NAME}: columnas por etapa con sus oportunidades e importes (datos de ejemplo).`}
          width={800}
          height={450}
          priority
          className="w-full rounded-lg border border-border shadow-pop"
        />
      </section>

      <section aria-labelledby="problema" className="bg-canvas">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 id="problema" className="text-xl font-bold">
            Un CRM no debería darte más trabajo
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            <li className="rounded-lg border border-border bg-surface p-5">
              <p className="font-semibold">Fallos y cambios que te frenan</p>
              <p className="mt-1 text-muted">
                Cada actualización trae sorpresas y algo deja de funcionar justo cuando lo necesitas.
              </p>
            </li>
            <li className="rounded-lg border border-border bg-surface p-5">
              <p className="font-semibold">«Eso, desde el ordenador»</p>
              <p className="mt-1 text-muted">
                La app del móvil se queda corta y acabas apuntando las cosas en un papel para pasarlas luego.
              </p>
            </li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="como" className="mx-auto max-w-6xl px-4 py-14">
        <h2 id="como" className="text-xl font-bold">
          Cómo funciona
        </h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="rounded-lg border border-border p-5">
              <p className="text-sm font-semibold text-accent">Paso {i + 1}</p>
              <p className="mt-1 font-semibold">{title}</p>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="distinto" className="bg-canvas">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 id="distinto" className="text-xl font-bold">
            Lo que lo hace distinto
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([title, text]) => (
              <li key={title} className="rounded-lg border border-border bg-surface p-5">
                <p className="font-semibold">{title}</p>
                <p className="mt-1 text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="precio" className="mx-auto max-w-6xl px-4 py-14">
        <h2 id="precio" className="text-xl font-bold">
          Precio claro
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-border p-6">
            <h3 className="text-md font-semibold">Gratis</h3>
            <p className="mt-2 text-xl font-bold">0 €</p>
            <p className="mt-1 text-muted">Para quien trabaja solo o quiere probar. Hasta 2 personas y 500 registros.</p>
            <Link href="/registro" className={`${buttonClass("secondary")} mt-4`}>
              Empezar gratis
            </Link>
          </div>
          <div className="rounded-lg border-2 border-accent p-6">
            <h3 className="text-md font-semibold">Equipo</h3>
            <p className="mt-2 text-xl font-bold">
              9 € <span className="text-base font-normal text-muted">por persona y mes, pago anual</span>
            </p>
            <p className="mt-1 text-muted">
              11 € con pago mensual. Sin límite de registros, invitaciones por correo y soporte en español.
            </p>
            <Link href="/registro" className={`${buttonClass("primary")} mt-4`}>
              Empezar gratis
            </Link>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted">
          Precios sin IVA. Solo pagas por quien entra en tu equipo. Cancelas con un clic.
        </p>
      </section>

      <section aria-labelledby="faq" className="bg-canvas">
        <div className="mx-auto max-w-3xl px-4 py-14">
          <h2 id="faq" className="text-xl font-bold">
            Preguntas frecuentes
          </h2>
          <div className="mt-6 divide-y divide-border rounded-lg border border-border bg-surface">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group p-5">
                <summary className="cursor-pointer font-semibold">{q}</summary>
                <p className="mt-2 text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h2 className="text-xl font-bold">Empieza hoy, gratis</h2>
        <p className="mt-2 text-muted">Tu equipo puede estar trabajando en {PRODUCT_NAME} en cinco minutos.</p>
        <Link href="/registro" className={`${buttonClass("primary")} mt-6`}>
          Crear mi cuenta
        </Link>
      </section>
    </>
  );
}
