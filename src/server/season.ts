import 'server-only';

import { cache } from 'react';
import { z } from 'zod';

import { type Row, TIERS } from '@/lib/hall';
import type { Lang } from '@/lib/lang';

import { supabase } from './supabase';
import { getUser } from './user';

const programme = z.array(z.object({ en: z.string(), ar: z.string(), minutes: z.number() }));

export const getShows = cache(async (lang: Lang) => {
  const { data, error } = await (await supabase()).from('shows').select('*').order('place');
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row[`title_${lang}`],
    players: row[`players_${lang}`],
    kind: row.kind,
    weekday: row.weekday,
    startsAt: row.starts_at,
    minutes: row.minutes,
    price: row.price,
    art: row.art,
    colours: row.colours,
    about: row[`about_${lang}`],
    programme: programme.parse(row.programme).map((piece) => ({ title: piece[lang], minutes: piece.minutes })),
  }));
});
export type Show = Awaited<ReturnType<typeof getShows>>[number];

export const getRows = cache(async (): Promise<Row[]> => {
  const { data, error } = await (await supabase()).from('seat_rows').select('letter, seats, tier').order('place');
  if (error) throw error;
  return data.map(({ letter, seats, tier }) => ({
    letter,
    seats,
    tier: TIERS.find((each) => each === tier) ?? 'middle',
  }));
});

export const getTaken = async (show: string, day: string) => {
  const { data, error } = await (await supabase()).rpc('taken_seats', { show, day });
  if (error) throw error;
  return data ?? [];
};

/** The seats this person is thinking about, if there is time left. */
export const getHeld = cache(async () => {
  if (!(await getUser())) return null;
  const { data, error } = await (
    await supabase()
  )
    .from('holds')
    .select('show_id, on_date, seat, until')
    .gt('until', new Date().toISOString())
    .order('seat');
  if (error) throw error;
  const [first] = data;
  return first
    ? { show: first.show_id, day: first.on_date, until: first.until, seats: data.map(({ seat }) => seat) }
    : null;
});

const BOOKING = '*, tickets(seat, price)' as const;
export const getBookings = cache(async () => {
  if (!(await getUser())) return [];
  const { data, error } = await (await supabase()).from('bookings').select(BOOKING).order('on_date');
  if (error) throw error;
  return data;
});
export const getBooking = cache(async (code: string) => {
  const { data, error } = await (await supabase()).from('bookings').select(BOOKING).eq('code', code).maybeSingle();
  if (error) throw error;
  return data;
});
