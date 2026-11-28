// CAPA DE DATOS SUPABASE. Se usa cuando las claves están en .env.local.
// Todas las llamadas van con un cliente que actúa como la persona que ha
// entrado: la seguridad por filas (RLS) de la base de datos decide qué ve y
// qué cambia cada una. Esquema y reglas: supabase/migrations/0001_init.sql.
//
// Mismas funciones y tipos que backend/local.ts (data.ts lo comprueba).
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import {
  byWhen,
  inListView,
  isOpen,
  matches,
  matchesRecord,
  normalize,
  sameCompanyName,
  validateActivity,
  canDelete,
  validateAccount,
  validateContact,
  validateDeal,
  validateDealEdit,
  validateLead,
  validateOwner,
  type AccountInput,
  type ContactInput,
  type DealEditInput,
  type DeleteResult,
  type ActivityInput,
  type DealInput,
  type LeadInput,
} from "../rules";
import { seedDb } from "../seed";
import { createClient } from "../supabase/server";
import type {
  Account,
  Activity,
  ActivityRow,
  AuthResult,
  Contact,
  ConvertOptions,
  ConvertResult,
  Deal,
  DealRow,
  Id,
  Invitation,
  Lead,
  ListFilters,
  Member,
  MemberRole,
  Note,
  RelatedRef,
  RelatedType,
  Result,
  Session,
  Stage,
  StageChange,
  User,
} from "../types";

// Sin tipos generados de la base de datos todavía: filas sueltas, mapeadas a mano.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
type Sb = Awaited<ReturnType<typeof createClient>>;

/** Lectura de una petición concreta: nunca entra en la parte estática de la página. */
async function client(): Promise<Sb> {
  await connection();
  return createClient();
}

function fail(context: string, error: { message: string } | null): never {
  throw new Error(`${context}: ${error?.message ?? "error desconocido"}`);
}

// ------------------------------------------------------------ mapeo snake_case ↔ camelCase

function camel(row: Row): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(row)) out[k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())] = v;
  return out;
}

function snake(obj: Row): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(obj)) out[k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)] = v;
  return out;
}

/** Los textos opcionales llegan como null; en la app son "". */
function texts<T>(row: Row, keys: string[]): T {
  for (const k of keys) if (row[k] === null || row[k] === undefined) row[k] = "";
  return row as T;
}

const ADDRESS = ["street", "city", "state", "postalCode", "country"];

const toLead = (r: Row): Lead =>
  texts<Lead>(camel(r), [
    "firstName", "title", "email", "phone", "mobile", "website", "leadSource", "industry", "description", ...ADDRESS,
  ]);
const toAccount = (r: Row): Account =>
  texts<Account>(camel(r), ["website", "phone", "industry", "description", ...ADDRESS]);
const toContact = (r: Row): Contact =>
  texts<Contact>(camel(r), ["firstName", "title", "email", "phone", "mobile", "leadSource", "description", ...ADDRESS]);
const toDeal = (r: Row): Deal => {
  const d = texts<Deal>(camel(r), ["leadSource", "nextStep", "description", "lostReason"]);
  d.amountCents = Number(d.amountCents);
  return d;
};
const toStage = (r: Row): Stage => camel(r) as Stage;
const toActivity = (r: Row): Activity => texts<Activity>(camel(r), ["location", "callResult", "description"]);

function strip<T extends Row>(row: T, keys: string[]): T {
  for (const k of keys) delete row[k];
  return row;
}

// ------------------------------------------------------------ sesión

/** Persona que ha entrado + su empresa. Una vez por petición. Redirige si falta algo. */
const ctx = cache(async (): Promise<{ sb: Sb; session: Session }> => {
  const sb = await client();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) redirect("/acceso");
  let { data: m } = await sb
    .from("memberships")
    .select("org_id, role, orgs(name), profiles(id, full_name, email)")
    .eq("user_id", auth.user.id)
    .limit(1)
    .maybeSingle();
  if (!m) {
    // Quizá le invitaron: se acepta al entrar por primera vez.
    await sb.rpc("accept_invitations");
    ({ data: m } = await sb
      .from("memberships")
      .select("org_id, role, orgs(name), profiles(id, full_name, email)")
      .eq("user_id", auth.user.id)
      .limit(1)
      .maybeSingle());
  }
  if (!m) redirect("/empresa");
  const p = (m.profiles ?? {}) as Row;
  return {
    sb,
    session: {
      user: { id: auth.user.id, name: p.full_name ?? auth.user.email ?? "", email: p.email ?? auth.user.email ?? "" },
      orgId: m.org_id,
      orgName: ((m.orgs ?? {}) as Row).name ?? "",
      role: m.role as MemberRole,
    },
  };
});

