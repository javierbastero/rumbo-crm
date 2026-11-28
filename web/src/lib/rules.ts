// Reglas puras: validación, etiquetas, conversión, totales del embudo.
// Sin acceso a datos. Las usan la capa local y la futura capa Supabase.
import type {
  Activity,
  ActivityType,
  CallDirection,
  Deal,
  FieldErrors,
  LeadStatus,
  Priority,
  Rating,
  RelatedType,
  Stage,
} from "./types";

/** Nombre del producto. Es el ÚNICO sitio donde se escribe: cambiarlo aquí lo cambia en toda la app y en los correos. */
export const PRODUCT_NAME = "Rumbo";

// ------------------------------------------------------------ etiquetas

export const leadStatusLabels: Record<LeadStatus, string> = {
  new: "Nuevo",
  contacted: "Contactado",
  qualified: "Cualificado",
  unqualified: "Descartado",
  converted: "Convertido",
};

export const ratingLabels: Record<Rating, string> = {
  hot: "Caliente",
  warm: "Templado",
  cold: "Frío",
};

export const leadSources = [
  "Web",
  "Recomendación",
  "Feria o evento",
  "Llamada en frío",
  "Redes sociales",
  "Publicidad",
  "Socio",
  "Otro",
];

export const industries = [
  "Tecnología",
  "Industria",
  "Comercio",
  "Hostelería",
  "Salud",
  "Educación",
  "Construcción",
  "Servicios profesionales",
  "Logística",
  "Otro",
];

export const activityTypeLabels: Record<ActivityType, string> = {
  task: "Tarea",
  call: "Llamada",
  meeting: "Reunión",
};

export const priorityLabels: Record<Priority, string> = {
  low: "Baja",
  normal: "Normal",
  high: "Alta",
};

export const callDirectionLabels: Record<CallDirection, string> = {
  outbound: "Saliente",
  inbound: "Entrante",
};

export const relatedTypeLabels: Record<RelatedType, string> = {
  lead: "Lead",
  contact: "Contacto",
  account: "Cuenta",
  deal: "Oportunidad",
};

export const relatedTypePaths: Record<RelatedType, string> = {
  lead: "/leads",
  contact: "/contactos",
  account: "/cuentas",
  deal: "/oportunidades",
};

export const lostReasons = [
  "Precio",
  "Eligió a la competencia",
  "Sin presupuesto",
  "Sin respuesta",
  "No era el momento",
  "Otro",
];

export const DEFAULT_CURRENCY = "EUR";

// ------------------------------------------------------------ formato

const money = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: DEFAULT_CURRENCY,
  maximumFractionDigits: 0,
});

export function formatMoney(cents: number | null | undefined): string {
  return money.format(Math.round((cents ?? 0) / 100));
}

const TZ = "Europe/Madrid";

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  // Fechas sin hora: se muestran tal cual, sin zona.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("es-ES", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  return new Date(value).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TZ,
  });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("es-ES", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  });
}

