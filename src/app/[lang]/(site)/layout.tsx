import type { ReactNode } from 'react';

import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { languageOf } from '@/server/words';

export default async function SiteLayout({
  params,
  children,
}: {
  params: Promise<{ lang: string }>;
  children: ReactNode;
}) {
  const { lang } = await languageOf(params);
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="contents print:hidden">
        <SiteHeader lang={lang} />
      </div>
      <main id="main">{children}</main>
      <div className="contents print:hidden">
        <SiteFooter lang={lang} />
      </div>
    </div>
  );
}
