import type { Metadata } from 'next';
import Link from 'next/link';
import { TimerOff } from 'lucide-react';

import { bookSeats, dropHolds } from '@/actions/seats';
import { HiddenFields } from '@/components/auth-heading';
import { Countdown } from '@/components/countdown';
import { Poster } from '@/components/poster';
import { priceOf } from '@/lib/hall';
import { to } from '@/lib/lang';
import { metadataOf } from '@/server/metadata';
import { getHeld, getRows, getShows } from '@/server/season';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';
import { ActionForm, Button, buttonLook, Empty, Field, SubmitButton } from '@/ui';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/checkout', title: t('checkout.title'), isPrivate: true });
};

export default async function CheckoutPage({ params }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const [held, shows, rows, user] = await Promise.all([getHeld(), getShows(lang), getRows(), getUser()]);
  const show = shows.find(({ id }) => id === held?.show);
  if (!held || !show)
    return (
      <Empty icon={<TimerOff />} title={t('held.none')} text={t('held.noneText')} className="py-28">
        <Link href={to(lang, '/#season')} className={buttonLook({ size: 'lg' })}>
          {t('home.see')}
        </Link>
      </Empty>
    );
  const seats = held.seats.map((seat) => ({
    seat,
    price: priceOf(show.price, rows.find(({ letter }) => seat.startsWith(letter))?.tier ?? 'middle'),
  }));
  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-20 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">{t('checkout.title')}</h1>
        <Countdown until={held.until} from={new Date().getTime()} />
      </div>
      <div className="mt-8 grid items-start gap-8 md:grid-cols-2">
        <section className="overflow-hidden rounded-lg bg-surface">
          <Poster art={show.art} colours={show.colours} className="aspect-video w-full" />
          <div className="flex flex-col gap-4 p-6">
            <div>
              <h2 className="font-display text-xl font-semibold">{show.title}</h2>
              <p className="text-md text-fg-muted">
                {t('show.when', { date: formats.date(held.day, 'weekday'), time: show.startsAt })}
              </p>
            </div>
            <ul className="flex flex-col gap-1.5 text-md">
              {seats.map(({ seat, price }) => (
                <li key={seat} className="flex justify-between">
                  <span>{t('seats.name', { row: seat.slice(0, 1), seat: seat.slice(1) })}</span>
                  <span className="tabular-nums">{formats.money(price)}</span>
                </li>
              ))}
            </ul>
            <p className="flex items-baseline justify-between border-t border-border pt-3 text-md">
              {t('seats.total')}
              <span className="font-display text-2xl font-semibold tabular-nums">
                {formats.money(seats.reduce((sum, { price }) => sum + price, 0))}
              </span>
            </p>
          </div>
        </section>
        <div className="flex flex-col gap-4">
          <ActionForm action={bookSeats} className="flex flex-col gap-5">
            <HiddenFields lang={lang} />
            <Field
              name="name"
              label={t('checkout.name')}
              hint={t('checkout.nameHint')}
              autoComplete="name"
              dir="auto"
              required
              defaultValue={user?.name}
            />
            <SubmitButton size="lg">{t('checkout.submit')}</SubmitButton>
            <p className="text-fg-muted">{t('checkout.pay')}</p>
          </ActionForm>
          <form action={dropHolds}>
            <input type="hidden" name="back" value={to(lang, `/concerts/${show.slug}/seats?on=${held.day}`)} />
            <Button type="submit" variant="ghost" className="-ms-4">
              {t('checkout.other')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
