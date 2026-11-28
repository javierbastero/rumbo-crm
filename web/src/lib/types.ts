// Tipos del dominio. Espejo de replica/schema.sql en camelCase.
// Fechas con hora: ISO 8601 en UTC. Fechas sin hora (cierre): "AAAA-MM-DD".
// Importes: céntimos enteros.

export type Id = string;
export type RelatedType = "lead" | "contact" | "account" | "deal";
export type LeadStatus = "new" | "contacted" | "qualified" | "unqualified" | "converted";
export type Rating = "hot" | "warm" | "cold";
export type StageCategory = "open" | "won" | "lost";
export type ActivityType = "task" | "call" | "meeting";
export type Priority = "low" | "normal" | "high";
export type CallDirection = "inbound" | "outbound";

export interface User {
  id: Id;
  name: string;
  email: string;
}

interface Owned {
  id: Id;
  ownerId: Id | null;
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Lead extends Owned, Address {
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
  employees: number | null;
  annualRevenueCents: number | null;
  description: string;
  convertedAt: string | null;
  convertedContactId: Id | null;
  convertedAccountId: Id | null;
  convertedDealId: Id | null;
}

export interface Account extends Owned, Address {
  name: string;
  website: string;
  phone: string;
  industry: string;
  employees: number | null;
  annualRevenueCents: number | null;
  description: string;
}

export interface Contact extends Owned, Address {
  accountId: Id | null;
  firstName: string;
  lastName: string;
  title: string;
  email: string;
  phone: string;
  mobile: string;
  leadSource: string;
  description: string;
}

export interface Stage {
  id: Id;
  name: string;
  position: number;
  probability: number;
  category: StageCategory;
}

export interface Deal extends Owned {
  accountId: Id | null;
  contactId: Id | null;
  stageId: Id;
  name: string;
  amountCents: number;
  currency: string;
  closingDate: string;
  leadSource: string;
  nextStep: string;
  description: string;
  lostReason: string;
  closedAt: string | null;
}

export interface StageChange {
  id: Id;
  dealId: Id;
  fromStageId: Id | null;
  toStageId: Id;
  changedBy: Id | null;
  changedAt: string;
}

export interface Activity extends Owned {
  type: ActivityType;
  subject: string;
  relatedType: RelatedType;
  relatedId: Id;
  priority: Priority | null;
  dueAt: string | null;
  startAt: string | null;
  endAt: string | null;
  location: string;
  callDirection: CallDirection | null;
  callDurationMin: number | null;
  callResult: string;
  description: string;
  completedAt: string | null;
}

export interface Note {
  id: Id;
  ownerId: Id | null;
  relatedType: RelatedType;
  relatedId: Id;
  body: string;
  createdAt: string;
}

export interface Db {
  users: User[];
  stages: Stage[];
  leads: Lead[];
  accounts: Account[];
  contacts: Contact[];
  deals: Deal[];
  stageChanges: StageChange[];
  activities: Activity[];
  notes: Note[];
}

export interface RelatedRef {
  type: RelatedType;
  id: Id;
}

export type ListView = "all" | "mine" | "week";

export interface ListFilters {
  view?: ListView;
  q?: string;
  status?: string;
  source?: string;
  stageId?: string;
}

export type FieldErrors = Record<string, string>;

export type Result<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors };

// ------------------------------------------------------------ resultados compartidos por las dos capas

export type DealRow = Deal & { accountName: string; contactName: string };
export type ActivityRow = Activity & { relatedName: string };

export interface ConvertDealInput {
  name: string;
  amountCents: number | null;
  closingDate: string;
  stageId: string;
  accountId: string | null;
  contactId: string | null;
  nextStep: string;
  description: string;
}

export interface ConvertOptions {
  createDeal: boolean;
  deal: ConvertDealInput | null;
}

export type ConvertResult =
  | { ok: true; accountId: Id; contactId: Id; dealId: Id | null; reusedAccount: boolean; reusedContact: boolean }
  | { ok: false; error: "not_found" | "already_converted" | "invalid"; errors?: FieldErrors };

export type MemberRole = "admin" | "member";

/** Quién está usando la app y en qué empresa. */
export interface Session {
  user: User;
  orgId: Id;
  orgName: string;
  role: MemberRole;
}

export interface Member extends User {
  role: MemberRole;
}

export interface Invitation {
  id: Id;
  email: string;
  role: MemberRole;
  createdAt: string;
}

export type AuthResult = { ok: true; needsEmailConfirmation?: boolean } | { ok: false; error: string };
