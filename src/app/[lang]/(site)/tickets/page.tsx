import type { Metadata } from 'next';
import Link from 'next/link';
import { Ticket } from 'lucide-react';

import { Poster } from '@/components/poster';
import { cn } from '@/lib/cn';
import { to } from '@/lib/lang';
import { metadataOf } from '@/server/metadata';
import { getBookings, getShows } from '@/server/season';
import { languageOf } from '@/server/words';
import { buttonLook, Empty } from '@/ui';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/tickets', title: t('tickets.title'), isPrivate: true });
};

export default async function TicketsPage({ params }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const [bookings, shows] = await Promise.all([getBookings(), getShows(lang)]);
  const today = new Date().toISOString().slice(0, 10);
  if (!bookings.length)
    return (
      <Empty icon={<Ticket />} title={t('tickets.empty')} text={t('tickets.emptyText')} className="py-28">
        <Link href={to(lang, '/#season')} className={buttonLook({ size: 'lg' })}>
          {t('home.see')}
        </Link>
      </Empty>
    );
  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-20 sm:px-6">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">{t('tickets.title')}</h1>
      <ul className="mt-8 flex flex-col gap-4">
        {bookings.map((booking) => {
          const show = shows.find(({ id }) => id === booking.show_id);
          return (
            show && (
              <li key={booking.id} className={cn(booking.on_date < today && 'opacity-60')}>
                <Link
                  href={to(lang, `/tickets/${booking.code}`)}
                  className="group flex overflow-hidden rounded-lg bg-surface focus-ring transition-shadow hover:shadow-raised"
                >
                  <Poster art={show.art} colours={show.colours} className="w-24 shrink-0 self-stretch sm:w-36" />
                  <span className="flex grow flex-wrap items-center gap-x-6 gap-y-2 p-5">
                    <span className="flex flex-col">
                      <span className="font-display text-xl font-semibold">{show.title}</span>
                      <span className="text-md text-fg-muted">
                        {t('show.when', { date: formats.date(booking.on_date, 'weekday'), time: show.startsAt })}
                      </span>
                    </span>
                    <span className="text-lg font-semibold sm:ms-auto" dir="ltr">
                      {booking.tickets.map(({ seat }) => seat).join(' ')}
                    </span>
                  </span>
                </Link>
              </li>
            )
          );
        })}
      </ul>
    </div>
  );
}
