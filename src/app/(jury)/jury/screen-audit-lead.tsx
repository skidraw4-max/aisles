import Link from 'next/link';
import { juryHref } from '@/lib/jury-product/jury-url';
import { screenAuditLeads, screenFollowLabel, type ScreenFollow } from '@/lib/jury-product/services/readonly-account/screen-follow';
import styles from './jury.module.css';

/** Puts a ready screen audit ahead of the manual evidence form. */
export function ScreenAuditLead({
  connections,
  follow,
}: {
  connections: readonly { id: string; displayName: string }[];
  follow: Readonly<Record<string, ScreenFollow | undefined>>;
}) {
  const leads = screenAuditLeads(connections, follow);
  if (leads.length === 0) return null;
  return (
    <section className={styles.panel}>
      <h2 className={styles.pageTitle}>화면 심사</h2>
      <p>준비된 화면 연결은 여기서 이어서 심사해요. 직접 근거를 적는 입력은 아래에 있어요.</p>
      <ul>
        {leads.map((lead) => (
          <li key={lead.id}>
            {lead.name}{' '}
            <Link className={styles.inline} href={juryHref(`/services/${lead.id}`, { tab: 'screen' })}>
              {screenFollowLabel(lead.kind)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
