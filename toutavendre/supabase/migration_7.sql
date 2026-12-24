-- Migration 7 : GelSendeSat passe aussi par la vérification des photos avant publication (comme toutavendre)

-- Une annonce déposée depuis l'un ou l'autre site commence « attente » ; seul le serveur la valide
create or replace function proteger_verif_annonce() returns trigger language plpgsql as $$
begin
  if est_serveur() then return new; end if;
  if tg_op = 'INSERT' then new.verif := 'attente';
  else new.verif := old.verif; new.site := old.site; new.vendeur_id := old.vendeur_id;
  end if;
  return new;
end $$;

-- GelSendeSat : 10 photos par annonce, toutes gratuites et toutes vérifiées
create or replace function verifier_ajout_photo(p_annonce uuid) returns text
language plpgsql security definer set search_path = public as $$
declare a annonces; v_total int; v_libres int;
begin
  select * into a from annonces where id = p_annonce and vendeur_id = auth.uid() for update;
  if a.id is null then raise exception 'annonce introuvable'; end if;
  select count(*), count(*) filter (where verif <> 'a_payer') into v_total, v_libres from photos where annonce_id = p_annonce;
  if a.site = 'gelsendesat' then
    if v_total >= 10 then raise exception 'limite_photos'; end if;
    return 'attente';
  end if;
  if v_total >= 15 then raise exception 'limite_photos'; end if;
  if v_libres < photos_max(a.expire_le is not null, a.photos_payees, a.categorie_id) then return 'attente'; end if;
  return 'a_payer';
end $$;

create or replace function recalcul_verif(p_annonce uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v text;
begin
  select case when bool_or(verif = 'refusee') then 'refusee' when bool_or(verif = 'doute') then 'doute'
              when bool_or(verif = 'attente') then 'attente' else 'validee' end
    into v from photos where annonce_id = p_annonce and verif <> 'a_payer';
  v := coalesce(v, 'validee');
  update annonces set verif = v where id = p_annonce and verif <> v;
  return v;
end $$;

-- Plus aucun envoi direct dans l'espace public : tout passe par l'espace privé « photos-attente »
drop policy if exists "deposer mes photos" on storage.objects;
