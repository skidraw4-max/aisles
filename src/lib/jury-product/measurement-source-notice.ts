export type MeasurementSource = 'GA4' | 'DATABASE';

type MeasuredSource = {
  metric: string;
  value: number | null;
  availability: string;
  sourceSystem?: string | null;
};

function hasValue(metric: MeasuredSource): boolean {
  return metric.availability === 'AVAILABLE' && typeof metric.value === 'number' && Number.isFinite(metric.value);
}

/** Sources with no measured value in this review. Screen and file metrics do not count as either source. */
export function missingMeasurementSources(metrics: readonly MeasuredSource[]): MeasurementSource[] {
  let ga4 = false;
  let database = false;
  for (const metric of metrics) {
    if (!hasValue(metric)) continue;
    if (metric.sourceSystem === 'GA4' || metric.metric.startsWith('ga4.')) ga4 = true;
    if (metric.sourceSystem === 'DATABASE') database = true;
  }
  const missing: MeasurementSource[] = [];
  if (!database) missing.push('DATABASE');
  if (!ga4) missing.push('GA4');
  return missing;
}

/** One fixed notice. Null when both sources have a measured value. */
export function measurementSourceNotice(missing: readonly MeasurementSource[]): string | null {
  const database = missing.includes('DATABASE');
  const ga4 = missing.includes('GA4');
  if (!database && !ga4) return null;
  const subject = database && ga4 ? '데이터베이스와 GA4' : database ? '데이터베이스' : 'GA4';
  return `${subject}가 연결되지 않아 이용 수치 분석은 포함되지 않았어요. 연결하면 그 자료로 더 자세히 볼 수 있어요.`;
}
