import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { Row } from '@/lib/hall';
import { renderWith } from '@/testing/render';

import { Poster, POSTERS } from './poster';
import { SeatMap } from './seat-map';

const actions = vi.hoisted(() => ({
  holdSeats: vi.fn(async (_state: unknown, _form: FormData) => ({ problem: 'errors.taken' })),
}));
vi.mock('@/actions/seats', () => actions);

const rows: Row[] = [
  { letter: 'A', seats: 8, tier: 'front' },
  { letter: 'B', seats: 8, tier: 'middle' },
];
const map = <SeatMap show="1" day="2027-01-08" price={3000} rows={rows} taken={['A1']} mine={[]} />;

describe('choosing seats', () => {
  it('adds up, sends them, and says when someone was quicker', async () => {
    const { person } = renderWith(map);
    await person.click(screen.getByRole('button', { name: /Row A, seat 3/ }));
    await person.click(screen.getByRole('button', { name: /Row B, seat 3/ }));
    expect(screen.getByText(/\$72/)).toBeTruthy();
    await person.click(screen.getByRole('button', { name: 'Hold these 2 seats' }));
    expect(actions.holdSeats.mock.calls[0]?.[1].get('seats')).toBe('A3,B3');
    expect((await screen.findByRole('alert')).textContent).toContain('just gone');
  });
  it('doesn’t sell a seat twice, or more than six', async () => {
    const { person } = renderWith(map);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Row A, seat 1, taken' }).disabled).toBe(true);
    for (const seat of [1, 2, 3, 4, 5, 6, 7])
      await person.click(screen.getByRole('button', { name: new RegExp(`Row B, seat ${seat}`) }));
    expect(screen.getByText('Six seats at most for one booking.')).toBeTruthy();
  });
  it('finds the best ones, and mentions a seat left alone', async () => {
    const { person } = renderWith(map);
    await person.click(screen.getByRole('button', { name: 'Find' }));
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(2);
    for (const button of screen.getAllByRole('button', { pressed: true })) await person.click(button);
    await person.click(screen.getByRole('button', { name: /Row A, seat 3/ }));
    expect(screen.getByText(/leaves one seat alone/)).toBeTruthy();
  });
});

it('has a poster for every kind of evening', () => {
  for (const art of POSTERS) {
    const { container, unmount } = renderWith(<Poster art={art} colours={['#000000']} />);
    expect(container.querySelector('svg')?.childElementCount, art).toBeGreaterThan(0);
    unmount();
  }
});
