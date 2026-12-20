-- Migration 2 : favoris, messages lus, modération, corrections de sécurité
create table admins (user_id uuid primary key references auth.users on delete cascade);
alter table admins enable row level security; -- aucune règle : invisible depuis le site

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from admins where user_id = auth.uid()) $$;

create table favoris (
  user_id uuid not null references profils on delete cascade,
  annonce_id uuid not null references annonces on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (user_id, annonce_id)
);
alter table favoris enable row level security;
create policy "mes favoris" on favoris for all using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table messages add column lu boolean not null default false;
create policy "marquer lu" on messages for update using (
  auteur_id <> auth.uid() and exists (select 1 from conversations c join annonces a on a.id = c.annonce_id
    where c.id = conversation_id and (c.acheteur_id = auth.uid() or a.vendeur_id = auth.uid())))
  with check (true);

-- Une annonce bloquée par la modération ne peut plus être remise en ligne par son auteur
drop policy "modifier mes annonces" on annonces;
create policy "modifier mes annonces" on annonces for update
  using (vendeur_id = auth.uid() and statut <> 'bloquee')
  with check (vendeur_id = auth.uid() and statut <> 'bloquee');
drop policy "mes annonces" on annonces;
create policy "mes annonces" on annonces for insert with check (vendeur_id = auth.uid() and statut in ('en_ligne','brouillon'));

-- On ne peut pas ouvrir une conversation sur sa propre annonce
drop policy "ouvrir conversation" on conversations;
create policy "ouvrir conversation" on conversations for insert with check (
  acheteur_id = auth.uid() and not exists (select 1 from annonces a where a.id = annonce_id and a.vendeur_id = auth.uid()));

-- Modération
create policy "admin lit tout" on annonces for select using (is_admin());
create policy "admin modere" on annonces for update using (is_admin()) with check (is_admin());
create policy "admin lit signalements" on signalements for select using (is_admin());
create policy "admin traite signalements" on signalements for update using (is_admin()) with check (is_admin());

-- Date de mise à jour automatique
create or replace function maj_date() returns trigger language plpgsql as
$$ begin new.mis_a_jour_le = now(); return new; end $$;
create trigger annonces_maj before update on annonces for each row execute function maj_date();

-- Les messages lus : seul le champ "lu" peut changer
create or replace function messages_seul_lu() returns trigger language plpgsql as
$$ begin
  if new.texte <> old.texte or new.auteur_id <> old.auteur_id or new.conversation_id <> old.conversation_id then
    raise exception 'modification interdite';
  end if; return new; end $$;
create trigger messages_maj before update on messages for each row execute function messages_seul_lu();
