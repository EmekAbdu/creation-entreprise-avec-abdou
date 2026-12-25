-- kbis-pascher.fr : base du site. Toutes les tables sont fermées au public : seul le serveur du site y accède.
create table if not exists comptes (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 254),
  nom text not null default '', entreprise text not null default '', siren text not null default '',
  cree_le timestamptz not null default now(), cgv_le timestamptz,
  client_stripe text unique, abonnement_stripe text, statut text not null default 'aucun',
  fin_essai timestamptz, fin_periode timestamptz, resiliation_prevue boolean not null default false,
  essai_utilise boolean not null default false, paiement_ouvert_le timestamptz, synchro_le timestamptz,
  bienvenue_le timestamptz, rappel_pour timestamptz
);
create table if not exists codes (
  id uuid primary key default gen_random_uuid(), email text not null, code_hash text not null,
  essais int not null default 0, profil jsonb, expire_le timestamptz not null, cree_le timestamptz not null default now()
);
create index if not exists codes_email on codes (email, cree_le desc);
create table if not exists sessions (
  hash text primary key, compte_id uuid not null references comptes(id) on delete cascade,
  cree_le timestamptz not null default now(), expire_le timestamptz not null
);
create index if not exists sessions_compte on sessions (compte_id);
create table if not exists alertes (
  compte_id uuid not null references comptes(id) on delete cascade, siren text not null check (siren ~ '^\d{9}$'),
  nom text not null default '', empreinte jsonb not null, depuis timestamptz not null default now(), verifie_le timestamptz not null default now(),
  primary key (compte_id, siren)
);
create index if not exists alertes_verif on alertes (verifie_le);
create table if not exists compteurs (cle text primary key, n int not null default 0, vus text[] not null default '{}', expire_le timestamptz not null);
create table if not exists journal (id bigint generated always as identity primary key, le timestamptz not null default now(), ligne text not null);
create table if not exists retractations (
  id bigint generated always as identity primary key, nom text not null check (length(nom) between 3 and 100), email text not null check (length(email) <= 254),
  achat date, recue_le timestamptz not null default now(), traitee boolean not null default false
);

alter table comptes enable row level security; alter table codes enable row level security; alter table sessions enable row level security;
alter table alertes enable row level security; alter table compteurs enable row level security; alter table journal enable row level security; alter table retractations enable row level security;

-- Limite anti-abus : vrai tant que le nombre maximum n'est pas dépassé
create or replace function compter(p_cle text, p_max int, p_secondes int) returns boolean language plpgsql set search_path = public as $$
declare v int;
begin
  insert into compteurs as c (cle, n, expire_le) values (p_cle, 1, now() + make_interval(secs => p_secondes))
  on conflict (cle) do update set n = case when c.expire_le < now() then 1 else c.n + 1 end,
    expire_le = case when c.expire_le < now() then excluded.expire_le else c.expire_le end
  returning n into v;
  return v <= p_max;
end $$;

-- Fiches gratuites : renvoie le nombre restant, ou -1 si la limite est atteinte. La même entreprise n'est comptée qu'une fois.
create or replace function consommer_fiche(p_cle text, p_siren text, p_max int, p_essai boolean) returns int language plpgsql set search_path = public as $$
declare v compteurs;
begin
  insert into compteurs (cle, n, expire_le) values (p_cle, 0, now() + interval '24 hours') on conflict (cle) do nothing;
  select * into v from compteurs where cle = p_cle for update;
  if v.expire_le < now() then update compteurs set n = 0, vus = '{}', expire_le = now() + interval '24 hours' where cle = p_cle returning * into v; end if;
  if p_siren = any(v.vus) then return p_max - v.n; end if;
  if v.n >= p_max then return -1; end if;
  if p_essai then return p_max - v.n; end if;
  update compteurs set n = n + 1, vus = vus || p_siren where cle = p_cle;
  return p_max - v.n - 1;
end $$;

-- Code de connexion : 5 essais au plus, utilisable une seule fois
create or replace function verifier_code(p_email text, p_hash text) returns jsonb language plpgsql set search_path = public as $$
declare v codes;
begin
  select * into v from codes where email = p_email order by cree_le desc limit 1 for update;
  if v.id is null or v.expire_le < now() then return jsonb_build_object('ok', false, 'motif', 'expire'); end if;
  if v.essais >= 5 then return jsonb_build_object('ok', false, 'motif', 'essais'); end if;
  if v.code_hash <> p_hash then update codes set essais = essais + 1 where id = v.id; return jsonb_build_object('ok', false, 'motif', 'faux'); end if;
  delete from codes where email = p_email;
  return jsonb_build_object('ok', true, 'profil', v.profil);
end $$;

revoke all on all tables in schema public from public;
revoke all on function compter(text,int,int), consommer_fiche(text,text,int,boolean), verifier_code(text,text) from public;
