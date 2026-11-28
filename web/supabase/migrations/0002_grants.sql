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
