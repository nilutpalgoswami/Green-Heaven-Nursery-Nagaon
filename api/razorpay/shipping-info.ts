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
 * Magic Checkout shipping contract.
 * Accepts valid-format Indian PIN codes for India-wide order placement.
 * This is NOT a live India Post serviceability lookup: final parcel acceptance,
 * live-plant eligibility, postage and delivery availability must be confirmed
 * with India Post before dispatch. The shipping amount is read from the
 * server-created Razorpay order. COD is disabled.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return send(res, 405, { ok: false, error: 'Use GET or POST.' });
  }

  try {
    const body = await readBody(req);
    const rawAddresses =
      Array.isArray(body.addresses)
        ? body.addresses
        : typeof body.addresses === 'string'
          ? JSON.parse(body.addresses)
          : [];
    const razorpayOrderId = String(body.razorpay_order_id || '').trim();
    // Fail closed: never silently return a zero-cost shipping method when the
    // server-created Razorpay order or its totals cannot be verified.
    if (!/^order_[A-Za-z0-9]+$/.test(razorpayOrderId)) {
      return send(res, 200, { addresses: [] });
    }

    const keyId = String(process.env.RAZORPAY_KEY_ID || '').trim();
    const keySecret = String(process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!keyId || !keySecret) {
      throw new Error('Razorpay server credentials are not configured.');
    }
    const auth = Buffer.from(keyId + ':' + keySecret).toString('base64');
    const orderResponse = await fetch('https://api.razorpay.com/v1/orders/' + encodeURIComponent(razorpayOrderId), {
      method: 'GET',
      headers: { Authorization: 'Basic ' + auth, Accept: 'application/json' },
    });
    if (!orderResponse.ok) {
      throw new Error('Razorpay order lookup failed (HTTP ' + orderResponse.status + ').');
    }
    const order = await orderResponse.json() as { amount?: number; line_items_total?: number };
    const amount = Number(order.amount);
    const lineItemsTotal = Number(order.line_items_total);
    if (
      !Number.isSafeInteger(amount) ||
      !Number.isSafeInteger(lineItemsTotal) ||
      amount < 100 ||
      lineItemsTotal < 0 ||
      amount < lineItemsTotal
    ) {
      throw new Error('Razorpay order does not contain verifiable line-item and total amounts.');
    }
    const shippingFeePaise = amount - lineItemsTotal;

    const addresses = rawAddresses
      .filter((address: unknown): address is Address => Boolean(address && typeof address === 'object'))
      .map((address: Address, index: number) => {
        const pin = String(address.zipcode || '').trim();
        const isIndia = String(address.country || 'IN').toUpperCase() === 'IN';
        // Indian PIN codes are six digits and do not begin with zero.
        // This enables India-wide checkout by PIN format only; it does not
        // claim that India Post has confirmed the destination or plant parcel.
        const serviceable = isIndia && /^[1-9]\d{5}$/.test(pin);
        return {
          id: String(address.id || index),
          zipcode: pin,
          country: isIndia ? 'IN' : String(address.country || ''),
          ...(address.state_code ? { state_code: String(address.state_code).slice(0, 2) } : {}),
          shipping_methods: [
            {
              id: 'prepaid-flat-rate',
              name: 'India Post delivery (prepaid)',
              description: 'India-wide PIN format accepted; final India Post booking and live-plant acceptance are subject to confirmation.',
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
      '[Magic Checkout shipping-info] Failed to calculate shipping:',
      error instanceof Error ? error.message : 'Unknown error'
    );
    return send(res, 200, {
      addresses: [],
    });
  }
}
