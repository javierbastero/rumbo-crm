// Prueba de la migración de Rumbo en PGlite, imitando lo mínimo de Supabase:
// roles anon/authenticated, auth.users y auth.uid() leído de la sesión.
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { unaccent } from "@electric-sql/pglite/contrib/unaccent";
import { readFileSync } from "node:fs";

const migration = readFileSync(process.argv[2], "utf8");
const db = new PGlite({ extensions: { pg_trgm, unaccent } });

let failures = 0;
function check(name, ok, extra = "") {
  console.log(`${ok ? "OK  " : "FALLO"} ${name}${extra ? " — " + extra : ""}`);
  if (!ok) failures++;
}

await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (
    id uuid primary key, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb default '{}'
  );
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to authenticated, anon;
`);

await db.exec(migration);
check("la migración se ejecuta entera", true);

// Como en los proyectos nuevos de Supabase: sin permisos automáticos; solo los de 0002_grants.sql.
await db.exec(`revoke all on all tables in schema public from anon, authenticated;`);
for (const extra of process.argv.slice(3)) await db.exec(readFileSync(extra, "utf8"));

const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
const C = "00000000-0000-0000-0000-00000000000c";

async function addUser(id, email, name) {
  await db.query(`reset role`);
  await db.query(
    `insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values ($1, $2, now(), $3)`,
    [id, email, JSON.stringify({ full_name: name })],
  );
}
async function as(id) {
  await db.query(`reset role`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [id ?? ""]);
  await db.query(`set role ${id ? "authenticated" : "anon"}`);
}
async function tryQuery(sql, params) {
  try {
    return { ok: true, res: await db.query(sql, params) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

await addUser(A, "ana@a.test", "Ana A");
await addUser(B, "bruno@b.test", "Bruno B");
const prof = await db.query(`select full_name from profiles where id = $1`, [A]);
check("el perfil se crea solo al registrarse", prof.rows[0]?.full_name === "Ana A");

// --- Empresa A
await as(A);
const orgA = (await db.query(`select create_org('Empresa A') as id`)).rows[0].id;
const stagesA = (await db.query(`select id, name from stages where org_id = $1 order by position`, [orgA])).rows;
check("create_org crea 6 etapas", stagesA.length === 6);
const again = await tryQuery(`select create_org('Otra')`);
check("no se puede crear una segunda empresa", !again.ok && again.error.includes("ALREADY_MEMBER"));

await db.query(`insert into accounts (org_id, owner_id, name) values ($1, $2, 'Cerámicas Levante, S.L.')`, [orgA, A]);
const lead = (await db.query(
  `insert into leads (org_id, owner_id, first_name, last_name, company, email)
   values ($1, $2, 'Begoña', 'Núñez', 'ceramicas levante, s.l.', 'b@cl.test') returning id`, [orgA, A])).rows[0].id;
await db.query(`insert into notes (org_id, owner_id, related_type, related_id, body) values ($1, $2, 'lead', $3, 'nota')`, [orgA, A, lead]);

const conv = (await db.query(
  `select convert_lead($1, true, 'Oportunidad', 1850000, '2027-01-31', $2) as r`, [lead, stagesA[0].id])).rows[0].r;
check("convert_lead devuelve cuenta, contacto y oportunidad", Boolean(conv.account_id && conv.contact_id && conv.deal_id));
const accCount = (await db.query(`select count(*)::int n from accounts`)).rows[0].n;
check("reutiliza la cuenta aunque cambien mayúsculas y acentos", accCount === 1, `cuentas: ${accCount}`);
const noteMoved = (await db.query(`select related_type from notes`)).rows[0].related_type;
check("la nota del lead pasa al contacto", noteMoved === "contact");
const twice = await tryQuery(`select convert_lead($1, false, null, null, null, null)`, [lead]);
check("no se puede convertir dos veces", !twice.ok && twice.error.includes("ALREADY_CONVERTED"));
const leadRow = (await db.query(`select status, converted_at is not null c from leads where id = $1`, [lead])).rows[0];
check("el lead queda como convertido", leadRow.status === "converted" && leadRow.c);
const sc = (await db.query(`select count(*)::int n from stage_changes where deal_id = $1`, [conv.deal_id])).rows[0].n;
check("se guarda el historial de etapas", sc === 1);
const search = (await db.query(
  `select count(*)::int n from accounts where lower(f_unaccent(name)) like '%ceramicas%'`)).rows[0].n;
check("búsqueda sin acentos con f_unaccent", search === 1);

await db.query(`insert into accounts (org_id, owner_id, name) values ($1, $2, 'Acme, S.L.')`, [orgA, A]);
const lead2 = (await db.query(
  `insert into leads (org_id, owner_id, last_name, company) values ($1, $2, 'Pérez', 'ACME SL') returning id`, [orgA, A])).rows[0].id;
await db.query(`select convert_lead($1, false, null, null, null, null)`, [lead2]);
const acme = (await db.query(`select count(*)::int n from accounts where company_key(name) = 'acme sl'`)).rows[0].n;
check("«ACME SL» reutiliza «Acme, S.L.» (puntos y comas ignorados)", acme === 1, `cuentas acme: ${acme}`);
const dupAcc = await tryQuery(`insert into accounts (org_id, name) values ($1, 'acme s.l')`, [orgA]);
check("no se puede crear otra cuenta con el mismo nombre", !dupAcc.ok);

// --- Empresa B no ve nada de A
await as(B);
const noOrg = (await db.query(`select count(*)::int n from leads`)).rows[0].n;
check("sin empresa no ve ningún lead", noOrg === 0);
const orgB = (await db.query(`select create_org('Empresa B') as id`)).rows[0].id;
for (const t of ["leads", "accounts", "contacts", "deals", "notes", "stages", "stage_changes", "memberships", "invitations"]) {
  const n = (await db.query(`select count(*)::int n from ${t} where org_id = $1`, [orgA])).rows[0].n;
  check(`B no ve ${t} de A`, n === 0);
}
const upd = await db.query(`update leads set company = 'hackeado' where org_id = $1`, [orgA]);
check("B no puede modificar leads de A", upd.affectedRows === 0);
const ins = await tryQuery(`insert into leads (org_id, last_name, company) values ($1, 'x', 'y')`, [orgA]);
check("B no puede crear leads en A", !ins.ok);
const inv = await tryQuery(`insert into invitations (org_id, email) values ($1, 'x@x.test')`, [orgA]);
check("B no puede invitar en A", !inv.ok);
const crossNote = await tryQuery(
  `insert into notes (org_id, owner_id, related_type, related_id, body) values ($1, $2, 'deal', $3, 'x')`,
  [orgB, B, conv.deal_id]);
check("B no puede colgar una nota de un registro de A", !crossNote.ok && crossNote.error.includes("RELATED_NOT_FOUND"));
const stagesB = (await db.query(`select id from stages where org_id = $1 order by position`, [orgB])).rows;
const badDeal = await tryQuery(
  `insert into deals (org_id, stage_id, name, closing_date) values ($1, $2, 'x', '2027-01-01')`, [orgB, stagesA[0].id]);
check("B no puede usar una etapa de A", !badDeal.ok && badDeal.error.includes("WRONG_ORG"));
const badAcc = await tryQuery(
  `insert into deals (org_id, stage_id, account_id, name, closing_date) values ($1, $2, $3, 'x', '2027-01-01')`,
  [orgB, stagesB[0].id, conv.account_id]);
check("B no puede ligar una oportunidad a una cuenta de A", !badAcc.ok && badAcc.error.includes("WRONG_ORG"));
const okDeal = await tryQuery(
  `insert into deals (org_id, stage_id, name, closing_date) values ($1, $2, 'propia', '2027-01-01')`, [orgB, stagesB[0].id]);
check("B sí puede crear una oportunidad propia", okDeal.ok, okDeal.error);
const convA = await tryQuery(`select convert_lead($1, false, null, null, null, null)`, [lead]);
check("B no puede convertir un lead de A", !convA.ok);

// --- Invitación: A invita a C
await as(A);
await db.query(`insert into invitations (org_id, email, invited_by) values ($1, 'carla@a.test', $2)`, [orgA, A]);
const dupInv = await tryQuery(`insert into invitations (org_id, email) values ($1, 'CARLA@a.test')`, [orgA]);
check("no se duplica una invitación pendiente", !dupInv.ok);
await addUser(C, "Carla@a.test", "Carla C");
await as(C);
const accepted = (await db.query(`select accept_invitations() as n`)).rows[0].n;
check("C acepta la invitación al entrar", accepted === 1);
const cSees = (await db.query(`select count(*)::int n from deals`)).rows[0].n;
check("C ve las oportunidades de A", cSees === 1);
const cAdmin = await tryQuery(`insert into invitations (org_id, email) values ($1, 'z@z.test')`, [orgA]);
check("C (comercial) no puede invitar", !cAdmin.ok);

// --- Borrar y reasignar (0003)
const cLead = (await db.query(
  `insert into leads (org_id, owner_id, last_name, company) values ($1, $2, 'De C', 'Empresa C') returning id`, [orgA, C])).rows[0].id;
const cDelOwn = await db.query(`delete from leads where id = $1`, [cLead]);
check("un comercial puede borrar lo suyo", cDelOwn.affectedRows === 1);
const cDelOther = await db.query(`delete from deals where id = $1`, [conv.deal_id]);
check("un comercial no puede borrar lo de otro", cDelOther.affectedRows === 0);
const cEdit = await db.query(`update deals set next_step = 'llamar' where id = $1`, [conv.deal_id]);
check("un comercial sí puede editar lo de otro", cEdit.affectedRows === 1);
const cGive = await db.query(`update deals set owner_id = $2 where id = $1`, [conv.deal_id, C]);
check("se puede reasignar a alguien del equipo", cGive.affectedRows === 1);
const toB = await tryQuery(`update deals set owner_id = $2 where id = $1`, [conv.deal_id, B]);
check("no se puede asignar a alguien de otra empresa", !toB.ok && toB.error.includes("OWNER_NOT_IN_ORG"));
await as(A);
const tmpDeal = (await db.query(
  `insert into deals (org_id, owner_id, stage_id, name, closing_date) values ($1, $2, $3, 'temporal', '2027-01-01') returning id`,
  [orgA, C, stagesA[0].id])).rows[0].id;
await db.query(`insert into notes (org_id, owner_id, related_type, related_id, body) values ($1, $2, 'deal', $3, 'n')`, [orgA, A, tmpDeal]);
const aDel = await db.query(`delete from deals where id = $1`, [tmpDeal]);
check("un admin puede borrar lo de otro", aDel.affectedRows === 1);
const orphan = (await db.query(`select count(*)::int n from notes where related_id = $1`, [tmpDeal])).rows[0].n;
check("al borrar, sus notas se van con él", orphan === 0);
const accDel = await db.query(`delete from accounts where id = $1`, [conv.account_id]);
const contactAcc = (await db.query(`select account_id from contacts where id = $1`, [conv.contact_id])).rows[0].account_id;
check("borrar una empresa desvincula sus contactos sin borrarlos", accDel.affectedRows === 1 && contactAcc === null);

// --- A quita a C
await as(A);
const removed = await db.query(`delete from memberships where org_id = $1 and user_id = $2`, [orgA, C]);
check("A (admin) puede quitar a C", removed.affectedRows === 1);
const self = await db.query(`delete from memberships where org_id = $1 and user_id = $2`, [orgA, A]);
check("A no puede quitarse a sí misma", self.affectedRows === 0);
await as(C);
const cAfter = (await db.query(`select count(*)::int n from deals`)).rows[0].n;
check("C ya no ve nada tras salir", cAfter === 0);

// --- Sin sesión
await as(null);
const anonSees = await tryQuery(`select count(*)::int n from leads`);
check("sin sesión no se ve nada", !anonSees.ok || anonSees.res.rows[0].n === 0, anonSees.ok ? "0 filas" : "permiso denegado");
const anonOrg = await tryQuery(`select create_org('x')`);
check("sin sesión no se puede crear empresa", !anonOrg.ok);

console.log(failures ? `\n${failures} fallos` : "\nTodo correcto");
process.exit(failures ? 1 : 0);
