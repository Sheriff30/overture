'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { cn } from '@/lib/cn';
import { useLanguage } from '@/lib/words-context';

/** How long the seats are still theirs. When it runs out, the page finds out what is left. */
export function Countdown({ until, from }: { until: string; from: number }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [now, setNow] = useState(from);
  const left = Math.max(0, Math.ceil((Date.parse(until) - now) / 1000));
  const isOver = left === 0;
  useEffect(() => {
    if (isOver) {
      router.refresh();
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isOver, router]);
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <p className="flex items-baseline gap-3 text-md">
      <span
        role="timer"
        className={cn('font-display text-3xl font-semibold tabular-nums', left < 60 && 'text-danger')}
        dir="ltr"
      >
        {time}
      </span>
      {t('held.left')}
    </p>
  );
}
