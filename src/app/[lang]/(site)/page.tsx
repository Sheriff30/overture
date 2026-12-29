import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { Poster } from '@/components/poster';
import { Strings } from '@/components/strings';
import { cn } from '@/lib/cn';
import { nextDates, priceOf } from '@/lib/hall';
import { to } from '@/lib/lang';
import { metadataOf } from '@/server/metadata';
import { getShows } from '@/server/season';
import { languageOf } from '@/server/words';
import { buttonLook } from '@/ui';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/', title: t('home.title'), description: t('site.description') });
};

export default async function HomePage({ params }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const now = new Date();
  const shows = (await getShows(lang))
    .map((show) => ({ ...show, next: nextDates(show.weekday, now, 1)[0] ?? '' }))
    .sort((a, b) => (a.next + a.startsAt).localeCompare(b.next + b.startsAt));
  const [first] = shows;
  return (
    <>
      <section className="relative overflow-hidden">
        <Strings />
        <div className="pointer-events-none relative mx-auto flex min-h-[34rem] max-w-6xl flex-col justify-end gap-8 px-4 pt-20 pb-14 sm:min-h-[38rem] sm:px-6">
          <h1 className="max-w-5xl font-display text-4xl font-bold text-balance sm:text-6xl lg:text-7xl">
            {t('home.title')}
          </h1>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <p className="max-w-md bg-canvas/80 text-lg">{t('home.text')}</p>
            <Link href="#season" className={buttonLook({ size: 'lg', className: 'pointer-events-auto' })}>
              {t('home.see')}
            </Link>
          </div>
        </div>
      </section>

      {first && (
        <section className="bg-[#2a1140] text-[#f1ecfb]">
          <div className="mx-auto grid max-w-6xl items-stretch sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:px-6">
            <Poster
              art={first.art}
              colours={first.colours}
              className="poster-in aspect-4/5 w-full max-sm:aspect-square"
            />
            <div className="flex flex-col justify-between gap-10 px-4 py-10 sm:ps-12 sm:pe-0">
              <p className="text-lg text-[#c9b6e6]">{t('home.next')}</p>
              <div className="flex flex-col gap-4">
                <h2 className="font-display text-3xl font-semibold text-balance sm:text-5xl">{first.title}</h2>
                <p className="text-lg">{first.players}</p>
                <p className="max-w-lg text-md text-[#c9b6e6]">{first.about}</p>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <Link
                  href={to(lang, `/concerts/${first.slug}/seats?on=${first.next}`)}
                  className={cn(buttonLook({ size: 'lg' }), 'bg-[#ff5b2e] text-[#2a1140] hover:bg-[#ff7a54]')}
                >
                  {t('home.choose')}
                </Link>
                <p className="text-md">
                  {t('show.when', { date: formats.date(first.next, 'weekday'), time: first.startsAt })}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      <section id="season" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-20 sm:px-6">
        <h2 className="font-display text-3xl font-semibold sm:text-4xl">{t('home.season')}</h2>
        <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {shows.map((show, index) => (
            <li key={show.id} className={index % 2 ? 'lg:mt-14' : undefined}>
              <Link
                href={to(lang, `/concerts/${show.slug}`)}
                className="group flex flex-col gap-4 rounded-md focus-ring"
              >
                <span
                  className="poster-in block overflow-hidden rounded-md"
                  style={{ '--n': index % 4 } as CSSProperties}
                >
                  <Poster
                    art={show.art}
                    colours={show.colours}
                    className="aspect-4/5 w-full transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                  />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-base font-semibold text-accent">
                    {t('show.when', { date: formats.date(show.next, 'weekday'), time: show.startsAt })}
                  </span>
                  <span className="font-display text-xl font-semibold text-balance">{show.title}</span>
                  <span className="text-md text-fg-muted">{show.players}</span>
                  <span className="text-md">
                    {t('show.from', { money: formats.money(priceOf(show.price, 'balcony')) })}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
