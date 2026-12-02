-- Supabase owns the auth schema. Declared here only so sqlc can resolve the foreign keys.
create schema auth;
create table auth.users (id uuid primary key);
