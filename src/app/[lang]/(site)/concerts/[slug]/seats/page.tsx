import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { SeatMap } from '@/components/seat-map';
import { cn } from '@/lib/cn';
import { nextDates } from '@/lib/hall';
import { to } from '@/lib/lang';
import { findShow } from '@/server/find-show';
import { metadataOf } from '@/server/metadata';
import { getHeld, getRows, getTaken } from '@/server/season';

type Props = { params: Promise<{ lang: string; slug: string }>; searchParams: Promise<{ on?: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t, show } = await findShow(params);
  return metadataOf({
    lang,
    path: `/concerts/${show.slug}/seats`,
    title: t('seats.title', { show: show.title }),
    isPrivate: true,
  });
};

export default async function SeatsPage({ params, searchParams }: Props) {
  const { lang, t, formats, show } = await findShow(params);
  const { on } = await searchParams;
  const days = nextDates(show.weekday, new Date());
  const day = days.find((each) => each === on);
  // An evening that has gone, or never was.
  if (!day) redirect(to(lang, `/concerts/${show.slug}`));
  const [rows, taken, held] = await Promise.all([getRows(), getTaken(show.id, day), getHeld()]);
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-20 sm:px-6">
      <Link
        href={to(lang, `/concerts/${show.slug}`)}
        className="rounded-sm text-md text-fg-muted underline-offset-4 focus-ring hover:underline"
      >
        {show.title}
      </Link>
      <h1 className="mt-1 font-display text-3xl font-bold text-balance sm:text-4xl">{t('seats.heading')}</h1>
      <nav aria-label={t('show.evenings')} className="-mx-1 my-6 scrollbar-none flex gap-2 overflow-x-auto p-1">
        {days.map((each) => (
          <Link
            key={each}
            href={`?on=${each}`}
            aria-current={each === day ? 'date' : undefined}
            className={cn(
              'shrink-0 rounded-md border px-4 py-2 text-md font-medium focus-ring',
              each === day ? 'border-fg bg-fg text-fg-inverse' : 'border-border-strong hover:bg-hover',
            )}
          >
            {formats.date(each, 'weekday')}
          </Link>
        ))}
      </nav>
      <SeatMap
        key={day}
        show={show.id}
        day={day}
        price={show.price}
        rows={rows}
        taken={taken}
        mine={held?.show === show.id && held.day === day ? held.seats : []}
      />
    </div>
  );
}
