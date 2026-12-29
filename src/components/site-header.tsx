import Link from 'next/link';
import { Ticket } from 'lucide-react';

import { type Lang, to } from '@/lib/lang';
import { getBookings, getHeld } from '@/server/season';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';
import { buttonLook } from '@/ui';

import { AccountMenu } from './account-menu';
import { LanguageLink } from './language-link';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';

export async function SiteHeader({ lang }: { lang: Lang }) {
  const { t } = await languageOf(Promise.resolve({ lang }));
  const [user, bookings, held] = await Promise.all([getUser(), getBookings(), getHeld()]);
  const today = new Date().toISOString().slice(0, 10);
  const coming = bookings
    .filter(({ on_date: day }) => day >= today)
    .reduce((sum, { tickets }) => sum + tickets.length, 0);
  const label = t('tickets.open', { count: coming });
  return (
    <header className="sticky top-0 z-30 bg-canvas">
      <a href="#main" className="sr-only z-50 rounded-md bg-surface p-3 focus-ring focus:not-sr-only focus:absolute">
        {t('site.skip')}
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 sm:px-6">
        <Logo lang={lang} name={t('site.name')} />
        <nav aria-label={t('site.main')} className="flex items-center max-md:order-4 md:ms-4">
          <Link
            href={to(lang, '/#season')}
            className="rounded-md px-3 py-2 text-md font-medium text-fg focus-ring hover:bg-hover max-md:ps-0"
          >
            {t('nav.season')}
          </Link>
          <Link
            href={to(lang, '/visit')}
            className="rounded-md px-3 py-2 text-md font-medium text-fg focus-ring hover:bg-hover"
          >
            {t('nav.visit')}
          </Link>
        </nav>
        <div className="ms-auto flex items-center gap-1">
          {held && (
            <Link href={to(lang, '/checkout')} className={buttonLook({ className: 'me-1 px-3' })}>
              {t('held.open', { count: held.seats.length })}
            </Link>
          )}
          <Link
            href={to(lang, '/tickets')}
            aria-label={label}
            title={label}
            className="relative flex size-10 items-center justify-center rounded-md focus-ring hover:bg-hover"
          >
            <Ticket aria-hidden="true" className="size-5" />
            {coming > 0 && (
              <span
                key={coming}
                className="absolute end-0 top-0 flex h-5 min-w-5 animate-in items-center justify-center rounded-full bg-accent px-1 text-2xs font-bold text-accent-fg tabular-nums zoom-in-50"
              >
                {coming}
              </span>
            )}
          </Link>
          <AccountMenu user={user} />
        </div>
        <div className="flex items-center max-md:order-5 max-md:ms-auto">
          <LanguageLink />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
