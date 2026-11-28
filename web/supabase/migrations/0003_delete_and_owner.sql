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
