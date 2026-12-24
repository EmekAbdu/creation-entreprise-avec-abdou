-- İki Yaka : tables, fonctions et règles d'accès (reprises à l'identique de l'ancienne base). Appliqué une seule fois.
set local check_function_bodies = off;
CREATE FUNCTION public.block_user(p_target uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_me uuid := auth.uid();
begin
  if v_me is null or p_target = v_me then raise exception 'AUTH'; end if;
  insert into public.blocks (blocker, blocked) values (v_me, p_target) on conflict do nothing;
  delete from public.matches where user_a = least(v_me, p_target) and user_b = greatest(v_me, p_target);
end $$;
CREATE FUNCTION public.delete_my_account() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if auth.uid() is null then raise exception 'AUTH'; end if;
  delete from auth.users where id = auth.uid();
end $$;
CREATE FUNCTION public.discover_profiles(p_limit integer DEFAULT 20) RETURNS TABLE(id uuid, display_name text, age integer, gender text, country text, city text, bio text, languages text[], photo_path text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select p.id, p.display_name, extract(year from age(p.birthdate))::int, p.gender, p.country, p.city, p.bio, p.languages, p.photo_path
  from public.profiles me
  join public.profiles p on p.id <> me.id
  where me.id = auth.uid() and not me.is_banned
    and not p.is_hidden and not p.is_banned
    and (me.looking_for = 'tous' or (me.looking_for = 'hommes' and p.gender = 'homme') or (me.looking_for = 'femmes' and p.gender = 'femme'))
    and (p.looking_for = 'tous' or (p.looking_for = 'hommes' and me.gender = 'homme') or (p.looking_for = 'femmes' and me.gender = 'femme'))
    and extract(year from age(p.birthdate)) between me.pref_min_age and me.pref_max_age
    and extract(year from age(me.birthdate)) between p.pref_min_age and p.pref_max_age
    and not exists (select 1 from public.swipes s where s.swiper = me.id and s.target = p.id)
    and not exists (select 1 from public.blocks b where (b.blocker = me.id and b.blocked = p.id) or (b.blocker = p.id and b.blocked = me.id))
  order by p.last_active desc
  limit least(greatest(p_limit, 1), 50);
$$;
CREATE FUNCTION public.enforce_adult() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if new.birthdate > (current_date - interval '18 years')::date or new.birthdate < date '1900-01-01' then
    raise exception 'AGE_18';
  end if;
  return new;
end $$;
CREATE FUNCTION public.grant_premium(p_session text, p_user uuid, p_email text, p_months integer, p_amount integer, p_currency text) RETURNS timestamp with time zone
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'auth'
    AS $$
declare v_user uuid := p_user; v_until timestamptz;
begin
  if exists (select 1 from public.payments where stripe_session_id = p_session) then
    select premium_until into v_until from public.payments where stripe_session_id = p_session;
    return v_until;
  end if;
  if v_user is null or not exists (select 1 from auth.users where id = v_user) then
    select id into v_user from auth.users where lower(email) = lower(p_email) limit 1;
  end if;
  if v_user is not null then
    update public.profiles
       set is_premium = true,
           premium_until = greatest(coalesce(premium_until, now()), now()) + make_interval(months => p_months)
     where id = v_user
     returning premium_until into v_until;
  end if;
  insert into public.payments(stripe_session_id, user_id, email, months, amount_cents, currency, premium_until)
  values (p_session, v_user, p_email, p_months, p_amount, p_currency, v_until);
  return v_until;
end $$;
CREATE FUNCTION public.likes_received() RETURNS TABLE(id uuid, display_name text, age integer, gender text, country text, city text, bio text, languages text[], photo_path text)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not exists (select 1 from public.profiles me where me.id = auth.uid() and me.is_premium and (me.premium_until is null or me.premium_until > now())) then
    raise exception 'PREMIUM_REQUIRED';
  end if;
  return query
  select p.id, p.display_name, extract(year from age(p.birthdate))::int, p.gender, p.country, p.city, p.bio, p.languages, p.photo_path
  from public.swipes s
  join public.profiles p on p.id = s.swiper and not p.is_banned and not p.is_hidden
  where s.target = auth.uid() and s.liked
    and not exists (select 1 from public.swipes mine where mine.swiper = auth.uid() and mine.target = s.swiper)
    and not exists (select 1 from public.blocks b where (b.blocker = auth.uid() and b.blocked = s.swiper) or (b.blocker = s.swiper and b.blocked = auth.uid()))
  order by s.created_at desc limit 100;
end $$;
CREATE FUNCTION public.likes_received_count() RETURNS integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select count(*)::int from public.swipes s
  join public.profiles p on p.id = s.swiper and not p.is_banned and not p.is_hidden
  where s.target = auth.uid() and s.liked
    and not exists (select 1 from public.swipes mine where mine.swiper = auth.uid() and mine.target = s.swiper)
    and not exists (select 1 from public.blocks b where (b.blocker = auth.uid() and b.blocked = s.swiper) or (b.blocker = s.swiper and b.blocked = auth.uid()));
$$;
CREATE FUNCTION public.mark_read(p_match uuid) RETURNS void
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$
  update public.messages set read_at = now()
  where match_id = p_match and sender <> auth.uid() and read_at is null
    and exists (select 1 from public.matches m where m.id = p_match and auth.uid() in (m.user_a, m.user_b));
$$;
CREATE FUNCTION public.my_matches() RETURNS TABLE(match_id uuid, matched_at timestamp with time zone, other_id uuid, display_name text, age integer, city text, country text, bio text, languages text[], photo_path text, last_body text, last_at timestamp with time zone, last_sender uuid, unread integer)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select m.id, m.created_at, p.id, p.display_name, extract(year from age(p.birthdate))::int, p.city, p.country, p.bio, p.languages, p.photo_path,
         lm.body, lm.created_at, lm.sender,
         (select count(*)::int from public.messages x where x.match_id = m.id and x.sender <> auth.uid() and x.read_at is null)
  from public.matches m
  join public.profiles p on p.id = case when m.user_a = auth.uid() then m.user_b else m.user_a end
  left join lateral (select body, created_at, sender from public.messages x where x.match_id = m.id order by x.created_at desc limit 1) lm on true
  where auth.uid() in (m.user_a, m.user_b) and not p.is_banned
  order by coalesce(lm.created_at, m.created_at) desc;
$$;
CREATE FUNCTION public.swipe(p_target uuid, p_liked boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_me uuid := auth.uid();
  v_premium boolean;
  v_banned boolean;
  v_count int;
  v_match uuid;
begin
  if v_me is null then raise exception 'AUTH'; end if;
  if p_target = v_me then raise exception 'SELF'; end if;
  select (is_premium and (premium_until is null or premium_until > now())), is_banned into v_premium, v_banned
    from public.profiles where id = v_me;
  if not found then raise exception 'NO_PROFILE'; end if;
  if v_banned then raise exception 'BANNED'; end if;
  if not exists (select 1 from public.profiles where id = p_target and not is_banned) then raise exception 'NO_TARGET'; end if;
  if exists (select 1 from public.blocks b where (b.blocker = v_me and b.blocked = p_target) or (b.blocker = p_target and b.blocked = v_me)) then
    raise exception 'BLOCKED';
  end if;
  if p_liked and not v_premium then
    select count(*) into v_count from public.swipes where swiper = v_me and liked and created_at > now() - interval '24 hours';
    if v_count >= 20 then raise exception 'LIKE_LIMIT'; end if;
  end if;
  insert into public.swipes (swiper, target, liked) values (v_me, p_target, p_liked)
    on conflict (swiper, target) do update set liked = excluded.liked, created_at = now();
  if p_liked and exists (select 1 from public.swipes where swiper = p_target and target = v_me and liked) then
    insert into public.matches (user_a, user_b) values (least(v_me, p_target), greatest(v_me, p_target))
      on conflict (user_a, user_b) do nothing;
    select id into v_match from public.matches where user_a = least(v_me, p_target) and user_b = greatest(v_me, p_target);
    return jsonb_build_object('matched', true, 'match_id', v_match);
  end if;
  return jsonb_build_object('matched', false);
end $$;
CREATE TABLE public.blocks (
    blocker uuid NOT NULL,
    blocked uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT blocks_check CHECK ((blocker <> blocked))
);
CREATE TABLE public.matches (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_a uuid NOT NULL,
    user_b uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT matches_check CHECK ((user_a < user_b))
);
CREATE TABLE public.messages (
    id bigint NOT NULL,
    match_id uuid NOT NULL,
    sender uuid NOT NULL,
    body text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    read_at timestamp with time zone,
    CONSTRAINT messages_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 2000)))
);
ALTER TABLE public.messages ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.messages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);
CREATE TABLE public.payments (
    id bigint NOT NULL,
    stripe_session_id text NOT NULL,
    user_id uuid,
    email text,
    months integer NOT NULL,
    amount_cents integer,
    currency text,
    premium_until timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT payments_months_check CHECK ((months = ANY (ARRAY[1, 3, 6])))
);
ALTER TABLE public.payments ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.payments_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);
CREATE TABLE public.profiles (
    id uuid NOT NULL,
    display_name text NOT NULL,
    birthdate date NOT NULL,
    gender text NOT NULL,
    looking_for text NOT NULL,
    country text NOT NULL,
    city text NOT NULL,
    bio text DEFAULT ''::text NOT NULL,
    languages text[] DEFAULT '{}'::text[] NOT NULL,
    photo_path text,
    pref_min_age integer DEFAULT 18 NOT NULL,
    pref_max_age integer DEFAULT 99 NOT NULL,
    lang text DEFAULT 'fr'::text NOT NULL,
    is_hidden boolean DEFAULT false NOT NULL,
    is_premium boolean DEFAULT false NOT NULL,
    premium_until timestamp with time zone,
    is_banned boolean DEFAULT false NOT NULL,
    consent_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    last_active timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT pref_age_range CHECK (((pref_min_age >= 18) AND (pref_max_age <= 99) AND (pref_max_age >= pref_min_age))),
    CONSTRAINT profiles_bio_check CHECK ((char_length(bio) <= 500)),
    CONSTRAINT profiles_city_check CHECK (((char_length(city) >= 1) AND (char_length(city) <= 60))),
    CONSTRAINT profiles_country_check CHECK ((country = ANY (ARRAY['FR'::text, 'TR'::text, 'OTHER'::text]))),
    CONSTRAINT profiles_display_name_check CHECK (((char_length(display_name) >= 2) AND (char_length(display_name) <= 30))),
    CONSTRAINT profiles_gender_check CHECK ((gender = ANY (ARRAY['homme'::text, 'femme'::text, 'autre'::text]))),
    CONSTRAINT profiles_lang_check CHECK ((lang = ANY (ARRAY['fr'::text, 'tr'::text]))),
    CONSTRAINT profiles_languages_check CHECK ((languages <@ ARRAY['fr'::text, 'tr'::text, 'en'::text, 'de'::text, 'ar'::text])),
    CONSTRAINT profiles_looking_for_check CHECK ((looking_for = ANY (ARRAY['hommes'::text, 'femmes'::text, 'tous'::text])))
);
CREATE TABLE public.reports (
    id bigint NOT NULL,
    reporter uuid NOT NULL,
    reported uuid NOT NULL,
    reason text NOT NULL,
    details text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    handled boolean DEFAULT false NOT NULL,
    CONSTRAINT reports_details_check CHECK ((char_length(details) <= 1000)),
    CONSTRAINT reports_reason_check CHECK ((reason = ANY (ARRAY['fake'::text, 'harassment'::text, 'inappropriate'::text, 'minor'::text, 'scam'::text, 'other'::text])))
);
ALTER TABLE public.reports ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.reports_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);
CREATE TABLE public.swipes (
    swiper uuid NOT NULL,
    target uuid NOT NULL,
    liked boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT swipes_check CHECK ((swiper <> target))
);
ALTER TABLE ONLY public.blocks
    ADD CONSTRAINT blocks_pkey PRIMARY KEY (blocker, blocked);
ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_user_a_user_b_key UNIQUE (user_a, user_b);
ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_stripe_session_id_key UNIQUE (stripe_session_id);
ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.swipes
    ADD CONSTRAINT swipes_pkey PRIMARY KEY (swiper, target);
