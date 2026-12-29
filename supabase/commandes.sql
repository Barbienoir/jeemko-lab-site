/* ======================================================================
   Jeemko Lab : base des commandes (Supabase, PostgreSQL)
   À coller en entier dans Supabase > SQL Editor > Run. Peut être relancé sans risque :
   les commandes déjà enregistrées sont gardées.

   Qui peut faire quoi :
   - un visiteur peut passer une commande, et lire ou commenter la sienne avec son lien secret ;
     il ne peut jamais lister les commandes ni chercher par téléphone ;
   - l'atelier (comptes inscrits dans atelier_membres) voit et gère toutes les commandes ;
   - personne ne peut supprimer une commande depuis le site : l'atelier l'archive.
   ====================================================================== */

create sequence if not exists public.commandes_numero start 1048;

create table if not exists public.commandes (
  code    text primary key,
  jeton   text not null unique,          -- lien de suivi secret du client
  cle     uuid not null unique,          -- identifiant d'envoi : un nouvel essai ne crée pas de doublon
  donnees jsonb not null,                -- la commande telle que le site l'affiche
  cree_le timestamptz not null default now(),
  maj     timestamptz not null default now()
);
create index if not exists commandes_cree_le on public.commandes (cree_le desc);

create table if not exists public.atelier_membres (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.commandes enable row level security;
alter table public.atelier_membres enable row level security; -- aucune règle : modifiable seulement depuis Supabase

create or replace function public.est_atelier() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.atelier_membres where user_id = auth.uid())
$$;

drop policy if exists "atelier lit" on public.commandes;
create policy "atelier lit" on public.commandes for select to authenticated using ((select public.est_atelier()));
drop policy if exists "atelier supprime" on public.commandes; -- une commande s'archive (champ « archivee »), elle ne se supprime pas

/* ---------- Passer une commande ----------
   Le numéro, le lien secret, la date, le statut et l'état du paiement sont fixés ici, jamais par le navigateur.
   Le paiement en ligne n'est pas branché : l'atelier vérifie chaque acompte avant de lancer la fabrication. */
create or replace function public.passer_commande(p_cle uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_code text; v_jeton text; v_donnees jsonb; v_lignes jsonb; v_atelier boolean := public.est_atelier();
  v_date text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  -- Une commande à la fois : deux envois simultanés de la même commande ne peuvent pas se croiser
  perform pg_advisory_xact_lock(hashtext('jeemko.passer_commande'));
  select donnees || jsonb_build_object('code', code, 'jeton', jeton) into v_donnees from public.commandes where cle = p_cle;
  if found then return v_donnees; end if;

  if p_cle is null or p is null or length(p::text) > 1500000 then raise exception 'commande_invalide'; end if;
  if jsonb_typeof(p -> 'lignes') is distinct from 'array' or jsonb_array_length(p -> 'lignes') not between 1 and 50 then raise exception 'commande_invalide'; end if;
  if length(trim(coalesce(p ->> 'nom', ''))) < 2 or (not v_atelier and coalesce(p ->> 'tel', '') !~ '^\d{9}$') then raise exception 'commande_invalide'; end if;
  if coalesce((p ->> 'total')::numeric, -1) < 0 or coalesce((p ->> 'acompte')::numeric, -1) < 0 then raise exception 'commande_invalide'; end if;
  -- Protection contre les envois automatiques
  if not v_atelier and (select count(*) from public.commandes where cree_le > now() - interval '1 hour') >= 100 then raise exception 'trop_de_commandes'; end if;

  select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
    'nom', left(coalesce(l ->> 'nom', ''), 200), 'couleur', left(l ->> 'couleur', 60), 'details', left(coalesce(l ->> 'details', ''), 2000),
    'qte', greatest(1, (l ->> 'qte')::int), 'prix', greatest(0, (l ->> 'prix')::numeric), 'g', (l ->> 'g')::numeric, 'h', (l ->> 'h')::numeric,
    'fichier', nullif(left(l ->> 'fichier', 200), ''), 'pack', left(l ->> 'pack', 60),
    'apercu', case when l ->> 'apercu' ~ '^data:image/(png|jpeg|webp|gif|svg\+xml)[;,]' then l ->> 'apercu' end)) order by n)
  into v_lignes from jsonb_array_elements(p -> 'lignes') with ordinality as x(l, n);

  v_code := 'JKL-' || nextval('public.commandes_numero');
  v_jeton := left(replace(gen_random_uuid()::text, '-', ''), 24);
  v_donnees := jsonb_build_object(
    'nom', left(trim(p ->> 'nom'), 120), 'tel', left(coalesce(p ->> 'tel', ''), 20), 'adresse', left(coalesce(p ->> 'adresse', ''), 300),
    'lignes', v_lignes, 'total', (p ->> 'total')::numeric, 'acompte', (p ->> 'acompte')::numeric,
    'zone', left(coalesce(p ->> 'zone', ''), 120), 'paiement', left(coalesce(p ->> 'paiement', ''), 40),
    'canal', case when p ->> 'canal' = 'sms' then 'sms' else 'whatsapp' end,
    'statut', 0, 'etatPaiement', 'a-verifier', 'date', v_date,
    'historique', jsonb_build_array(jsonb_build_object('statut', 0, 'date', v_date)));
  insert into public.commandes (code, jeton, cle, donnees) values (v_code, v_jeton, p_cle, v_donnees);
  return v_donnees || jsonb_build_object('code', v_code, 'jeton', v_jeton);
