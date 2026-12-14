import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { JurySignupHold } from '@/components/jury/JurySignupHold';
import { juryHref } from '@/lib/jury-product/jury-url';
import { getJuryEntry } from '@/lib/jury-product/session';

export const metadata: Metadata = {
  title: '가입 확인 — AIsles Jury',
};

export default async function JurySignupAccessPage() {
  const entry = await getJuryEntry();
  if (!entry.ok && entry.reason === 'SIGNUP_PENDING') {
    return <JurySignupHold kind="pending" />;
  }
  if (!entry.ok && entry.reason === 'SIGNUP_REJECTED') {
    return <JurySignupHold kind="rejected" reason={entry.rejectionReason} />;
  }
  redirect(juryHref('/'));
}
