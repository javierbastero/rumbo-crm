// Datos de prueba inventados. Personas y empresas ficticias.
// Las fechas se calculan respecto al momento de crear la base local, para que
// siempre haya tareas para hoy, vencidas y cierres próximos.
import type { Account, Activity, Contact, Db, Deal, Lead, Note, Stage, StageChange, User } from "./types";

const DAY = 86_400_000;

function day(offset: number): string {
  return new Date(Date.now() + offset * DAY).toISOString().slice(0, 10);
}

function at(offsetDays: number, hour: number, minute = 0): string {
  const d = new Date(Date.now() + offsetDays * DAY);
  d.setUTCHours(hour - 1, minute, 0, 0); // ~hora de Madrid en invierno
  return d.toISOString();
}

const blankAddress = { street: "", city: "", state: "", postalCode: "", country: "España" };

export const DEMO_USER_ID = "u-lucia";

export function seedDb(): Db {
  const now = new Date().toISOString();
  const stamp = (daysAgo: number) => new Date(Date.now() - daysAgo * DAY).toISOString();

  const users: User[] = [
    { id: DEMO_USER_ID, name: "Lucía Ferrer", email: "lucia@ejemplo.test" },
    { id: "u-marcos", name: "Marcos Ibarra", email: "marcos@ejemplo.test" },
    { id: "u-nerea", name: "Nerea Soler", email: "nerea@ejemplo.test" },
  ];

  const stages: Stage[] = [
    { id: "st-calif", name: "Calificación", position: 1, probability: 10, category: "open" },
    { id: "st-necesid", name: "Análisis de necesidades", position: 2, probability: 25, category: "open" },
    { id: "st-propuesta", name: "Propuesta", position: 3, probability: 50, category: "open" },
    { id: "st-negoc", name: "Negociación", position: 4, probability: 75, category: "open" },
    { id: "st-ganada", name: "Ganada", position: 5, probability: 100, category: "won" },
    { id: "st-perdida", name: "Perdida", position: 6, probability: 0, category: "lost" },
  ];

  const account = (
    id: string, name: string, industry: string, city: string, ownerId: string,
    employees: number, website: string, daysAgo: number,
  ): Account => ({
    id, name, industry, ownerId, employees, website,
    phone: "", annualRevenueCents: null, description: "",
    ...blankAddress, city,
    createdAt: stamp(daysAgo), updatedAt: stamp(daysAgo),
  });

  const accounts: Account[] = [
    account("a-1", "Talleres Arrieta", "Industria", "Bilbao", DEMO_USER_ID, 85, "talleres-arrieta.test", 60),
    account("a-2", "Clínica Dental Sonrisa Norte", "Salud", "Oviedo", "u-marcos", 22, "sonrisanorte.test", 45),
    account("a-3", "Logística Mediterránea", "Logística", "Valencia", DEMO_USER_ID, 140, "logimed.test", 40),
    account("a-4", "Hotel Mirador del Tajo", "Hostelería", "Toledo", "u-nerea", 60, "miradortajo.test", 30),
    account("a-5", "Academia Lumen", "Educación", "Salamanca", DEMO_USER_ID, 15, "academialumen.test", 20),
  ];

  const contact = (
    id: string, accountId: string, firstName: string, lastName: string, title: string,
    email: string, phone: string, ownerId: string, daysAgo: number,
  ): Contact => ({
    id, accountId, firstName, lastName, title, email, phone, ownerId,
    mobile: "", leadSource: "Web", description: "", ...blankAddress,
    createdAt: stamp(daysAgo), updatedAt: stamp(daysAgo),
  });

  const contacts: Contact[] = [
    contact("c-1", "a-1", "Iker", "Arrieta Goñi", "Gerente", "iker@talleres-arrieta.test", "944 000 101", DEMO_USER_ID, 60),
    contact("c-2", "a-1", "Ainhoa", "Larrañaga", "Compras", "ainhoa@talleres-arrieta.test", "944 000 102", DEMO_USER_ID, 58),
    contact("c-3", "a-2", "Paula", "Menéndez", "Directora", "paula@sonrisanorte.test", "985 000 201", "u-marcos", 45),
    contact("c-4", "a-3", "Vicent", "Ortolà", "Jefe de operaciones", "vicent@logimed.test", "963 000 301", DEMO_USER_ID, 40),
    contact("c-5", "a-4", "Rocío", "Gallardo", "Directora comercial", "rocio@miradortajo.test", "925 000 401", "u-nerea", 30),
    contact("c-6", "a-5", "Tomás", "Herrero", "Director", "tomas@academialumen.test", "923 000 501", DEMO_USER_ID, 20),
    contact("c-7", "a-3", "Elena", "Pastor", "Finanzas", "elena@logimed.test", "963 000 302", DEMO_USER_ID, 35),
  ];

  const deal = (
    id: string, name: string, accountId: string, contactId: string, stageId: string,
    euros: number, closeIn: number, ownerId: string, daysAgo: number,
  ): Deal => ({
    id, name, accountId, contactId, stageId, ownerId,
    amountCents: euros * 100, currency: "EUR", closingDate: day(closeIn),
    leadSource: "Web", nextStep: "", description: "", lostReason: "",
    closedAt: stageId === "st-ganada" || stageId === "st-perdida" ? stamp(daysAgo - 5) : null,
    createdAt: stamp(daysAgo), updatedAt: stamp(daysAgo),
  });

  const deals: Deal[] = [
    deal("d-1", "Renovación de maquinaria CNC", "a-1", "c-1", "st-negoc", 48_000, 12, DEMO_USER_ID, 50),
    deal("d-2", "Mantenimiento anual", "a-1", "c-2", "st-propuesta", 9_600, 25, DEMO_USER_ID, 30),
    deal("d-3", "Software de citas", "a-2", "c-3", "st-necesid", 4_200, 40, "u-marcos", 25),
    deal("d-4", "Flota de seguimiento GPS", "a-3", "c-4", "st-calif", 22_500, 60, DEMO_USER_ID, 15),
    deal("d-5", "Contrato de almacén Q1", "a-3", "c-7", "st-ganada", 31_000, -10, DEMO_USER_ID, 45),
    deal("d-6", "Reforma del salón de eventos", "a-4", "c-5", "st-propuesta", 18_750, 18, "u-nerea", 20),
    deal("d-7", "Licencias de aula virtual", "a-5", "c-6", "st-perdida", 3_000, -3, DEMO_USER_ID, 18),
    deal("d-8", "Plataforma de formación", "a-5", "c-6", "st-calif", 7_800, 35, DEMO_USER_ID, 6),
  ];
  deals.find((d) => d.id === "d-7")!.lostReason = "Sin presupuesto";

  const stageChanges: StageChange[] = deals.map((d, i) => ({
    id: `sc-${i + 1}`,
    dealId: d.id,
    fromStageId: null,
    toStageId: d.stageId,
    changedBy: d.ownerId,
    changedAt: d.createdAt,
  }));

  const lead = (
    id: string, firstName: string, lastName: string, company: string, title: string,
    email: string, phone: string, status: Lead["status"], source: string, industry: string,
    city: string, rating: Lead["rating"], ownerId: string, daysAgo: number,
  ): Lead => ({
    id, firstName, lastName, company, title, email, phone, status, industry, rating, ownerId,
    leadSource: source, mobile: "", website: "", employees: null, annualRevenueCents: null,
    description: "", ...blankAddress, city,
    convertedAt: null, convertedContactId: null, convertedAccountId: null, convertedDealId: null,
    createdAt: stamp(daysAgo), updatedAt: stamp(daysAgo),
  });

  const leads: Lead[] = [
    lead("l-1", "Marta", "Quintana", "Panadería Horno Viejo", "Propietaria", "marta@hornoviejo.test", "976 000 601", "new", "Web", "Comercio", "Zaragoza", "warm", DEMO_USER_ID, 1),
    lead("l-2", "Jorge", "Beltrán", "Beltrán Arquitectos", "Socio", "jorge@beltranarq.test", "954 000 602", "contacted", "Recomendación", "Servicios profesionales", "Sevilla", "hot", DEMO_USER_ID, 3),
    lead("l-3", "Sofía", "Ruiz Campos", "Ruiz Campos Abogados", "Socia directora", "sofia@ruizcampos.test", "915 000 603", "qualified", "Feria o evento", "Servicios profesionales", "Madrid", "hot", "u-marcos", 6),
    lead("l-4", "Andrés", "Pujol", "Cooperativa Agraria del Segre", "Gerente", "andres@coopsegre.test", "973 000 604", "new", "Llamada en frío", "Industria", "Lleida", "cold", "u-nerea", 2),
    lead("l-5", "Irene", "Calvo", "Gimnasio Fuerza Sur", "Directora", "irene@fuerzasur.test", "952 000 605", "contacted", "Redes sociales", "Servicios profesionales", "Málaga", "warm", DEMO_USER_ID, 9),
    lead("l-6", "Óscar", "Domínguez", "Transportes Domínguez e Hijos", "Jefe de flota", "oscar@tdominguez.test", "988 000 606", "unqualified", "Publicidad", "Logística", "Ourense", "cold", DEMO_USER_ID, 14),
    lead("l-7", "Begoña", "Etxeberria", "Talleres Arrieta", "Mantenimiento", "begona@talleres-arrieta.test", "944 000 103", "qualified", "Socio", "Industria", "Bilbao", "warm", DEMO_USER_ID, 4),
    lead("l-8", "Raúl", "Medina", "Óptica Visión Clara", "Propietario", "raul@visionclara.test", "968 000 607", "new", "Web", "Comercio", "Murcia", null, "u-marcos", 0),
  ];

  const activity = (
    id: string, type: Activity["type"], subject: string, relatedType: Activity["relatedType"],
    relatedId: string, extra: Partial<Activity>,
  ): Activity => ({
    id, type, subject, relatedType, relatedId,
    ownerId: DEMO_USER_ID, priority: type === "task" ? "normal" : null,
    dueAt: null, startAt: null, endAt: null, location: "",
    callDirection: null, callDurationMin: null, callResult: "", description: "",
    completedAt: null, createdAt: now, updatedAt: now,
    ...extra,
  });

  const activities: Activity[] = [
    activity("ac-1", "task", "Enviar presupuesto revisado", "deal", "d-1", { dueAt: at(0, 17), priority: "high" }),
    activity("ac-2", "meeting", "Visita a planta", "deal", "d-1", { startAt: at(2, 10), endAt: at(2, 11, 30), location: "Bilbao, nave 3" }),
    activity("ac-3", "call", "Primera llamada de contacto", "lead", "l-2", {
      startAt: at(-2, 12), callDirection: "outbound", callDurationMin: 8, callResult: "Interesado, pide demo",
      completedAt: at(-2, 12, 8),
    }),
    activity("ac-4", "task", "Preparar demo para el despacho", "lead", "l-2", { dueAt: at(1, 12) }),
    activity("ac-5", "task", "Confirmar número de vehículos", "deal", "d-4", { dueAt: at(-1, 13), priority: "high" }),
    activity("ac-6", "call", "Seguimiento de propuesta", "contact", "c-5", {
      startAt: at(0, 16), callDirection: "outbound", ownerId: "u-nerea",
    }),
    activity("ac-7", "meeting", "Revisión del contrato", "account", "a-3", {
      startAt: at(0, 9, 30), endAt: at(0, 10, 30), location: "Videollamada",
    }),
    activity("ac-8", "task", "Llamar para presentar la empresa", "lead", "l-1", { dueAt: at(0, 11) }),
  ];

  const notes: Note[] = [
    { id: "n-1", ownerId: DEMO_USER_ID, relatedType: "deal", relatedId: "d-1", body: "Quieren cerrar antes de fin de trimestre. Iker decide; Ainhoa revisa el precio.", createdAt: stamp(5) },
    { id: "n-2", ownerId: DEMO_USER_ID, relatedType: "lead", relatedId: "l-2", body: "Usan hojas de cálculo para el seguimiento de obras. Les interesa el embudo.", createdAt: stamp(2) },
    { id: "n-3", ownerId: DEMO_USER_ID, relatedType: "account", relatedId: "a-3", body: "Cliente desde el año pasado. Pago a 60 días.", createdAt: stamp(30) },
  ];

  return { users, stages, leads, accounts, contacts, deals, stageChanges, activities, notes };
}