export function fullName(p: { firstName?: string; lastName: string }): string {
  return [p.firstName, p.lastName].filter(Boolean).join(" ");
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

// ------------------------------------------------------------ búsqueda

/** Minúsculas y sin acentos, para comparar "Íñigo" con "inigo". */
export function normalize(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export function matches(q: string, ...fields: (string | null | undefined)[]): boolean {
  const needle = normalize(q);
  if (!needle) return true;
  const hay = normalize(fields.join(" "));
  return needle.split(/\s+/).every((word) => hay.includes(word));
}

/** Solo los dígitos de un teléfono: "+34 944 00-01" → "3494400 01" sin espacios. */
export function phoneDigits(value: string | null | undefined): string {
  return (value ?? "").replace(/\D/g, "");
}

/** ¿Parece que se está buscando un número? (6 dígitos o más, sin letras) */
export function looksLikePhone(q: string): boolean {
  return phoneDigits(q).length >= 6 && /^[\d\s+().\-/]+$/.test(q.trim());
}

/** El número buscado aparece en alguno de los teléfonos, ignorando espacios, guiones y prefijo de país. */
export function matchesPhone(q: string, ...phones: (string | null | undefined)[]): boolean {
  const needle = phoneDigits(q);
  if (needle.length < 6) return false;
  return phones.some((p) => {
    const digits = phoneDigits(p);
    return digits.length >= 6 && (digits.includes(needle) || needle.endsWith(digits));
  });
}

/** Búsqueda de texto que, si lo buscado es un número, también encuentra por teléfono. */
export function matchesRecord(
  q: string,
  text: (string | null | undefined)[],
  phones: (string | null | undefined)[] = [],
): boolean {
  if (looksLikePhone(q) && matchesPhone(q, ...phones)) return true;
  return matches(q, ...text, ...phones);
}

// ------------------------------------------------------------ validación

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isEmail(value: string): boolean {
  return EMAIL.test(value);
}

export function isDate(value: string): boolean {
  if (!DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

/** "12.500,50" o "12500.5" → céntimos. null si no es un número válido. */
export function parseMoney(value: string): number | null {
  const raw = value.replace(/\s|€/g, "");
  if (!raw) return 0;
  const normalized = raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

export interface LeadInput {
  firstName: string;
  lastName: string;
  company: string;
  title: string;
  email: string;
  phone: string;
  mobile: string;
  website: string;
  leadSource: string;
  status: LeadStatus;
  industry: string;
  rating: Rating | null;
  city: string;
  country: string;
  description: string;
  /** Solo al editar: a quién se asigna. */
  ownerId?: string | null;
}

export function validateLead(input: LeadInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.lastName) errors.lastName = "Escribe el apellido.";
  if (!input.company) errors.company = "Escribe la empresa.";
  if (input.email && !isEmail(input.email)) errors.email = "Ese correo no parece válido.";
  if (input.status === "converted") errors.status = "Un lead solo pasa a convertido al convertirlo.";
  return errors;
}

export interface DealInput {
  name: string;
  amountCents: number | null;
  closingDate: string;
  stageId: string;
  accountId: string | null;
  contactId: string | null;
  nextStep: string;
  description: string;
}

export function validateDeal(input: DealInput, stages: Stage[]): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.name) errors.name = "Pon un nombre a la oportunidad.";
  if (input.amountCents === null) errors.amount = "Escribe un importe válido, por ejemplo 12500.";
  if (!isDate(input.closingDate)) errors.closingDate = "Elige una fecha de cierre.";
  if (!stages.some((s) => s.id === input.stageId)) errors.stageId = "Elige una etapa.";
  return errors;
}

export interface ActivityInput {
  type: ActivityType;
  subject: string;
  relatedType: RelatedType;
  relatedId: string;
  priority: Priority | null;
  dueAt: string | null;
  startAt: string | null;
  endAt: string | null;
  location: string;
  callDirection: CallDirection | null;
  callDurationMin: number | null;
  callResult: string;
  description: string;
  done: boolean;
}

export function validateActivity(input: ActivityInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.subject) errors.subject = "Escribe un asunto.";
  if (input.type === "meeting") {
    if (!input.startAt) errors.startAt = "Indica cuándo empieza.";
    if (!input.endAt) errors.endAt = "Indica cuándo termina.";
    if (input.startAt && input.endAt && input.endAt <= input.startAt)
      errors.endAt = "El final tiene que ser después del inicio.";
  }
  if (input.type === "call" && input.callDurationMin !== null && input.callDurationMin < 0)
    errors.callDurationMin = "La duración no puede ser negativa.";
  return errors;
}

// ------------------------------------------------------------ embudo

export function stageById(stages: Stage[], id: string): Stage | undefined {
  return stages.find((s) => s.id === id);
}

export function weighted(deal: Pick<Deal, "amountCents">, stage: Stage | undefined): number {
  return Math.round((deal.amountCents * (stage?.probability ?? 0)) / 100);
}

export interface ColumnTotals {
  count: number;
  amountCents: number;
  weightedCents: number;
}

export function columnTotals(deals: Pick<Deal, "stageId" | "amountCents">[], stage: Stage): ColumnTotals {
  const inStage = deals.filter((d) => d.stageId === stage.id);
  return {
    count: inStage.length,
    amountCents: inStage.reduce((sum, d) => sum + d.amountCents, 0),
    weightedCents: inStage.reduce((sum, d) => sum + weighted(d, stage), 0),
  };
}

export function stageTone(category: Stage["category"]): "accent" | "success" | "danger" {
  return category === "won" ? "success" : category === "lost" ? "danger" : "accent";
}

// ------------------------------------------------------------ actividades

export function isOpen(a: Activity): boolean {
  return a.completedAt === null;
}

/** Cuándo "toca" una actividad: vencimiento de la tarea o inicio de la reunión/llamada. */
export function activityWhen(a: Activity): string | null {
  return a.type === "task" ? a.dueAt : (a.startAt ?? a.dueAt);
}

export function isOverdue(a: Activity, now = new Date()): boolean {
  const when = activityWhen(a);
  return isOpen(a) && when !== null && new Date(when) < now;
}

export function byWhen(a: Activity, b: Activity): number {
  return (activityWhen(a) ?? "9999").localeCompare(activityWhen(b) ?? "9999");
}

/** Fecha local "AAAA-MM-DDTHH:mm" de un <input type=datetime-local> → ISO UTC (Europe/Madrid). */
export function localToIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  // Desfase de Madrid en esa fecha concreta (horario de verano incluido).
  const asUtc = new Date(`${value}:00Z`);
  const madrid = new Date(asUtc.toLocaleString("en-US", { timeZone: TZ }));
  const utc = new Date(asUtc.toLocaleString("en-US", { timeZone: "UTC" }));
  const offsetMs = madrid.getTime() - utc.getTime();
  return new Date(asUtc.getTime() - offsetMs).toISOString();
}

