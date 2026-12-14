import { loadTenantReviewCredit, grantVerifiedCardPass } from './review-credit-store';
import { activeCreditPass, planCreditRequest } from './review-credit';
import { cardGrantAllowed, cardPaymentAccepted, steppayPlanByPriceCode } from './steppay-checkout';
import { readSteppayOrder } from './steppay-api';

export async function completeCardCheckout(input: {
  tenantId: string;
  userId: string;
  orderCode: string;
}): Promise<'saved' | 'unpaid' | 'amount' | 'pending' | 'future' | 'pass-active' | 'too-soon' | 'invalid' | 'forbidden' | 'unavailable' | 'test'> {
  const order = await readSteppayOrder(input.orderCode);
  if (!order) return 'unavailable';
  const item = steppayPlanByPriceCode(order.items[0]?.price?.code ?? '');
  if (!item) return 'amount';
  const accepted = cardPaymentAccepted(order, {
    tenantId: input.tenantId,
    amountKrw: item.amountKrw,
    priceCode: item.priceCode,
    planId: item.planId,
  });
  if (!accepted) {
    if (order.customer?.username && order.customer.username !== `jury-${input.tenantId}`) return 'forbidden';
    if (!order.paymentDate) return 'unpaid';
    return 'amount';
  }
  const now = new Date();
  const credit = await loadTenantReviewCredit(input.tenantId, now);
  const draft = planCreditRequest({
    kind: 'PLAN',
    planId: item.planId,
    depositorName: '카드결제',
    now: now.toISOString(),
    pending: false,
    futurePass: credit.futurePass,
    mode: credit.mode,
    activePass: activeCreditPass(credit),
  });
  if (!draft.ok || draft.amountKrw !== item.amountKrw) return 'amount';
  if (!cardGrantAllowed()) return 'test';
  return grantVerifiedCardPass({
    tenantId: input.tenantId,
    userId: input.userId,
    orderCode: input.orderCode,
    planId: item.planId,
    amountKrw: item.amountKrw,
    now,
  });
}
