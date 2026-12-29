export const TIERS = ['front', 'middle', 'back', 'balcony'] as const;
export type Tier = (typeof TIERS)[number];
export type Row = { letter: string; seats: number; tier: Tier };
export const MAX_SEATS = 6;
/** The hall is in one place, so its evenings are too. */
export const HALL_ZONE = 'Europe/Berlin';

const SHARE: Record<Tier, number> = { front: 1.4, middle: 1, back: 0.75, balcony: 0.6 };
/** The database works it out again when a ticket is sold (`price_of`). */
export const priceOf = (base: number, tier: Tier) => Math.round((base * SHARE[tier]) / 100) * 100;

const DAY = 86_400_000;
/** The next evenings of a show that is played every week, as `2027-01-08`. Today's is too late to sell. */
export const nextDates = (weekday: number, now: Date, count = 4) => {
  const today = new Date(now.toISOString().slice(0, 10)).getTime();
  const isoDay = new Date(today).getUTCDay() || 7;
  const first = (weekday - isoDay + 7) % 7 || 7;
  return Array.from({ length: count }, (_, week) =>
    new Date(today + (first + week * 7) * DAY).toISOString().slice(0, 10),
  );
};

export const seatOf = (letter: string, number: number) => `${letter}${number}`;

/**
 * The best seats together for a few people: the ones nearest to the middle of the middle rows.
 * Null when there is no row with that many free side by side.
 */
export const bestSeats = (rows: Row[], taken: Set<string>, count: number): string[] | null => {
  let best: { seats: string[]; cost: number } | null = null;
  const favourite = rows.findIndex(({ tier }) => tier === 'middle') + 1;
  for (const [index, { letter, seats }] of rows.entries()) {
    for (let from = 1; from + count - 1 <= seats; from++) {
      const group = Array.from({ length: count }, (_, offset) => seatOf(letter, from + offset));
      if (group.some((seat) => taken.has(seat))) continue;
      const cost = Math.abs(from + (count - 1) / 2 - (seats + 1) / 2) + Math.abs(index - favourite) * 2.2;
      if (!best || cost < best.cost) best = { seats: group, cost };
    }
  }
  return best?.seats ?? null;
};

/** Leaving one seat alone between two parties means nobody can sit there. The seats that would be left alone. */
export const lonelySeats = (rows: Row[], taken: Set<string>, chosen: Set<string>) =>
  rows.flatMap(({ letter, seats }) =>
    Array.from({ length: seats }, (_, index) => index + 1).flatMap((number) => {
      const isFull = (at: number) =>
        at < 1 || at > seats || taken.has(seatOf(letter, at)) || chosen.has(seatOf(letter, at));
      const isNextToChosen = chosen.has(seatOf(letter, number - 1)) || chosen.has(seatOf(letter, number + 1));
      return !isFull(number) && isNextToChosen && isFull(number - 1) && isFull(number + 1)
        ? [seatOf(letter, number)]
        : [];
    }),
  );
