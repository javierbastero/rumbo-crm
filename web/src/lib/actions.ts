"use server";

import { refresh, revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import * as data from "./data";
import { invitationEmail, sendEmail, testEmail } from "./email";
import {
  leadSources,
  localToIso,
  lostReasons,
  parseMoney,
  type ActivityInput,
  type DealInput,
  type LeadInput,
} from "./rules";
import type {
  ActivityType,
  CallDirection,
  FieldErrors,
  LeadStatus,
  Priority,
  Rating,
  RelatedType,
} from "./types";

export type FormState = {
  errors: FieldErrors;
  values: Record<string, string>;
  ok?: boolean;
  /** Mensaje tras un resultado correcto; "warning" si se hizo solo en parte. */
  message?: string;
  tone?: "success" | "warning";
} | null;

const LEAD_STATUSES: LeadStatus[] = ["new", "contacted", "qualified", "unqualified"];
const RATINGS: Rating[] = ["hot", "warm", "cold"];
const ACTIVITY_TYPES: ActivityType[] = ["task", "call", "meeting"];
const PRIORITIES: Priority[] = ["low", "normal", "high"];
const DIRECTIONS: CallDirection[] = ["outbound", "inbound"];
const RELATED: RelatedType[] = ["lead", "contact", "account", "deal"];

function text(form: FormData, name: string, max = 500): string {
  const v = form.get(name);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function oneOf<T extends string>(value: string, allowed: readonly T[]): T | null {
  return (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

function values(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  form.forEach((v, k) => {
    // Las contraseñas nunca vuelven al navegador.
    if (typeof v === "string" && !k.startsWith("$") && k !== "password") out[k] = v;
  });
  return out;
}

function fail(form: FormData, errors: FieldErrors): FormState {
  return { errors, values: values(form) };
}

/** Todo el CRM lee de la misma base: tras escribir, se invalida entero. */
function changed() {
  revalidatePath("/", "layout");
}

// ------------------------------------------------------------ leads

function leadInput(form: FormData): LeadInput {
  const source = text(form, "leadSource");
  return {
    // Solo el formulario de edición lleva el campo de propietario.
    ...(form.has("ownerId") ? { ownerId: text(form, "ownerId", 64) || null } : {}),
    firstName: text(form, "firstName", 80),
    lastName: text(form, "lastName", 80),
    company: text(form, "company", 120),
    title: text(form, "title", 80),
    email: text(form, "email", 200),
    phone: text(form, "phone", 40),
    mobile: text(form, "mobile", 40),
    website: text(form, "website", 200),
    leadSource: leadSources.includes(source) ? source : "",
    status: oneOf(text(form, "status"), LEAD_STATUSES) ?? "new",
    industry: text(form, "industry", 80),
    rating: oneOf(text(form, "rating"), RATINGS),
    city: text(form, "city", 80),
    country: text(form, "country", 80) || "España",
    description: text(form, "description", 4000),
  };
}

export async function createLeadAction(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await data.getCurrentUser();
  const result = await data.createLead(leadInput(form), user.id);
  if (!result.ok) return fail(form, result.errors);
  changed();
  redirect(`/leads/${result.value.id}?ok=creado`);
}

export async function updateLeadAction(_prev: FormState, form: FormData): Promise<FormState> {
  const id = text(form, "id", 64);
  const result = await data.updateLead(id, leadInput(form));
  if (!result.ok) return fail(form, result.errors);
  changed();
  redirect(`/leads/${id}?ok=guardado`);
}

// ------------------------------------------------------------ conversión

function dealInput(form: FormData, prefix = ""): DealInput {
  return {
    name: text(form, `${prefix}name`, 160),
    amountCents: parseMoney(text(form, `${prefix}amount`, 30)),
    closingDate: text(form, `${prefix}closingDate`, 10),
    stageId: text(form, `${prefix}stageId`, 64),
    accountId: text(form, "accountId", 64) || null,
    contactId: text(form, "contactId", 64) || null,
    nextStep: text(form, `${prefix}nextStep`, 200),
    description: text(form, `${prefix}description`, 4000),
  };
}

export async function convertLeadAction(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await data.getCurrentUser();
  const leadId = text(form, "leadId", 64);
  const createDeal = form.get("createDeal") === "on";
  const result = await data.convertLead(
    leadId,
    { createDeal, deal: createDeal ? dealInput(form) : null },
    user.id,
  );
  if (!result.ok) {
    if (result.error === "invalid") return fail(form, result.errors ?? {});
    if (result.error === "already_converted")
      return fail(form, { form: "Este lead ya estaba convertido. Recarga la página para ver dónde está." });
    return fail(form, { form: "Ese lead ya no existe." });
  }
  changed();
  redirect(result.dealId ? `/oportunidades/${result.dealId}?ok=convertido` : `/contactos/${result.contactId}?ok=convertido`);
}

// ------------------------------------------------------------ oportunidades

export async function createDealAction(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await data.getCurrentUser();
  const result = await data.createDeal(dealInput(form), user.id);
  if (!result.ok) return fail(form, result.errors);
  changed();
  redirect(`/oportunidades/${result.value.id}?ok=creada`);
}

/** Para el kanban (arrastrar o "Mover a…") y la barra de etapas de la ficha. */
export async function moveDealAction(form: FormData): Promise<void> {
  const user = await data.getCurrentUser();
  const reason = text(form, "lostReason", 120);
  await data.moveDeal(
    text(form, "dealId", 64),
    text(form, "stageId", 64),
    user.id,
    lostReasons.includes(reason) ? reason : reason ? "Otro" : "",
  );
  changed();
  refresh();
}

// ------------------------------------------------------------ actividades y notas

function activityInput(form: FormData): ActivityInput {
  const type = oneOf(text(form, "type"), ACTIVITY_TYPES) ?? "task";
  const duration = text(form, "callDurationMin", 6);
  return {
    type,
    subject: text(form, "subject", 200),
    relatedType: oneOf(text(form, "relatedType"), RELATED) ?? "lead",
    relatedId: text(form, "relatedId", 64),
    priority: type === "task" ? (oneOf(text(form, "priority"), PRIORITIES) ?? "normal") : null,
    dueAt: type === "task" ? localToIso(text(form, "dueAt", 16)) : null,
    startAt: type === "task" ? null : localToIso(text(form, "startAt", 16)),
    endAt: type === "meeting" ? localToIso(text(form, "endAt", 16)) : null,
    location: type === "meeting" ? text(form, "location", 200) : "",
    callDirection: type === "call" ? (oneOf(text(form, "callDirection"), DIRECTIONS) ?? "outbound") : null,
    callDurationMin: type === "call" && duration ? Number.parseInt(duration, 10) || 0 : null,
    callResult: type === "call" ? text(form, "callResult", 200) : "",
    description: text(form, "description", 4000),
    done: form.get("done") === "on",
  };
}

export async function createActivityAction(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await data.getCurrentUser();
  const result = await data.createActivity(activityInput(form), user.id);
  if (!result.ok) return fail(form, result.errors);
  changed();
  refresh();
  return { errors: {}, values: {}, ok: true };
}

export async function setActivityDoneAction(form: FormData): Promise<void> {
  await data.setActivityDone(text(form, "id", 64), form.get("done") === "1");
  changed();
  refresh();
}

export async function addNoteAction(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await data.getCurrentUser();
  const type = oneOf(text(form, "relatedType"), RELATED);
  if (!type) return fail(form, { form: "Registro no válido." });
  const result = await data.addNote({ type, id: text(form, "relatedId", 64) }, text(form, "body", 4000), user.id);
  if (!result.ok) return fail(form, result.errors);
  changed();
  refresh();
  return { errors: {}, values: {}, ok: true };
}

// ------------------------------------------------------------ acceso y equipo

/** Solo redirige a rutas de esta web. */
function safePath(value: FormDataEntryValue | null): string {
  const path = typeof value === "string" ? value : "";
  return path.startsWith("/") && !path.startsWith("//") ? path : "/";
}

/** Dirección pública de la web, para los enlaces de los correos. */
async function origin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3100";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function signUpAction(_prev: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name", 120);
  const email = text(form, "email", 200).toLowerCase();
  const password = typeof form.get("password") === "string" ? String(form.get("password")) : "";
  const errors: FieldErrors = {};
  if (!name) errors.name = "Escribe tu nombre.";
  if (!EMAIL_RE.test(email)) errors.email = "Ese correo no parece válido.";
  if (password.length < 8) errors.password = "Mínimo 8 caracteres.";
  if (Object.keys(errors).length) return fail(form, errors);
  const result = await data.signUp(name, email, password, await origin());
  if (!result.ok) return fail(form, { form: result.error });
  if (result.needsEmailConfirmation) redirect(`/acceso?enviado=1`);
  redirect("/empresa");
}

export async function signInAction(_prev: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email", 200).toLowerCase();
  const password = typeof form.get("password") === "string" ? String(form.get("password")) : "";
  if (!EMAIL_RE.test(email) || !password) return fail(form, { form: "Escribe tu correo y tu contraseña." });
  const result = await data.signIn(email, password);
  if (!result.ok) return fail(form, { form: result.error });
  changed();
  redirect(safePath(form.get("volver")));
}

export async function signOutAction(): Promise<void> {
  await data.signOut();
  changed();
  redirect("/acceso");
}

export async function resetRequestAction(_prev: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email", 200).toLowerCase();
  if (!EMAIL_RE.test(email)) return fail(form, { email: "Ese correo no parece válido." });
  const result = await data.requestPasswordReset(email, await origin());
  if (!result.ok) return fail(form, { form: result.error });
  return { errors: {}, values: {}, ok: true };
}

export async function newPasswordAction(_prev: FormState, form: FormData): Promise<FormState> {
  const password = typeof form.get("password") === "string" ? String(form.get("password")) : "";
  if (password.length < 8) return fail(form, { password: "Mínimo 8 caracteres." });
  const result = await data.updatePassword(password);
  if (!result.ok) return fail(form, { form: result.error });
  redirect("/?ok=clave");
}

export async function createOrgAction(_prev: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name", 120);
  if (!name) return fail(form, { name: "Escribe el nombre de la empresa." });
  const result = await data.createOrg(name);
  if (!result.ok) return fail(form, { form: result.error });
  changed();
  redirect("/?ok=empresa");
}

export async function inviteAction(_prev: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email", 200).toLowerCase();
  const role = text(form, "role") === "admin" ? "admin" : "member";
  if (!EMAIL_RE.test(email)) return fail(form, { email: "Ese correo no parece válido." });
  const members = await data.listMembers();
  if (members.some((m) => m.email.toLowerCase() === email))
    return fail(form, { email: "Esa persona ya está en el equipo." });
  const result = await data.inviteMember(email, role);
  if (!result.ok) return fail(form, { form: result.error });
  const sent = await sendInvitation(email);
  changed();
  refresh();
  return { errors: {}, values: {}, ok: true, ...sent };
}

/** Envía (o reenvía) el correo de una invitación pendiente. Devuelve el mensaje para la pantalla. */
async function sendInvitation(email: string): Promise<{ message: string; tone: "success" | "warning" }> {
  const [session, invitations] = await Promise.all([data.getSession(), data.listInvitations()]);
  const invitation = invitations.find((i) => i.email.toLowerCase() === email.toLowerCase());
  if (!invitation) return { message: "Esa invitación ya no está pendiente.", tone: "warning" };
  const result = await sendEmail(
    invitationEmail({
      to: invitation.email,
      inviterName: session.user.name,
      inviterEmail: session.user.email,
      orgName: session.orgName,
      signUpUrl: `${await origin()}/registro`,
      invitationId: invitation.id,
    }),
  );
  return result.sent
    ? { message: `Invitación enviada por correo a ${invitation.email}.`, tone: "success" }
    : { message: `Invitación guardada, pero el correo no salió: ${result.reason}`, tone: "warning" };
}

export async function resendInvitationAction(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await data.getSession();
  if (session.role !== "admin") return fail(form, { form: "Solo un administrador puede reenviar invitaciones." });
  const sent = await sendInvitation(text(form, "email", 200));
  return { errors: {}, values: {}, ok: true, ...sent };
}

export async function cancelInvitationAction(form: FormData): Promise<void> {
  await data.cancelInvitation(text(form, "id", 64));
  changed();
  refresh();
}

export async function removeMemberAction(form: FormData): Promise<void> {
  await data.removeMember(text(form, "userId", 64));
  changed();
  refresh();
}

export async function loadDemoAction(): Promise<void> {
  await data.loadDemoData();
  changed();
  redirect("/");
}

// ------------------------------------------------------------ editar, reasignar y borrar

function ownerField(form: FormData): string | null {
  return text(form, "ownerId", 64) || null;
}

export async function updateContactAction(_prev: FormState, form: FormData): Promise<FormState> {
  const id = text(form, "id", 64);
  const result = await data.updateContact(id, {
    firstName: text(form, "firstName", 80),
    lastName: text(form, "lastName", 80),
    title: text(form, "title", 80),
    email: text(form, "email", 200),
    phone: text(form, "phone", 40),
    mobile: text(form, "mobile", 40),
    accountId: text(form, "accountId", 64) || null,
    city: text(form, "city", 80),
    country: text(form, "country", 80),
    description: text(form, "description", 4000),
    ownerId: ownerField(form),
  });
  if (!result.ok) return fail(form, result.errors);
  changed();
  redirect(`/contactos/${id}?ok=guardado`);
}

export async function updateAccountAction(_prev: FormState, form: FormData): Promise<FormState> {
  const id = text(form, "id", 64);
  const employees = text(form, "employees", 9);
  const result = await data.updateAccount(id, {
    name: text(form, "name", 160),
    website: text(form, "website", 200),
    phone: text(form, "phone", 40),
    industry: text(form, "industry", 80),
    employees: employees ? Number(employees) : null,
    city: text(form, "city", 80),
    country: text(form, "country", 80),
    description: text(form, "description", 4000),
    ownerId: ownerField(form),
  });
  if (!result.ok) return fail(form, result.errors);
  changed();
  redirect(`/cuentas/${id}?ok=guardado`);
}

export async function updateDealAction(_prev: FormState, form: FormData): Promise<FormState> {
  const id = text(form, "id", 64);
  const result = await data.updateDeal(id, {
    name: text(form, "name", 160),
    amountCents: parseMoney(text(form, "amount", 30)),
    closingDate: text(form, "closingDate", 10),
    accountId: text(form, "accountId", 64) || null,
    contactId: text(form, "contactId", 64) || null,
    nextStep: text(form, "nextStep", 200),
    description: text(form, "description", 4000),
    ownerId: ownerField(form),
  });
  if (!result.ok) return fail(form, result.errors);
  changed();
  redirect(`/oportunidades/${id}?ok=guardado`);
}

const LIST_PATH: Record<RelatedType, string> = {
  lead: "/leads",
  contact: "/contactos",
  account: "/cuentas",
  deal: "/oportunidades",
};

export async function deleteRecordAction(_prev: FormState, form: FormData): Promise<FormState> {
  const type = oneOf(text(form, "type"), RELATED);
  if (!type) return fail(form, { form: "Registro no válido." });
  const result = await data.deleteRecord({ type, id: text(form, "id", 64) });
  if (!result.ok) return fail(form, { form: result.error });
  changed();
  redirect(`${LIST_PATH[type]}?ok=borrado`);
}

/** Correo de prueba al propio administrador, para comprobar la configuración de Resend. */
export async function sendTestEmailAction(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await data.getSession();
  if (session.role !== "admin") return fail(form, { form: "Solo un administrador puede hacer esta prueba." });
  const result = await sendEmail(testEmail(session.user.email, session.orgName));
  return result.sent
    ? { errors: {}, values: {}, ok: true, message: `Correo de prueba enviado a ${session.user.email}. Revisa tu bandeja (y el spam).`, tone: "success" }
    : { errors: {}, values: {}, ok: true, message: `No se pudo enviar: ${result.reason}`, tone: "warning" };
}
