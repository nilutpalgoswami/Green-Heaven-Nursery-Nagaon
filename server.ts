import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import {
  createRazorpayOrderHandler,
  getRazorpayOrderStatusHandler,
  razorpayWebhookHandler,
  verifyRazorpayPaymentHandler,
} from './src/server/razorpayCore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // 1. Razorpay Webhook endpoint requires raw request body for HMAC-SHA256 verification
  app.post(
    '/api/razorpay/webhook',
    express.raw({ type: 'application/json', limit: '1mb' }),
    async (req, res) => {
      try {
        const rawBody = Buffer.isBuffer(req.body)
          ? req.body.toString('utf8')
          : typeof req.body === 'string'
          ? req.body
          : JSON.stringify(req.body || {});
        const signature = req.header('x-razorpay-signature') || undefined;
        const eventId = req.header('x-razorpay-event-id') || undefined;

        const result = await razorpayWebhookHandler(rawBody, signature, eventId);
        res.status(result.status).json(result.payload);
      } catch (err) {
        res.status(400).json({
          ok: false,
          error: err instanceof Error ? err.message : 'Webhook processing failed.',
        });
      }
    }
  );

  // 2. JSON body parser for standard API routes
  app.use('/api', express.json({ limit: '1mb' }));

  // 3. Create Razorpay Order (calculates amount strictly from server-side trusted prices)
  app.post('/api/razorpay/create-order', async (req, res) => {
    try {
      const result = await createRazorpayOrderHandler(req.body);
      res.status(result.status).json(result.payload);
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to create order.',
      });
    }
  });

  // 4. Verify Razorpay Payment Signature & Confirm Status with Razorpay API
  app.post('/api/razorpay/verify-payment', async (req, res) => {
    try {
      const result = await verifyRazorpayPaymentHandler(req.body);
      res.status(result.status).json(result.payload);
    } catch (err) {
      res.status(400).json({
        ok: false,
        verified: false,
        error: err instanceof Error ? err.message : 'Failed to verify payment.',
      });
    }
  });

  // 5. Check server-side payment status for an order (including webhook updates)
  app.get('/api/razorpay/order-status/:orderId', (req, res) => {
    const orderId = (req.params.orderId || '').trim();
    const result = getRazorpayOrderStatusHandler(orderId);
    res.status(result.status).json(result.payload);
  });

  // 6. Vite middleware in development, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Green Heaven Nursery server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
