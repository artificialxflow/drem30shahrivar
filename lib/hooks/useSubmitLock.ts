'use client';

import { useCallback, useState } from 'react';

/** جلوگیری از double-submit روی اقدامات async */
export function useSubmitLock() {
  const [submitting, setSubmitting] = useState(false);

  const run = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
      if (submitting) return undefined;
      setSubmitting(true);
      try {
        return await fn();
      } finally {
        setSubmitting(false);
      }
    },
    [submitting],
  );

  return { submitting, run };
}