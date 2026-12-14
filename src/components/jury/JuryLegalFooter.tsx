import Link from 'next/link';
import { BUSINESS_INFO } from '@/lib/business-info';
import { getCanonicalSiteUrl } from '@/lib/canonical-site-url';
import { getLegalContactEmail } from '@/lib/legal-site';
import { juryHref } from '@/lib/jury-product/jury-url';
import styles from './jury-legal-footer.module.css';

type JuryLegalFooterTone = 'landing' | 'console' | 'entry' | 'document';

export function JuryLegalFooter({ tone = 'document' }: { tone?: JuryLegalFooterTone }) {
  const email = getLegalContactEmail();
  const Tag = tone === 'landing' ? 'div' : 'footer';
  return (
    <Tag className={`${styles.footer} ${styles[tone]}`}>
      <nav className={styles.nav} aria-label="Jury 정책">
        <Link href={juryHref('/legal/terms')}>Jury 이용약관</Link>
        <Link href={juryHref('/legal/privacy')}>Jury 개인정보 안내</Link>
        <a href={`${getCanonicalSiteUrl()}/support`}>고객지원</a>
      </nav>
      <p className={styles.biz}>
        {BUSINESS_INFO.tradeName}
        {' · '}대표 {BUSINESS_INFO.representativeName}
        {' · '}사업자등록번호 {BUSINESS_INFO.businessRegistrationNumber}
        {' · '}통신판매업 {BUSINESS_INFO.mailOrderRegistrationNumber}
        {' · '}{BUSINESS_INFO.address}
        {' · '}
        <a href={`mailto:${email}`}>{email}</a>
      </p>
    </Tag>
  );
}
