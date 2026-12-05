import type { IncomingMessage, ServerResponse } from 'node:http';
import { razorpayWebhookHandler } from '../../src/server/razorpayCore.js';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status?: (code: number) => VercelResponse;
  json?: (data: unknown) => void;
}

export const config = {
  api: {
    bodyParser: false,
  },
};

function sendJson(res: VercelResponse, statusCode: number, payload: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readRawBody(req: VercelRequest): Promise<string> {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  if (chunks.length > 0) {
    return Buffer.concat(chunks).toString('utf8');
  }
  if (req.body && typeof req.body === 'object') {
    return JSON.stringify(req.body);
  }
  return '';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method Not Allowed. Use POST.' });
    return;
  }

  try {
    const rawBody = await readRawBody(req);
    const signatureHeader = req.headers['x-razorpay-signature'];
    const eventIdHeader = req.headers['x-razorpay-event-id'];
    const signature = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader;
    const eventId = Array.isArray(eventIdHeader) ? eventIdHeader[0] : eventIdHeader;

    const result = await razorpayWebhookHandler(rawBody, signature, eventId);
    sendJson(res, result.status, result.payload);
  } catch (err) {
    console.error(
      '[API /api/razorpay/webhook] Unhandled exception:',
      err instanceof Error ? err.message : 'Unknown error'
    );
    sendJson(res, 500, {
      ok: false,
      error:
        err instanceof Error
          ? `Server error while processing Razorpay webhook: ${err.message}`
          : 'Failed to process Razorpay webhook.',
    });
  }
}
