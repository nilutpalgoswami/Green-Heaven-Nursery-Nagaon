import type { IncomingMessage, ServerResponse } from 'node:http';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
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
  return raw ? JSON.parse(raw) : {};
}

/**
 * Magic Checkout shipping contract.
 * Only exact PIN codes explicitly verified by the nursery are serviceable.
 * Shipping is prepaid-only; COD is deliberately disabled.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return send(res, 405, { ok: false, error: 'Use GET or POST.' });
  }

  try {
    const body = await readBody(req);
    const rawAddresses = Array.isArray(body.addresses) ? body.addresses : [];
    const verifiedPins = new Set(
      String(process.env.GREEN_HEAVEN_SERVICEABLE_PIN_CODES || '')
        .split(',')
        .map((pin) => pin.trim())
        .filter((pin) => /^\d{6}$/.test(pin))
    );
    const shippingFeeRupees = Number(process.env.GREEN_HEAVEN_SHIPPING_FEE_RUPEES || 80);
    const shippingFeePaise =
      Number.isFinite(shippingFeeRupees) && shippingFeeRupees >= 0
        ? Math.round(shippingFeeRupees * 100)
        : 8000;

    const addresses = rawAddresses
      .filter((address): address is Address => Boolean(address && typeof address === 'object'))
      .map((address, index) => {
        const pin = String(address.zipcode || '').trim();
        const isIndia = String(address.country || 'IN').toUpperCase() === 'IN';
        const serviceable = isIndia && /^\d{6}$/.test(pin) && verifiedPins.has(pin);
        return {
          id: String(address.id || index),
          zipcode: pin,
          country: isIndia ? 'IN' : String(address.country || ''),
          ...(address.state_code ? { state_code: String(address.state_code).slice(0, 2) } : {}),
          shipping_methods: [
            {
              id: 'prepaid-flat-rate',
              name: 'Prepaid delivery',
              description: 'Green Heaven Nursery verified delivery area',
              serviceable,
              shipping_fee: serviceable ? shippingFeePaise : 0,
              cod: false,
              cod_fee: 0,
            },
          ],
        };
      });

    return send(res, 200, { addresses });
  } catch {
    return send(res, 400, { ok: false, error: 'Invalid shipping information request.' });
  }
}
