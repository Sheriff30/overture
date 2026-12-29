import { describe, expect, it } from 'vitest';

import { bestSeats, lonelySeats, nextDates, priceOf, type Row } from './hall';

const rows: Row[] = [
  { letter: 'A', seats: 6, tier: 'front' },
  { letter: 'B', seats: 6, tier: 'middle' },
];

describe('the hall', () => {
  it('asks more for the front than for the balcony', () => {
    expect([priceOf(3000, 'front'), priceOf(3000, 'middle'), priceOf(3000, 'back'), priceOf(3000, 'balcony')]).toEqual([
      4200, 3000, 2300, 1800,
    ]);
  });
  it('knows the next evenings, and never sells today', () => {
    // A Friday.
    const friday = new Date('2027-01-01T10:00:00Z');
    expect(nextDates(5, friday, 2)).toEqual(['2027-01-08', '2027-01-15']);
    expect(nextDates(6, friday, 1)).toEqual(['2027-01-02']);
    expect(nextDates(4, friday, 1)).toEqual(['2027-01-07']);
  });
  it('finds the best seats together', () => {
    expect(bestSeats(rows, new Set(), 2)).toHaveLength(2);
    expect(bestSeats(rows, new Set(['A1', 'A3', 'A5', 'B2', 'B4', 'B6']), 2)).toBeNull();
    expect(bestSeats(rows, new Set(['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'B3']), 3)).toEqual(['B4', 'B5', 'B6']);
  });
  it('notices a seat left alone', () => {
    expect(lonelySeats(rows, new Set(['A1']), new Set(['A3', 'A4']))).toEqual(['A2']);
    expect(lonelySeats(rows, new Set(), new Set(['A3']))).toEqual([]);
  });
});
