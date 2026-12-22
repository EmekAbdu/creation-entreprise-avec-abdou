-- Migration 5 : vérification des photos avant publication (toutavendre)
-- Principe : une photo déposée est « attente ». Seul le serveur (clé secrète) peut la passer à « validee »,
-- « doute » (l'administrateur tranche) ou « refusee ». Tant que toutes les photos d'une annonce ne sont pas validées,
-- l'annonce est invisible pour tout le monde sauf son auteur et l'administrateur.
-- GelSendeSat n'est pas concerné : ses annonces et photos restent « validee » d'office.

alter table annonces add column verif text not null default 'validee' check (verif in ('attente','doute','refusee','validee'));
alter table photos add column verif text not null default 'validee' check (verif in ('attente','doute','refusee','validee'));
alter table photos add column motif text;
alter table photos add column verif_le timestamptz;
create index on photos (annonce_id);
create index photos_a_verifier on photos (verif) where verif in ('attente','doute');

-- Journal des vérifications (et limite quotidienne par compte)
create table photo_verifs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  annonce_id uuid,
  photo_id uuid,
  decision text not null,
  motif text,
  scores jsonb,
  par text not null default 'auto' check (par in ('auto','admin')),
  cree_le timestamptz not null default now()
);
create index on photo_verifs (user_id, cree_le desc);
alter table photo_verifs enable row level security;
create policy "admin lit verifs" on photo_verifs for select using (is_admin());

-- L'appel vient-il du serveur (clé secrète) ou de l'administration de la base ?
create or replace function est_serveur() returns boolean language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::json->>'role', '') = 'service_role'
      or current_user in ('postgres', 'supabase_admin', 'service_role')
$$;

-- Annonces : l'auteur ne peut ni valider lui-même, ni changer de site ou de propriétaire
create or replace function proteger_verif_annonce() returns trigger language plpgsql as $$
begin
  if est_serveur() then return new; end if;
  if tg_op = 'INSERT' then
    new.verif := case when new.site = 'toutavendre' then 'attente' else 'validee' end;
  else
    new.verif := old.verif; new.site := old.site; new.vendeur_id := old.vendeur_id;
  end if;
  return new;
end $$;
create trigger annonces_verif before insert or update on annonces for each row execute function proteger_verif_annonce();

-- Nombre maximum de photos : 5 pour un particulier, 8 pour un professionnel
create or replace function verifier_ajout_photo(p_annonce uuid) returns site_code
language plpgsql security definer set search_path = public as $$
declare v_site site_code; v_pro boolean; v_nb int;
begin
  select a.site, p.pro into v_site, v_pro from annonces a join profils p on p.id = a.vendeur_id
    where a.id = p_annonce and a.vendeur_id = auth.uid() for update of a;
  if v_site is null then raise exception 'annonce introuvable'; end if;
  select count(*) into v_nb from photos where annonce_id = p_annonce;
  if v_site = 'toutavendre' and v_nb >= (case when v_pro then 8 else 5 end) then
    raise exception 'limite_photos';
  end if;
  return v_site;
end $$;

create or replace function proteger_photo() returns trigger language plpgsql as $$
declare v_site site_code;
begin
  if est_serveur() then return new; end if;
  if tg_op = 'INSERT' then
    if new.chemin not like auth.uid()::text || '/%' or new.chemin like '%..%' then raise exception 'chemin de photo refusé'; end if;
    v_site := verifier_ajout_photo(new.annonce_id);
    new.verif := case when v_site = 'toutavendre' then 'attente' else 'validee' end;
    new.motif := null; new.verif_le := null;
  else
    -- depuis le site, seul l'ordre des photos peut changer
    new.id := old.id; new.annonce_id := old.annonce_id; new.chemin := old.chemin;
    new.verif := old.verif; new.motif := old.motif; new.verif_le := old.verif_le;
  end if;
  return new;
end $$;
create trigger photos_verif before insert or update on photos for each row execute function proteger_photo();

-- État de l'annonce = le plus mauvais état de ses photos
create or replace function recalcul_verif(p_annonce uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v text;
begin
  select case when bool_or(verif = 'refusee') then 'refusee' when bool_or(verif = 'doute') then 'doute'
              when bool_or(verif = 'attente') then 'attente' else 'validee' end
    into v from photos where annonce_id = p_annonce;
  v := coalesce(v, 'validee');
  update annonces set verif = v where id = p_annonce and site = 'toutavendre' and verif <> v;
  return v;
end $$;
revoke execute on function recalcul_verif(uuid) from public, anon, authenticated;
grant execute on function recalcul_verif(uuid) to service_role;

create or replace function photos_recalcul() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform recalcul_verif(coalesce(new.annonce_id, old.annonce_id));
  return null;
end $$;
create trigger photos_apres after insert or delete or update of verif on photos for each row execute function photos_recalcul();

-- Visibilité
drop policy "annonces en ligne lisibles" on annonces;
create policy "annonces en ligne lisibles" on annonces for select
  using ((statut in ('en_ligne','vendue') and verif = 'validee') or vendeur_id = auth.uid());
drop policy "photos lisibles" on photos;
create policy "photos lisibles" on photos for select using (
  verif = 'validee' or is_admin()
  or exists (select 1 from annonces a where a.id = annonce_id and a.vendeur_id = auth.uid()));

-- Espace privé pour les photos pas encore validées (aucune adresse publique)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos-attente','photos-attente', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create or replace function ma_photo(p_chemin text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from photos p join annonces a on a.id = p.annonce_id where p.chemin = p_chemin and a.vendeur_id = auth.uid())
$$;

create policy "attente : deposer" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos-attente' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "attente : voir" on storage.objects for select to authenticated
  using (bucket_id = 'photos-attente' and ((storage.foldername(name))[1] = auth.uid()::text or ma_photo(name) or is_admin()));
create policy "attente : supprimer" on storage.objects for delete to authenticated
  using (bucket_id = 'photos-attente' and ((storage.foldername(name))[1] = auth.uid()::text or ma_photo(name)));

-- Photos publiques : on ne peut plus lister tout le contenu ; l'auteur peut supprimer ses photos validées
drop policy "photos publiques" on storage.objects;
create policy "photos : voir les miennes" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and ((storage.foldername(name))[1] = auth.uid()::text or ma_photo(name) or is_admin()));
drop policy "supprimer mes photos" on storage.objects;
create policy "supprimer mes photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and ((storage.foldername(name))[1] = auth.uid()::text or ma_photo(name)));
