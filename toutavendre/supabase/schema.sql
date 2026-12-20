-- Sites d'annonces : toutavendre (FR, EUR) et gelsendesat (TR, TRY)
-- Montants en centimes / kuruş (entiers).
create type site_code as enum ('toutavendre','gelsendesat');
create type statut_annonce as enum ('brouillon','en_ligne','vendue','retiree','bloquee');

create table profils (
  id uuid primary key references auth.users on delete cascade,
  site site_code not null,
  pseudo text not null check (char_length(pseudo) between 2 and 40),
  ville text,
  telephone text,
  cree_le timestamptz not null default now()
);

create table categories (
  id serial primary key,
  site site_code not null,
  parent_id int references categories,
  slug text not null,
  nom text not null,
  ordre int not null default 0,
  unique (site, slug)
);

create table annonces (
  id uuid primary key default gen_random_uuid(),
  site site_code not null,
  vendeur_id uuid not null references profils on delete cascade,
  categorie_id int not null references categories,
  titre text not null check (char_length(titre) between 3 and 100),
  description text not null check (char_length(description) <= 4000),
  prix_centimes bigint check (prix_centimes >= 0),
  ville text not null,
  code_postal text,
  statut statut_annonce not null default 'en_ligne',
  cree_le timestamptz not null default now(),
  mis_a_jour_le timestamptz not null default now(),
  recherche tsvector generated always as (to_tsvector('simple', titre || ' ' || description)) stored
);
create index on annonces (site, statut, cree_le desc);
create index on annonces using gin (recherche);

create table photos (
  id uuid primary key default gen_random_uuid(),
  annonce_id uuid not null references annonces on delete cascade,
  chemin text not null,
  ordre int not null default 0
);

create table conversations (
  id uuid primary key default gen_random_uuid(),
  annonce_id uuid not null references annonces on delete cascade,
  acheteur_id uuid not null references profils on delete cascade,
  cree_le timestamptz not null default now(),
  unique (annonce_id, acheteur_id)
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations on delete cascade,
  auteur_id uuid not null references profils on delete cascade,
  texte text not null check (char_length(texte) between 1 and 2000),
  cree_le timestamptz not null default now()
);

create table signalements (
  id uuid primary key default gen_random_uuid(),
  annonce_id uuid not null references annonces on delete cascade,
  auteur_id uuid references profils on delete set null,
  motif text not null,
  traite boolean not null default false,
  cree_le timestamptz not null default now()
);

-- Sécurité : chacun ne modifie que ses propres données
alter table profils enable row level security;
alter table categories enable row level security;
alter table annonces enable row level security;
alter table photos enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table signalements enable row level security;

create policy "profils lisibles" on profils for select using (true);
create policy "mon profil" on profils for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "categories lisibles" on categories for select using (true);
create policy "annonces en ligne lisibles" on annonces for select using (statut in ('en_ligne','vendue') or vendeur_id = auth.uid());
create policy "mes annonces" on annonces for insert with check (vendeur_id = auth.uid());
create policy "modifier mes annonces" on annonces for update using (vendeur_id = auth.uid()) with check (vendeur_id = auth.uid() and statut <> 'bloquee');
create policy "supprimer mes annonces" on annonces for delete using (vendeur_id = auth.uid());
create policy "photos lisibles" on photos for select using (true);
create policy "mes photos" on photos for all using (exists (select 1 from annonces a where a.id = annonce_id and a.vendeur_id = auth.uid()))
  with check (exists (select 1 from annonces a where a.id = annonce_id and a.vendeur_id = auth.uid()));
create policy "mes conversations" on conversations for select using (acheteur_id = auth.uid() or exists (select 1 from annonces a where a.id = annonce_id and a.vendeur_id = auth.uid()));
create policy "ouvrir conversation" on conversations for insert with check (acheteur_id = auth.uid());
create policy "messages de mes conversations" on messages for select using (exists (select 1 from conversations c join annonces a on a.id = c.annonce_id where c.id = conversation_id and (c.acheteur_id = auth.uid() or a.vendeur_id = auth.uid())));
create policy "écrire dans mes conversations" on messages for insert with check (auteur_id = auth.uid() and exists (select 1 from conversations c join annonces a on a.id = c.annonce_id where c.id = conversation_id and (c.acheteur_id = auth.uid() or a.vendeur_id = auth.uid())));
create policy "signaler" on signalements for insert with check (auteur_id = auth.uid());