CREATE INDEX blocks_blocked_idx ON public.blocks USING btree (blocked);
CREATE INDEX matches_b_idx ON public.matches USING btree (user_b);
CREATE INDEX messages_match_idx ON public.messages USING btree (match_id, created_at);
CREATE INDEX profiles_last_active_idx ON public.profiles USING btree (last_active DESC);
CREATE INDEX swipes_swiper_day_idx ON public.swipes USING btree (swiper, created_at);
CREATE INDEX swipes_target_idx ON public.swipes USING btree (target) WHERE liked;
CREATE TRIGGER profiles_adult BEFORE INSERT OR UPDATE OF birthdate ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.enforce_adult();
ALTER TABLE ONLY public.blocks
    ADD CONSTRAINT blocks_blocked_fkey FOREIGN KEY (blocked) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.blocks
    ADD CONSTRAINT blocks_blocker_fkey FOREIGN KEY (blocker) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_user_a_fkey FOREIGN KEY (user_a) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.matches
    ADD CONSTRAINT matches_user_b_fkey FOREIGN KEY (user_b) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_match_id_fkey FOREIGN KEY (match_id) REFERENCES public.matches(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_sender_fkey FOREIGN KEY (sender) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_reported_fkey FOREIGN KEY (reported) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_reporter_fkey FOREIGN KEY (reporter) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.swipes
    ADD CONSTRAINT swipes_swiper_fkey FOREIGN KEY (swiper) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.swipes
    ADD CONSTRAINT swipes_target_fkey FOREIGN KEY (target) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY matches_delete ON public.matches FOR DELETE TO authenticated USING (((( SELECT auth.uid() AS uid) = user_a) OR (( SELECT auth.uid() AS uid) = user_b)));
CREATE POLICY matches_select ON public.matches FOR SELECT TO authenticated USING (((( SELECT auth.uid() AS uid) = user_a) OR (( SELECT auth.uid() AS uid) = user_b)));
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY messages_insert ON public.messages FOR INSERT TO authenticated WITH CHECK (((sender = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM public.matches m
  WHERE ((m.id = messages.match_id) AND ((( SELECT auth.uid() AS uid) = m.user_a) OR (( SELECT auth.uid() AS uid) = m.user_b))))) AND (NOT (EXISTS ( SELECT 1
   FROM public.profiles p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND p.is_banned))))));
