import { saveDomainPersona } from './domain-persona-actions';
import { DomainPersonaChoices } from './domain-persona-choices';
import type { DomainConnectionMode, DomainPersona } from '@/lib/jury-product/domain-persona';

export function DomainPersonaForm(props: {
  scope: 'tenant' | 'connection';
  canManage: boolean;
  result?: string;
  ready: boolean;
  tenantPersonaId: string | null;
  connectionId?: string;
  connectionMode?: DomainConnectionMode;
  connectionPersonaId?: string | null;
  resolved: DomainPersona | null;
}) {
  return <DomainPersonaChoices {...props} action={saveDomainPersona} />;
}
