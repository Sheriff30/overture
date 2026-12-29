-- Overture, in its own schema: the Supabase project is shared by the portfolio's apps.
create schema if not exists overture;
grant usage on schema overture to anon, authenticated, service_role;

create table overture.shows (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_en text not null,
  title_ar text not null,
  players_en text not null,
  players_ar text not null,
  kind text not null check (kind in ('chamber', 'big', 'solo', 'family')),
  -- Played every week on this day (1 is Monday), at this hour of the hall's own clock.
  weekday smallint not null check (weekday between 1 and 7),
  starts_at text not null check (starts_at ~ '^\d\d:\d\d$'),
  minutes smallint not null,
  -- A seat in the middle of the stalls, in cents.
  price integer not null check (price > 0),
  -- How full it usually is, out of a hundred. It is a sample hall, so the others in it are made up.
  crowd smallint not null check (crowd between 0 and 100),
  art text not null,
  colours text[] not null,
  about_en text not null,
  about_ar text not null,
  programme jsonb not null,
  place smallint not null
);
create table overture.seat_rows (
  letter text primary key,
  seats smallint not null,
  tier text not null check (tier in ('front', 'middle', 'back', 'balcony')),
  place smallint not null
);
-- Seats somebody is thinking about. Theirs for ten minutes.
create table overture.holds (
  show_id uuid not null references overture.shows (id) on delete cascade,
  on_date date not null,
  seat text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  until timestamptz not null,
  primary key (show_id, on_date, seat)
);
create table overture.bookings (
  id uuid primary key default gen_random_uuid(),
  -- On the ticket, and in its QR code. It can't be guessed.
  code text not null unique default upper(left(replace(gen_random_uuid()::text, '-', ''), 10)),
  user_id uuid not null references auth.users (id) on delete cascade,
  show_id uuid not null references overture.shows (id),
  on_date date not null,
  name text not null check (char_length(name) between 1 and 80),
  total integer not null,
  booked_at timestamptz not null default clock_timestamp()
);
create table overture.tickets (
  booking_id uuid not null references overture.bookings (id) on delete cascade,
  show_id uuid not null,
  on_date date not null,
  seat text not null,
  price integer not null,
  -- A seat is sold once.
  primary key (show_id, on_date, seat)
);
create index holds_user_idx on overture.holds (user_id);
create index bookings_user_idx on overture.bookings (user_id, booked_at desc);
create index bookings_show_idx on overture.bookings (show_id);
create index tickets_booking_idx on overture.tickets (booking_id);

alter table overture.shows enable row level security;
alter table overture.seat_rows enable row level security;
alter table overture.holds enable row level security;
alter table overture.bookings enable row level security;
alter table overture.tickets enable row level security;
grant select on overture.shows, overture.seat_rows to anon, authenticated;
grant select on overture.holds, overture.bookings, overture.tickets to authenticated;
grant all on all tables in schema overture to service_role;
create policy "Anyone can read the season" on overture.shows for select to anon, authenticated using (true);
create policy "Anyone can see the hall" on overture.seat_rows for select to anon, authenticated using (true);
create policy "People see the seats they hold" on overture.holds for select to authenticated using (user_id = (select auth.uid()));
create policy "People see their bookings" on overture.bookings for select to authenticated using (user_id = (select auth.uid()));
create policy "People see their tickets" on overture.tickets for select to authenticated
  using (exists (select 1 from overture.bookings b where b.id = booking_id and b.user_id = (select auth.uid())));

-- What a seat costs: nearer is dearer.
create function overture.price_of(base integer, tier text) returns integer
language sql immutable set search_path = '' as $$
  select (round(base * case tier when 'front' then 1.4 when 'middle' then 1 when 'back' then 0.75 else 0.6 end / 100.0) * 100)::integer;
$$;

