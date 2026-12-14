import Link from 'next/link';
import { juryHref } from '@/lib/jury-product/jury-url';
import { reviewCreditSummary } from '@/lib/jury-product/review-credit';
import { loadTenantReviewCredit } from '@/lib/jury-product/review-credit-store';
import styles from './jury.module.css';

export async function ReviewCreditNotice({ tenantId }: { tenantId: string }) {
  const credit = await loadTenantReviewCredit(tenantId);
  return (
    <p className={styles.muted}>
      {reviewCreditSummary(credit)}{' '}
      <Link className={styles.inline} href={juryHref('/billing')}>이용권</Link>
    </p>
  );
}
