-- Migration 3 : vendeur particulier/pro, téléphone par annonce, formulaire de contact
alter table profils drop column telephone;
alter table profils add column pro boolean not null default false;
alter table profils add column siret text check (siret is null or siret ~ '^[0-9]{14}$');
alter table annonces add column telephone text check (telephone is null or char_length(telephone) <= 20);

create table contacts (
  id uuid primary key default gen_random_uuid(),
  site site_code not null,
  nom text not null check (char_length(nom) between 1 and 100),
  email text not null check (char_length(email) between 3 and 200),
  message text not null check (char_length(message) between 1 and 4000),
  traite boolean not null default false,
  cree_le timestamptz not null default now()
);
alter table contacts enable row level security;
create policy "ecrire au site" on contacts for insert to anon, authenticated with check (traite = false);
create policy "admin lit contacts" on contacts for select using (is_admin());
create policy "admin traite contacts" on contacts for update using (is_admin()) with check (is_admin());
