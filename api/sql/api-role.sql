-- One-time setup: give the API its own login that owns the cubby schema and can't reach other schemas.
-- 1. Run this as postgres in the Supabase SQL editor.
-- 2. Give it a password: alter role cubby_api password '<password>';
--    A hex password (openssl rand -hex 32) needs no escaping in the connection URL.
-- 3. Point DATABASE_URL at it, in api/.env and on Render: the pooler in session mode (port 5432)
--    with the username cubby_api.<project-ref>.
begin;

create role cubby_api login;

-- Lets the current user hand cubby objects over to cubby_api.
grant cubby_api to current_user;

create schema if not exists cubby;
alter schema cubby owner to cubby_api;
do $$
declare r record;
begin
  -- Changing a table's owner also moves its indexes and sequences.
  for r in select c.oid::regclass as name from pg_class c
           join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'cubby' and c.relkind = 'r' loop
    execute format('alter table %s owner to cubby_api', r.name);
  end loop;
  for r in select t.oid::regtype as name from pg_type t
           join pg_namespace n on n.oid = t.typnamespace
           where n.nspname = 'cubby' and t.typtype = 'e' loop
    execute format('alter type %s owner to cubby_api', r.name);
  end loop;
  for r in select p.oid::regprocedure as name from pg_proc p
           join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'cubby' loop
    execute format('alter function %s owner to cubby_api', r.name);
  end loop;
end $$;

-- The only thing it needs outside cubby: linking goals, progress and settings to Supabase users.
grant usage on schema auth to cubby_api;
grant references (id) on auth.users to cubby_api;

-- A grant the current user can't pass on only warns, so check it took before committing.
do $$
begin
  if not has_column_privilege('cubby_api', 'auth.users', 'id', 'references') then
    raise exception 'cubby_api could not be given references on auth.users';
  end if;
end $$;

commit;
