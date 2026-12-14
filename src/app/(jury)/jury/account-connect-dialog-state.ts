'use client';

import { createContext, useContext, useEffect } from 'react';

/** Observation keeps the dialog from closing. Anywhere else this is a no-op. */
const AccountDialogLock = createContext<(locked: boolean) => void>(() => {});

export function accountDialogMayClose(locked: boolean): boolean {
  return !locked;
}

export function useAccountDialogLock(locked: boolean) {
  const setLocked = useContext(AccountDialogLock);
  useEffect(() => {
    setLocked(locked);
    return () => setLocked(false);
  }, [locked, setLocked]);
}

export { AccountDialogLock };
