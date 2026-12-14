'use client';

import { useCallback, useEffect, useId, useRef, useState, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';
import { AccountDialogLock, accountDialogMayClose } from './account-connect-dialog-state';
import { buttonClass } from './jury-controls';
import styles from './jury.module.css';

/** Opens the existing read-only account stepper without leaving the service cards. */
export function AccountConnectDialog({ label, children, variant = 'secondary' }: { label: string; children: ReactNode; variant?: 'primary' | 'secondary' }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [locked, setLocked] = useState(false);
  const [shown, setShown] = useState(false);
  const setLock = useCallback((value: boolean) => setLocked(value), []);
  useEffect(() => {
    const dialog = ref.current;
    if (shown && dialog && !dialog.open) dialog.showModal();
  }, [shown]);
  const requestClose = () => {
    if (!accountDialogMayClose(locked)) return;
    ref.current?.close();
  };
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    if (!accountDialogMayClose(locked)) event.preventDefault();
  };
  const onBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target !== event.currentTarget) return;
    if (!accountDialogMayClose(locked)) return;
    event.currentTarget.close();
  };
  return (
    <AccountDialogLock.Provider value={setLock}>
      <button type="button" className={buttonClass(variant)} onClick={() => setShown(true)} aria-haspopup="dialog">
        {label}
      </button>
      <dialog
        ref={ref}
        className={styles.accountDialog}
        aria-labelledby={titleId}
        onCancel={onCancel}
        onClick={onBackdrop}
        onClose={() => {
          if (!accountDialogMayClose(locked)) {
            ref.current?.showModal();
            return;
          }
          setShown(false);
        }}
      >
        <div className={styles.accountDialogHead}>
          <h3 id={titleId}>읽기 전용 계정 연결</h3>
          <button type="button" className={buttonClass('ghost')} onClick={requestClose} disabled={!accountDialogMayClose(locked)}>
            닫기
          </button>
        </div>
        <div className={styles.accountDialogBody}>{shown ? children : null}</div>
      </dialog>
    </AccountDialogLock.Provider>
  );
}
