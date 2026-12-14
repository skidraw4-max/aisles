'use client';

import { useState } from 'react';
import type { CommitteeSceneId } from '@/lib/jury-product/committee-scene';
import { committeeSceneById } from '@/lib/jury-product/committee-scene';
import styles from './jury.module.css';

export function CommitteeBanner({ sceneId, quote }: { sceneId: CommitteeSceneId; quote: string | null }) {
  const [failed, setFailed] = useState(false);
  const scene = committeeSceneById(sceneId);
  if (failed) {
    return (
      <section className={styles.committeeBanner} data-committee-banner="empty" aria-label="위원회 토론 이미지">
        <p className={styles.eyebrow}>위원회 토론</p>
        <p>토론 이미지를 불러오지 못했어요. 아래 결론은 저장된 심사 결과입니다.</p>
      </section>
    );
  }
  return (
    <section className={styles.committeeBanner} data-committee-banner={scene.id} aria-label="위원회 토론 이미지">
      <img
        src={scene.src}
        alt=""
        width={scene.width}
        height={scene.height}
        onError={() => setFailed(true)}
      />
      <div className={styles.committeeCaption}>
        <p className={styles.eyebrow}>토론 상황 · {scene.label}</p>
        <p className={styles.muted}>이 장면은 저장된 토론 상황을 나타내며, 최종 결론은 아래 결과입니다.</p>
        {quote ? <p className={styles.committeeQuote} lang="en">{quote}</p> : null}
      </div>
    </section>
  );
}
