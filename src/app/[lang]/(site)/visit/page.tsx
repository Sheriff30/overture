import type { Metadata } from 'next';

import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };
const TOPICS = ['doors', 'late', 'access', 'coats', 'food', 'children'];

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/visit', title: t('nav.visit'), description: t('visit.text') });
};

export default async function VisitPage({ params }: Props) {
  const { lang, t } = await languageOf(params);
  return (
    <div key={lang} className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6">
      <h1 className="max-w-4xl font-display text-4xl font-bold text-balance sm:text-6xl">{t('visit.title')}</h1>
      <p className="mt-6 max-w-xl text-xl text-fg-muted">{t('visit.text')}</p>
      <dl className="mt-14 grid gap-x-10 border-t-2 border-fg md:grid-cols-2">
        {TOPICS.map((topic) => (
          <div key={topic} className="flex flex-col gap-2 border-b border-border py-7">
            <dt className="font-display text-xl font-semibold">{t(`visit.topics.${topic}.title`)}</dt>
            <dd className="max-w-md text-lg text-fg-muted">{t(`visit.topics.${topic}.text`)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
