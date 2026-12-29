import type { MetadataRoute } from 'next';

import { LANGS, to } from '@/lib/lang';
import { SITE_URL } from '@/lib/site';
import { getShows } from '@/server/season';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = ['/', '/visit', ...(await getShows('en')).map(({ slug }) => `/concerts/${slug}`)];
  return paths.flatMap((path) =>
    LANGS.map((lang) => ({
      url: SITE_URL + to(lang, path),
      alternates: { languages: Object.fromEntries(LANGS.map((each) => [each, SITE_URL + to(each, path)])) },
    })),
  );
}
