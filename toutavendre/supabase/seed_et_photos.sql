-- Catégories de départ
insert into categories(site,slug,nom,ordre) values
('toutavendre','vehicules','Véhicules',1),('toutavendre','immobilier','Immobilier',2),('toutavendre','multimedia','Multimédia',3),
('toutavendre','maison','Maison et jardin',4),('toutavendre','mode','Mode',5),('toutavendre','loisirs','Loisirs',6),
('toutavendre','materiel-pro','Matériel professionnel',7),('toutavendre','services','Services',8),('toutavendre','emploi','Emploi',9),('toutavendre','divers','Divers',10),
('gelsendesat','vasita','Vasıta',1),('gelsendesat','emlak','Emlak',2),('gelsendesat','elektronik','Elektronik',3),
('gelsendesat','ev-bahce','Ev ve Bahçe',4),('gelsendesat','giyim','Giyim',5),('gelsendesat','hobi','Hobi',6),
('gelsendesat','is-makineleri','İş Makineleri',7),('gelsendesat','hizmetler','Hizmetler',8),('gelsendesat','is-ilanlari','İş İlanları',9),('gelsendesat','diger','Diğer',10);

-- Stockage des photos : lecture publique, dépôt seulement dans son propre dossier (dossier = identifiant du compte)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos','photos', true, 5242880, array['image/jpeg','image/png','image/webp']);
create policy "photos publiques" on storage.objects for select using (bucket_id = 'photos');
create policy "deposer mes photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "supprimer mes photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
