'use client';

import { cancelBooking } from '@/actions/seats';
import { useLanguage } from '@/lib/words-context';
import { ActionForm, Button, Dialog, SubmitButton } from '@/ui';

export function CancelBooking({ booking }: { booking: string }) {
  const { t, lang } = useLanguage();
  return (
    <Dialog
      trigger={
        <Button variant="ghost" className="print:hidden">
          {t('tickets.cancel')}
        </Button>
      }
      title={t('tickets.cancelTitle')}
      text={t('tickets.cancelText')}
    >
      <ActionForm action={cancelBooking} className="flex flex-col gap-4">
        <input type="hidden" name="booking" value={booking} />
        <input type="hidden" name="lang" value={lang} />
        <SubmitButton variant="danger" className="self-end">
          {t('tickets.cancelYes')}
        </SubmitButton>
      </ActionForm>
    </Dialog>
  );
}
