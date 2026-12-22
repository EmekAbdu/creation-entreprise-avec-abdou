-- Migration 4 : numéro fiscal turc accepté, options payantes (toutavendre), paiements
alter table profils drop constraint if exists profils_siret_check;
alter table profils add constraint profils_siret_check check (siret is null or siret ~ '^[0-9]{10,14}$');

alter table annonces add column a_la_une_jusqu timestamptz;
alter table annonces add column urgent_jusqu timestamptz;
alter table annonces add column remontee_le timestamptz not null default now();
create index on annonces (site, statut, remontee_le desc);

-- Ces champs ne peuvent être changés que par le serveur (après paiement vérifié), jamais par l'utilisateur
create or replace function proteger_options() returns trigger language plpgsql as $$
begin
  if coalesce(current_setting('request.jwt.claims', true)::json->>'role', '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    if tg_op = 'INSERT' then
      new.a_la_une_jusqu := null; new.urgent_jusqu := null; new.remontee_le := now();
    else
      new.a_la_une_jusqu := old.a_la_une_jusqu; new.urgent_jusqu := old.urgent_jusqu; new.remontee_le := old.remontee_le;
    end if;
  end if;
  return new;
end $$;
create trigger annonces_options before insert or update on annonces for each row execute function proteger_options();

create table paiements (
  id uuid primary key default gen_random_uuid(),
  annonce_id uuid references annonces on delete set null,
  user_id uuid not null references auth.users on delete cascade,
  option text not null check (option in ('remontee','une_7j','une_30j','urgent')),
  montant_centimes integer not null check (montant_centimes > 0),
  stripe_session_id text unique,
  statut text not null default 'en_attente' check (statut in ('en_attente','paye','applique','echoue')),
  cree_le timestamptz not null default now(),
  applique_le timestamptz
);
alter table paiements enable row level security;
create policy "mes paiements" on paiements for select using (user_id = auth.uid());
create policy "admin lit paiements" on paiements for select using (is_admin());
-- aucune écriture depuis le navigateur : seul le serveur (clé secrète) crée et met à jour les paiements
