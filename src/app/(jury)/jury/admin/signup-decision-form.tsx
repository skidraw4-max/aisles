'use client';

import { useState } from 'react';
import { buttonClass } from '../jury-controls';
import { decideAdminSignup } from './actions';
import styles from './admin.module.css';

export function SignupDecisionForm({ userId, defaultReason }: { userId: string; defaultReason: string }) {
  const [reason, setReason] = useState(defaultReason);
  return (
    <form className={styles.form} action={decideAdminSignup}>
      <input type="hidden" name="userId" value={userId} />
      <button className={buttonClass('primary')} type="submit" name="decision" value="approve">승인</button>
      <label>거절 사유
        <textarea name="reason" maxLength={500} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <button className={buttonClass('danger')} type="submit" name="decision" value="reject" disabled={reason.trim().length === 0}>거절</button>
    </form>
  );
}
