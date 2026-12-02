-- Gives the API its own login that owns the cubby schema and can't reach other schemas.
-- Run it as postgres in the Supabase SQL editor. It's safe to run again, and it must be: whatever
-- postgres creates in cubby belongs to postgres until this script hands it over.
--
-- New database:
-- 1. Run this script. It creates cubby_api and the cubby schema.
-- 2. Run the migrations as postgres: the first one adds foreign keys to auth.users, which Supabase
--    won't let cubby_api do.
-- 3. Run this script again to hand the new tables to cubby_api.
-- 4. Give it a password: alter role cubby_api password '<password>';
--    A hex password (openssl rand -hex 32) needs no escaping in the connection URL.
-- 5. Point DATABASE_URL at it, in api/.env and on Render: the pooler in session mode (port 5432)
--    with the username cubby_api.<project-ref>. From then on, the API runs migrations as cubby_api.
--
-- A later migration that adds a foreign key to auth.users runs as postgres the same way (steps 2
-- and 3), before deploying.
begin;

do $$
begin
  if not exists (select from pg_roles where rolname = 'cubby_api') then
    create role cubby_api login;
  end if;
end $$;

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

-- cubby_api gets nothing in auth: Supabase won't let postgres share auth.users. The foreign keys
-- to auth.users that postgres created keep working, including deleting a user's data with them.

commit;