export async function getSession(): Promise<Session> {
  return (await ctx()).session;
}

export async function getCurrentUser(): Promise<User> {
  return (await ctx()).session.user;
}

export async function getAuthState(): Promise<{ signedIn: boolean; hasOrg: boolean; email: string }> {
  const sb = await client();
  const { data } = await sb.auth.getUser();
  if (!data.user) return { signedIn: false, hasOrg: false, email: "" };
  const { count } = await sb.from("memberships").select("org_id", { count: "exact", head: true }).eq("user_id", data.user.id);
  if (count) return { signedIn: true, hasOrg: true, email: data.user.email ?? "" };
  const { data: accepted } = await sb.rpc("accept_invitations");
  return { signedIn: true, hasOrg: Number(accepted) > 0, email: data.user.email ?? "" };
}

function authError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Correo o contraseña incorrectos.";
  if (m.includes("email not confirmed")) return "Aún no has confirmado tu correo. Revisa tu bandeja de entrada.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Ya hay una cuenta con ese correo. Entra o recupera la contraseña.";
  if (m.includes("password")) return "La contraseña no cumple los requisitos (mínimo 8 caracteres).";
  if (m.includes("rate limit") || m.includes("too many")) return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
  return "No se pudo completar. Vuelve a intentarlo.";
}

export async function signUp(name: string, email: string, password: string, origin: string): Promise<AuthResult> {
  const sb = await client();
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { data: { full_name: name }, emailRedirectTo: `${origin}/auth/confirm` },
  });
  if (error) return { ok: false, error: authError(error.message) };
  return { ok: true, needsEmailConfirmation: !data.session };
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const sb = await client();
  const { error } = await sb.auth.signInWithPassword({ email, password });
  return error ? { ok: false, error: authError(error.message) } : { ok: true };
}

export async function signOut(): Promise<void> {
  const sb = await client();
  await sb.auth.signOut({ scope: "global" });
}

