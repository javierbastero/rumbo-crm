-- Rumbo CRM: esquema Postgres (Supabase). Primera migración.
-- Multi-empresa: cada fila lleva org_id. Acceso con Row Level Security:
-- un usuario ve y toca solo las filas de las organizaciones de las que es miembro.
-- Todas las horas en timestamptz (UTC). Dinero en céntimos (bigint) + moneda.

-- En Supabase las extensiones viven en el esquema "extensions".
create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- unaccent() no es IMMUTABLE y Postgres no deja usarla en índices: envoltorio fijo.
create or replace function f_unaccent(text) returns text
language sql immutable parallel safe strict as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, $1) $$;

-- Clave de comparación de nombres de empresa: sin mayúsculas, acentos, puntos ni comas.
-- "Acme, S.L." = "acme sl". Igual que sameCompanyName() en web/src/lib/rules.ts.
create or replace function company_key(text) returns text
language sql immutable parallel safe strict as $$
  select trim(regexp_replace(regexp_replace(lower(public.f_unaccent($1)), '[.,]', '', 'g'), '\s+', ' ', 'g'))
$$;

-- ------------------------------------------------------------ organizaciones y usuarios

create table orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  currency text not null default 'EUR' check (char_length(currency) = 3),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Perfil público de cada usuario de Supabase Auth.
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table memberships (
  org_id uuid not null references orgs(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('admin','member')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index on memberships (user_id);

create or replace function is_member(o uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships m where m.org_id = o and m.user_id = auth.uid());
$$;

create or replace function is_admin(o uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships m where m.org_id = o and m.user_id = auth.uid() and m.role = 'admin');
$$;

-- Invitaciones: un admin invita un correo; al registrarse con él, entra en la empresa.
create table invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  email text not null check (email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
  role text not null default 'member' check (role in ('admin','member')),
  invited_by uuid references profiles(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index on invitations (org_id);
create unique index invitations_pending_unique on invitations (org_id, lower(email)) where accepted_at is null;

-- ------------------------------------------------------------ embudo

create table stages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  name text not null,
  position int not null,
  probability int not null check (probability between 0 and 100),
  category text not null check (category in ('open','won','lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, position)
);

-- ------------------------------------------------------------ cuentas y contactos

create table accounts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  owner_id uuid references profiles(id) on delete set null,
  name text not null check (char_length(trim(name)) > 0),
  website text, phone text, industry text,
  employees int check (employees >= 0),
  annual_revenue_cents bigint check (annual_revenue_cents >= 0),
  street text, city text, state text, postal_code text, country text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on accounts (org_id, owner_id);
create index on accounts (org_id, updated_at desc);
-- Un nombre de empresa por organización (sin distinguir mayúsculas ni acentos):
-- es lo que permite a la conversión reutilizar la cuenta en vez de duplicarla.
create unique index accounts_org_name_unique on accounts (org_id, company_key(name));

create table contacts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  owner_id uuid references profiles(id) on delete set null,
  account_id uuid references accounts(id) on delete set null,
  first_name text, last_name text not null check (char_length(trim(last_name)) > 0),
  title text, email text, phone text, mobile text, lead_source text,
  street text, city text, state text, postal_code text, country text,
  description text,
  email_opt_out boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on contacts (org_id, account_id);
create index on contacts (org_id, owner_id);
create index on contacts (org_id, lower(email));

-- ------------------------------------------------------------ oportunidades

create table deals (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  owner_id uuid references profiles(id) on delete set null,
  account_id uuid references accounts(id) on delete set null,
  contact_id uuid references contacts(id) on delete set null,
  stage_id uuid not null references stages(id) on delete restrict,
  name text not null check (char_length(trim(name)) > 0),
  amount_cents bigint not null default 0 check (amount_cents >= 0),
  currency text not null default 'EUR',
  closing_date date not null,
  lead_source text, next_step text, description text,
  lost_reason text,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on deals (org_id, stage_id);
create index on deals (org_id, owner_id);
create index on deals (org_id, closing_date);
create index on deals (account_id);
create index on deals (contact_id);

create table stage_changes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  deal_id uuid not null references deals(id) on delete cascade,
  from_stage_id uuid references stages(id) on delete set null,
  to_stage_id uuid not null references stages(id) on delete restrict,
  changed_by uuid references profiles(id) on delete set null,
  changed_at timestamptz not null default now()
);
create index on stage_changes (deal_id, changed_at desc);

-- ------------------------------------------------------------ leads

create table leads (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  owner_id uuid references profiles(id) on delete set null,
  salutation text, first_name text,
  last_name text not null check (char_length(trim(last_name)) > 0),
  company text not null check (char_length(trim(company)) > 0),
  title text, email text, phone text, mobile text, website text,
  lead_source text,
  status text not null default 'new'
    check (status in ('new','contacted','qualified','unqualified','converted')),
  industry text,
  rating text check (rating in ('hot','warm','cold')),
  employees int check (employees >= 0),
  annual_revenue_cents bigint check (annual_revenue_cents >= 0),
  street text, city text, state text, postal_code text, country text,
  description text,
  email_opt_out boolean not null default false,
  converted_at timestamptz,
  converted_contact_id uuid references contacts(id) on delete set null,
  converted_account_id uuid references accounts(id) on delete set null,
  converted_deal_id uuid references deals(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint converted_consistent check (
    (status = 'converted') = (converted_at is not null)
  )
);
create index on leads (org_id, status);
create index on leads (org_id, owner_id);
create index on leads (org_id, updated_at desc);
create index on leads (org_id, lower(email));

-- ------------------------------------------------------------ actividades y notas

-- Relación polimórfica: related_type + related_id. Sin clave foránea (apunta a
-- cuatro tablas); el borrado de un registro borra sus actividades y notas por trigger.
create table activities (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  owner_id uuid references profiles(id) on delete set null,
  type text not null check (type in ('task','call','meeting')),
  subject text not null check (char_length(trim(subject)) > 0),
  related_type text not null check (related_type in ('lead','contact','account','deal')),
  related_id uuid not null,
  priority text check (priority in ('low','normal','high')),
  due_at timestamptz,
  start_at timestamptz,
  end_at timestamptz,
  location text,
  call_direction text check (call_direction in ('inbound','outbound')),
  call_duration_min int check (call_duration_min >= 0),
  call_result text,
  description text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint meeting_times check (type <> 'meeting' or (start_at is not null and end_at is not null and end_at > start_at)),
  constraint call_fields check (type = 'call' or (call_direction is null and call_duration_min is null))
);
create index on activities (org_id, related_type, related_id);
create index on activities (org_id, owner_id, completed_at);
create index on activities (org_id, due_at);

create table notes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  owner_id uuid references profiles(id) on delete set null,
  related_type text not null check (related_type in ('lead','contact','account','deal')),
  related_id uuid not null,
  body text not null check (char_length(trim(body)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on notes (org_id, related_type, related_id, created_at desc);

create or replace function delete_related() returns trigger language plpgsql as $$
begin
  delete from activities where related_type = tg_argv[0] and related_id = old.id;
  delete from notes where related_type = tg_argv[0] and related_id = old.id;
  return old;
end $$;
create trigger leads_cleanup after delete on leads for each row execute function delete_related('lead');
create trigger contacts_cleanup after delete on contacts for each row execute function delete_related('contact');
create trigger accounts_cleanup after delete on accounts for each row execute function delete_related('account');
create trigger deals_cleanup after delete on deals for each row execute function delete_related('deal');

-- ------------------------------------------------------------ búsqueda global

create index leads_search on leads using gin (lower(f_unaccent(coalesce(first_name,'') || ' ' || last_name || ' ' || company || ' ' || coalesce(email,''))) extensions.gin_trgm_ops);
create index contacts_search on contacts using gin (lower(f_unaccent(coalesce(first_name,'') || ' ' || last_name || ' ' || coalesce(email,''))) extensions.gin_trgm_ops);
create index accounts_search on accounts using gin (lower(f_unaccent(name)) extensions.gin_trgm_ops);
create index deals_search on deals using gin (lower(f_unaccent(name)) extensions.gin_trgm_ops);

-- Una actividad o nota solo puede colgar de un registro de su misma empresa.
create or replace function check_related() returns trigger
language plpgsql security definer set search_path = public as $$
declare found_org uuid;
begin
  execute format('select org_id from %I where id = $1',
    case new.related_type when 'lead' then 'leads' when 'contact' then 'contacts'
      when 'account' then 'accounts' else 'deals' end)
    into found_org using new.related_id;
  if found_org is null or found_org <> new.org_id then
    raise exception 'RELATED_NOT_FOUND';
  end if;
  return new;
end $$;
create trigger activities_related before insert or update of related_type, related_id on activities
  for each row execute function check_related();
create trigger notes_related before insert or update of related_type, related_id on notes
  for each row execute function check_related();

-- Una oportunidad solo puede usar etapas, cuentas y contactos de su empresa (y un contacto, su cuenta).
create or replace function check_same_org() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'deals' then
    if not exists (select 1 from stages where id = new.stage_id and org_id = new.org_id) then
      raise exception 'WRONG_ORG';
    end if;
  end if;
  if new.account_id is not null
     and not exists (select 1 from accounts where id = new.account_id and org_id = new.org_id) then
    raise exception 'WRONG_ORG';
  end if;
  if tg_table_name = 'deals' then
    if new.contact_id is not null
       and not exists (select 1 from contacts where id = new.contact_id and org_id = new.org_id) then
      raise exception 'WRONG_ORG';
    end if;
  end if;
  return new;
end $$;
create trigger deals_same_org before insert or update of stage_id, account_id, contact_id, org_id on deals
  for each row execute function check_same_org();
create trigger contacts_same_org before insert or update of account_id, org_id on contacts
  for each row execute function check_same_org();

-- ------------------------------------------------------------ updated_at

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['orgs','profiles','stages','accounts','contacts','deals','leads','activities','notes'] loop
    execute format('create trigger %I_touch before update on %I for each row execute function touch_updated_at()', t, t);
  end loop;
end $$;

-- ------------------------------------------------------------ conversión de lead (atómica)

-- Crea o reutiliza cuenta y contacto, crea la oportunidad opcional y marca el lead.
-- Todo en una transacción: o se hace entero o no se hace nada.
create or replace function convert_lead(
  p_lead_id uuid,
  p_create_deal boolean,
  p_deal_name text,
  p_deal_amount_cents bigint,
  p_deal_closing_date date,
  p_deal_stage_id uuid
) returns jsonb language plpgsql security invoker as $$
declare
  l leads%rowtype;
  v_account uuid; v_contact uuid; v_deal uuid;
begin
  select * into l from leads where id = p_lead_id for update;
  if not found then raise exception 'LEAD_NOT_FOUND'; end if;
  if l.converted_at is not null then raise exception 'ALREADY_CONVERTED'; end if;

  select id into v_account from accounts
    where org_id = l.org_id and company_key(name) = company_key(l.company);
  if v_account is null then
    insert into accounts (org_id, owner_id, name, website, phone, industry, employees,
      annual_revenue_cents, street, city, state, postal_code, country)
    values (l.org_id, l.owner_id, l.company, l.website, l.phone, l.industry, l.employees,
      l.annual_revenue_cents, l.street, l.city, l.state, l.postal_code, l.country)
    returning id into v_account;
  end if;

  if l.email is not null then
    select id into v_contact from contacts where org_id = l.org_id and lower(email) = lower(l.email) limit 1;
  end if;
  if v_contact is null then
    insert into contacts (org_id, owner_id, account_id, first_name, last_name, title, email,
      phone, mobile, lead_source, street, city, state, postal_code, country, email_opt_out)
    values (l.org_id, l.owner_id, v_account, l.first_name, l.last_name, l.title, l.email,
      l.phone, l.mobile, l.lead_source, l.street, l.city, l.state, l.postal_code, l.country, l.email_opt_out)
    returning id into v_contact;
  else
    update contacts set account_id = v_account where id = v_contact and account_id is null;
  end if;

  if p_create_deal then
    insert into deals (org_id, owner_id, account_id, contact_id, stage_id, name,
      amount_cents, closing_date, lead_source)
    values (l.org_id, l.owner_id, v_account, v_contact, p_deal_stage_id, p_deal_name,
      coalesce(p_deal_amount_cents, 0), p_deal_closing_date, l.lead_source)
    returning id into v_deal;
    insert into stage_changes (org_id, deal_id, from_stage_id, to_stage_id, changed_by)
    values (l.org_id, v_deal, null, p_deal_stage_id, auth.uid());
  end if;

  -- Las actividades y notas del lead pasan al contacto.
  update activities set related_type = 'contact', related_id = v_contact
    where related_type = 'lead' and related_id = l.id;
  update notes set related_type = 'contact', related_id = v_contact
    where related_type = 'lead' and related_id = l.id;

  update leads set status = 'converted', converted_at = now(),
    converted_account_id = v_account, converted_contact_id = v_contact, converted_deal_id = v_deal
    where id = l.id;

  return jsonb_build_object('account_id', v_account, 'contact_id', v_contact, 'deal_id', v_deal);
end $$;

-- ------------------------------------------------------------ alta de usuarios y empresas

-- Cada usuario nuevo de Supabase Auth recibe su perfil.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, email)
  values (new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    new.email);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Crea la empresa del usuario (queda como admin) con el embudo por defecto.
create or replace function create_org(p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_org uuid;
begin
  if auth.uid() is null then raise exception 'NOT_SIGNED_IN'; end if;
  if char_length(trim(coalesce(p_name, ''))) = 0 then raise exception 'NAME_REQUIRED'; end if;
  if exists (select 1 from memberships where user_id = auth.uid()) then raise exception 'ALREADY_MEMBER'; end if;
  insert into orgs (name) values (trim(p_name)) returning id into v_org;
  insert into memberships (org_id, user_id, role) values (v_org, auth.uid(), 'admin');
  insert into stages (org_id, name, position, probability, category) values
    (v_org, 'Calificación', 1, 10, 'open'),
    (v_org, 'Análisis de necesidades', 2, 25, 'open'),
    (v_org, 'Propuesta', 3, 50, 'open'),
    (v_org, 'Negociación', 4, 75, 'open'),
    (v_org, 'Ganada', 5, 100, 'won'),
    (v_org, 'Perdida', 6, 0, 'lost');
  return v_org;
end $$;

-- Acepta la invitación pendiente para el correo (ya confirmado) del usuario.
create or replace function accept_invitations() returns int
language plpgsql security definer set search_path = public as $$
declare v_email text; inv record;
begin
  if auth.uid() is null then return 0; end if;
  if exists (select 1 from memberships where user_id = auth.uid()) then return 0; end if;
  select email into v_email from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if v_email is null then return 0; end if;
  select * into inv from invitations
    where lower(email) = lower(v_email) and accepted_at is null order by created_at limit 1;
  if not found then return 0; end if;
  insert into memberships (org_id, user_id, role) values (inv.org_id, auth.uid(), inv.role)
    on conflict do nothing;
  update invitations set accepted_at = now() where id = inv.id;
  return 1;
end $$;

revoke execute on function create_org(text) from anon, public;
grant execute on function create_org(text) to authenticated;
revoke execute on function accept_invitations() from anon, public;
grant execute on function accept_invitations() to authenticated;

-- ------------------------------------------------------------ Row Level Security

do $$ declare t text; begin
  foreach t in array array['stages','accounts','contacts','deals','stage_changes','leads','activities','notes'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I_member on %I for all using (is_member(org_id)) with check (is_member(org_id))', t, t);
  end loop;
end $$;

alter table orgs enable row level security;
create policy orgs_member_read on orgs for select using (is_member(id));
create policy orgs_admin_update on orgs for update using (
  exists (select 1 from memberships m where m.org_id = id and m.user_id = auth.uid() and m.role = 'admin'));

alter table memberships enable row level security;
create policy memberships_read on memberships for select using (is_member(org_id));
-- Altas solo por create_org() / accept_invitations(). Un admin puede quitar a otros, no a sí mismo.
create policy memberships_admin_delete on memberships for delete
  using (is_admin(org_id) and user_id <> auth.uid());

alter table invitations enable row level security;
create policy invitations_read on invitations for select using (is_member(org_id));
create policy invitations_admin_insert on invitations for insert with check (is_admin(org_id));
create policy invitations_admin_delete on invitations for delete using (is_admin(org_id));

alter table profiles enable row level security;
create policy profiles_read on profiles for select using (
  id = auth.uid() or exists (
    select 1 from memberships a join memberships b on a.org_id = b.org_id
    where a.user_id = auth.uid() and b.user_id = profiles.id));
create policy profiles_self_update on profiles for update using (id = auth.uid());
-- Rumbo: permisos explícitos para usuarios con sesión.
-- Los proyectos nuevos de Supabase ya no conceden permisos automáticos a las
-- tablas de "public". Aquí se dan solo al rol "authenticated" (nunca a "anon");
-- qué filas ve cada persona lo sigue decidiendo la seguridad por filas (RLS).

grant usage on schema public to authenticated;
grant usage on schema extensions to authenticated;

grant select, insert, update, delete on
  orgs, profiles, memberships, invitations, stages, accounts, contacts,
  deals, stage_changes, leads, activities, notes
to authenticated;

grant execute on function
  public.f_unaccent(text),
  public.company_key(text),
  public.is_member(uuid),
  public.is_admin(uuid),
  public.convert_lead(uuid, boolean, text, bigint, date, uuid),
  public.create_org(text),
  public.accept_invitations()
to authenticated;
grant execute on function extensions.unaccent(regdictionary, text) to authenticated;

-- Sin sesión: nada.
revoke all on
  orgs, profiles, memberships, invitations, stages, accounts, contacts,
  deals, stage_changes, leads, activities, notes
from anon;
revoke execute on function public.convert_lead(uuid, boolean, text, bigint, date, uuid) from anon, public;
-- Rumbo: quién puede borrar y a quién se puede asignar un registro.
-- - Cualquiera del equipo ve, crea y edita (como antes).
-- - Borrar leads, contactos, empresas y oportunidades: solo quien lo tiene
--   asignado o un administrador.
-- - El propietario de un registro tiene que ser alguien de la misma empresa.

do $$ declare t text; begin
  foreach t in array array['leads','contacts','accounts','deals'] loop
    execute format('drop policy if exists %I_member on %I', t, t);
    execute format('create policy %I_select on %I for select using (is_member(org_id))', t, t);
    execute format('create policy %I_insert on %I for insert with check (is_member(org_id))', t, t);
    execute format('create policy %I_update on %I for update using (is_member(org_id)) with check (is_member(org_id))', t, t);
    execute format('create policy %I_delete on %I for delete using (is_member(org_id) and (owner_id = auth.uid() or is_admin(org_id)))', t, t);
  end loop;
end $$;

create or replace function check_owner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.owner_id is not null
     and not exists (select 1 from memberships where org_id = new.org_id and user_id = new.owner_id) then
    raise exception 'OWNER_NOT_IN_ORG';
  end if;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['leads','contacts','accounts','deals','activities','notes'] loop
    execute format('drop trigger if exists %I_owner on %I', t, t);
    execute format('create trigger %I_owner before insert or update of owner_id, org_id on %I for each row execute function check_owner()', t, t);
  end loop;
end $$;
