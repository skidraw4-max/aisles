import {
  creditPurchaseOptions,
  formatKrw,
  planCreditRequest,
  reviewPlanById,
  REVIEW_PLANS,
  type ActiveCreditPass,
  type CreditOffer,
  type CreditRequestResult,
} from './review-credit';
import { juryAppOrigin, juryHref } from './jury-url';

const STEPPAY_CODES = {
  light: { productCode: 'product_guuC7tNVF', priceCode: 'price_VebxzEHP9' },
  standard: { productCode: 'product_xUWa3nvPA', priceCode: 'price_I3MKh8ZCm' },
  season: { productCode: 'product_2SjPImJsY', priceCode: 'price_xcFNKUsC0' },
} as const;

export type SteppayPlanItem = {
  planId: keyof typeof STEPPAY_CODES;
  productCode: string;
  priceCode: string;
  amountKrw: number;
  reviewQuota: number;
};

export function steppayPlanItem(planId: string): SteppayPlanItem | null {
  const plan = reviewPlanById(planId);
  const codes = STEPPAY_CODES[planId as keyof typeof STEPPAY_CODES];
  if (!plan || !codes) return null;
  return { planId: plan.id, ...codes, amountKrw: plan.amountKrw, reviewQuota: plan.reviewQuota };
}

export function steppayPlanByPriceCode(priceCode: string): SteppayPlanItem | null {
  const planId = (Object.keys(STEPPAY_CODES) as Array<keyof typeof STEPPAY_CODES>).find(
    (id) => STEPPAY_CODES[id].priceCode === priceCode,
  );
  return planId ? steppayPlanItem(planId) : null;
}

export function juryCustomerUsername(tenantId: string): string | null {
  if (!/^[A-Za-z0-9-]{1,40}$/.test(tenantId)) return null;
  const username = `jury-${tenantId}`;
  return username.length <= 64 ? username : null;
}

/** Live PG only. Test-mode approvals must not create review credits. */
export function cardGrantAllowed(flag = process.env.STEPPAY_ACCEPT_PAYMENTS): boolean {
  return flag === 'live';
}

export function cardReturnUrl(configuredOrigin = process.env.NEXT_PUBLIC_JURY_APP_URL): string {
  const origin = juryAppOrigin(configuredOrigin);
  if (origin) return juryHref('/billing', undefined, origin);
  return 'https://www.aisleshub.com/jury/billing';
}

type OfferInput = {
  now: string;
  pending: boolean;
  futurePass: boolean;
  mode: 'open' | 'metered';
  activePass: ActiveCreditPass | null;
  unpricedPass: boolean;
};

function payablePlan(input: OfferInput, planId: string): CreditRequestResult | null {
  const item = steppayPlanItem(planId);
  if (!item) return null;
  const draft = planCreditRequest({
    kind: 'PLAN',
    planId,
    depositorName: '카드결제',
    now: input.now,
    pending: input.pending,
    futurePass: input.futurePass,
    mode: input.mode,
    activePass: input.activePass,
  });
  if (!draft.ok || draft.amountKrw !== item.amountKrw) return null;
  return draft;
}

/** Full catalog prices only. Upgrade differences and smaller top-up packs are not card products. */
export function cardCheckoutOffers(input: OfferInput): CreditOffer[] {
  if (input.pending || input.futurePass || input.unpricedPass) return [];
  const planIds = input.mode === 'open'
    ? REVIEW_PLANS.map((plan) => plan.id)
    : creditPurchaseOptions({ ...input, pending: false, futurePass: false }).offers
      .filter((offer) => offer.kind === 'PLAN')
      .map((offer) => offer.planId);
  const offers: CreditOffer[] = [];
  for (const planId of planIds) {
    const draft = payablePlan(input, planId);
    const plan = reviewPlanById(planId);
    if (!draft || !draft.ok || !plan) continue;
    offers.push({
      kind: 'PLAN',
      planId: plan.id,
      choice: `PLAN:${plan.id}`,
      label: `${plan.name} · ${formatKrw(draft.amountKrw)} · 위원 심사 ${draft.reviewQuota}회`,
      summary: draft.summary,
    });
  }
  return offers;
}

export function cardPaymentAccepted(
  order: {
    paymentDate: string | null;
    paidAmount: number;
    items: Array<{ price?: { code?: string; price?: number } }>;
    customer?: { username?: string };
  },
  expected: { tenantId: string; amountKrw: number; priceCode: string; planId: SteppayPlanItem['planId'] },
): boolean {
  const username = juryCustomerUsername(expected.tenantId);
  if (!username || order.customer?.username !== username) return false;
  if (!order.paymentDate) return false;
  if (order.paidAmount !== expected.amountKrw) return false;
  const priceCode = order.items[0]?.price?.code;
  return priceCode === expected.priceCode && steppayPlanItem(expected.planId)?.priceCode === priceCode;
}
