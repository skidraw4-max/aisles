import assert from 'node:assert/strict';
import test from 'node:test';
import { cardCheckoutOffers, cardGrantAllowed, cardPaymentAccepted, steppayPlanItem } from './steppay-checkout';

const now = '2026-12-06T00:00:00.000Z';

test('catalog plans map to the published one-time prices', () => {
  assert.deepEqual(steppayPlanItem('light'), {
    planId: 'light',
    productCode: 'product_guuC7tNVF',
    priceCode: 'price_VebxzEHP9',
    amountKrw: 90_000,
    reviewQuota: 5,
  });
  assert.equal(steppayPlanItem('standard')?.amountKrw, 240_000);
  assert.equal(steppayPlanItem('season')?.priceCode, 'price_xcFNKUsC0');
  assert.equal(steppayPlanItem('topup'), null);
});

test('card checkout only offers amounts that match the published product', () => {
  const open = cardCheckoutOffers({
    now,
    pending: false,
    futurePass: false,
    mode: 'open',
    activePass: null,
    unpricedPass: false,
  });
  assert.deepEqual(open.map((offer) => offer.choice), ['PLAN:light', 'PLAN:standard', 'PLAN:season']);

  const upgrade = cardCheckoutOffers({
    now,
    pending: false,
    futurePass: false,
    mode: 'metered',
    unpricedPass: false,
    activePass: {
      id: 'pass-1',
      planId: 'light',
      startsAt: now,
      endsAt: null,
      reviewQuota: 5,
      reviewUsed: 1,
      held: 0,
    },
  });
  assert.equal(upgrade.some((offer) => offer.kind === 'UPGRADE'), false);
  assert.equal(upgrade.some((offer) => offer.choice === 'PLAN:light'), true);
});

test('a pass is granted only after the server sees a paid order for that tenant', () => {
  const expected = {
    tenantId: 'tenant-1',
    amountKrw: 90_000,
    priceCode: 'price_VebxzEHP9',
    planId: 'light' as const,
  };
  const paid = {
    paymentDate: '2026-12-06T01:00:00.000Z',
    paidAmount: 90_000,
    items: [{ price: { code: 'price_VebxzEHP9', price: 90_000 } }],
    customer: { username: 'jury-tenant-1' },
  };
  assert.equal(cardPaymentAccepted(paid, expected), true);
  assert.equal(cardPaymentAccepted({ ...paid, paymentDate: null }, expected), false);
  assert.equal(cardPaymentAccepted({ ...paid, paidAmount: 0 }, expected), false);
  assert.equal(cardPaymentAccepted({ ...paid, customer: { username: 'jury-other' } }, expected), false);
  assert.equal(cardPaymentAccepted({ ...paid, items: [{ price: { code: 'price_other', price: 90_000 } }] }, expected), false);
  assert.equal(cardGrantAllowed(undefined), false);
  assert.equal(cardGrantAllowed('test'), false);
  assert.equal(cardGrantAllowed('live'), true);
});
