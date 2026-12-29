import type { IncomingMessage, ServerResponse } from 'node:http';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

type VercelResponse = ServerResponse;

type Address = {
  id?: string;
  zipcode?: string;
  state_code?: string;
  country?: string;
};

function send(res: VercelResponse, status: number, payload: Record<string, unknown>) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

async function readBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  if (Buffer.isBuffer(req.body)) return JSON.parse(req.body.toString('utf8') || '{}');
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  const raw = Buffer.concat(chunks).toString('utf8');
  if (raw) return JSON.parse(raw);
  return req.query || {};
}

/**
 * Razorpay Magic Checkout Shipping Info endpoint.
 * Razorpay sends razorpay_order_id WITHOUT the "order_" prefix (per its
 * documented request contract). The Orders API lookup requires the full ID,
 * so normalize it here. COD is deliberately unavailable.
 *
 * PIN-format validation is not a live India Post serviceability check.
 * Confirm carrier acceptance, postage and live-plant restrictions before
 * dispatch; do not advertise guaranteed delivery based on PIN format alone.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return send(res, 405, { addresses: [], error: 'Use POST.' });
  }

  try {
    const body = await readBody(req);
    const rawAddresses = Array.isArray(body.addresses)
      ? body.addresses
      : typeof body.addresses === 'string'
        ? JSON.parse(body.addresses)
        : [];

    const rawOrderId = String(body.razorpay_order_id || '').trim();
    const receiptId = String(body.order_id || '').trim();
    const razorpayOrderId = rawOrderId
      ? (rawOrderId.startsWith('order_') ? rawOrderId : `order_${rawOrderId}`)
      : '';

    if (!/^order_[A-Za-z0-9]+$/.test(razorpayOrderId) || !receiptId) {
      return send(res, 200, { addresses: [] });
    }

    const keyId = String(process.env.RAZORPAY_KEY_ID || '').trim();
    const keySecret = String(process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!keyId || !keySecret) {
      console.error('[Magic Checkout shipping-info] Razorpay server credentials are missing.');
      return send(res, 200, { addresses: [] });
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    let orderResponse: Response;
    try {
      orderResponse = await fetch(
        `https://api.razorpay.com/v1/orders/${encodeURIComponent(razorpayOrderId)}`,
        {
          method: 'GET',
          headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
          signal: controller.signal,
        }
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!orderResponse.ok) {
      console.error('[Magic Checkout shipping-info] Razorpay order lookup failed:', orderResponse.status);
      return send(res, 200, { addresses: [] });
    }

    const order = await orderResponse.json() as {
      id?: string;
      receipt?: string;
      amount?: number;
      line_items_total?: number;
    };

    if (order.id !== razorpayOrderId || String(order.receipt || '') !== receiptId) {
      console.error('[Magic Checkout shipping-info] Order/receipt mismatch.');
      return send(res, 200, { addresses: [] });
    }

    const amount = Number(order.amount);
    const lineItemsTotal = Number(order.line_items_total);
    if (
      !Number.isSafeInteger(amount) ||
      !Number.isSafeInteger(lineItemsTotal) ||
      amount < 100 ||
      lineItemsTotal < 0 ||
      amount < lineItemsTotal
    ) {
      console.error('[Magic Checkout shipping-info] Order totals are missing or invalid.');
      return send(res, 200, { addresses: [] });
    }

    const shippingFeePaise = amount - lineItemsTotal;
    const addresses = rawAddresses
      .filter((value: unknown): value is Address => Boolean(value && typeof value === 'object'))
      .map((address: Address, index: number) => {
        const pin = String(address.zipcode || '').trim();
        const country = String(address.country || '').toUpperCase();
        const isIndia = country === 'IN';
        const validIndianPin = /^[1-9]\\d{5}$/.test(pin);
        const serviceable = isIndia && validIndianPin;

        return {
          id: String(address.id ?? index),
          zipcode: pin,
          country: country.slice(0, 2),
          ...(address.state_code
            ? { state_code: String(address.state_code).slice(0, 2) }
            : {}),
          shipping_methods: [
            {
              id: 'india-post-prepaid',
              name: 'India Post Parcel (Prepaid)',
              description: 'Delivery subject to final PIN serviceability, parcel acceptance and postage confirmation.',
              serviceable,
              shipping_fee: serviceable ? shippingFeePaise : 0,
              cod: false,
              cod_fee: 0,
            },
          ],
        };
      });

    return send(res, 200, { addresses });
  } catch (error) {
    console.error(
      '[Magic Checkout shipping-info] Request failed:',
      error instanceof Error ? error.message : 'Unknown error'
    );
    return send(res, 200, { addresses: [] });
  }
}
