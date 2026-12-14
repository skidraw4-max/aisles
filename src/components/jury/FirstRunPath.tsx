import type { ReactNode } from 'react';
import { FIRST_RUN_STEPS, firstRunManualHref, type FirstRunStepId } from '@/lib/jury-product/first-run-path';
import styles from './jury-entry.module.css';

export function FirstRunPath({ current, action }: { current: FirstRunStepId; action?: ReactNode }) {
  return (
    <ol className={styles.path} aria-label="처음 심사까지">
      {FIRST_RUN_STEPS.map((step) => (
        <li key={step.id} aria-current={step.id === current ? 'step' : undefined}>
          <span>{step.title}</span>
          {step.id === current ? <p>{step.detail}</p> : null}
          {step.id === current ? action : null}
          {step.id === current ? (
            <a className={styles.manualLink} href={firstRunManualHref(step.manual)} target="_blank" rel="noopener noreferrer">매뉴얼 해당 절</a>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
