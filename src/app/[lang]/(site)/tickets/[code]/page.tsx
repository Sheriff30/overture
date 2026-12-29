import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { encode } from 'uqr';

import { CancelBooking } from '@/components/cancel-booking';
import { Poster } from '@/components/poster';
import { PrintButton } from '@/components/print-button';
import { to } from '@/lib/lang';
import { SITE_URL } from '@/lib/site';
import { metadataOf } from '@/server/metadata';
import { getBooking, getShows } from '@/server/season';
import { requireUser } from '@/server/user';
import { languageOf } from '@/server/words';
import { Alert } from '@/ui';

type Props = { params: Promise<{ lang: string; code: string }>; searchParams: Promise<{ new?: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/tickets', title: t('tickets.title'), isPrivate: true });
};

export default async function TicketPage({ params, searchParams }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const { code } = await params;
  await requireUser(lang, `/tickets/${code}`);
  const [booking, shows] = await Promise.all([getBooking(code), getShows(lang)]);
  const show = shows.find(({ id }) => id === booking?.show_id);
  if (!booking || !show) notFound();
  const { size, data } = encode(`${SITE_URL}${to(lang, `/tickets/${code}`)}`, { border: 2 });
  const dots = data.flatMap((row, y) => row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}h1v1h-1z`] : []))).join('');
  const facts: [string, string][] = [
    ['tickets.date', formats.date(booking.on_date, 'weekday')],
    ['tickets.time', show.startsAt],
    ['tickets.doors', t('tickets.doorsText')],
    ['tickets.name', booking.name],
  ];
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 pt-6 pb-20 sm:px-6">
      {(await searchParams).new && <Alert tone="success">{t('tickets.done')}</Alert>}
      <article className="grid overflow-hidden rounded-lg bg-surface-raised shadow-raised sm:grid-cols-[13rem_minmax(0,1fr)_13rem]">
        <Poster art={show.art} colours={show.colours} className="h-full w-full max-sm:aspect-video" />
        <div className="flex flex-col gap-6 p-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-balance">{show.title}</h1>
            <p className="text-md text-fg-muted">{show.players}</p>
          </div>
          <dl className="grid grid-cols-2 gap-4">
            {facts.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-sm text-fg-muted">{t(label)}</dt>
                <dd className="text-md font-semibold break-words">
                  <bdi>{value}</bdi>
                </dd>
              </div>
            ))}
          </dl>
          <ul aria-label={t('tickets.seats')} className="mt-auto flex flex-wrap gap-2" dir="ltr">
            {booking.tickets.map(({ seat }) => (
              <li
                key={seat}
                className="rounded-md bg-fg px-3 py-1.5 font-display text-lg font-semibold text-fg-inverse"
              >
                {seat}
              </li>
            ))}
          </ul>
        </div>
        <div className="stub flex flex-col items-center justify-center gap-3 p-6">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={t('tickets.qr')}
            className="w-full max-w-44 rounded-sm bg-[white]"
            shapeRendering="crispEdges"
          >
            <path d={dots} fill="#2a1140" />
          </svg>
          <p className="font-mono text-base">{booking.code}</p>
        </div>
      </article>
      <div className="flex flex-wrap items-center gap-2">
        <PrintButton />
        {booking.on_date > new Date().toISOString().slice(0, 10) && <CancelBooking booking={booking.id} />}
        <p className="ms-auto text-md text-fg-muted">{t('tickets.paid', { money: formats.money(booking.total) })}</p>
      </div>
    </div>
  );
}
