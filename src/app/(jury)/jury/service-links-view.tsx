'use client';

import { useState, type ReactNode } from 'react';
import { MonitorSmartphone } from 'lucide-react';
import { serviceFocusHref } from '@/lib/jury-product/service-focus';
import { juryHref } from '@/lib/jury-product/jury-url';
import { screenCardPrimary, screenFollowLabel, type ScreenFollow } from '@/lib/jury-product/services/readonly-account/screen-follow';
import { userLabel } from '@/lib/jury-product/ui-labels';
import { AccountConnectDialog } from './account-connect-dialog';
import { ConnectionDeleteDialog } from './connection-delete-dialog';
import { addScreenConnectionAction, deleteServiceGroupAction } from './service-link-actions';
import styles from './jury.module.css';
import { Button, ButtonLink, StatusBadge } from './jury-controls';

export type ServiceLinkCard = {
  id: string;
  displayName: string;
  status: string;
  accessUrl?: string;
};

export function ServiceLinksView({
  connectionId,
  serviceId,
  canonicalUrl,
  github,
  screen,
  screenAccount,
  canWrite,
  canDelete,
  accountForm,
  screenFollow = null,
}: {
  connectionId: string;
  serviceId: string | null;
  canonicalUrl: string;
  github: ServiceLinkCard | null;
  screen: ServiceLinkCard | null;
  screenAccount: 'registered' | 'missing' | 'unknown';
  canWrite: boolean;
  canDelete: boolean;
  /** Existing read-only account stepper, shown in a dialog instead of the connect tab. */
  accountForm?: ReactNode;
  screenFollow?: ScreenFollow | null;
}) {
  const [adding, setAdding] = useState(false);
  const cardAction = screenCardPrimary(screenAccount, screenFollow ?? null);
  const screenTabHref = screen ? serviceFocusHref(screen.id, 'screen') : '';
  const nextLabel = screenFollowLabel(screenFollow);
  return (
    <div className={styles.linkStack} data-testid="service-links">
      <section className={styles.linkCard} aria-labelledby="service-access-title">
        <h2 id="service-access-title">심사 접근 정보</h2>
        <p className={styles.linkHelp}>서비스 대표 URL은 서비스 설명용입니다. 화면 심사가 실제로 여는 주소는 화면 접근 연결의 접속 URL입니다.</p>
        <dl className={styles.linkFacts}>
          <div>
            <dt>서비스 대표 URL</dt>
            <dd>{canonicalUrl || '아직 없어요'}</dd>
          </div>
          <div>
            <dt>화면 접속 URL</dt>
            <dd>{screen?.accessUrl || '화면 접근 연결이 없어요'}</dd>
          </div>
        </dl>
      </section>
      <div className={styles.linkGrid}>
        <section className={styles.linkCard} aria-labelledby="github-link-title">
          <div className={styles.linkCardHead}>
            <span className={styles.linkCardIcon} aria-hidden><GithubMark /></span>
            <div>
              <h2 id="github-link-title">GitHub 저장소 연결</h2>
              <p className={styles.linkHelp}>{github ? `${github.displayName} · GitHub App으로 저장소를 읽습니다.` : '저장소 심사용 연결입니다.'}</p>
            </div>
            <StatusBadge status={github?.status ?? 'DISCONNECTED'}>{github ? userLabel(github.status) : '미연결'}</StatusBadge>
          </div>
          {github ? (
            <div className={styles.linkCardActions}>
              <ButtonLink variant="secondary" href={juryHref('/services/github')}>다시 연결</ButtonLink>
              <ButtonLink variant="ghost" href={juryHref(`/services/${github.id}`)}>상태 보기</ButtonLink>
              {canDelete ? <ConnectionDeleteDialog connectionId={github.id} displayName={github.displayName} github label="이 연결만 삭제" /> : null}
            </div>
          ) : <p className={styles.linkHelp}>GitHub 연결은 이 카드에서 따로 추가합니다.</p>}
        </section>
        <section className={styles.linkCard} aria-labelledby="screen-link-title">
          <div className={styles.linkCardHead}>
            <span className={styles.linkCardIcon} aria-hidden><MonitorSmartphone size={18} /></span>
            <div>
              <h2 id="screen-link-title">화면 접근 연결</h2>
              <p className={styles.linkHelp}>화면 심사에 쓰는 읽기 전용 접속입니다. GitHub 연결과는 따로 관리합니다.</p>
            </div>
            <StatusBadge status={screen?.status ?? 'DISCONNECTED'}>{screen ? userLabel(screen.status) : '미연결'}</StatusBadge>
          </div>
          {screen ? (
            <>
              <p className={styles.linkUrl}>{screen.accessUrl || '접속 URL 없음'}</p>
              <p className={styles.linkHelp}>{screenAccount === 'registered' ? '계정 등록됨' : screenAccount === 'missing' ? '계정 미등록' : '계정 상태를 확인하지 못했어요'}</p>
              <div className={styles.linkCardActions}>
                {cardAction === 'audit' || cardAction === 'jury' ? (
                  <ButtonLink variant="primary" href={screenTabHref}>{nextLabel}</ButtonLink>
                ) : null}
                {accountForm ? (
                  <AccountConnectDialog variant={cardAction === 'register' ? 'primary' : 'secondary'} label={cardAction === 'register' && screenAccount !== 'registered' ? '계정 등록' : '다시 연결'}>{accountForm}</AccountConnectDialog>
                ) : (
                  <ButtonLink variant={cardAction === 'register' ? 'primary' : 'secondary'} href={serviceFocusHref(screen.id, 'account')}>{cardAction === 'register' && screenAccount !== 'registered' ? '계정 등록' : '다시 연결'}</ButtonLink>
                )}
                {canDelete ? <ConnectionDeleteDialog connectionId={screen.id} displayName={screen.displayName} github={false} label="이 연결만 삭제" /> : null}
              </div>
              {nextLabel ? (
                <p className={styles.linkHelp}>{cardAction === 'jury' ? '끝난 화면 심사 결과로 위원 심사를 진행해요.' : '관찰 결과가 있으면 그 화면을 포함하고, 없으면 메뉴를 찾아 화면 심사를 진행해요.'}</p>
              ) : null}
            </>
          ) : (
            <>
              <p className={styles.linkHelp}>화면 접속 URL만 추가합니다. 기존 GitHub 연결은 바꾸지 않아요.</p>
              {canWrite && serviceId ? (
                adding ? (
                  <form action={addScreenConnectionAction} className={styles.linkForm}>
                    <input type="hidden" name="connectionId" value={connectionId} />
                    <input type="hidden" name="serviceId" value={serviceId} />
                    <label className={styles.linkFieldLabel}>서비스 대표 URL
                      <input name="canonicalUrl" defaultValue={canonicalUrl} placeholder="https://example.com" autoComplete="off" />
                    </label>
                    <label className={styles.linkFieldLabel}>화면 접속 URL
                      <input name="accessUrl" required placeholder="https://example.com/app" autoComplete="off" />
                    </label>
                    <div className={styles.linkCardActions}>
                      <Button type="submit" variant="primary">화면 접근 연결 추가</Button>
                      <Button type="button" variant="ghost" onClick={() => setAdding(false)}>취소</Button>
                    </div>
                  </form>
                ) : (
                  <div className={styles.linkCardActions}>
                    <Button type="button" variant="primary" onClick={() => setAdding(true)}>화면 접근 연결 추가</Button>
                  </div>
                )
              ) : null}
            </>
          )}
        </section>
      </div>
      {canDelete && serviceId ? (
        <section className={`${styles.linkCard} ${styles.linkDanger}`} aria-labelledby="service-delete-title">
          <h2 id="service-delete-title">서비스 삭제</h2>
          <p className={styles.linkHelp}>위험 작업입니다. 서비스를 삭제하면 GitHub 연결과 화면 접근 연결이 각각 삭제됩니다. 연결 하나만 지우려면 위 카드의 삭제 버튼을 사용하세요.</p>
          <form action={deleteServiceGroupAction} className={styles.linkForm}>
            <input type="hidden" name="connectionId" value={connectionId} />
            <input type="hidden" name="serviceId" value={serviceId} />
            <label className={styles.linkFieldLabel}>서비스 이름
              <input name="confirmName" autoComplete="off" placeholder="서비스 이름을 입력하세요" />
            </label>
            <Button type="submit" variant="danger">서비스 삭제</Button>
          </form>
        </section>
      ) : null}
    </div>
  );
}

function GithubMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.7 7.7 0 0 1 8 3.87a7.7 7.7 0 0 1 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}
