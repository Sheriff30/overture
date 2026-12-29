import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Poster } from '@/components/poster';
import { nextDates, priceOf } from '@/lib/hall';
import { to } from '@/lib/lang';
import { SITE_URL } from '@/lib/site';
import { findShow } from '@/server/find-show';
import { metadataOf } from '@/server/metadata';
import { getRows, getTaken } from '@/server/season';

type Props = { params: Promise<{ lang: string; slug: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, show } = await findShow(params);
  return metadataOf({ lang, path: `/concerts/${show.slug}`, title: show.title, description: show.about });
};

export default async function ShowPage({ params }: Props) {
  const { lang, t, formats, show } = await findShow(params);
  const rows = await getRows();
  const all = rows.reduce((sum, { seats }) => sum + seats, 0);
  const evenings = await Promise.all(
    nextDates(show.weekday, new Date()).map(async (day) => ({
      day,
      free: all - (await getTaken(show.id, day)).length,
    })),
  );
  const events = evenings.map(({ day }) => ({
    '@context': 'https://schema.org',
    '@type': 'MusicEvent',
    name: show.title,
    startDate: `${day}T${show.startsAt}`,
    performer: { '@type': 'PerformingGroup', name: show.players },
    location: { '@type': 'MusicVenue', name: 'Overture', address: '3 String Street' },
    offers: {
      '@type': 'AggregateOffer',
      lowPrice: priceOf(show.price, 'balcony') / 100,
      priceCurrency: 'USD',
      url: `${SITE_URL}${to(lang, `/concerts/${show.slug}`)}`,
    },
  }));
  return (
    <article className="mx-auto max-w-6xl px-4 pt-6 pb-20 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(events).replaceAll('<', '\\u003c') }}
      />
      <div className="grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-14">
        <Poster
          art={show.art}
          colours={show.colours}
          className="poster-in aspect-4/5 w-full rounded-lg max-md:aspect-square md:sticky md:top-24"
        />
        <div className="flex flex-col gap-10">
          <header className="flex flex-col gap-4">
            <h1 className="font-display text-4xl font-bold text-balance sm:text-6xl">{show.title}</h1>
            <p className="text-xl">{show.players}</p>
            <p className="max-w-prose text-lg text-pretty text-fg-muted">{show.about}</p>
          </header>
          <section>
            <h2 className="font-display text-xl font-semibold">{t('show.evenings')}</h2>
            <ul className="mt-4 flex flex-col gap-2">
              {evenings.map(({ day, free }) => (
                <li key={day}>
                  <Link
                    href={to(lang, `/concerts/${show.slug}/seats?on=${day}`)}
                    className="group flex flex-wrap items-center gap-x-5 gap-y-1 rounded-md bg-surface px-5 py-4 focus-ring transition-colors hover:bg-fg hover:text-fg-inverse"
                  >
                    <span className="text-lg font-semibold">
                      {t('show.when', { date: formats.date(day, 'weekday'), time: show.startsAt })}
                    </span>
                    <span className="text-fg-muted group-hover:text-fg-inverse">{t('show.free', { count: free })}</span>
                    <span className="ms-auto flex items-center gap-2 text-md font-medium">
                      {t('home.choose')}
                      <ArrowRight
                        aria-hidden="true"
                        className="size-4 transition-transform group-hover:translate-x-1 rtl:-scale-x-100"
                      />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="font-display text-xl font-semibold">{t('show.programme')}</h2>
            <ol className="mt-4">
              {show.programme.map(({ title, minutes }) => (
                <li key={title} className="flex items-baseline gap-3 border-b border-border py-3 text-lg">
                  <span>{title}</span>
                  <span className="ms-auto text-md text-fg-muted">{t('show.minutes', { count: minutes })}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-md text-fg-muted">{t('show.length', { count: show.minutes })}</p>
          </section>
        </div>
      </div>
    </article>
  );
}
