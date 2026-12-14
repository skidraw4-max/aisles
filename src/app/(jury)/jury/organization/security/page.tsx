import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { JuryEmailNotice } from '@/components/jury/JuryEmailNotice';
import listStyles from '@/components/jury/invitation.module.css';
import { juryHref, juryLoginHref } from '@/lib/jury-product/jury-url';
import { organizationSecurityOverview } from '@/lib/jury-product/organization-security';
import { getJuryEntry, redirectIfSignupHeld } from '@/lib/jury-product/session';
import { JuryChrome } from '../../ui';
import { PageHeader } from '../../page-layout';
import { readJurySessionEmail } from '../../load';

export const metadata: Metadata = {
  title: '보안 — AIsles Jury',
};

const SECTIONS = [
  ['authentication', '인증'],
  ['organizationAccess', '조직 접근'],
  ['audit', '감사'],
  ['serviceAccess', '서비스 접근 권한'],
  ['dangerZone', '위험 구역'],
] as const;

export default async function JuryOrganizationSecurityPage() {
  const entry = await getJuryEntry();
  redirectIfSignupHeld(entry);
  if (!entry.ok && entry.reason === 'EMAIL_UNVERIFIED') {
    return <JuryEmailNotice email={await readJurySessionEmail()} />;
  }
  if (!entry.ok && entry.reason === 'UNAUTHENTICATED') redirect(juryLoginHref('/jury/organization/security'));
  if (!entry.ok && entry.reason === 'NO_MEMBERSHIP') redirect(juryHref('/organization/create'));
  const overview = organizationSecurityOverview();
  return (
    <JuryChrome actor={entry}>
      <PageHeader crumbs={[{ label: '홈', href: juryHref('/') }, { label: '관리' }, { label: '조직 보안' }]} title="조직 보안" />
      <p className={listStyles.empty}>읽는 화면이에요. 현재 정책을 보여 주며, 이 설정은 여기서 변경할 수 없어요. 멤버는 멤버 관리, 초대는 초대, 서비스별 권한은 서비스 접근 권한에서 바꿔요.</p>
      <p>
        <a href={juryHref('/organization/members')}>멤버 관리</a>
        {' · '}
        <a href={juryHref('/organization/invitations')}>초대</a>
        {' · '}
        <a href={juryHref('/organization/services')}>서비스 접근 권한</a>
      </p>
      {SECTIONS.map(([key, title]) => (
        <section key={key}>
          <h3>{title}</h3>
          <table className={listStyles.table}>
            <tbody>
              {overview[key].map((item) => (
                <tr key={item.label}>
                  <th>{item.label}</th>
                  <td>{item.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </JuryChrome>
  );
}
