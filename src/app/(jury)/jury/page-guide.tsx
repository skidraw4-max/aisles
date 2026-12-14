'use client';

import { useState } from 'react';
import { pageGuideById, type PageGuideId } from '@/lib/jury-product/page-guide';
import styles from './jury.module.css';

export function PageGuide({ guide: guideId }: { guide: PageGuideId }) {
  const guide = pageGuideById(guideId);
  const [failed, setFailed] = useState(false);
  return (
    <div className={styles.pageGuide} data-page-guide={failed ? 'empty' : guide.id}>
      {failed ? null : (
        <img
          src={guide.src}
          alt={guide.sentence}
          width={guide.width}
          height={guide.height}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
