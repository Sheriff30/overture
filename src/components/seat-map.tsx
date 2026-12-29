'use client';

import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';

import { holdSeats } from '@/actions/seats';
import { cn } from '@/lib/cn';
import { bestSeats, lonelySeats, MAX_SEATS, priceOf, type Row, seatOf, TIERS } from '@/lib/hall';
import { useLanguage } from '@/lib/words-context';
import { ActionForm, Alert, Button, SubmitButton } from '@/ui';

type Props = { show: string; day: string; price: number; rows: Row[]; taken: string[]; mine: string[] };

/** The hall from above. Every seat is a button that says where it is and what it costs. */
export function SeatMap({ show, day, price, rows, taken, mine }: Props) {
  const { t, lang, formats } = useLanguage();
  const [chosen, setChosen] = useState<string[]>(mine);
  const [party, setParty] = useState(2);
  const [note, setNote] = useState('');
  const floor = useRef<HTMLDivElement>(null);
  // On a small screen, start at the middle of the hall.
  useLayoutEffect(() => {
    const box = floor.current;
    if (box) box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2;
  }, []);
  const gone = new Set(taken);
  // Someone was quicker: a seat that has gone is not chosen any more.
  const kept = chosen.filter((seat) => !gone.has(seat));
  const costs = new Map(
    rows.flatMap(({ letter, seats, tier }) =>
      Array.from({ length: seats }, (_, index) => [seatOf(letter, index + 1), priceOf(price, tier)] as const),
    ),
  );
  const total = kept.reduce((sum, seat) => sum + (costs.get(seat) ?? 0), 0);
  const lonely = lonelySeats(rows, gone, new Set(kept));

  const handleSeat = (seat: string) => {
    setNote('');
    if (kept.includes(seat)) setChosen(kept.filter((each) => each !== seat));
    else if (kept.length === MAX_SEATS) setNote(t('errors.tooMany'));
    else setChosen([...kept, seat]);
  };
  const handleBest = () => {
    const best = bestSeats(rows, gone, party);
    setNote(best ? '' : t('seats.noneTogether', { count: party }));
    if (best) setChosen(best);
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-5 rounded-lg bg-surface py-6">
        <div ref={floor} className="scrollbar-none overflow-x-auto" dir="ltr">
          <div className="hall">
            <div
              aria-hidden="true"
              className="mb-7 flex h-14 w-80 items-center justify-center rounded-b-[100%] bg-fg text-md font-semibold text-fg-inverse"
            >
              {t('seats.stage')}
            </div>
            {rows.map(({ letter, seats, tier }, index) => (
              <fieldset
                key={letter}
                aria-label={t('seats.row', { row: letter })}
                className={cn(
                  'hall-row',
                  `tier-${tier}`,
                  tier === 'balcony' && rows[index - 1]?.tier !== 'balcony' && 'mt-9',
                )}
              >
                {Array.from({ length: seats }, (_, at) => {
                  const seat = seatOf(letter, at + 1);
                  const isGone = gone.has(seat);
                  const fromMiddle = Math.abs(at + 0.5 - seats / 2) / 12;
                  return (
                    <button
                      key={seat}
                      type="button"
                      disabled={isGone}
                      aria-pressed={kept.includes(seat)}
                      aria-label={
                        isGone
                          ? t('seats.gone', { row: letter, seat: at + 1 })
                          : t('seats.seat', { row: letter, seat: at + 1, money: formats.money(costs.get(seat) ?? 0) })
                      }
                      title={isGone ? undefined : `${seat} ${formats.money(costs.get(seat) ?? 0)}`}
                      className="seat"
                      // The rows bend towards the stage at their ends.
                      style={{ '--dip': `${(-fromMiddle * fromMiddle * 26).toFixed(1)}px` } as CSSProperties}
                      onClick={() => handleSeat(seat)}
                    >
                      {at + 1}
                    </button>
                  );
                })}
              </fieldset>
            ))}
          </div>
        </div>
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 px-4 text-base">
          {TIERS.map((tier) => (
            <li key={tier} className={cn('flex items-center gap-2', `tier-${tier}`)}>
              <span aria-hidden="true" className="size-3.5 rounded-sm bg-(--tier)" />
              {t(`tier.${tier}`)}
              <span className="font-semibold tabular-nums">{formats.money(priceOf(price, tier))}</span>
            </li>
          ))}
          <li className="flex items-center gap-2 text-fg-muted">
            <span aria-hidden="true" className="size-3.5 rounded-sm border border-border-strong" />
            {t('seats.taken')}
          </li>
        </ul>
      </div>

      <aside className="flex flex-col gap-6 lg:sticky lg:top-20">
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-semibold">{t('seats.best')}</h2>
          <div className="flex gap-2">
            <label className="flex h-10 grow items-center gap-2 rounded-md border border-border-strong bg-surface px-3 text-base">
              <span className="text-fg-muted">{t('seats.party')}</span>
              <select
                value={party}
                onChange={(event) => setParty(Number(event.target.value))}
                className="ms-auto bg-transparent font-semibold outline-none"
              >
                {Array.from({ length: MAX_SEATS }, (_, index) => (
                  <option key={index} value={index + 1} className="bg-surface text-fg">
                    {index + 1}
                  </option>
                ))}
              </select>
            </label>
            <Button variant="outline" className="h-10" onClick={handleBest}>
              <Sparkles aria-hidden="true" />
              {t('seats.find')}
            </Button>
          </div>
        </div>
        <ActionForm action={holdSeats} className="flex flex-col gap-4 border-t border-border pt-5">
          <input type="hidden" name="show" value={show} />
          <input type="hidden" name="day" value={day} />
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="seats" value={kept.join(',')} />
          <div aria-live="polite" className="flex flex-col gap-2">
            {kept.length ? (
              <ul className="flex flex-col gap-1.5 text-md">
                {kept.map((seat) => (
                  <li key={seat} className="flex animate-in justify-between gap-4 fade-in-0 slide-in-from-top-1">
                    <span>{t('seats.name', { row: seat.slice(0, 1), seat: seat.slice(1) })}</span>
                    <span className="tabular-nums">{formats.money(costs.get(seat) ?? 0)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-md text-fg-muted">{t('seats.choose')}</p>
            )}
            {note && <p className="text-base font-medium text-danger">{note}</p>}
          </div>
          {lonely.length > 0 && <Alert>{t('seats.lonely', { count: lonely.length })}</Alert>}
          <p className="flex items-baseline justify-between border-t border-border pt-3 text-md">
            {t('seats.total')}
            <span className="font-display text-2xl font-semibold tabular-nums">{formats.money(total)}</span>
          </p>
          <SubmitButton size="lg" disabled={!kept.length}>
            {t('seats.hold', { count: kept.length })}
          </SubmitButton>
          <p className="text-sm text-fg-muted">{t('seats.holdNote')}</p>
        </ActionForm>
      </aside>
    </div>
  );
}
