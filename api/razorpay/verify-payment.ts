import type { IncomingMessage, ServerResponse } from 'node:http';
import { verifyRazorpayPaymentHandler } from '../../src/server/razorpayCore';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

async function readJsonBody(req: VercelRequest): Promise<unknown> {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method Not Allowed. Use POST.' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const result = await verifyRazorpayPaymentHandler(body);
    res.status(result.status).json(result.payload);
  } catch (err) {
    res.status(400).json({
      ok: false,
      verified: false,
      error: err instanceof Error ? err.message : 'Invalid verification payload.',
    });
  }
}
