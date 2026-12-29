import Link from 'next/link';

import { type Lang, to } from '@/lib/lang';
import { languageOf } from '@/server/words';

export async function SiteFooter({ lang }: { lang: Lang }) {
  const { t } = await languageOf(Promise.resolve({ lang }));
  return (
    <footer className="mt-auto bg-[#2a1140] text-[#f1ecfb]">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-14 sm:px-6">
        <p className="font-display text-4xl font-semibold text-balance sm:text-6xl">{t('footer.last')}</p>
        <div className="flex flex-wrap items-end justify-between gap-6 border-t border-[#f1ecfb]/25 pt-6 text-md">
          <div>
            <p>{t('footer.where')}</p>
            <p className="text-[#c9b6e6]">{t('footer.box')}</p>
          </div>
          <p className="max-w-sm text-base text-[#c9b6e6]">{t('footer.sample')}</p>
          <Link href={to(lang, '/visit')} className="rounded-sm underline underline-offset-4 focus-ring">
            {t('nav.visit')}
          </Link>
        </div>
      </div>
      <p lang="en" dir="ltr" className="mx-auto max-w-7xl px-4 pb-6 text-center text-base">
        Made with love by Sherif Fouad
      </p>
    </footer>
  );
}