end $$;

/* ---------- Suivi du client ----------
   Il faut le lien secret de chaque commande. La note interne, l'archivage et les images restent à l'atelier. */
create or replace function public.vue_client(c public.commandes) returns jsonb
language sql stable set search_path = '' as $$
  select (c.donnees - 'note' - 'nonLu' - 'archivee') || jsonb_build_object('code', c.code, 'jeton', c.jeton,
    'lignes', (select jsonb_agg(l - 'apercu' order by n) from jsonb_array_elements(c.donnees -> 'lignes') with ordinality as x(l, n)))
$$;

create or replace function public.suivre_commandes(p_jetons text[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.vue_client(c) order by c.cree_le desc), '[]'::jsonb)
  from public.commandes c where c.jeton = any (p_jetons[1:50])
$$;

create or replace function public.ecrire_message(p_jeton text, p_texte text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.commandes; v_texte text := left(trim(coalesce(p_texte, '')), 1000);
begin
  select * into c from public.commandes where jeton = p_jeton for update;
  if not found or v_texte = '' or jsonb_array_length(coalesce(c.donnees -> 'commentaires', '[]'::jsonb)) >= 200 then raise exception 'message_refuse'; end if;
  update public.commandes set maj = clock_timestamp(), donnees = donnees || jsonb_build_object('nonLu', true, 'commentaires',
    coalesce(donnees -> 'commentaires', '[]'::jsonb) || jsonb_build_object('auteur', 'client', 'texte', v_texte, 'date', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')))
  where jeton = p_jeton returning * into c;
  return public.vue_client(c);
end $$;

/* ---------- Atelier ----------
   Seuls les champs modifiés sont envoyés, et les messages sont ajoutés un par un :
   un message du client arrivé entre-temps n'est jamais effacé. */
create or replace function public.modifier_commande(p_code text, p_champs jsonb, p_message text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.commandes; v_texte text := left(trim(coalesce(p_message, '')), 1000);
begin
  if not public.est_atelier() then raise exception 'acces_refuse' using errcode = '42501'; end if;
  update public.commandes set maj = clock_timestamp(), donnees = donnees
    || (coalesce(p_champs, '{}'::jsonb) - 'code' - 'jeton' - 'commentaires')
    || case when v_texte = '' then '{}'::jsonb else jsonb_build_object('commentaires',
      coalesce(donnees -> 'commentaires', '[]'::jsonb) || jsonb_build_object('auteur', 'atelier', 'texte', v_texte, 'date', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))) end
  where code = p_code returning * into c;
  if not found then raise exception 'commande_inconnue'; end if;
  return c.donnees || jsonb_build_object('code', c.code, 'jeton', c.jeton);
end $$;

/* ---------- Droits ---------- */
revoke all on public.commandes, public.atelier_membres from anon, authenticated;
revoke all on sequence public.commandes_numero from anon, authenticated;
grant select on public.commandes to authenticated; -- limité à l'atelier par les règles ci-dessus
revoke all on function public.est_atelier(), public.passer_commande(uuid, jsonb), public.vue_client(public.commandes), public.suivre_commandes(text[]), public.ecrire_message(text, text), public.modifier_commande(text, jsonb, text) from public, anon, authenticated;
grant execute on function public.passer_commande(uuid, jsonb), public.suivre_commandes(text[]), public.ecrire_message(text, text) to anon, authenticated;
grant execute on function public.est_atelier(), public.modifier_commande(text, jsonb, text) to authenticated;
