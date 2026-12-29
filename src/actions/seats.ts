'use server';

import { refresh, revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { type FormAction, readForm, typedIn } from '@/lib/form';
import { DEFAULT_LANG, isLang, to } from '@/lib/lang';
import { supabase } from '@/server/supabase';
import { ensureUser } from '@/server/user';

const REFUSED: Record<string, string> = {
  taken: 'errors.taken',
  too_many: 'errors.tooMany',
  no_show: 'errors.noShow',
  expired: 'errors.expired',
  enough: 'errors.enough',
};
const langOf = (value: string) => (isLang(value) ? value : DEFAULT_LANG);

export const holdSeats: FormAction = async (_state, form) => {
  const schema = z.object({
    show: z.uuid(),
    day: z.iso.date(),
    seats: z.string().regex(/^[A-Z]\d{1,2}(,[A-Z]\d{1,2}){0,5}$/),
    lang: z.string(),
  });
  const { data } = readForm(schema, form);
  if (!data) return { problem: 'errors.connection' };
  await ensureUser();
  const { error } = await (
    await supabase()
  ).rpc('hold_seats', { show: data.show, day: data.day, wanted: data.seats.split(',') });
  if (error) {
    // Show the seats as they are now.
    refresh();
    return { problem: REFUSED[error.message] ?? 'errors.connection' };
  }
  revalidatePath('/', 'layout');
  redirect(to(langOf(data.lang), '/checkout'));
};

export const dropHolds = async (form: FormData) => {
  await (await supabase()).rpc('drop_holds');
  revalidatePath('/', 'layout');
  const back = form.get('back');
  redirect(typeof back === 'string' && /^\/(en|ar)\/concerts\//.test(back) ? back : '/');
};

export const bookSeats: FormAction = async (_state, form) => {
  const { data, failed } = readForm(
    z.object({ name: z.string().trim().min(1, 'errors.required').max(80, 'errors.long'), lang: z.string() }),
    form,
  );
  if (failed) return failed;
  const { data: code, error } = await (await supabase()).rpc('book_held', { name: data.name });
  if (error) return { problem: REFUSED[error.message] ?? 'errors.connection', values: typedIn(form) };
  revalidatePath('/', 'layout');
  redirect(to(langOf(data.lang), `/tickets/${code}?new=1`));
};

export const cancelBooking: FormAction = async (_state, form) => {
  const { data } = readForm(z.object({ booking: z.uuid(), lang: z.string() }), form);
  if (!data) return { problem: 'errors.connection' };
  const { data: isGone, error } = await (await supabase()).rpc('cancel_booking', { booking: data.booking });
  if (error) return { problem: 'errors.connection' };
  if (!isGone) return { problem: 'errors.tooLate' };
  revalidatePath('/', 'layout');
  redirect(to(langOf(data.lang), '/tickets'));
};