-- Every seat there is, with its price for a show and whether the made-up crowd has it. The same answer every time.
create function overture.seats_of(show overture.shows, day date) returns table (seat text, price integer, is_crowd boolean)
language sql stable set search_path = '' as $$
  select r.letter || n, overture.price_of(show.price, r.tier),
    -- People come in twos, and like the middle.
    abs(hashtext(show.slug || day || r.letter || ((n + 1) / 2)) % 100) < show.crowd * (1.05 - abs(n - (r.seats + 1) / 2.0) / r.seats)
  from overture.seat_rows r cross join lateral generate_series(1, r.seats) n;
$$;

-- The seats nobody else can have any more. Not whose they are.
create function overture.taken_seats(show uuid, day date) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(x.seat), '{}') from (
    select s.seat from overture.shows sh, overture.seats_of(sh, day) s where sh.id = show and s.is_crowd
    union select t.seat from overture.tickets t where t.show_id = show and t.on_date = day
    union select h.seat from overture.holds h where h.show_id = show and h.on_date = day and h.until > now() and h.user_id is distinct from (select auth.uid())
  ) x;
$$;

-- Keeps up to six seats for ten minutes, in place of the ones kept before. All of them or none.
create function overture.hold_seats(show uuid, day date, wanted text[]) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  sh overture.shows;
  ends timestamptz := now() + interval '10 minutes';
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select * into sh from overture.shows s where s.id = show;
  if not found or extract(isodow from day) <> sh.weekday or day < current_date or day > current_date + 28 then
    raise exception 'no_show' using errcode = 'P0001';
  end if;
  if cardinality(wanted) not between 1 and 6 then raise exception 'too_many' using errcode = 'P0001'; end if;
  -- One at a time for each evening, so that two people can't both be told yes.
  perform pg_advisory_xact_lock(hashtext(show::text || day));
  if (select count(*) from overture.seats_of(sh, day) s where s.seat = any (wanted) and not s.is_crowd) <> cardinality(wanted)
    or wanted && overture.taken_seats(show, day) then
    raise exception 'taken' using errcode = 'P0001';
  end if;
  delete from overture.holds h where h.user_id = me or h.until < now();
  insert into overture.holds (show_id, on_date, seat, user_id, until) select show, day, unnest(wanted), me, ends;
  return ends;
end $$;

create function overture.drop_holds() returns void
language sql security definer set search_path = '' as $$
  delete from overture.holds h where h.user_id = (select auth.uid());
$$;

-- The seats being held become tickets.
create function overture.book_held(name text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  h overture.holds;
  sh overture.shows;
  made overture.bookings;
  cost integer;
begin
  select * into h from overture.holds x where x.user_id = me and x.until > now() limit 1;
  if not found then raise exception 'expired' using errcode = 'P0001'; end if;
  if (select count(*) from overture.bookings b where b.user_id = me and b.booked_at > now() - interval '1 day') >= 20 then
    raise exception 'enough' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext(h.show_id::text || h.on_date));
  select * into sh from overture.shows s where s.id = h.show_id;
  select sum(s.price) into cost from overture.seats_of(sh, h.on_date) s
    where s.seat in (select x.seat from overture.holds x where x.user_id = me and x.show_id = h.show_id and x.on_date = h.on_date);
  insert into overture.bookings (user_id, show_id, on_date, name, total) values (me, h.show_id, h.on_date, btrim(book_held.name), cost) returning * into made;
  insert into overture.tickets (booking_id, show_id, on_date, seat, price)
  select made.id, h.show_id, h.on_date, s.seat, s.price from overture.seats_of(sh, h.on_date) s
    where s.seat in (select x.seat from overture.holds x where x.user_id = me and x.show_id = h.show_id and x.on_date = h.on_date);
  delete from overture.holds x where x.user_id = me;
  return made.code;
end $$;

