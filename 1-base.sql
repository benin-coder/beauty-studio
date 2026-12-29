-- Remplace TON_EMAIL@exemple.com par ton e-mail admin (en minuscules)
create table public.rendez_vous (
  id bigint generated always as identity primary key,
  nom text not null check (char_length(nom) between 2 and 80),
  telephone text not null check (char_length(telephone) between 8 and 20),
  service text not null check (char_length(service) <= 80),
  date_rdv date not null,
  heure time not null,
  statut text not null default 'en attente'
    check (statut in ('en attente','confirmé','annulé')),
  cree_le timestamptz not null default now()
);

alter table public.rendez_vous enable row level security;

grant insert on public.rendez_vous to anon;
grant select, insert, update, delete on public.rendez_vous to authenticated;

-- Les clients peuvent seulement réserver
create policy "reserver" on public.rendez_vous for insert to anon
  with check (statut = 'en attente');

-- Seul ton compte peut lire et gérer
create policy "admin" on public.rendez_vous for all to authenticated
  using ((auth.jwt() ->> 'email') = 'TON_EMAIL@exemple.com')
  with check ((auth.jwt() ->> 'email') = 'TON_EMAIL@exemple.com');
