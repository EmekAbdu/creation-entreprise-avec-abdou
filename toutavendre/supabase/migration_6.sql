-- Migration 6 : photos supplémentaires payantes, annonces professionnelles payantes (60 jours), forfait mensuel, factures
-- Les prix sont dans la table categories : une seule source pour le site, le serveur et les contrôles.
-- GelSendeSat n'est pas concerné (prix à 0, annonces sans date de fin).

-- 1. Prix par catégorie, en centimes
alter table categories add column prix_photos integer not null default 0 check (prix_photos >= 0); -- particulier : 10 photos de plus
alter table categories add column prix_pro integer not null default 0 check (prix_pro >= 0);       -- professionnel : une annonce, 60 jours
update categories set
  prix_photos = case slug when 'immobilier' then 990 when 'vehicules' then 490
                          when 'services' then 190 when 'emploi' then 190 when 'divers' then 190 when 'materiel-pro' then 190 else 0 end,
  prix_pro    = case slug when 'immobilier' then 1490 when 'vehicules' then 990
                          when 'services' then 490 when 'emploi' then 490 when 'materiel-pro' then 490 else 190 end
where site = 'toutavendre';

-- 2. Diffusion des annonces
-- expire_le : vide = annonce de particulier, sans date de fin ; date passée = annonce de professionnel à payer ou à renouveler
alter table annonces add column expire_le timestamptz;
alter table annonces add column photos_payees integer not null default 0;
alter table annonces add column insertion_payee integer not null default 0;
alter table annonces add column forfait boolean not null default false;
alter table annonces add column offerte boolean not null default false;  -- dernière publication gratuite (lancement) : remise de bienvenue sur la suivante
alter table annonces add column rappel_le timestamptz;                   -- e-mail « votre annonce arrive à échéance » déjà envoyé
create index on annonces (vendeur_id, forfait);