-- Gives the seats back, up to the day before.
create function overture.cancel_booking(booking uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from overture.bookings b where b.id = booking and b.user_id = (select auth.uid()) and b.on_date > current_date;
  return found;
end $$;
revoke execute on all functions in schema overture from public, anon;
grant execute on function overture.taken_seats(uuid, date) to anon, authenticated;
grant execute on function overture.hold_seats(uuid, date, text[]), overture.drop_holds(), overture.book_held(text), overture.cancel_booking(uuid) to authenticated;

insert into overture.seat_rows (letter, seats, tier, place) values
  ('A', 14, 'front', 1),
  ('B', 16, 'front', 2),
  ('C', 18, 'front', 3),
  ('D', 18, 'middle', 4),
  ('E', 20, 'middle', 5),
  ('F', 20, 'middle', 6),
  ('G', 22, 'middle', 7),
  ('H', 22, 'back', 8),
  ('J', 22, 'back', 9),
  ('K', 20, 'balcony', 10),
  ('L', 24, 'balcony', 11);
insert into overture.shows (slug, title_en, title_ar, players_en, players_ar, kind, weekday, starts_at, minutes, price, crowd, art, colours, about_en, about_ar, programme, place) values
  ('cello-in-the-dark', 'Cello in the Dark', 'تشيلو في الضلمة', 'Anton Reis, cello', 'أنطون رييس، تشيلو', 'chamber', 5, '20:30', 70, 3200, 62, 'bow', '{#2a1140,#ff5b2e,#f1ecfb,#9d7be0}', 'One player, one lamp, and an hour with the lights off. You hear the bow before you see it, and after a few minutes you stop trying to.', 'عازف واحد، ولمبة واحدة، وساعة والنور مطفي. بتسمع القوس قبل ما تشوفه، وبعد شوية بتبطل تحاول.', '[{"en": "Suite for one lamp", "ar": "مقطوعة للمبة واحدة", "minutes": 24}, {"en": "Three slow dances", "ar": "تلات رقصات بطيئة", "minutes": 18}, {"en": "What the wood remembers", "ar": "اللي الخشب فاكره", "minutes": 21}]', 1),
  ('night-of-brass', 'Night of Brass', 'ليلة النحاس', 'The Harbour Band, twelve players', 'فرقة الميناء، اتناشر عازف', 'big', 6, '20:00', 105, 2800, 78, 'horn', '{#ffc93c,#c8330a,#2a1140,#ffffff}', 'Twelve players, no microphones, and a tuba that has its own chair. Loud, generous, and over before your feet get tired.', 'اتناشر عازف، ومن غير ميكروفونات، وتوبا ليها كرسي لوحدها. صوت عالي وكرم كتير، وبتخلص قبل ما رجلك تتعب.', '[{"en": "March for a late train", "ar": "مارش لقطر متأخر", "minutes": 9}, {"en": "Harbour songs", "ar": "أغاني الميناء", "minutes": 34}, {"en": "Interval", "ar": "استراحة", "minutes": 20}, {"en": "The big one", "ar": "الكبيرة", "minutes": 38}]', 2),
  ('oud-and-strings', 'Oud and Strings', 'عود ووتريات', 'Karim Adel and the hall quartet', 'كريم عادل ورباعي القاعة', 'chamber', 4, '20:00', 85, 3000, 55, 'oud', '{#0f6e6e,#ffc93c,#f1ecfb,#ff5b2e}', 'An oud and a string quartet, sitting close enough to pass notes. Old maqamat, new arrangements, and a lot of listening.', 'عود ورباعي وتري، قاعدين قريب لدرجة إنهم يتبادلوا النوت. مقامات قديمة، وتوزيع جديد، وسمع كتير.', '[{"en": "Samai for five", "ar": "سماعي لخمسة", "minutes": 22}, {"en": "Two rivers", "ar": "نهرين", "minutes": 27}, {"en": "Improvisation", "ar": "تقاسيم", "minutes": 12}, {"en": "Longa", "ar": "لونجا", "minutes": 14}]', 3),
  ('percussion-kitchen', 'The Percussion Kitchen', 'مطبخ الإيقاع', 'Deniz Kaya and three cooks', 'دينيز كايا وتلات طباخين', 'family', 7, '16:00', 60, 1800, 70, 'drum', '{#ff5b2e,#ffffff,#2a1140,#ffc93c}', 'Pans, buckets, a fridge door and four people who can’t sit still. For anyone over five, and anyone who drums on tables.', 'حلل، وجرادل، وباب تلاجة، وأربع أشخاص مش بيعرفوا يقعدوا ساكتين. لكل اللي فوق خمس سنين، ولكل اللي بيطبّل على الترابيزات.', '[{"en": "Breakfast", "ar": "فطار", "minutes": 15}, {"en": "Everyone washes up", "ar": "الكل بيغسل", "minutes": 20}, {"en": "Soup for forty hands", "ar": "شوربة لأربعين إيد", "minutes": 25}]', 4),
  ('organ-at-noon', 'Organ at Noon', 'أورغن الضهر', 'Matthias Holm, organ', 'ماتياس هولم، أورغن', 'solo', 3, '12:30', 45, 1200, 40, 'pipes', '{#9d7be0,#2a1140,#ffffff,#ff5b2e}', 'Forty-five minutes in the middle of the day, with 2,144 pipes. Bring your lunch; the balcony doesn’t mind.', 'خمسة وأربعين دقيقة في نص اليوم، ومعاهم 2,144 ماسورة. هات غداك؛ البلكونة مش هتزعل.', '[{"en": "Prelude and long corridor", "ar": "مقدمة وممر طويل", "minutes": 16}, {"en": "Small birds, large room", "ar": "عصافير صغيرة وقاعة كبيرة", "minutes": 12}, {"en": "Toccata", "ar": "توكاتا", "minutes": 14}]', 5),
  ('quartet-for-rain', 'Quartet for Rain', 'رباعي للمطر', 'The Alder Quartet', 'رباعي ألدر', 'chamber', 2, '20:00', 75, 2900, 47, 'rain', '{#1f4fbf,#bfe0ff,#ffc93c,#ffffff}', 'Four strings and the recorded roof of a railway station. Written during a very wet November, played with the windows open if we can.', 'أربع آلات وترية، وتسجيل لسقف محطة قطر. اتكتبت في نوفمبر مطره كتير، وبتتعزف والشبابيك مفتوحة لو قدرنا.', '[{"en": "First drops", "ar": "أول نقط", "minutes": 11}, {"en": "Station roof", "ar": "سقف المحطة", "minutes": 29}, {"en": "Drying out", "ar": "بينشف", "minutes": 25}]', 6),
  ('piano-four-hands', 'Piano, Four Hands', 'بيانو بأربع إيدين', 'Leo and Max Brandt, piano', 'ليو وماكس برانت، بيانو', 'solo', 5, '18:00', 65, 2600, 66, 'keys', '{#ffffff,#2a1140,#ff5b2e,#9d7be0}', 'Two brothers, one piano, and an argument about who gets the low notes that has lasted twenty years.', 'أخين، وبيانو واحد، وخناقة على مين ياخد النوتات الواطية بقالها عشرين سنة.', '[{"en": "Fantasy for two elbows", "ar": "فانتازيا لكوعين", "minutes": 20}, {"en": "Dances", "ar": "رقصات", "minutes": 22}, {"en": "The argument", "ar": "الخناقة", "minutes": 18}]', 7),
  ('songs-of-the-silent-sea', 'Songs of the Silent Sea', 'أغاني البحر الصامت', 'The hall orchestra, with film', 'أوركسترا القاعة، مع فيلم', 'big', 6, '16:00', 95, 3400, 58, 'reel', '{#0b3a4a,#7fd6d0,#ffc93c,#ff5b2e}', 'A silent film about a lighthouse, restored frame by frame, with a new score played live underneath it.', 'فيلم صامت عن منارة، اترمم صورة صورة، ومعاه موسيقى جديدة بتتعزف لايف تحته.', '[{"en": "Overture", "ar": "افتتاحية", "minutes": 8}, {"en": "The film", "ar": "الفيلم", "minutes": 74}, {"en": "Tea with the players", "ar": "شاي مع العازفين", "minutes": 20}]', 8);