export async function requestPasswordReset(email: string, origin: string): Promise<AuthResult> {
  const sb = await client();
  const { error } = await sb.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/recuperar/nueva`,
  });
  // Misma respuesta exista o no la cuenta: no se revela quién está registrado.
  if (error && /rate limit|too many/i.test(error.message)) return { ok: false, error: authError(error.message) };
  return { ok: true };
}

export async function updatePassword(password: string): Promise<AuthResult> {
  const sb = await client();
  const { error } = await sb.auth.updateUser({ password });
  return error ? { ok: false, error: authError(error.message) } : { ok: true };
}

export async function createOrg(name: string): Promise<AuthResult> {
  const sb = await client();
  const { error } = await sb.rpc("create_org", { p_name: name });
  if (!error) return { ok: true };
  if (error.message.includes("ALREADY_MEMBER")) return { ok: false, error: "Ya perteneces a una empresa." };
  if (error.message.includes("NAME_REQUIRED")) return { ok: false, error: "Escribe el nombre de la empresa." };
  return { ok: false, error: "No se pudo crear la empresa. Vuelve a intentarlo." };
}

// ------------------------------------------------------------ equipo

export async function listUsers(): Promise<User[]> {
  return (await listMembers()).map(({ id, name, email }) => ({ id, name, email }));
}

export async function listMembers(): Promise<Member[]> {
  const { sb, session } = await ctx();
  const { data, error } = await sb
    .from("memberships")
    .select("role, profiles(id, full_name, email)")
    .eq("org_id", session.orgId);
  if (error) fail("listMembers", error);
  return (data ?? []).map((m: Row) => ({
    id: m.profiles.id,
    name: m.profiles.full_name,
    email: m.profiles.email,
    role: m.role,
  }));
}

export async function listInvitations(): Promise<Invitation[]> {
  const { sb, session } = await ctx();
  const { data, error } = await sb
    .from("invitations")
    .select("id, email, role, created_at")
    .eq("org_id", session.orgId)
    .is("accepted_at", null)
    .order("created_at", { ascending: false });
  if (error) fail("listInvitations", error);
  return (data ?? []).map((r) => camel(r) as Invitation);
}

export async function inviteMember(email: string, role: MemberRole): Promise<AuthResult> {
  const { sb, session } = await ctx();
  if (session.role !== "admin") return { ok: false, error: "Solo un administrador puede invitar." };
  const { error } = await sb
    .from("invitations")
    .insert({ org_id: session.orgId, email: email.toLowerCase(), role, invited_by: session.user.id });
  if (!error) return { ok: true };
  if (error.code === "23505") return { ok: false, error: "Ese correo ya tiene una invitación pendiente." };
  return { ok: false, error: "No se pudo guardar la invitación." };
}

export async function cancelInvitation(id: Id): Promise<void> {
  const { sb } = await ctx();
  await sb.from("invitations").delete().eq("id", id);
}

export async function removeMember(userId: Id): Promise<AuthResult> {
  const { sb, session } = await ctx();
  if (session.role !== "admin") return { ok: false, error: "Solo un administrador puede quitar personas." };
  if (userId === session.user.id) return { ok: false, error: "No puedes quitarte a ti misma." };
  const { error } = await sb.from("memberships").delete().eq("org_id", session.orgId).eq("user_id", userId);
  return error ? { ok: false, error: "No se pudo quitar a esa persona." } : { ok: true };
}

// ------------------------------------------------------------ leads

export async function listLeads(f: ListFilters = {}): Promise<Lead[]> {
  const { sb, session } = await ctx();
  let q = sb.from("leads").select("*").order("updated_at", { ascending: false }).limit(2000);
  q = f.status ? q.eq("status", f.status) : q.neq("status", "converted");
  if (f.source) q = q.eq("lead_source", f.source);
  const { data, error } = await q;
  if (error) fail("listLeads", error);
  return (data ?? [])
    .map(toLead)
    .filter((l) => inListView(l, f.view, session.user.id))
    .filter((l) => matchesRecord(f.q ?? "", [l.firstName, l.lastName, l.company, l.email, l.city], [l.phone, l.mobile]));
}

export async function getLead(id: Id): Promise<Lead | null> {
  const { sb } = await ctx();
  const { data, error } = await sb.from("leads").select("*").eq("id", id).maybeSingle();
  if (error) return null; // id con formato no válido → no existe
  return data ? toLead(data) : null;
}

export async function createLead(input: LeadInput, ownerId: Id): Promise<Result<Lead>> {
  const errors = validateLead(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  const { sb, session } = await ctx();
  const { data, error } = await sb
    .from("leads")
    .insert({ ...snake(input), org_id: session.orgId, owner_id: ownerId })
    .select("*")
    .single();
  if (error) fail("createLead", error);
  return { ok: true, value: toLead(data) };
}

export async function updateLead(id: Id, input: LeadInput): Promise<Result<Lead>> {
  const errors = validateLead(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  const current = await getLead(id);
  if (!current) return { ok: false, errors: { form: "Ese lead ya no existe." } };
  if (current.convertedAt) return { ok: false, errors: { form: "Un lead convertido no se puede editar." } };
  if (input.ownerId !== undefined) {
    const bad = validateOwner(input.ownerId, await listMembers());
    if (Object.keys(bad).length) return { ok: false, errors: bad };
  }
  const { sb } = await ctx();
  const { data, error } = await sb.from("leads").update(snake(input)).eq("id", id).select("*").single();
  if (error) fail("updateLead", error);
  return { ok: true, value: toLead(data) };
}

// ------------------------------------------------------------ conversión

export async function getConversionMatches(leadId: Id): Promise<{ account: Account | null; contact: Contact | null }> {
  const lead = await getLead(leadId);
  if (!lead) return { account: null, contact: null };
  const { sb } = await ctx();
  const [{ data: accounts }, { data: contacts }] = await Promise.all([
    sb.from("accounts").select("*").limit(5000),
    lead.email ? sb.from("contacts").select("*").ilike("email", lead.email).limit(1) : Promise.resolve({ data: [] }),
  ]);
  const account = (accounts ?? []).map(toAccount).find((a) => sameCompanyName(a.name, lead.company)) ?? null;
  const contact = (contacts ?? []).map(toContact).find((c) => normalize(c.email) === normalize(lead.email)) ?? null;
  return { account, contact };
}

/** Atómica: la hace la función convert_lead() de la base de datos en una transacción. */
export async function convertLead(leadId: Id, opts: ConvertOptions, _userId: Id): Promise<ConvertResult> {
  const lead = await getLead(leadId);
  if (!lead) return { ok: false, error: "not_found" };
  if (lead.convertedAt) return { ok: false, error: "already_converted" };
  if (opts.createDeal) {
    const errors = opts.deal ? validateDeal(opts.deal, await listStages()) : { name: "Faltan los datos." };
    if (Object.keys(errors).length) return { ok: false, error: "invalid", errors };
  }
  const found = await getConversionMatches(leadId);
  const { sb } = await ctx();
  const d = opts.createDeal ? opts.deal : null;
  const { data, error } = await sb.rpc("convert_lead", {
    p_lead_id: leadId,
    p_create_deal: Boolean(d),
    p_deal_name: d?.name ?? null,
    p_deal_amount_cents: d?.amountCents ?? null,
    p_deal_closing_date: d?.closingDate ?? null,
    p_deal_stage_id: d?.stageId ?? null,
  });
  if (error) {
    if (error.message.includes("ALREADY_CONVERTED")) return { ok: false, error: "already_converted" };
    if (error.message.includes("LEAD_NOT_FOUND")) return { ok: false, error: "not_found" };
    fail("convertLead", error);
  }
  const r = data as Row;
  if (d && r.deal_id && (d.nextStep || d.description)) {
    await sb.from("deals").update({ next_step: d.nextStep, description: d.description }).eq("id", r.deal_id);
  }
  return {
    ok: true,
    accountId: r.account_id,
    contactId: r.contact_id,
    dealId: r.deal_id ?? null,
    reusedAccount: Boolean(found.account),
    reusedContact: Boolean(found.contact),
  };
}

// ------------------------------------------------------------ contactos y cuentas

export async function listContacts(f: ListFilters = {}): Promise<(Contact & { accountName: string })[]> {
  const { sb, session } = await ctx();
  const { data, error } = await sb
    .from("contacts")
    .select("*, accounts(name)")
    .order("updated_at", { ascending: false })
    .limit(5000);
  if (error) fail("listContacts", error);
  return (data ?? [])
    .map((r) => ({ ...toContact(strip({ ...r }, ["accounts"])), accountName: (r.accounts as Row | null)?.name ?? "" }))
    .filter((c) => inListView(c, f.view, session.user.id))
    .filter((c) => matchesRecord(f.q ?? "", [c.firstName, c.lastName, c.email, c.accountName], [c.phone, c.mobile]));
}

export async function getContact(id: Id): Promise<Contact | null> {
  const { sb } = await ctx();
  const { data, error } = await sb.from("contacts").select("*").eq("id", id).maybeSingle();
  if (error) return null;
  return data ? toContact(data) : null;
}

export async function listAccounts(f: ListFilters = {}): Promise<(Account & { openDeals: number })[]> {
  const { sb, session } = await ctx();
  const [{ data, error }, { data: deals }, stages] = await Promise.all([
    sb.from("accounts").select("*").order("updated_at", { ascending: false }).limit(5000),
    sb.from("deals").select("account_id, stage_id").limit(10000),
    listStages(),
  ]);
  if (error) fail("listAccounts", error);
  const open = new Set(stages.filter((s) => s.category === "open").map((s) => s.id));
  return (data ?? [])
    .map(toAccount)
    .filter((a) => inListView(a, f.view, session.user.id))
    .filter((a) => matchesRecord(f.q ?? "", [a.name, a.city, a.industry], [a.phone]))
    .map((a) => ({
      ...a,
      openDeals: (deals ?? []).filter((d) => d.account_id === a.id && open.has(d.stage_id)).length,
    }));
}

export async function getAccount(id: Id): Promise<Account | null> {
  const { sb } = await ctx();
  const { data, error } = await sb.from("accounts").select("*").eq("id", id).maybeSingle();
  if (error) return null;
  return data ? toAccount(data) : null;
}

export async function listContactsOfAccount(accountId: Id): Promise<Contact[]> {
  const { sb } = await ctx();
  const { data, error } = await sb.from("contacts").select("*").eq("account_id", accountId);
  if (error) fail("listContactsOfAccount", error);
  return (data ?? []).map(toContact);
}

// ------------------------------------------------------------ oportunidades

export async function listStages(): Promise<Stage[]> {
  const { sb } = await ctx();
  const { data, error } = await sb.from("stages").select("id, name, position, probability, category").order("position");
  if (error) fail("listStages", error);
  return (data ?? []).map(toStage);
}

const DEAL_SELECT = "*, accounts(name), contacts(first_name, last_name)";

function toDealRow(r: Row): DealRow {
  const c = r.contacts as Row | null;
  return {
    ...toDeal(strip({ ...r }, ["accounts", "contacts"])),
    accountName: (r.accounts as Row | null)?.name ?? "",
    contactName: c ? [c.first_name, c.last_name].filter(Boolean).join(" ") : "",
  };
}

export async function listDeals(f: ListFilters & { accountId?: Id; contactId?: Id } = {}): Promise<DealRow[]> {
  const { sb, session } = await ctx();
  let q = sb.from("deals").select(DEAL_SELECT).order("closing_date").limit(5000);
  if (f.stageId) q = q.eq("stage_id", f.stageId);
  if (f.accountId) q = q.eq("account_id", f.accountId);
  if (f.contactId) q = q.eq("contact_id", f.contactId);
  const { data, error } = await q;
  if (error) {
    if (error.code === "22P02") return []; // id con formato no válido
    fail("listDeals", error);
  }
  return (data ?? [])
    .map(toDealRow)
    .filter((d) => inListView(d, f.view, session.user.id))
    .filter((d) => matches(f.q ?? "", d.name, d.accountName, d.contactName));
}

export async function getDeal(id: Id): Promise<DealRow | null> {
  const { sb } = await ctx();
  const { data, error } = await sb.from("deals").select(DEAL_SELECT).eq("id", id).maybeSingle();
  if (error) return null;
  return data ? toDealRow(data) : null;
}

export async function createDeal(input: DealInput, ownerId: Id): Promise<Result<Deal>> {
  const stages = await listStages();
  const errors = validateDeal(input, stages);
  if (Object.keys(errors).length) return { ok: false, errors };
  const { sb, session } = await ctx();
  const stage = stages.find((s) => s.id === input.stageId)!;
  const { data, error } = await sb
    .from("deals")
    .insert({
      org_id: session.orgId,
      owner_id: ownerId,
      account_id: input.accountId,
      contact_id: input.contactId,
      stage_id: stage.id,
      name: input.name,
      amount_cents: input.amountCents ?? 0,
      closing_date: input.closingDate,
      next_step: input.nextStep,
      description: input.description,
      closed_at: stage.category === "open" ? null : new Date().toISOString(),
    })
    .select("*")
    .single();
  if (error) fail("createDeal", error);
  await sb.from("stage_changes").insert({
    org_id: session.orgId, deal_id: data.id, from_stage_id: null, to_stage_id: stage.id, changed_by: ownerId,
  });
  return { ok: true, value: toDeal(data) };
}

export async function moveDeal(
  id: Id,
  stageId: Id,
  userId: Id,
  lostReason = "",
): Promise<{ ok: true } | { ok: false; error: "not_found" | "bad_stage" }> {
  const { sb, session } = await ctx();
  const [deal, stages] = await Promise.all([getDeal(id), listStages()]);
  if (!deal) return { ok: false, error: "not_found" };
  const stage = stages.find((s) => s.id === stageId);
  if (!stage) return { ok: false, error: "bad_stage" };
  if (deal.stageId === stageId) return { ok: true };
  const now = new Date().toISOString();
  const { error } = await sb
    .from("deals")
    .update({
      stage_id: stageId,
      closed_at: stage.category === "open" ? null : now,
      lost_reason: stage.category === "lost" ? lostReason : null,
    })
    .eq("id", id);
  if (error) fail("moveDeal", error);
  await sb.from("stage_changes").insert({
    org_id: session.orgId, deal_id: id, from_stage_id: deal.stageId, to_stage_id: stageId, changed_by: userId,
  });
  return { ok: true };
}

export async function listStageChanges(dealId: Id): Promise<StageChange[]> {
  const { sb } = await ctx();
  const { data, error } = await sb
    .from("stage_changes")
    .select("id, deal_id, from_stage_id, to_stage_id, changed_by, changed_at")
    .eq("deal_id", dealId)
    .order("changed_at", { ascending: false });
  if (error) return [];
  return (data ?? []).map((r) => camel(r) as StageChange);
}

// ------------------------------------------------------------ actividades y notas

const TABLE: Record<RelatedType, string> = { lead: "leads", contact: "contacts", account: "accounts", deal: "deals" };

async function relatedNames(sb: Sb, refs: RelatedRef[]): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  for (const type of Object.keys(TABLE) as RelatedType[]) {
    const ids = [...new Set(refs.filter((r) => r.type === type).map((r) => r.id))];
    if (!ids.length) continue;
    const cols = type === "lead" ? "id, first_name, last_name, company" : type === "contact" ? "id, first_name, last_name" : "id, name";
    const { data } = await sb.from(TABLE[type]).select(cols).in("id", ids);
    for (const r of (data ?? []) as unknown as Row[]) {
      const person = [r.first_name, r.last_name].filter(Boolean).join(" ");
      names.set(`${type}:${r.id}`, type === "lead" ? `${person} (${r.company})` : type === "contact" ? person : r.name);
    }
  }
  return names;
}

export async function recordExists(ref: RelatedRef): Promise<boolean> {
  const { sb } = await ctx();
  const { data, error } = await sb.from(TABLE[ref.type]).select("id").eq("id", ref.id).maybeSingle();
  return !error && Boolean(data);
}

export async function listActivities(f: {
  related?: RelatedRef[];
  type?: Activity["type"];
  status?: "open" | "closed";
  ownerId?: Id;
} = {}): Promise<ActivityRow[]> {
  const { sb } = await ctx();
  if (f.related && f.related.length === 0) return [];
  let q = sb.from("activities").select("*").limit(5000);
  if (f.type) q = q.eq("type", f.type);
  if (f.ownerId) q = q.eq("owner_id", f.ownerId);
  if (f.status === "open") q = q.is("completed_at", null);
  if (f.status === "closed") q = q.not("completed_at", "is", null);
  if (f.related) {
    const ids = [...new Set(f.related.map((r) => r.id))];
    q = q.in("related_id", ids);
  }
  const { data, error } = await q;
  if (error) {
    if (error.code === "22P02") return [];
    fail("listActivities", error);
  }
  const rows = (data ?? [])
    .map(toActivity)
    .filter((a) => !f.related || f.related.some((r) => r.type === a.relatedType && r.id === a.relatedId))
    .filter((a) => !f.status || (f.status === "open") === isOpen(a));
  const names = await relatedNames(sb, rows.map((a) => ({ type: a.relatedType, id: a.relatedId })));
  return rows.map((a) => ({ ...a, relatedName: names.get(`${a.relatedType}:${a.relatedId}`) ?? "" })).sort(byWhen);
}

export async function createActivity(input: ActivityInput, ownerId: Id): Promise<Result<Activity>> {
  const errors = validateActivity(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  const { sb, session } = await ctx();
  const { done, ...rest } = input;
  const { data, error } = await sb
    .from("activities")
    .insert({
      ...snake(rest),
      org_id: session.orgId,
      owner_id: ownerId,
      completed_at: done ? (input.startAt ?? new Date().toISOString()) : null,
    })
    .select("*")
    .single();
  if (error) {
    if (error.message.includes("RELATED_NOT_FOUND") || error.code === "22P02")
      return { ok: false, errors: { form: "El registro al que la quieres ligar ya no existe." } };
    fail("createActivity", error);
  }
  return { ok: true, value: toActivity(data) };
}

export async function setActivityDone(id: Id, done: boolean): Promise<boolean> {
  const { sb } = await ctx();
  const { data, error } = await sb
    .from("activities")
    .update({ completed_at: done ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  return !error && (data ?? []).length > 0;
}

export async function listNotes(related: RelatedRef[]): Promise<(Note & { authorName: string })[]> {
  const { sb } = await ctx();
  if (!related.length) return [];
  const { data, error } = await sb
    .from("notes")
    .select("id, owner_id, related_type, related_id, body, created_at, profiles(full_name)")
    .in("related_id", [...new Set(related.map((r) => r.id))])
    .order("created_at", { ascending: false });
  if (error) return [];
  return (data ?? [])
    .map((r) => ({
      ...(camel(strip({ ...r }, ["profiles"])) as Note),
      authorName: (r.profiles as Row | null)?.full_name ?? "",
    }))
    .filter((n) => related.some((r) => r.type === n.relatedType && r.id === n.relatedId));
}

export async function addNote(ref: RelatedRef, body: string, ownerId: Id): Promise<Result<Note>> {
  if (!body.trim()) return { ok: false, errors: { body: "La nota está vacía." } };
  const { sb, session } = await ctx();
  const { data, error } = await sb
    .from("notes")
    .insert({ org_id: session.orgId, owner_id: ownerId, related_type: ref.type, related_id: ref.id, body: body.trim() })
    .select("id, owner_id, related_type, related_id, body, created_at")
    .single();
  if (error) {
    if (error.message.includes("RELATED_NOT_FOUND") || error.code === "22P02")
      return { ok: false, errors: { form: "Ese registro ya no existe." } };
    fail("addNote", error);
  }
  return { ok: true, value: camel(data) as Note };
}

// ------------------------------------------------------------ búsqueda global

/** Sin distinguir acentos. Para un equipo pequeño se filtra en el servidor de la app;
 *  con muchos registros, pasar a una función SQL con f_unaccent + trigramas (índices ya creados). */
export async function search(q: string, limit = 10) {
  if (!normalize(q)) return { leads: [] as Lead[], contacts: [] as Contact[], accounts: [] as Account[], deals: [] as DealRow[] };
  const [leads, contacts, accounts, deals] = await Promise.all([
    listLeads({ status: "" }).then(async (open) => {
      const { sb } = await ctx();
      const { data } = await sb.from("leads").select("*").eq("status", "converted").limit(2000);
      return [...open, ...(data ?? []).map(toLead)];
    }),
    listContacts(),
    listAccounts(),
    listDeals(),
  ]);
  return {
    leads: leads.filter((l) => matchesRecord(q, [l.firstName, l.lastName, l.company, l.email], [l.phone, l.mobile])).slice(0, limit),
    contacts: contacts.filter((c) => matchesRecord(q, [c.firstName, c.lastName, c.email], [c.phone, c.mobile])).slice(0, limit),
    accounts: accounts.filter((a) => matchesRecord(q, [a.name, a.city], [a.phone])).slice(0, limit),
    deals: deals.filter((d) => matches(q, d.name)).slice(0, limit),
  };
}

// ------------------------------------------------------------ datos de ejemplo

export async function isEmpty(): Promise<boolean> {
  const { sb } = await ctx();
  const counts = await Promise.all(
    ["leads", "accounts", "deals"].map((t) => sb.from(t).select("id", { count: "exact", head: true })),
  );
  return counts.every((c) => !c.count);
}

/** Carga los mismos datos inventados de la capa local en la empresa vacía (todo a nombre de quien lo pide). */
export async function loadDemoData(): Promise<AuthResult> {
  if (!(await isEmpty())) return { ok: false, error: "La empresa ya tiene datos; los de ejemplo solo se cargan en una vacía." };
  const { sb, session } = await ctx();
  const seed = seedDb();
  const stages = await listStages();
  const ids = new Map<string, string>();
  const id = (old: string | null) => {
    if (!old) return null;
    if (!ids.has(old)) ids.set(old, randomUUID());
    return ids.get(old)!;
  };
  const stageId = (old: string) => {
    const pos = seed.stages.find((s) => s.id === old)!.position;
    return stages.find((s) => s.position === pos)!.id;
  };
  const owner = session.user.id;
  const base = (r: { id: string; createdAt: string; updatedAt?: string }) => ({
    id: id(r.id), org_id: session.orgId, owner_id: owner, created_at: r.createdAt, updated_at: r.updatedAt ?? r.createdAt,
  });

  const steps: [string, Row[]][] = [
    ["accounts", seed.accounts.map((a) => ({ ...snake(strip({ ...a }, ["id", "ownerId", "createdAt", "updatedAt"])), ...base(a) }))],
    ["contacts", seed.contacts.map((c) => ({
      ...snake(strip({ ...c }, ["id", "ownerId", "createdAt", "updatedAt", "accountId"])), ...base(c), account_id: id(c.accountId),
    }))],
    ["deals", seed.deals.map((d) => ({
      ...snake(strip({ ...d }, ["id", "ownerId", "createdAt", "updatedAt", "accountId", "contactId", "stageId"])),
      ...base(d), account_id: id(d.accountId), contact_id: id(d.contactId), stage_id: stageId(d.stageId),
    }))],
    ["stage_changes", seed.stageChanges.map((s) => ({
      id: id(s.id), org_id: session.orgId, deal_id: id(s.dealId), from_stage_id: null,
      to_stage_id: stageId(s.toStageId), changed_by: owner, changed_at: s.changedAt,
    }))],
    ["leads", seed.leads.map((l) => ({
      ...snake(strip({ ...l }, ["id", "ownerId", "createdAt", "updatedAt"])), ...base(l),
    }))],
    ["activities", seed.activities.map((a) => ({
      ...snake(strip({ ...a }, ["id", "ownerId", "createdAt", "updatedAt", "relatedId"])), ...base(a), related_id: id(a.relatedId),
    }))],
    ["notes", seed.notes.map((n) => ({
      id: id(n.id), org_id: session.orgId, owner_id: owner, related_type: n.relatedType,
      related_id: id(n.relatedId), body: n.body, created_at: n.createdAt,
    }))],
  ];
  for (const [table, rows] of steps) {
    const { error } = await sb.from(table).insert(rows);
    if (error) return { ok: false, error: `No se pudieron cargar los datos de ejemplo (${table}).` };
  }
  return { ok: true };
}

// ------------------------------------------------------------ editar, reasignar y borrar

export async function updateContact(id: Id, input: ContactInput): Promise<Result<Contact>> {
  const errors = { ...validateContact(input), ...validateOwner(input.ownerId, await listMembers()) };
  if (Object.keys(errors).length) return { ok: false, errors };
  const { sb } = await ctx();
  const { data, error } = await sb.from("contacts").update(snake(input)).eq("id", id).select("*").maybeSingle();
  if (error) {
    if (error.message.includes("WRONG_ORG")) return { ok: false, errors: { accountId: "Esa empresa ya no existe." } };
    fail("updateContact", error);
  }
  if (!data) return { ok: false, errors: { form: "Ese contacto ya no existe." } };
  return { ok: true, value: toContact(data) };
}

export async function updateAccount(id: Id, input: AccountInput): Promise<Result<Account>> {
  const errors = { ...validateAccount(input), ...validateOwner(input.ownerId, await listMembers()) };
  if (Object.keys(errors).length) return { ok: false, errors };
  const { sb } = await ctx();
  const { data, error } = await sb.from("accounts").update(snake(input)).eq("id", id).select("*").maybeSingle();
  if (error) {
    if (error.code === "23505") return { ok: false, errors: { name: "Ya hay otra empresa con ese nombre." } };
    fail("updateAccount", error);
  }
  if (!data) return { ok: false, errors: { form: "Esa empresa ya no existe." } };
  return { ok: true, value: toAccount(data) };
}

export async function updateDeal(id: Id, input: DealEditInput): Promise<Result<Deal>> {
  const errors = { ...validateDealEdit(input), ...validateOwner(input.ownerId, await listMembers()) };
  if (Object.keys(errors).length) return { ok: false, errors };
  const { sb } = await ctx();
  const { amountCents, ...rest } = input;
  const { data, error } = await sb
    .from("deals")
    .update({ ...snake(rest), amount_cents: amountCents ?? 0 })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) {
    if (error.message.includes("WRONG_ORG")) return { ok: false, errors: { form: "La empresa o el contacto elegidos ya no existen." } };
    fail("updateDeal", error);
  }
  if (!data) return { ok: false, errors: { form: "Esa oportunidad ya no existe." } };
  return { ok: true, value: toDeal(data) };
}

/** Borra un registro. La base de datos borra sus actividades y notas y desvincula lo demás;
 *  su política solo deja borrar a quien lo tiene asignado o a un administrador. */
export async function deleteRecord(ref: RelatedRef): Promise<DeleteResult> {
  const { sb, session } = await ctx();
  const { data: row } = await sb.from(TABLE[ref.type]).select("id, owner_id").eq("id", ref.id).maybeSingle();
  if (!row) return { ok: false, error: "Ese registro ya no existe." };
  if (!canDelete({ ownerId: row.owner_id }, session))
    return { ok: false, error: "Solo puede borrarlo quien lo tiene asignado o un administrador." };
  const { data, error } = await sb.from(TABLE[ref.type]).delete().eq("id", ref.id).select("id");
  if (error) fail("deleteRecord", error);
  if (!data?.length) return { ok: false, error: "No tienes permiso para borrar este registro." };
  return { ok: true };
}
