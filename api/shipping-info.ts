import type { IncomingMessage, ServerResponse } from 'node:http';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

interface VercelResponse extends ServerResponse {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
}

const ORIGIN_PIN = '782002';
const ASSAM_RATES = [
  { maxGrams: 500, rupees: 65 },
  { maxGrams: 1000, rupees: 91 },
  { maxGrams: 1500, rupees: 117 },
  { maxGrams: 2000, rupees: 160 },
  { maxGrams: 3000, rupees: 219 },
  { maxGrams: 4000, rupees: 278 },
  { maxGrams: 5000, rupees: 337 },
];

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
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

/**
 * Provides a postage reference estimate only. It deliberately does not set
 * the Razorpay amount: final shipping must be confirmed against the packed
 * parcel and the live India Post counter/calculator before payment capture.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') return send(res, 200, { ok: true });
  if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'Use POST.' });

  try {
    const body = await readBody(req);
    const pin = String(body.destinationPincode || '').trim();
    const weight = Number(body.packedWeightGrams);

    if (!/^\d{6}$/.test(pin)) {
      return send(res, 400, { ok: false, error: 'Enter a valid 6-digit destination PIN code.' });
    }
    if (!Number.isInteger(weight) || weight < 1 || weight > 5000) {
      return send(res, 400, { ok: false, error: 'Packed parcel weight must be between 1g and 5000g.' });
    }

    if (pin.startsWith('7820')) {
      return send(res, 200, {
        ok: true,
        originPincode: ORIGIN_PIN,
        destinationPincode: pin,
        deliveryType: 'Local Delivery (Nagaon)',
        shippingEstimateRupees: 40,
        estimateType: 'nursery-local-flat-fee',
        note: 'Local nursery delivery estimate. Free local delivery above the configured order threshold.',
        paymentReady: false,
      });
    }

    const sameStateAssam = pin.startsWith('78');
    if (!sameStateAssam) {
      return send(res, 200, {
        ok: true,
        originPincode: ORIGIN_PIN,
        destinationPincode: pin,
        packedWeightGrams: weight,
        deliveryType: 'Inter-state courier',
        estimateType: 'manual-confirmation-required',
        shippingEstimateRupees: null,
        note: 'Inter-state postage depends on the destination service zone, final packed dimensions, carrier acceptance of live plants, and applicable tax. Confirm the live quote before collecting payment.',
        paymentReady: false,
      });
    }

    const band = ASSAM_RATES.find((item) => weight <= item.maxGrams);
    if (!band) {
      return send(res, 400, { ok: false, error: 'Weight is outside the supported estimate range.' });
    }

    return send(res, 200, {
      ok: true,
      originPincode: ORIGIN_PIN,
      destinationPincode: pin,
      packedWeightGrams: weight,
      deliveryType: 'Express Courier (Assam)',
      carrier: 'India Post Parcel Retail reference tariff',
      postageBeforeTaxRupees: band.rupees,
      shippingEstimateRupees: null,
      estimateType: 'postage-reference-before-tax',
      note: 'Reference tariff only. Applicable tax, packaging, parcel dimensions and live acceptance must be confirmed. Do not use this estimate as the Razorpay charge.',
      paymentReady: false,
    });
  } catch {
    return send(res, 400, { ok: false, error: 'Invalid request body.' });
  }
}
