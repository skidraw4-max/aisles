'use client';

import { useState } from 'react';
import { userLabel } from '@/lib/jury-product/ui-labels';
import styles from './jury.module.css';

const AVAILABILITY = ['AVAILABLE', 'NOT_MEASURED', 'NOT_AVAILABLE', 'PERMISSION_DENIED', 'COLLECTION_FAILED'] as const;

const COUNT = { example: '예: 12', unit: '건', integer: true };
const VIEWS = { example: '예: 1200', unit: '회', integer: true };
const DURATION = { example: '예: 85', unit: '초', integer: false };

function metricValueGuide(metric: string) {
  if (metric.includes('Duration')) return DURATION;
  if (metric.toLowerCase().includes('view')) return VIEWS;
  return COUNT;
}

function valueHint(availability: string, integer: boolean): string | null {
  if (availability === 'AVAILABLE') {
    return integer
      ? '0 이상의 정수만 입력하세요. 단위는 쓰지 않아요.'
      : '0 이상의 숫자만 입력하세요. 단위는 쓰지 않아요.';
  }
  if (availability === 'NOT_MEASURED') return '아직 재지 않은 항목이라 숫자를 넣지 않아요.';
  if (availability === 'NOT_AVAILABLE') return '확인할 수 없어 숫자를 넣지 않아요.';
  if (availability === 'PERMISSION_DENIED') return '이 자료를 볼 수 없어 숫자를 넣지 않아요.';
  if (availability === 'COLLECTION_FAILED') return '수집하지 못해 숫자를 넣지 않아요.';
  return null;
}

/** The number is accepted only when the row is 사용 가능, so an empty or unmeasured row cannot be stored as 0. */
export function MetricIntakeRow({
  metric,
  label,
  defaultAvailability,
}: {
  metric: string;
  label: string;
  defaultAvailability: string;
}) {
  const [availability, setAvailability] = useState(defaultAvailability);
  const open = availability === 'AVAILABLE';
  const guide = metricValueGuide(metric);
  const hint = valueHint(availability, guide.integer);
  return (
    <div className={`${styles.row} ${styles.metricRow}`}>
      <input type="hidden" name="metricName" value={metric} />
      <span className={styles.label} title={metric}>{label}</span>
      <div className={styles.metricValue}>
        <input
          className={styles.field}
          name={`value:${metric}`}
          inputMode={guide.integer ? 'numeric' : 'decimal'}
          pattern={guide.integer ? '[0-9]+' : '[0-9]+(\\.[0-9]+)?'}
          title={guide.integer ? '0 이상의 정수만 입력하세요.' : '0 이상의 숫자만 입력하세요.'}
          placeholder={open ? guide.example : ''}
          aria-label={`${label} 측정값`}
          disabled={!open}
          defaultValue=""
        />
        <span className={styles.metricUnit}>{guide.unit}</span>
        {hint ? <p className={styles.metricHint}>{hint}</p> : null}
      </div>
      <select
        className={styles.field}
        name={`availability:${metric}`}
        value={availability}
        aria-label={`${label} 자료 상태`}
        onChange={(event) => setAvailability(event.target.value)}
      >
        <option value="">포함 안 함</option>
        {AVAILABILITY.map((item) => (
          <option key={item} value={item}>{userLabel(item)}</option>
        ))}
      </select>
    </div>
  );
}
