-- Langue allemande, pays Allemagne, et registre des rétractations (lu et écrit par le serveur seulement).
alter table public.profiles drop constraint profiles_lang_check;
alter table public.profiles add constraint profiles_lang_check check (lang in ('fr', 'tr', 'de'));
alter table public.profiles drop constraint profiles_country_check;
alter table public.profiles add constraint profiles_country_check check (country in ('FR', 'DE', 'TR', 'OTHER'));
create table public.withdrawals (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) <= 254),
  bought_on date,
  lang text not null,
  received_at timestamptz not null default now(),
  handled boolean not null default false
);
alter table public.withdrawals enable row level security;
revoke all on public.withdrawals from public, authenticated;