CREATE POLICY messages_select ON public.messages FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.matches m
  WHERE ((m.id = messages.match_id) AND ((( SELECT auth.uid() AS uid) = m.user_a) OR (( SELECT auth.uid() AS uid) = m.user_b))))));
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY payments_own_read ON public.payments FOR SELECT TO authenticated USING ((user_id = ( SELECT auth.uid() AS uid)));
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT TO authenticated WITH CHECK ((id = ( SELECT auth.uid() AS uid)));
CREATE POLICY profiles_select_own ON public.profiles FOR SELECT TO authenticated USING ((id = ( SELECT auth.uid() AS uid)));
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated USING ((id = ( SELECT auth.uid() AS uid))) WITH CHECK ((id = ( SELECT auth.uid() AS uid)));
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY reports_insert ON public.reports FOR INSERT TO authenticated WITH CHECK (((reporter = ( SELECT auth.uid() AS uid)) AND (reported <> ( SELECT auth.uid() AS uid))));
ALTER TABLE public.swipes ENABLE ROW LEVEL SECURITY;
CREATE POLICY photos_delete_own ON storage.objects FOR DELETE TO authenticated USING (((bucket_id = 'photos'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));
CREATE POLICY photos_insert_own ON storage.objects FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'photos'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));
CREATE POLICY photos_read ON storage.objects FOR SELECT TO authenticated USING ((bucket_id = 'photos'::text));
REVOKE ALL ON FUNCTION public.block_user(p_target uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.block_user(p_target uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC;
GRANT ALL ON FUNCTION public.delete_my_account() TO authenticated;
REVOKE ALL ON FUNCTION public.discover_profiles(p_limit integer) FROM PUBLIC;
GRANT ALL ON FUNCTION public.discover_profiles(p_limit integer) TO authenticated;
REVOKE ALL ON FUNCTION public.enforce_adult() FROM PUBLIC;
GRANT ALL ON FUNCTION public.enforce_adult() TO authenticated;
REVOKE ALL ON FUNCTION public.grant_premium(p_session text, p_user uuid, p_email text, p_months integer, p_amount integer, p_currency text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.likes_received() FROM PUBLIC;
GRANT ALL ON FUNCTION public.likes_received() TO authenticated;
REVOKE ALL ON FUNCTION public.likes_received_count() FROM PUBLIC;
GRANT ALL ON FUNCTION public.likes_received_count() TO authenticated;
REVOKE ALL ON FUNCTION public.mark_read(p_match uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.mark_read(p_match uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.my_matches() FROM PUBLIC;
GRANT ALL ON FUNCTION public.my_matches() TO authenticated;
REVOKE ALL ON FUNCTION public.swipe(p_target uuid, p_liked boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.swipe(p_target uuid, p_liked boolean) TO authenticated;
GRANT SELECT,DELETE ON TABLE public.matches TO authenticated;
GRANT SELECT ON TABLE public.messages TO authenticated;
GRANT INSERT(match_id) ON TABLE public.messages TO authenticated;
GRANT INSERT(sender) ON TABLE public.messages TO authenticated;
GRANT INSERT(body) ON TABLE public.messages TO authenticated;
GRANT SELECT ON TABLE public.payments TO authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT INSERT(id) ON TABLE public.profiles TO authenticated;
GRANT INSERT(display_name),UPDATE(display_name) ON TABLE public.profiles TO authenticated;
GRANT INSERT(birthdate) ON TABLE public.profiles TO authenticated;
GRANT INSERT(gender),UPDATE(gender) ON TABLE public.profiles TO authenticated;
GRANT INSERT(looking_for),UPDATE(looking_for) ON TABLE public.profiles TO authenticated;
GRANT INSERT(country),UPDATE(country) ON TABLE public.profiles TO authenticated;
GRANT INSERT(city),UPDATE(city) ON TABLE public.profiles TO authenticated;
GRANT INSERT(bio),UPDATE(bio) ON TABLE public.profiles TO authenticated;
GRANT INSERT(languages),UPDATE(languages) ON TABLE public.profiles TO authenticated;
GRANT INSERT(photo_path),UPDATE(photo_path) ON TABLE public.profiles TO authenticated;
GRANT INSERT(pref_min_age),UPDATE(pref_min_age) ON TABLE public.profiles TO authenticated;
GRANT INSERT(pref_max_age),UPDATE(pref_max_age) ON TABLE public.profiles TO authenticated;
GRANT INSERT(lang),UPDATE(lang) ON TABLE public.profiles TO authenticated;
GRANT UPDATE(is_hidden) ON TABLE public.profiles TO authenticated;
GRANT UPDATE(last_active) ON TABLE public.profiles TO authenticated;
GRANT INSERT(reporter) ON TABLE public.reports TO authenticated;
GRANT INSERT(reported) ON TABLE public.reports TO authenticated;
GRANT INSERT(reason) ON TABLE public.reports TO authenticated;
GRANT INSERT(details) ON TABLE public.reports TO authenticated;
-- Identifiants attribués par la base : le membre peut écrire sans toucher au compteur
