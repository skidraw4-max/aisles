import { cardReturnUrl, juryCustomerUsername } from './steppay-checkout';

const API = 'https://api.steppay.kr';

type CustomerRow = { id?: number; username?: string };

function secretToken(): string | null {
  const token = process.env.STEPPAY_SECRET_TOKEN?.trim();
  return token ? token : null;
}

async function steppay(path: string, init?: RequestInit): Promise<Response | null> {
  const token = secretToken();
  if (!token) return null;
  return fetch(`${API}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      'Secret-Token': token,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
    },
    cache: 'no-store',
  });
}

async function customerId(tenantId: string, email: string): Promise<number | null> {
  const username = juryCustomerUsername(tenantId);
  if (!username) return null;
  const created = await steppay('/api/v1/customers', {
    method: 'POST',
    body: JSON.stringify({
      name: email,
      username,
      email,
      attributes: { juryTenantId: tenantId },
    }),
  });
  if (!created) return null;
  if (created.status === 201) {
    const body = await created.json() as CustomerRow;
    return typeof body.id === 'number' ? body.id : null;
  }
  const listed = await steppay(`/api/v1/customers?size=20&username=${encodeURIComponent(username)}`);
  if (!listed?.ok) return null;
  const page = await listed.json() as { content?: CustomerRow[] };
  const row = page.content?.find((item) => item.username === username);
  return typeof row?.id === 'number' ? row.id : null;
}

export async function createCardPayUrl(input: {
  tenantId: string;
  email: string;
  productCode: string;
  priceCode: string;
}): Promise<string | null> {
  const customer = await customerId(input.tenantId, input.email);
  if (!customer) return null;
  const ordered = await steppay('/api/v1/orders', {
    method: 'POST',
    body: JSON.stringify({
      customerId: customer,
      paymentGateway: 'NICE',
      items: [{ productCode: input.productCode, priceCode: input.priceCode, minimumQuantity: 1 }],
    }),
  });
  if (!ordered?.ok) return null;
  const order = await ordered.json() as { orderCode?: string };
  if (!order.orderCode || !/^order_[A-Za-z0-9]+$/.test(order.orderCode)) return null;
  const back = encodeURIComponent(cardReturnUrl());
  const pay = await steppay(
    `/api/v1/orders/${order.orderCode}/pay?successUrl=${back}&errorUrl=${back}&cancelUrl=${back}`,
    { redirect: 'manual' },
  );
  const location = pay?.headers.get('location');
  if (pay?.status !== 302 || !location?.startsWith('https://')) return null;
  return location;
}

export type SteppayPaidOrder = {
  paymentDate: string | null;
  paidAmount: number;
  items: Array<{ price?: { code?: string; price?: number } }>;
  customer?: { username?: string };
};

export async function readSteppayOrder(orderCode: string): Promise<SteppayPaidOrder | null> {
  if (!/^order_[A-Za-z0-9]+$/.test(orderCode)) return null;
  const response = await steppay(`/api/v1/orders/${orderCode}`);
  if (!response?.ok) return null;
  const body = await response.json() as {
    paymentDate?: string | null;
    paidAmount?: number;
    items?: SteppayPaidOrder['items'];
    customer?: { username?: string };
  };
  return {
    paymentDate: body.paymentDate ?? null,
    paidAmount: typeof body.paidAmount === 'number' ? body.paidAmount : 0,
    items: Array.isArray(body.items) ? body.items : [],
    customer: body.customer,
  };
}
