import type { IncomingMessage, ServerResponse } from 'node:http';
import { verifyRazorpayPaymentHandler } from '../../src/server/razorpayCore.js';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status?: (code: number) => VercelResponse;
  json?: (data: unknown) => void;
}

function sendJson(res: VercelResponse, statusCode: number, payload: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: VercelRequest): Promise<unknown> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  if (Buffer.isBuffer(req.body)) {
    const rawBuf = req.body.toString('utf8');
    return rawBuf ? JSON.parse(rawBuf) : {};
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, verified: false, error: 'Method Not Allowed. Use POST.' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const result = await verifyRazorpayPaymentHandler(body);
    sendJson(res, result.status, result.payload);
  } catch (err) {
    console.error(
      '[API /api/razorpay/verify-payment] Unhandled exception:',
      err instanceof Error ? err.message : 'Unknown error'
    );
    sendJson(res, 500, {
      ok: false,
      verified: false,
      error:
        err instanceof Error
          ? `Server error while verifying Razorpay payment: ${err.message}`
          : 'Unexpected server error while verifying Razorpay payment.',
    });
  }
}
