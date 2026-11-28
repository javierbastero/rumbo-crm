// CAPA DE DATOS LOCAL. Archivo JSON en web/.data/db.json.
// Mismas firmas que tendrá backend/supabase.ts; las reglas viven en rules.ts
// y en replica/schema.sql (convert_lead, índices únicos).
import { randomUUID } from "node:crypto";
import {
  byWhen,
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
import { DEMO_USER_ID } from "../seed";
import { mutate, readDb } from "../store";
import type {
  Account,
  Activity,
  Contact,
  Db,
  Deal,
  Id,
  Lead,
  ListFilters,
  Note,
  RelatedRef,
  Result,
  Stage,
  StageChange,
  User,
  ActivityRow,
  AuthResult,
  ConvertOptions,
  ConvertResult,
  DealRow,
  Invitation,
  Member,
  MemberRole,
  Session,
} from "../types";

const WEEK = 7 * 86_400_000;

function byUpdated<T extends { updatedAt: string }>(a: T, b: T) {
  return b.updatedAt.localeCompare(a.updatedAt);
}

function inView<T extends { ownerId: Id | null; createdAt: string }>(row: T, f: ListFilters, userId: Id) {
  if (f.view === "mine" && row.ownerId !== userId) return false;
  if (f.view === "week" && Date.now() - new Date(row.createdAt).getTime() > WEEK) return false;
  return true;
}

// ------------------------------------------------------------ usuarios

/** Sin login todavía: siempre la usuaria de demostración. */
export async function getCurrentUser(): Promise<User> {
  const db = await readDb();
  return db.users.find((u) => u.id === DEMO_USER_ID)!;
}

export async function listUsers(): Promise<User[]> {
  return (await readDb()).users;
}

// ------------------------------------------------------------ leads

export async function listLeads(f: ListFilters = {}): Promise<Lead[]> {
  const db = await readDb();
  return db.leads
    .filter((l) => inView(l, f, DEMO_USER_ID))
    // Como en todo CRM, los convertidos salen de la lista salvo que se pidan.
    .filter((l) => (f.status ? l.status === f.status : l.status !== "converted"))
    .filter((l) => !f.source || l.leadSource === f.source)
    .filter((l) => matchesRecord(f.q ?? "", [l.firstName, l.lastName, l.company, l.email, l.city], [l.phone, l.mobile]))
    .sort(byUpdated);
}

export async function getLead(id: Id): Promise<Lead | null> {
  return (await readDb()).leads.find((l) => l.id === id) ?? null;
}

export async function createLead(input: LeadInput, ownerId: Id): Promise<Result<Lead>> {
  const errors = validateLead(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  return mutate((db) => {
    const now = new Date().toISOString();
    const lead: Lead = {
      id: randomUUID(),
      ownerId,
      ...input,
      street: "",
      state: "",
      postalCode: "",
      employees: null,
      annualRevenueCents: null,
      convertedAt: null,
      convertedAccountId: null,
      convertedContactId: null,
      convertedDealId: null,
      createdAt: now,
      updatedAt: now,
    };
    db.leads.push(lead);
    return { ok: true as const, value: lead };
  });
}

export async function updateLead(id: Id, input: LeadInput): Promise<Result<Lead>> {
  const errors = validateLead(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  return mutate((db) => {
    const lead = db.leads.find((l) => l.id === id);
    if (!lead) return { ok: false as const, errors: { form: "Ese lead ya no existe." } };
    if (lead.convertedAt) return { ok: false as const, errors: { form: "Un lead convertido no se puede editar." } };
    const { ownerId, ...rest } = input;
    if (ownerId !== undefined) {
      const bad = validateOwner(ownerId, db.users);
      if (Object.keys(bad).length) return { ok: false as const, errors: bad };
      lead.ownerId = ownerId;
    }
    Object.assign(lead, rest, { updatedAt: new Date().toISOString() });
    return { ok: true as const, value: lead };
  });
}

// ------------------------------------------------------------ conversión

function findMatches(db: Db, lead: Lead) {
  const account = db.accounts.find((a) => sameCompanyName(a.name, lead.company)) ?? null;
  const contact = lead.email
    ? (db.contacts.find((c) => normalize(c.email) === normalize(lead.email)) ?? null)
    : null;
  return { account, contact };
}

export async function getConversionMatches(leadId: Id) {
  const db = await readDb();
  const lead = db.leads.find((l) => l.id === leadId);
  return lead ? findMatches(db, lead) : { account: null, contact: null };
}

/** Atómica: dentro de mutate(), o se aplica todo o nada (equivale a convert_lead() en SQL). */
export async function convertLead(leadId: Id, opts: ConvertOptions, userId: Id): Promise<ConvertResult> {
  return mutate((db): ConvertResult => {
    const lead = db.leads.find((l) => l.id === leadId);
    if (!lead) return { ok: false, error: "not_found" };
    if (lead.convertedAt) return { ok: false, error: "already_converted" };
    if (opts.createDeal) {
      const errors = opts.deal ? validateDeal(opts.deal, db.stages) : { name: "Faltan los datos." };
      if (Object.keys(errors).length) return { ok: false, error: "invalid", errors };
    }

    const now = new Date().toISOString();
    const found = findMatches(db, lead);
    const address = {
      street: lead.street, city: lead.city, state: lead.state,
      postalCode: lead.postalCode, country: lead.country,
    };

    let account = found.account;
    if (!account) {
      account = {
        id: randomUUID(), ownerId: lead.ownerId, name: lead.company, website: lead.website,
        phone: lead.phone, industry: lead.industry, employees: lead.employees,
        annualRevenueCents: lead.annualRevenueCents, description: "", ...address,
        createdAt: now, updatedAt: now,
      };
      db.accounts.push(account);
    }

    let contact = found.contact;
    if (!contact) {
      contact = {
        id: randomUUID(), ownerId: lead.ownerId, accountId: account.id,
        firstName: lead.firstName, lastName: lead.lastName, title: lead.title, email: lead.email,
        phone: lead.phone, mobile: lead.mobile, leadSource: lead.leadSource,
        description: lead.description, ...address, createdAt: now, updatedAt: now,
      };
      db.contacts.push(contact);
    } else if (!contact.accountId) {
      contact.accountId = account.id;
    }

    let dealId: Id | null = null;
    if (opts.createDeal && opts.deal) {
      const d = opts.deal;
      const stage = db.stages.find((s) => s.id === d.stageId)!;
      const deal: Deal = {
        id: randomUUID(), ownerId: lead.ownerId, accountId: account.id, contactId: contact.id,
        stageId: stage.id, name: d.name, amountCents: d.amountCents ?? 0, currency: "EUR",
        closingDate: d.closingDate, leadSource: lead.leadSource, nextStep: d.nextStep,
        description: d.description, lostReason: "",
        closedAt: stage.category === "open" ? null : now, createdAt: now, updatedAt: now,
      };
      db.deals.push(deal);
      db.stageChanges.push({
        id: randomUUID(), dealId: deal.id, fromStageId: null, toStageId: stage.id,
        changedBy: userId, changedAt: now,
      });
      dealId = deal.id;
    }

    // Actividades y notas del lead pasan al contacto.
    for (const row of [...db.activities, ...db.notes]) {
      if (row.relatedType === "lead" && row.relatedId === lead.id) {
        row.relatedType = "contact";
        row.relatedId = contact.id;
      }
    }

    Object.assign(lead, {
      status: "converted",
      convertedAt: now,
      convertedAccountId: account.id,
      convertedContactId: contact.id,
      convertedDealId: dealId,
      updatedAt: now,
    } satisfies Partial<Lead>);

    return {
      ok: true,
      accountId: account.id,
      contactId: contact.id,
      dealId,
      reusedAccount: Boolean(found.account),
      reusedContact: Boolean(found.contact),
    };
  });
}

// ------------------------------------------------------------ contactos y cuentas

export async function listContacts(f: ListFilters = {}): Promise<(Contact & { accountName: string })[]> {
  const db = await readDb();
  const accountName = (id: Id | null) => db.accounts.find((a) => a.id === id)?.name ?? "";
  return db.contacts
    .filter((c) => inView(c, f, DEMO_USER_ID))
    .map((c) => ({ ...c, accountName: accountName(c.accountId) }))
    .filter((c) => matchesRecord(f.q ?? "", [c.firstName, c.lastName, c.email, c.accountName], [c.phone, c.mobile]))
    .sort(byUpdated);
}

export async function getContact(id: Id): Promise<Contact | null> {
  return (await readDb()).contacts.find((c) => c.id === id) ?? null;
}

export async function listAccounts(f: ListFilters = {}): Promise<(Account & { openDeals: number })[]> {
  const db = await readDb();
  const openStages = new Set(db.stages.filter((s) => s.category === "open").map((s) => s.id));
  return db.accounts
    .filter((a) => inView(a, f, DEMO_USER_ID))
    .filter((a) => matchesRecord(f.q ?? "", [a.name, a.city, a.industry], [a.phone]))
    .map((a) => ({
      ...a,
      openDeals: db.deals.filter((d) => d.accountId === a.id && openStages.has(d.stageId)).length,
    }))
    .sort(byUpdated);
}

export async function getAccount(id: Id): Promise<Account | null> {
  return (await readDb()).accounts.find((a) => a.id === id) ?? null;
}

export async function listContactsOfAccount(accountId: Id): Promise<Contact[]> {
  return (await readDb()).contacts.filter((c) => c.accountId === accountId);
}

// ------------------------------------------------------------ oportunidades

export async function listStages(): Promise<Stage[]> {
  return [...(await readDb()).stages].sort((a, b) => a.position - b.position);
}

function dealRow(db: Db, d: Deal): DealRow {
  const c = db.contacts.find((x) => x.id === d.contactId);
  return {
    ...d,
    accountName: db.accounts.find((a) => a.id === d.accountId)?.name ?? "",
    contactName: c ? [c.firstName, c.lastName].filter(Boolean).join(" ") : "",
  };
}

export async function listDeals(f: ListFilters & { accountId?: Id; contactId?: Id } = {}): Promise<DealRow[]> {
  const db = await readDb();
  return db.deals
    .filter((d) => inView(d, f, DEMO_USER_ID))
    .filter((d) => !f.stageId || d.stageId === f.stageId)
    .filter((d) => !f.accountId || d.accountId === f.accountId)
    .filter((d) => !f.contactId || d.contactId === f.contactId)
    .map((d) => dealRow(db, d))
    .filter((d) => matches(f.q ?? "", d.name, d.accountName, d.contactName))
    .sort((a, b) => a.closingDate.localeCompare(b.closingDate));
}

export async function getDeal(id: Id): Promise<DealRow | null> {
  const db = await readDb();
  const d = db.deals.find((x) => x.id === id);
  return d ? dealRow(db, d) : null;
}

export async function createDeal(input: DealInput, ownerId: Id): Promise<Result<Deal>> {
  return mutate((db): Result<Deal> => {
    const errors = validateDeal(input, db.stages);
    if (Object.keys(errors).length) return { ok: false, errors };
    const now = new Date().toISOString();
    const stage = db.stages.find((s) => s.id === input.stageId)!;
    const deal: Deal = {
      id: randomUUID(), ownerId, accountId: input.accountId, contactId: input.contactId,
      stageId: stage.id, name: input.name, amountCents: input.amountCents ?? 0, currency: "EUR",
      closingDate: input.closingDate, leadSource: "", nextStep: input.nextStep,
      description: input.description, lostReason: "",
      closedAt: stage.category === "open" ? null : now, createdAt: now, updatedAt: now,
    };
    db.deals.push(deal);
    db.stageChanges.push({
      id: randomUUID(), dealId: deal.id, fromStageId: null, toStageId: stage.id, changedBy: ownerId, changedAt: now,
    });
    return { ok: true, value: deal };
  });
}

export async function moveDeal(
  id: Id,
  stageId: Id,
  userId: Id,
  lostReason = "",
): Promise<{ ok: true } | { ok: false; error: "not_found" | "bad_stage" }> {
  return mutate((db) => {
    const deal = db.deals.find((d) => d.id === id);
    if (!deal) return { ok: false as const, error: "not_found" as const };
    const stage = db.stages.find((s) => s.id === stageId);
    if (!stage) return { ok: false as const, error: "bad_stage" as const };
    if (deal.stageId === stageId) return { ok: true as const };
    const now = new Date().toISOString();
    db.stageChanges.push({
      id: randomUUID(), dealId: id, fromStageId: deal.stageId, toStageId: stageId, changedBy: userId, changedAt: now,
    });
    deal.stageId = stageId;
    deal.closedAt = stage.category === "open" ? null : now;
    deal.lostReason = stage.category === "lost" ? lostReason : "";
    deal.updatedAt = now;
    return { ok: true as const };
  });
}

export async function listStageChanges(dealId: Id): Promise<StageChange[]> {
  return (await readDb()).stageChanges
    .filter((s) => s.dealId === dealId)
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt));
}

// ------------------------------------------------------------ actividades y notas

function relatedName(db: Db, type: Activity["relatedType"], id: Id): string {
  switch (type) {
    case "lead": {
      const l = db.leads.find((x) => x.id === id);
      return l ? `${[l.firstName, l.lastName].filter(Boolean).join(" ")} (${l.company})` : "";
    }
    case "contact": {
      const c = db.contacts.find((x) => x.id === id);
      return c ? [c.firstName, c.lastName].filter(Boolean).join(" ") : "";
    }
    case "account":
      return db.accounts.find((x) => x.id === id)?.name ?? "";
    case "deal":
      return db.deals.find((x) => x.id === id)?.name ?? "";
  }
}

export async function recordExists(ref: RelatedRef): Promise<boolean> {
  const db = await readDb();
  return relatedName(db, ref.type, ref.id) !== "";
}

export async function listActivities(f: {
  related?: RelatedRef[];
  type?: Activity["type"];
  status?: "open" | "closed";
  ownerId?: Id;
} = {}): Promise<ActivityRow[]> {
  const db = await readDb();
  return db.activities
    .filter((a) => !f.related || f.related.some((r) => r.type === a.relatedType && r.id === a.relatedId))
    .filter((a) => !f.type || a.type === f.type)
    .filter((a) => !f.status || (f.status === "open") === isOpen(a))
    .filter((a) => !f.ownerId || a.ownerId === f.ownerId)
    .map((a) => ({ ...a, relatedName: relatedName(db, a.relatedType, a.relatedId) }))
    .sort(byWhen);
}

export async function createActivity(input: ActivityInput, ownerId: Id): Promise<Result<Activity>> {
  const errors = validateActivity(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  return mutate((db): Result<Activity> => {
    if (!relatedName(db, input.relatedType, input.relatedId))
      return { ok: false, errors: { form: "El registro al que la quieres ligar ya no existe." } };
    const now = new Date().toISOString();
    const { done, ...rest } = input;
    const activity: Activity = {
      id: randomUUID(),
      ownerId,
      ...rest,
      completedAt: done ? (input.startAt ?? now) : null,
      createdAt: now,
      updatedAt: now,
    };
    db.activities.push(activity);
    return { ok: true, value: activity };
  });
}

export async function setActivityDone(id: Id, done: boolean): Promise<boolean> {
  return mutate((db) => {
    const a = db.activities.find((x) => x.id === id);
    if (!a) return false;
    const now = new Date().toISOString();
    a.completedAt = done ? now : null;
    a.updatedAt = now;
    return true;
  });
}

export async function listNotes(related: RelatedRef[]): Promise<(Note & { authorName: string })[]> {
  const db = await readDb();
  return db.notes
    .filter((n) => related.some((r) => r.type === n.relatedType && r.id === n.relatedId))
    .map((n) => ({ ...n, authorName: db.users.find((u) => u.id === n.ownerId)?.name ?? "" }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addNote(ref: RelatedRef, body: string, ownerId: Id): Promise<Result<Note>> {
  if (!body.trim()) return { ok: false, errors: { body: "La nota está vacía." } };
  return mutate((db): Result<Note> => {
    if (!relatedName(db, ref.type, ref.id)) return { ok: false, errors: { form: "Ese registro ya no existe." } };
    const note: Note = {
      id: randomUUID(), ownerId, relatedType: ref.type, relatedId: ref.id,
      body: body.trim(), createdAt: new Date().toISOString(),
    };
    db.notes.push(note);
    return { ok: true, value: note };
  });
}

// ------------------------------------------------------------ búsqueda global

export async function search(q: string, limit = 10) {
  const db = await readDb();
  if (!normalize(q)) return { leads: [], contacts: [], accounts: [], deals: [] };
  return {
    leads: db.leads.filter((l) => matchesRecord(q, [l.firstName, l.lastName, l.company, l.email], [l.phone, l.mobile])).slice(0, limit),
    contacts: db.contacts.filter((c) => matchesRecord(q, [c.firstName, c.lastName, c.email], [c.phone, c.mobile])).slice(0, limit),
    accounts: db.accounts.filter((a) => matchesRecord(q, [a.name, a.city], [a.phone])).slice(0, limit),
    deals: db.deals.filter((d) => matches(q, d.name)).map((d) => dealRow(db, d)).slice(0, limit),
  };
}

// ------------------------------------------------------------ sesión y equipo
// Sin Supabase no hay inicio de sesión: siempre la usuaria de demostración,
// administradora de una empresa de demostración.

const LOCAL_ONLY = "El inicio de sesión se activa al conectar Supabase (ver replica/backend.md).";

export async function getSession(): Promise<Session> {
  const user = await getCurrentUser();
  return { user, orgId: "demo", orgName: "Empresa de demostración", role: "admin" };
}

export async function signUp(_name: string, _email: string, _password: string, _origin: string): Promise<AuthResult> {
  return { ok: false, error: LOCAL_ONLY };
}

export async function signIn(_email: string, _password: string): Promise<AuthResult> {
  return { ok: false, error: LOCAL_ONLY };
}

export async function signOut(): Promise<void> {}

export async function requestPasswordReset(_email: string, _origin: string): Promise<AuthResult> {
  return { ok: false, error: LOCAL_ONLY };
}

export async function updatePassword(_password: string): Promise<AuthResult> {
  return { ok: false, error: LOCAL_ONLY };
}

/** Quién ha entrado y si ya tiene empresa. En local, siempre sí. */
export async function getAuthState(): Promise<{ signedIn: boolean; hasOrg: boolean; email: string }> {
  const user = await getCurrentUser();
  return { signedIn: true, hasOrg: true, email: user.email };
}

export async function createOrg(_name: string): Promise<AuthResult> {
  return { ok: false, error: LOCAL_ONLY };
}

export async function listMembers(): Promise<Member[]> {
  const db = await readDb();
  return db.users.map((u) => ({ ...u, role: u.id === DEMO_USER_ID ? "admin" : "member" }));
}

export async function listInvitations(): Promise<Invitation[]> {
  return [];
}

export async function inviteMember(_email: string, _role: MemberRole): Promise<AuthResult> {
  return { ok: false, error: LOCAL_ONLY };
}

export async function cancelInvitation(_id: Id): Promise<void> {}

export async function removeMember(_userId: Id): Promise<AuthResult> {
  return { ok: false, error: LOCAL_ONLY };
}

/** En local los datos de ejemplo ya vienen cargados. */
export async function loadDemoData(): Promise<AuthResult> {
  return { ok: false, error: "Los datos de ejemplo ya están cargados en modo local." };
}

export async function isEmpty(): Promise<boolean> {
  const db = await readDb();
  return db.leads.length + db.accounts.length + db.deals.length === 0;
}

// ------------------------------------------------------------ editar, reasignar y borrar

export async function updateContact(id: Id, input: ContactInput): Promise<Result<Contact>> {
  const errors = validateContact(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  return mutate((db): Result<Contact> => {
    const c = db.contacts.find((x) => x.id === id);
    if (!c) return { ok: false, errors: { form: "Ese contacto ya no existe." } };
    const bad = validateOwner(input.ownerId, db.users);
    if (Object.keys(bad).length) return { ok: false, errors: bad };
    if (input.accountId && !db.accounts.some((a) => a.id === input.accountId))
      return { ok: false, errors: { accountId: "Esa empresa ya no existe." } };
    Object.assign(c, input, { updatedAt: new Date().toISOString() });
    return { ok: true, value: c };
  });
}

export async function updateAccount(id: Id, input: AccountInput): Promise<Result<Account>> {
  const errors = validateAccount(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  return mutate((db): Result<Account> => {
    const a = db.accounts.find((x) => x.id === id);
    if (!a) return { ok: false, errors: { form: "Esa empresa ya no existe." } };
    if (db.accounts.some((x) => x.id !== id && sameCompanyName(x.name, input.name)))
      return { ok: false, errors: { name: "Ya hay otra empresa con ese nombre." } };
    const bad = validateOwner(input.ownerId, db.users);
    if (Object.keys(bad).length) return { ok: false, errors: bad };
    Object.assign(a, input, { updatedAt: new Date().toISOString() });
    return { ok: true, value: a };
  });
}

export async function updateDeal(id: Id, input: DealEditInput): Promise<Result<Deal>> {
  const errors = validateDealEdit(input);
  if (Object.keys(errors).length) return { ok: false, errors };
  return mutate((db): Result<Deal> => {
    const d = db.deals.find((x) => x.id === id);
    if (!d) return { ok: false, errors: { form: "Esa oportunidad ya no existe." } };
    const bad = validateOwner(input.ownerId, db.users);
    if (Object.keys(bad).length) return { ok: false, errors: bad };
    const { amountCents, ...rest } = input;
    Object.assign(d, rest, { amountCents: amountCents ?? 0, updatedAt: new Date().toISOString() });
    return { ok: true, value: d };
  });
}

/** Borra un registro. Sus actividades y notas se van con él; lo que apuntaba a él queda desvinculado. */
export async function deleteRecord(ref: RelatedRef): Promise<DeleteResult> {
  const session = await getSession();
  return mutate((db): DeleteResult => {
    const table = { lead: db.leads, contact: db.contacts, account: db.accounts, deal: db.deals }[ref.type] as {
      id: Id;
      ownerId: Id | null;
    }[];
    const index = table.findIndex((r) => r.id === ref.id);
    if (index < 0) return { ok: false, error: "Ese registro ya no existe." };
    if (!canDelete(table[index], session))
      return { ok: false, error: "Solo puede borrarlo quien lo tiene asignado o un administrador." };
    table.splice(index, 1);
    db.activities = db.activities.filter((a) => !(a.relatedType === ref.type && a.relatedId === ref.id));
    db.notes = db.notes.filter((n) => !(n.relatedType === ref.type && n.relatedId === ref.id));
    if (ref.type === "account") {
      for (const c of db.contacts) if (c.accountId === ref.id) c.accountId = null;
      for (const d of db.deals) if (d.accountId === ref.id) d.accountId = null;
      for (const l of db.leads) if (l.convertedAccountId === ref.id) l.convertedAccountId = null;
    }
    if (ref.type === "contact") {
      for (const d of db.deals) if (d.contactId === ref.id) d.contactId = null;
      for (const l of db.leads) if (l.convertedContactId === ref.id) l.convertedContactId = null;
    }
    if (ref.type === "deal") {
      db.stageChanges = db.stageChanges.filter((s) => s.dealId !== ref.id);
      for (const l of db.leads) if (l.convertedDealId === ref.id) l.convertedDealId = null;
    }
    return { ok: true };
  });
}
