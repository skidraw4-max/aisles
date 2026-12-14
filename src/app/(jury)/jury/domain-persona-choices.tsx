import { buttonClass } from './jury-controls';
import {
  DOMAIN_CONNECTION_NOTES,
  DOMAIN_PERSONAS,
  DOMAIN_SETTING_NOTES,
  domainCurrentServiceText,
  domainCurrentTenantText,
  domainInheritText,
  domainServiceOffText,
  domainTenantOffText,
  type DomainConnectionMode,
  type DomainPersona,
} from '@/lib/jury-product/domain-persona';
import styles from './jury.module.css';

const RESULT: Record<string, string> = {
  saved: '분야 설정을 저장했어요.',
  invalid: '목록에 있는 분야만 고를 수 있어요.',
  missing: '이 조직의 설정을 찾지 못했어요.',
  unavailable: '지금은 분야 설정을 저장할 수 없어요.',
  forbidden: '분야 설정은 소유자와 관리자만 바꿀 수 있어요.',
};

function ChoiceCopy({
  name,
  text,
  note,
  current,
}: {
  name: string;
  text: string;
  note?: string;
  current: boolean;
}) {
  return (
    <span className={styles.domainChoiceBody}>
      <span className={styles.domainChoiceName}>{name}{current ? ' · 현재 선택' : ''}</span>
      <span className={styles.domainChoiceText}>{text}</span>
      {note ? <span className={styles.domainChoiceNote}>{note}</span> : null}
    </span>
  );
}

export function DomainPersonaChoices({
  scope,
  canManage,
  result = '',
  ready,
  tenantPersonaId,
  connectionId = '',
  connectionMode = 'INHERIT',
  connectionPersonaId = null,
  resolved,
  action,
}: {
  scope: 'tenant' | 'connection';
  canManage: boolean;
  result?: string;
  ready: boolean;
  tenantPersonaId: string | null;
  connectionId?: string;
  connectionMode?: DomainConnectionMode;
  connectionPersonaId?: string | null;
  resolved: DomainPersona | null;
  action?: (formData: FormData) => void | Promise<void>;
}) {
  const notes = scope === 'connection' ? [...DOMAIN_SETTING_NOTES, ...DOMAIN_CONNECTION_NOTES] : [...DOMAIN_SETTING_NOTES];
  const selected = scope === 'tenant'
    ? (tenantPersonaId ?? 'none')
    : connectionMode === 'CLEAR'
      ? 'clear'
      : connectionMode === 'SET'
        ? (connectionPersonaId ?? '')
        : 'inherit';
  const tenantName = DOMAIN_PERSONAS.find((persona) => persona.id === tenantPersonaId)?.name ?? '없음';
  const options = [
    scope === 'connection'
      ? { value: 'clear', name: '사용 안 함', text: domainServiceOffText() }
      : { value: 'none', name: '사용 안 함', text: domainTenantOffText() },
    ...(scope === 'connection'
      ? [{ value: 'inherit', name: '조직 기본값', text: domainInheritText(tenantName) }]
      : []),
    ...DOMAIN_PERSONAS.map((persona) => ({
      value: persona.id,
      name: persona.name,
      text: persona.looksAt,
      note: persona.avoids,
    })),
  ];
  return (
    <section className={styles.panel}>
      <h2>분야 위원</h2>
      {RESULT[result] ? <p role="status">{RESULT[result]}</p> : null}
      <p className={styles.domainStatus}>{scope === 'connection' ? domainCurrentServiceText(resolved?.name ?? null) : domainCurrentTenantText(resolved?.name ?? null)}</p>
      {notes.map((note) => <p key={note} className={styles.muted}>{note}</p>)}
      {!ready ? <p>분야를 저장할 준비가 되기 전에는 다섯 위원 심사만 진행해요.</p> : null}
      {!ready || !canManage ? options.map((option) => (
        <div key={option.value} className={styles.domainChoiceStatic}>
          <ChoiceCopy name={option.name} text={option.text} note={'note' in option ? option.note : undefined} current={selected === option.value} />
        </div>
      )) : null}
      {ready && canManage ? (
        <form action={action}>
          <input type="hidden" name="scope" value={scope} />
          {scope === 'connection' ? <input type="hidden" name="connectionId" value={connectionId} /> : null}
          {options.map((option) => (
            <label key={option.value} className={styles.domainChoice}>
              <input type="radio" name="choice" value={option.value} defaultChecked={selected === option.value} />
              <ChoiceCopy name={option.name} text={option.text} note={'note' in option ? option.note : undefined} current={false} />
            </label>
          ))}
          <p><button className={buttonClass('primary')} type="submit">분야 저장</button></p>
        </form>
      ) : ready ? <p className={styles.muted}>현재 분야만 볼 수 있어요. 변경은 소유자와 관리자가 해요.</p> : null}
    </section>
  );
}