// ------------------------------------------------------------ fechas relativas

/** "AAAA-MM-DD" dentro de n días. Solo en servidor, tras leer datos (hora de la petición). */
export function isoDateInDays(n: number): string {
  return new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
}

export function daysUntil(date: string): number {
  return (new Date(`${date}T00:00:00Z`).getTime() - Date.now()) / 86_400_000;
}

// ------------------------------------------------------------ filtros de listas (las dos capas)

const WEEK_MS = 7 * 86_400_000;

/** ¿Entra el registro en la vista elegida (Todos / Míos / Creados esta semana)? */
export function inListView(
  row: { ownerId: string | null; createdAt: string },
  view: "all" | "mine" | "week" | undefined,
  userId: string,
): boolean {
  if (view === "mine" && row.ownerId !== userId) return false;
  if (view === "week" && Date.now() - new Date(row.createdAt).getTime() > WEEK_MS) return false;
  return true;
}

/** Misma empresa aunque cambien mayúsculas, acentos, puntos o comas ("Acme, S.L." = "acme sl"). */
export function sameCompanyName(a: string, b: string): boolean {
  const clean = (v: string) => normalize(v).replace(/[.,]/g, "").replace(/\s+/g, " ");
  return clean(a) === clean(b);
}

// ------------------------------------------------------------ edición, reasignación y borrado

export interface ContactInput {
  firstName: string;
  lastName: string;
  title: string;
  email: string;
  phone: string;
  mobile: string;
  accountId: string | null;
  city: string;
  country: string;
  description: string;
  ownerId: string | null;
}

export function validateContact(input: ContactInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.lastName) errors.lastName = "Escribe el apellido.";
  if (input.email && !isEmail(input.email)) errors.email = "Ese correo no parece válido.";
  return errors;
}

export interface AccountInput {
  name: string;
  website: string;
  phone: string;
  industry: string;
  employees: number | null;
  city: string;
  country: string;
  description: string;
  ownerId: string | null;
}

export function validateAccount(input: AccountInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.name) errors.name = "Escribe el nombre de la empresa.";
  if (input.employees !== null && (!Number.isInteger(input.employees) || input.employees < 0))
    errors.employees = "Escribe un número entero, por ejemplo 25.";
  return errors;
}

/** Edición de oportunidad: la etapa no se cambia aquí (se usa la barra de etapas, que guarda historial). */
export interface DealEditInput {
  name: string;
  amountCents: number | null;
  closingDate: string;
  accountId: string | null;
  contactId: string | null;
  nextStep: string;
  description: string;
  ownerId: string | null;
}

export function validateDealEdit(input: DealEditInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.name) errors.name = "Pon un nombre a la oportunidad.";
  if (input.amountCents === null) errors.amount = "Escribe un importe válido, por ejemplo 12500.";
  if (!isDate(input.closingDate)) errors.closingDate = "Elige una fecha de cierre.";
  return errors;
}

/** El propietario elegido tiene que ser alguien del equipo (o nadie). */
export function validateOwner(ownerId: string | null, members: { id: string }[]): FieldErrors {
  return ownerId && !members.some((m) => m.id === ownerId) ? { ownerId: "Elige a alguien del equipo." } : {};
}

/** Borra quien creó o tiene asignado el registro, o un administrador. */
export function canDelete(record: { ownerId: string | null }, session: { user: { id: string }; role: string }): boolean {
  return session.role === "admin" || record.ownerId === session.user.id;
}

export type DeleteResult = { ok: true } | { ok: false; error: string };
