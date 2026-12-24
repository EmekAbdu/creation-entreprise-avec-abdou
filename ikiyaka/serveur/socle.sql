-- Socle commun : comptes, sessions, fichiers, rôle « authenticated » soumis aux règles de sécurité par ligne.
-- Relançable sans danger : rien n'est effacé.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
do $$ begin execute format('grant authenticated to %I', current_user); end $$;

create schema if not exists auth;
create schema if not exists storage;
revoke all on schema auth, storage from public;
grant usage on schema auth, storage, public to authenticated;

create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  password_hash text,
  meta jsonb not null default '{}',
  email_confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create table if not exists auth.sessions (
  token_hash text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists sessions_user_idx on auth.sessions(user_id);
create table if not exists auth.tokens (
  token_hash text primary key,
  kind text not null check (kind in ('signup','reset','login')),
  email text not null,
  user_id uuid references auth.users(id) on delete cascade,
  payload jsonb,
  expires_at timestamptz not null
);
create index if not exists tokens_email_idx on auth.tokens(email);
create table if not exists auth.limits (
  key text primary key,
  window_start timestamptz not null default now(),
  count int not null default 0
);

create or replace function auth.uid() returns uuid language sql stable set search_path = '' as
$$ select nullif(current_setting('app.uid', true), '')::uuid $$;
grant execute on function auth.uid() to authenticated;

create table if not exists storage.objects (
  bucket_id text not null,
  name text not null,
  content_type text not null,
  size int not null,
  data bytea not null,
  created_at timestamptz not null default now(),
  primary key (bucket_id, name)
);
alter table storage.objects alter column data set storage external;
alter table storage.objects enable row level security;
grant select, insert, delete on storage.objects to authenticated;
create or replace function storage.foldername(name text) returns text[] language sql immutable set search_path = '' as
$$ select (string_to_array(name, '/'))[1 : array_length(string_to_array(name, '/'), 1) - 1] $$;
grant execute on function storage.foldername(text) to authenticated;

-- Personne d'autre que le serveur n'accède aux comptes
alter table auth.users enable row level security;
alter table auth.sessions enable row level security;
alter table auth.tokens enable row level security;
alter table auth.limits enable row level security;

-- La suppression d'un compte efface aussi ses fichiers, quoi qu'il arrive côté navigateur
create or replace function storage.effacer_fichiers() returns trigger language plpgsql security definer set search_path = '' as
$$ begin delete from storage.objects where starts_with(name, old.id::text || '/'); return old; end $$;
drop trigger if exists effacer_fichiers on auth.users;
create trigger effacer_fichiers after delete on auth.users for each row execute function storage.effacer_fichiers();