-- 3. Réglages : offre de lancement (annonces des professionnels gratuites jusqu'au seuil)
create table reglages (
  site site_code primary key,
  lancement boolean not null default true,
  lancement_seuil integer not null default 500 check (lancement_seuil between 0 and 1000000),
  forfait_max integer not null default 200 check (forfait_max > 0),
  remise integer not null default 20 check (remise between 0 and 90), -- en %, première publication payante après une publication offerte
  entretien_le timestamptz not null default '2000-01-01'
);
insert into reglages (site) values ('toutavendre');
alter table reglages enable row level security;
create policy "reglages lisibles" on reglages for select using (true);
create policy "admin change les reglages" on reglages for update using (is_admin()) with check (is_admin());
revoke insert, update, delete on reglages from anon, authenticated;
grant update (lancement, lancement_seuil, remise) on reglages to authenticated;

-- Prix à payer pour publier cette annonce, remise de bienvenue comprise (lu par le site et par le serveur)
create or replace function prix_publication(a annonces) returns integer
language sql stable set search_path = public as $$
  select case when a.expire_le is null then 0
              when a.offerte then greatest(50, round(c.prix_pro * (100 - r.remise) / 100.0)::int) else c.prix_pro end
  from categories c, reglages r where c.id = a.categorie_id and r.site = a.site
$$;

-- 4. Forfait mensuel des professionnels
create table forfaits (
  user_id uuid primary key references auth.users on delete cascade,
  stripe_abonnement text not null unique,
  stripe_client text,
  statut text not null default 'actif' check (statut in ('actif','impaye','termine')),
  fin timestamptz not null,
  arret_prevu boolean not null default false,
  maj_le timestamptz not null default now()
);
alter table forfaits enable row level security;
create policy "mon forfait" on forfaits for select using (user_id = auth.uid() or is_admin());
revoke insert, update, delete on forfaits from anon, authenticated;

-- 5. Paiements et factures (une facture se garde 10 ans : elle survit à la suppression du compte)
alter table paiements drop constraint paiements_option_check;
alter table paiements add constraint paiements_option_check check (option in ('remontee','une_7j','une_30j','urgent','photos','insertion','forfait'));
alter table paiements alter column user_id drop not null;
alter table paiements drop constraint paiements_user_id_fkey;
alter table paiements add constraint paiements_user_id_fkey foreign key (user_id) references auth.users on delete set null;
alter table paiements add column details jsonb;
alter table paiements add column stripe_facture text unique;
alter table paiements add column facture_no text unique;
alter table paiements add column facture_lignes jsonb;
alter table paiements add column client_nom text;
alter table paiements add column client_siret text;
alter table paiements add column client_contact text;
alter table paiements add column client_adresse text;
revoke insert, update, delete on paiements from anon, authenticated;

create table compteur_factures (annee integer primary key, dernier integer not null);
alter table compteur_factures enable row level security;
revoke all on compteur_factures from anon, authenticated;

-- 6. Photos : 'a_payer' = envoyée mais au-delà des photos gratuites ; privée tant que le pack n'est pas payé
alter table photos drop constraint photos_verif_check;
alter table photos add constraint photos_verif_check check (verif in ('attente','doute','refusee','validee','a_payer'));
alter table photos add column cree_le timestamptz not null default now();

create or replace function photos_max(p_pro boolean, p_payees integer, p_categorie integer) returns integer
language sql stable set search_path = public as $$
  select case when p_pro or c.prix_photos = 0 or p_payees >= c.prix_photos then 15 else 5 end from categories c where c.id = p_categorie
$$;

drop trigger photos_verif on photos;
drop function proteger_photo();
drop function verifier_ajout_photo(uuid);

create or replace function verifier_ajout_photo(p_annonce uuid) returns text
language plpgsql security definer set search_path = public as $$
declare a annonces; v_total int; v_libres int;
begin
  select * into a from annonces where id = p_annonce and vendeur_id = auth.uid() for update;
  if a.id is null then raise exception 'annonce introuvable'; end if;
  if a.site <> 'toutavendre' then return 'validee'; end if;
  select count(*), count(*) filter (where verif <> 'a_payer') into v_total, v_libres from photos where annonce_id = p_annonce;
  if v_total >= 15 then raise exception 'limite_photos'; end if;
  if v_libres < photos_max(a.expire_le is not null, a.photos_payees, a.categorie_id) then return 'attente'; end if;
  return 'a_payer';
end $$;

create or replace function proteger_photo() returns trigger language plpgsql as $$
begin
  if est_serveur() then return new; end if;
  if tg_op = 'INSERT' then
    if new.chemin not like auth.uid()::text || '/%' or new.chemin like '%..%' then raise exception 'chemin de photo refusé'; end if;
    new.verif := verifier_ajout_photo(new.annonce_id);
    new.motif := null; new.verif_le := null; new.cree_le := now();
  else
    new.id := old.id; new.annonce_id := old.annonce_id; new.chemin := old.chemin; new.cree_le := old.cree_le;
    new.verif := old.verif; new.motif := old.motif; new.verif_le := old.verif_le;
  end if;
  return new;
end $$;
create trigger photos_verif before insert or update on photos for each row execute function proteger_photo();

-- Fait passer en vérification les photos « à payer » qui sont maintenant permises (pack payé, catégorie gratuite, photo retirée)
create or replace function liberer_photos(p_annonce uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare a annonces; v_libres int; n int;
begin
  select * into a from annonces where id = p_annonce for update;
  if a.id is null or a.site <> 'toutavendre' then return 0; end if;
  select count(*) into v_libres from photos where annonce_id = p_annonce and verif <> 'a_payer';
  update photos set verif = 'attente' where id in (
    select id from photos where annonce_id = p_annonce and verif = 'a_payer' order by ordre, cree_le, id
    limit greatest(0, photos_max(a.expire_le is not null, a.photos_payees, a.categorie_id) - v_libres));
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function liberer_photos(uuid) from public, anon, authenticated;
grant execute on function liberer_photos(uuid) to service_role;

-- 7. Ce que l'auteur ne peut pas changer lui-même, et changement de catégorie
create or replace function proteger_diffusion() returns trigger language plpgsql as $$
declare v_max int; v_nb int; v_prix int;
begin
  if est_serveur() then return new; end if;
  if not exists (select 1 from categories c where c.id = new.categorie_id and c.site = new.site) then raise exception 'categorie_invalide'; end if;
  if tg_op = 'INSERT' then
    new.photos_payees := 0; new.insertion_payee := 0; new.forfait := false; new.offerte := false; new.rappel_le := null;
    new.expire_le := case when new.site = 'toutavendre' and exists (select 1 from profils p where p.id = new.vendeur_id and p.pro)
                          then timestamptz '1970-01-01 00:00:00+00' else null end;
    return new;
  end if;
  new.expire_le := old.expire_le; new.photos_payees := old.photos_payees; new.insertion_payee := old.insertion_payee; new.forfait := old.forfait;
  new.offerte := old.offerte; new.rappel_le := old.rappel_le;
  if new.site = 'toutavendre' and new.categorie_id <> old.categorie_id then
    select prix_pro into v_prix from categories where id = new.categorie_id;
    if old.insertion_payee > 0 and not old.forfait and old.expire_le > now() and v_prix > old.insertion_payee then raise exception 'categorie_payee'; end if;
    v_max := photos_max(old.expire_le is not null, old.photos_payees, new.categorie_id);
    select count(*) into v_nb from photos where annonce_id = old.id and verif <> 'a_payer';
    if v_nb > v_max then raise exception 'limite_photos_categorie'; end if;
  end if;
  -- Forfait : pas plus de 200 annonces en ligne en même temps, même en remettant d'anciennes annonces en ligne
  if new.forfait and new.statut = 'en_ligne' and old.statut <> 'en_ligne' and new.expire_le > now() then
    perform pg_advisory_xact_lock(hashtext(new.vendeur_id::text));
    if (select count(*) from annonces where vendeur_id = new.vendeur_id and forfait and statut = 'en_ligne' and expire_le > now())
       >= (select forfait_max from reglages where site = new.site) then raise exception 'limite_forfait'; end if;
  end if;
  return new;
end $$;
create trigger annonces_diffusion before insert or update on annonces for each row execute function proteger_diffusion();

-- 8. Mise en ligne d'une annonce de professionnel : lancement gratuit, sinon forfait, sinon paiement
create or replace function mettre_en_ligne(p_annonce uuid) returns text
language plpgsql security definer set search_path = public as $$
declare a annonces; r reglages; f forfaits; v_premiere boolean;
begin
  select * into a from annonces where id = p_annonce and vendeur_id = auth.uid() for update;
  if a.id is null then raise exception 'annonce introuvable'; end if;
  if a.expire_le is null then return 'gratuite'; end if;
  -- Renouvellement possible dans les 7 derniers jours (les annonces d'un forfait se prolongent toutes seules)
  if a.expire_le > now() + interval '7 days' or (a.forfait and a.expire_le > now()) then return 'active'; end if;
  if a.statut <> 'en_ligne' then raise exception 'annonce pas en ligne'; end if;
  v_premiere := a.expire_le < timestamptz '1971-01-01';

  select * into r from reglages where site = a.site for update;
  if r.lancement then
    if (select count(*) from annonces where site = a.site and statut = 'en_ligne' and verif = 'validee' and (expire_le is null or expire_le > now())) < r.lancement_seuil then
      update annonces set expire_le = greatest(expire_le, now()) + interval '60 days', forfait = false, insertion_payee = 0, offerte = true, rappel_le = null,
        remontee_le = case when v_premiere then now() else remontee_le end where id = a.id;
      return 'lancement';
    end if;
    update reglages set lancement = false where site = a.site; -- seuil atteint : l'offre s'arrête pour de bon
  end if;

  perform pg_advisory_xact_lock(hashtext(a.vendeur_id::text));
  select * into f from forfaits where user_id = a.vendeur_id and fin > now();
  if f.user_id is not null then
    if (select count(*) from annonces where vendeur_id = a.vendeur_id and forfait and statut = 'en_ligne' and expire_le > now()) >= r.forfait_max then return 'forfait_plein'; end if;
    update annonces set expire_le = greatest(f.fin, expire_le), forfait = true, offerte = false, rappel_le = null, remontee_le = case when v_premiere then now() else remontee_le end where id = a.id;
    return 'forfait';
  end if;
  return 'a_payer';
end $$;
revoke execute on function mettre_en_ligne(uuid) from public, anon;
grant execute on function mettre_en_ligne(uuid) to authenticated;

-- 9. Application d'un paiement confirmé par Stripe : tout se fait en une fois, et une seule fois
create or replace function appliquer_paiement(p_paiement uuid) returns text
language plpgsql security definer set search_path = public as $$
declare p paiements; v_nom text; v_siret text; n int; v_annee int := extract(year from now() at time zone 'Europe/Paris');
begin
  select * into p from paiements where id = p_paiement for update;
  if p.id is null then raise exception 'paiement introuvable'; end if;
  if p.statut = 'applique' then return 'applique'; end if;

  if p.option = 'remontee' then
    update annonces set remontee_le = now() where id = p.annonce_id;
  elsif p.option = 'urgent' then
    update annonces set remontee_le = now(), urgent_jusqu = greatest(coalesce(urgent_jusqu, now()), now()) + interval '30 days' where id = p.annonce_id;
  elsif p.option in ('une_7j', 'une_30j') then
    update annonces set remontee_le = now(), a_la_une_jusqu = greatest(coalesce(a_la_une_jusqu, now()), now()) + (case p.option when 'une_7j' then 7 else 30 end) * interval '1 day' where id = p.annonce_id;
  elsif p.option = 'photos' then
    update annonces set photos_payees = greatest(photos_payees, p.montant_centimes) where id = p.annonce_id;
    perform liberer_photos(p.annonce_id);
  elsif p.option = 'insertion' then
    -- details : [{a: annonce, c: catégorie au moment du paiement, p: prix payé}]
    -- si l'auteur a pris une catégorie plus chère entre-temps, l'annonce revient à celle qui a été payée
    -- insertion_payee garde le prix plein de la catégorie payée, même avec une remise
    update annonces x set insertion_payee = (select prix_pro from categories where id = d.c), forfait = false, offerte = false, rappel_le = null,
        categorie_id = case when (select prix_pro from categories where id = x.categorie_id) > (select prix_pro from categories where id = d.c) then d.c else x.categorie_id end,
        remontee_le = case when x.expire_le < timestamptz '1971-01-01' then now() else x.remontee_le end,
        expire_le = greatest(coalesce(x.expire_le, now()), now()) + interval '60 days'
      from jsonb_to_recordset(p.details) as d(a uuid, c int, p int) where x.id = d.a and x.vendeur_id = p.user_id;
  end if;

  select pseudo, siret into v_nom, v_siret from profils where id = p.user_id;
  insert into compteur_factures values (v_annee, 1) on conflict (annee) do update set dernier = compteur_factures.dernier + 1 returning dernier into n;
  update paiements set statut = 'applique', applique_le = now(), facture_no = 'TAV-' || v_annee || '-' || lpad(n::text, 5, '0'),
    client_nom = v_nom, client_siret = v_siret where id = p.id;
  return 'applique';
end $$;
revoke execute on function appliquer_paiement(uuid) from public, anon, authenticated;
grant execute on function appliquer_paiement(uuid) to service_role;

-- Met à jour le forfait d'après Stripe et prolonge les annonces qui en dépendent
create or replace function appliquer_forfait(p_user uuid, p_abonnement text, p_client text, p_statut text, p_fin timestamptz, p_arret boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into forfaits (user_id, stripe_abonnement, stripe_client, statut, fin, arret_prevu)
    values (p_user, p_abonnement, p_client, p_statut, p_fin, p_arret)
    on conflict (user_id) do update set stripe_abonnement = excluded.stripe_abonnement, stripe_client = excluded.stripe_client,
      statut = excluded.statut, fin = excluded.fin, arret_prevu = excluded.arret_prevu, maj_le = now();
  update annonces set expire_le = p_fin where vendeur_id = p_user and forfait and expire_le < p_fin and expire_le > now() - interval '15 days';
end $$;
revoke execute on function appliquer_forfait(uuid, text, text, text, timestamptz, boolean) from public, anon, authenticated;
grant execute on function appliquer_forfait(uuid, text, text, text, timestamptz, boolean) to service_role;

-- 10. Visibilité : une annonce à payer ou expirée n'est vue que par son auteur (et l'administrateur)
drop policy "annonces en ligne lisibles" on annonces;
create policy "annonces en ligne lisibles" on annonces for select
  using ((statut in ('en_ligne','vendue') and verif = 'validee' and (expire_le is null or expire_le > now())) or vendeur_id = auth.uid());

-- 11. Même contrôle « appel du serveur » partout (l'ancienne version échouait quand aucun jeton n'était présent)
create or replace function proteger_options() returns trigger language plpgsql as $$
begin
  if est_serveur() then return new; end if;
  if tg_op = 'INSERT' then
    new.a_la_une_jusqu := null; new.urgent_jusqu := null; new.remontee_le := now();
  else
    new.a_la_une_jusqu := old.a_la_une_jusqu; new.urgent_jusqu := old.urgent_jusqu; new.remontee_le := old.remontee_le;
  end if;
  return new;
end $$;
