'use client';

import { useState } from 'react';
import { createJuryInvitation } from '@/app/(jury)/jury/organization/invitations/actions';
import styles from './jury-entry.module.css';
import listStyles from './invitation.module.css';

const INVITE_ROLES = ['ADMIN', 'REVIEWER', 'DEVELOPER', 'VIEWER'] as const;

export function JuryInvitationForm() {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<(typeof INVITE_ROLES)[number]>('VIEWER');
  const [message, setMessage] = useState<string | null>(null);
  const [invitationUrl, setInvitationUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleInvite = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    setInvitationUrl(null);
    setLoading(true);
    try {
      const formData = new FormData();
      formData.set('email', email);
      formData.set('role', role);
      const result = await createJuryInvitation(formData);
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      setInvitationUrl(result.invitationUrl);
      setEmail('');
      setRole('VIEWER');
    } catch {
      setMessage('초대를 만들지 못했어요');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={handleInvite}>
      <h2 className={styles.loginTitle}>구성원 초대</h2>
      <p>대기 중인 초대는 만료일까지 쓸 수 있어요. 이 화면에서는 초대를 취소할 수 없어요.</p>
      <label className={styles.field}>
        이메일
        <input
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <label className={styles.field}>
        역할
        <select className={listStyles.select} name="role" value={role} onChange={(event) => setRole(event.target.value as (typeof INVITE_ROLES)[number])}>
          {INVITE_ROLES.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </label>
      {message ? <p className={styles.alert} role="alert">{message}</p> : null}
      {invitationUrl ? (
        <label className={styles.field}>
          초대 링크
          <input readOnly value={invitationUrl} aria-label="초대 링크" />
        </label>
      ) : null}
      <button className={styles.primary} type="submit" disabled={loading}>초대 보내기</button>
    </form>
  );
}
