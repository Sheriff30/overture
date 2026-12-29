import 'server-only';

import { notFound } from 'next/navigation';

import { getShows } from './season';
import { languageOf } from './words';

/** The show in a page's address, with the language to write about it in. */
export const findShow = async (params: Promise<{ lang: string; slug: string }>) => {
  const language = await languageOf(params);
  const { slug } = await params;
  const show = (await getShows(language.lang)).find((each) => each.slug === slug);
  if (!show) notFound();
  return { ...language, show };
};
