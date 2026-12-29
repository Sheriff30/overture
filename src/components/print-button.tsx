'use client';

import { Printer } from 'lucide-react';

import { useLanguage } from '@/lib/words-context';
import { Button } from '@/ui';

export function PrintButton() {
  const { t } = useLanguage();
  return (
    <Button variant="outline" className="print:hidden" onClick={() => window.print()}>
      <Printer aria-hidden="true" />
      {t('tickets.print')}
    </Button>
  );
}
