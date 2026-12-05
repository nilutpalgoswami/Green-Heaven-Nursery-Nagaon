import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { INITIAL_PRODUCTS } from '../data/initialCatalog.ts';
import {
  COURIER_FEE,
  FREE_DELIVERY_ABOVE,
  LOCAL_DELIVERY_FEE,
  MAX_QTY_PER_ITEM,
} from '../config/storeConfig.ts';
import type { DeliveryType } from '../types/nursery.ts';

const FIREBASE_PROJECT_ID = 'neural-mix-fsmzh';
const FIRESTORE_DATABASE_ID = 'ai-studio-9e7552a2-bf73-46bc-91a0-957132ff3cde';

const ALLOWED_DELIVERY_TYPES: DeliveryType[] = [
  'Nursery Pickup (Kawaimari)',
  'Local Delivery (Nagaon)',
  'Express Courier (Assam)',
];

const BASE_CATALOG_MAP = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));

export interface OrderLineInput {
  productId: string;
  quantity: number;
}

export interface CreateOrderRequestBody {
  orderId: string;
  lines: OrderLineInput[];
  deliveryType: DeliveryType;
  customerName?: string;
  customerPhone?: string;
}

export interface VerifiedItemLine {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface ServerOrderRecord {
  orderId: string;
  razorpayOrderId: string;
  amountInPaise: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  currency: 'INR';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED';
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  createdAt: string;
  updatedAt: string;
}

// In-memory idempotency and payment status ledger
const orderLedgerByOrderId = new Map<string, ServerOrderRecord>();
const orderIdByRazorpayOrderId = new Map<string, string>();
const processedPaymentIds = new Set<string>();
const processedWebhookEvents = new Set<string>();

function getRazorpayCredentials(): {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  mode: 'test' | 'live' | 'unconfigured';
} {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();

  const mode = !keyId || !keySecret
    ? 'unconfigured'
    : keyId.startsWith('rzp_live_')
    ? 'live'
    : 'test';

  return { keyId, keySecret, webhookSecret, mode };
}

function getRazorpayClient(): { client: Razorpay; keyId: string; keySecret: string; mode: 'test' | 'live' } {
  const { keyId, keySecret, mode } = getRazorpayCredentials();
  if (!keyId || !keySecret || mode === 'unconfigured') {
    throw new Error(
      'Razorpay API credentials are not configured on the server. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your environment variables.'
    );
  }
  const client = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
  return { client, keyId, keySecret, mode };
}

function calculateDeliveryFee(type: DeliveryType, subtotal: number): number {
  if (type === 'Nursery Pickup (Kawaimari)') return 0;
  if (type === 'Local Delivery (Nagaon)') {
    return subtotal >= FREE_DELIVERY_ABOVE ? 0 : LOCAL_DELIVERY_FEE;
  }
  return COURIER_FEE;
}

/**
 * Fetches trusted product price and stock from Firestore REST API (publicly readable for published products),
 * falling back to the baseline server catalog if the product doc has not been migrated to Firestore yet.
 */
async function getTrustedProductFromServer(productId: string): Promise<{
  id: string;
  name: string;
  price: number;
  stock: number;
  isAvailable: boolean;
  status: 'published' | 'draft';
} | null> {
  if (!productId || !/^[a-zA-Z0-9_-]{1,128}$/.test(productId)) {
    return null;
  }

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/products/${encodeURIComponent(
      productId
    )}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (res.ok) {
      const docJson = (await res.json()) as {
        fields?: Record<
          string,
          {
            stringValue?: string;
            integerValue?: string;
            doubleValue?: number;
            booleanValue?: boolean;
          }
        >;
      };
      const f = docJson.fields;
      if (f) {
        const rawPrice =
          f.price?.doubleValue !== undefined
            ? Number(f.price.doubleValue)
            : f.price?.integerValue !== undefined
            ? Number(f.price.integerValue)
            : NaN;
        const rawStock =
          f.stock?.integerValue !== undefined
            ? Number(f.stock.integerValue)
            : f.stock?.doubleValue !== undefined
            ? Number(f.stock.doubleValue)
            : 10;
        const name = f.name?.stringValue || BASE_CATALOG_MAP.get(productId)?.name || 'Nursery Plant';
        const status = f.status?.stringValue === 'draft' ? 'draft' : 'published';
        const isAvailable =
          typeof f.isAvailable?.booleanValue === 'boolean'
            ? f.isAvailable.booleanValue
            : rawStock > 0;

        if (Number.isFinite(rawPrice) && rawPrice > 0) {
          return {
            id: productId,
            name,
            price: Math.round(rawPrice),
            stock: Math.max(0, Math.round(rawStock)),
            isAvailable,
            status,
          };
        }
      }
    }
  } catch {
    // Fall back to baseline catalog if Firestore REST fetch encounters a transient network error
  }

  const base = BASE_CATALOG_MAP.get(productId);
  if (!base) return null;

  return {
    id: base.id,
    name: base.name,
    price: Math.round(base.price),
    stock: base.stock,
    isAvailable: (base.isAvailable ?? true) && base.stock > 0,
    status: base.status ?? 'published',
  };
}

function safeCompareHexSignature(expectedHex: string, receivedHex: string): boolean {
  if (!expectedHex || !receivedHex) return false;
  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const receivedBuf = Buffer.from(receivedHex, 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export async function createRazorpayOrderHandler(body: unknown): Promise<{
  status: number;
  payload: Record<string, unknown>;
}> {
  if (!body || typeof body !== 'object') {
    return {
      status: 400,
      payload: { ok: false, error: 'Invalid request payload.' },
    };
  }

  const req = body as Partial<CreateOrderRequestBody>;
  const orderId = typeof req.orderId === 'string' ? req.orderId.trim() : '';
  if (!orderId || !/^[a-zA-Z0-9_-]{3,64}$/.test(orderId)) {
    return {
      status: 400,
      payload: { ok: false, error: 'A valid orderId is required.' },
    };
  }

  // Prevent duplicate payment for an already-paid order
  const existingRecord = orderLedgerByOrderId.get(orderId);
  if (existingRecord && existingRecord.paymentStatus === 'PAID') {
    return {
      status: 409,
      payload: {
        ok: false,
        alreadyPaid: true,
        error: `Order ${orderId} has already been paid and verified.`,
        razorpayOrderId: existingRecord.razorpayOrderId,
        razorpayPaymentId: existingRecord.razorpayPaymentId,
      },
    };
  }

  const deliveryType = req.deliveryType as DeliveryType;
  if (!ALLOWED_DELIVERY_TYPES.includes(deliveryType)) {
    return {
      status: 400,
      payload: { ok: false, error: 'Invalid delivery method selected.' },
    };
  }

  if (!Array.isArray(req.lines) || req.lines.length === 0 || req.lines.length > 50) {
    return {
      status: 400,
      payload: { ok: false, error: 'Order must contain at least one valid product.' },
    };
  }

  // Deduplicate lines and validate quantities on the server
  const mergedQuantities = new Map<string, number>();
  for (const line of req.lines) {
    if (!line || typeof line.productId !== 'string') {
      return {
        status: 400,
        payload: { ok: false, error: 'Invalid product line in order.' },
      };
    }
    const qty = Number(line.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_ITEM) {
      return {
        status: 400,
        payload: {
          ok: false,
          error: `Invalid quantity for product ${line.productId}. Must be between 1 and ${MAX_QTY_PER_ITEM}.`,
        },
      };
    }
    mergedQuantities.set(line.productId, (mergedQuantities.get(line.productId) || 0) + qty);
  }

  // Fetch trusted prices from server catalog / Firestore
  const verifiedItems: VerifiedItemLine[] = [];
  for (const [productId, quantity] of mergedQuantities.entries()) {
    const trusted = await getTrustedProductFromServer(productId);
    if (!trusted || trusted.status === 'draft') {
      return {
        status: 400,
        payload: {
          ok: false,
          error: `Product "${productId}" is no longer available in the catalog.`,
        },
      };
    }
    if (!trusted.isAvailable || trusted.stock < quantity) {
      return {
        status: 400,
        payload: {
          ok: false,
          error: `"${trusted.name}" only has ${trusted.stock} left in stock.`,
        },
      };
    }
    const lineTotal = trusted.price * quantity;
    verifiedItems.push({
      productId: trusted.id,
      name: trusted.name,
      price: trusted.price,
      quantity,
      lineTotal,
    });
  }

  const subtotal = verifiedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const deliveryFee = calculateDeliveryFee(deliveryType, subtotal);
  const total = subtotal + deliveryFee;
  const amountInPaise = Math.round(total * 100);

  if (amountInPaise < 100) {
    return {
      status: 400,
      payload: { ok: false, error: 'Order total must be at least ₹1.00.' },
    };
  }

  let razorpayInstance: ReturnType<typeof getRazorpayClient>;
  try {
    razorpayInstance = getRazorpayClient();
  } catch (err) {
    return {
      status: 503,
      payload: {
        ok: false,
        code: 'RAZORPAY_NOT_CONFIGURED',
        error:
          err instanceof Error
            ? err.message
            : 'Razorpay credentials are not configured on the server.',
      },
    };
  }

  // If an unpaid Razorpay order already exists for this orderId with the exact same server-calculated amount, reuse it
  if (
    existingRecord &&
    existingRecord.paymentStatus === 'PENDING' &&
    existingRecord.amountInPaise === amountInPaise &&
    existingRecord.razorpayOrderId
  ) {
    return {
      status: 200,
      payload: {
        ok: true,
        keyId: razorpayInstance.keyId,
        mode: razorpayInstance.mode,
        orderId,
        razorpayOrderId: existingRecord.razorpayOrderId,
        amount: existingRecord.amountInPaise,
        currency: 'INR',
        calculatedSubtotal: subtotal,
        calculatedDeliveryFee: deliveryFee,
        calculatedTotal: total,
        verifiedItems,
      },
    };
  }

  try {
    const rzpOrder = await razorpayInstance.client.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: orderId,
      notes: {
        nurseryOrderId: orderId,
        deliveryType,
        customerName: (req.customerName || '').slice(0, 80),
        customerPhone: (req.customerPhone || '').slice(0, 20),
        itemsCount: String(verifiedItems.reduce((s, i) => s + i.quantity, 0)),
      },
    });

    const nowIso = new Date().toISOString();
    const record: ServerOrderRecord = {
      orderId,
      razorpayOrderId: rzpOrder.id,
      amountInPaise,
      subtotal,
      deliveryFee,
      total,
      currency: 'INR',
      paymentStatus: 'PENDING',
      createdAt: existingRecord?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    orderLedgerByOrderId.set(orderId, record);
    orderIdByRazorpayOrderId.set(rzpOrder.id, orderId);

    return {
      status: 200,
      payload: {
        ok: true,
        keyId: razorpayInstance.keyId,
        mode: razorpayInstance.mode,
        orderId,
        razorpayOrderId: rzpOrder.id,
        amount: amountInPaise,
        currency: 'INR',
        calculatedSubtotal: subtotal,
        calculatedDeliveryFee: deliveryFee,
        calculatedTotal: total,
        verifiedItems,
      },
    };
  } catch (err: unknown) {
    const message =
      err && typeof err === 'object' && 'error' in err
        ? ((err as { error?: { description?: string } }).error?.description ??
          'Failed to create Razorpay order.')
        : err instanceof Error
        ? err.message
        : 'Failed to create Razorpay order.';

    return {
      status: 502,
      payload: {
        ok: false,
        error: message,
      },
    };
  }
}

export async function verifyRazorpayPaymentHandler(body: unknown): Promise<{
  status: number;
  payload: Record<string, unknown>;
}> {
  if (!body || typeof body !== 'object') {
    return {
      status: 400,
      payload: { ok: false, verified: false, error: 'Invalid verification request body.' },
    };
  }

  const req = body as {
    orderId?: string;
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  };

  const orderId = typeof req.orderId === 'string' ? req.orderId.trim() : '';
  const rzpOrderId = typeof req.razorpay_order_id === 'string' ? req.razorpay_order_id.trim() : '';
  const rzpPaymentId =
    typeof req.razorpay_payment_id === 'string' ? req.razorpay_payment_id.trim() : '';
  const rzpSignature =
    typeof req.razorpay_signature === 'string' ? req.razorpay_signature.trim() : '';

  if (!rzpOrderId || !rzpPaymentId || !rzpSignature) {
    return {
      status: 400,
      payload: {
        ok: false,
        verified: false,
        error: 'Missing razorpay_order_id, razorpay_payment_id, or razorpay_signature.',
      },
    };
  }

  let razorpayInstance: ReturnType<typeof getRazorpayClient>;
  try {
    razorpayInstance = getRazorpayClient();
  } catch (err) {
    return {
      status: 503,
      payload: {
        ok: false,
        verified: false,
        error:
          err instanceof Error
            ? err.message
            : 'Razorpay credentials are not configured on the server.',
      },
    };
  }

  // 1. Cryptographic HMAC-SHA256 signature verification using RAZORPAY_KEY_SECRET
  const expectedSignature = crypto
    .createHmac('sha256', razorpayInstance.keySecret)
    .update(`${rzpOrderId}|${rzpPaymentId}`)
    .digest('hex');

  const isSignatureValid = safeCompareHexSignature(expectedSignature, rzpSignature);
  if (!isSignatureValid) {
    const resolvedId = orderId || orderIdByRazorpayOrderId.get(rzpOrderId);
    if (resolvedId) {
      const rec = orderLedgerByOrderId.get(resolvedId);
      if (rec && rec.paymentStatus !== 'PAID') {
        rec.paymentStatus = 'FAILED';
        rec.updatedAt = new Date().toISOString();
      }
    }
    return {
      status: 400,
      payload: {
        ok: false,
        verified: false,
        paymentStatus: 'FAILED',
        error: 'Payment signature verification failed. Transaction could not be authenticated.',
      },
    };
  }

  // 2. Idempotency check if this exact payment was already verified
  const resolvedOrderId = orderId || orderIdByRazorpayOrderId.get(rzpOrderId) || '';
  const existingRecord = resolvedOrderId ? orderLedgerByOrderId.get(resolvedOrderId) : undefined;
  if (
    processedPaymentIds.has(rzpPaymentId) &&
    existingRecord &&
    existingRecord.paymentStatus === 'PAID'
  ) {
    return {
      status: 200,
      payload: {
        ok: true,
        verified: true,
        alreadyProcessed: true,
        paymentStatus: 'PAID',
        orderId: resolvedOrderId,
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
        razorpaySignature: rzpSignature,
      },
    };
  }

  // 3. Server-to-Server verification with Razorpay API to confirm payment status and order match
  try {
    const payment = await razorpayInstance.client.payments.fetch(rzpPaymentId);

    if (payment.order_id !== rzpOrderId) {
      return {
        status: 400,
        payload: {
          ok: false,
          verified: false,
          paymentStatus: 'FAILED',
          error: 'Payment order ID does not match the created Razorpay order.',
        },
      };
    }

    if (existingRecord && Number(payment.amount) !== existingRecord.amountInPaise) {
      return {
        status: 400,
        payload: {
          ok: false,
          verified: false,
          paymentStatus: 'FAILED',
          error: 'Paid amount does not match the server-calculated order total.',
        },
      };
    }

    if (payment.status !== 'captured' && payment.status !== 'authorized') {
      return {
        status: 400,
        payload: {
          ok: false,
          verified: false,
          paymentStatus: 'FAILED',
          error: `Payment status from Razorpay is "${payment.status}". Only captured or authorized payments are accepted.`,
        },
      };
    }

    processedPaymentIds.add(rzpPaymentId);
    const nowIso = new Date().toISOString();

    if (existingRecord) {
      existingRecord.paymentStatus = 'PAID';
      existingRecord.razorpayPaymentId = rzpPaymentId;
      existingRecord.razorpaySignature = rzpSignature;
      existingRecord.updatedAt = nowIso;
    } else if (resolvedOrderId) {
      orderLedgerByOrderId.set(resolvedOrderId, {
        orderId: resolvedOrderId,
        razorpayOrderId: rzpOrderId,
        amountInPaise: Number(payment.amount) || 0,
        subtotal: Math.round((Number(payment.amount) || 0) / 100),
        deliveryFee: 0,
        total: Math.round((Number(payment.amount) || 0) / 100),
        currency: 'INR',
        paymentStatus: 'PAID',
        razorpayPaymentId: rzpPaymentId,
        razorpaySignature: rzpSignature,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    return {
      status: 200,
      payload: {
        ok: true,
        verified: true,
        paymentStatus: 'PAID',
        orderId: resolvedOrderId,
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
        razorpaySignature: rzpSignature,
        method: payment.method,
        amountPaid: Math.round(Number(payment.amount) / 100),
      },
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Unable to confirm payment status with Razorpay servers.';
    return {
      status: 502,
      payload: {
        ok: false,
        verified: false,
        error: message,
      },
    };
  }
}

export async function razorpayWebhookHandler(
  rawBody: string,
  signatureHeader: string | undefined,
  eventIdHeader?: string | undefined
): Promise<{ status: number; payload: Record<string, unknown> }> {
  const { webhookSecret } = getRazorpayCredentials();

  if (!webhookSecret) {
    return {
      status: 503,
      payload: {
        ok: false,
        error: 'RAZORPAY_WEBHOOK_SECRET is not configured on the server.',
      },
    };
  }

  if (!signatureHeader || !rawBody) {
    return {
      status: 400,
      payload: {
        ok: false,
        error: 'Missing webhook payload or x-razorpay-signature header.',
      },
    };
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  if (!safeCompareHexSignature(expectedSignature, signatureHeader.trim())) {
    return {
      status: 400,
      payload: {
        ok: false,
        error: 'Invalid Razorpay webhook signature.',
      },
    };
  }

  if (eventIdHeader && processedWebhookEvents.has(eventIdHeader)) {
    return {
      status: 200,
      payload: { ok: true, duplicate: true },
    };
  }

  let eventData: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          status?: string;
          amount?: number;
          notes?: Record<string, string>;
        };
      };
      order?: {
        entity?: {
          id?: string;
          receipt?: string;
          status?: string;
        };
      };
    };
  };

  try {
    eventData = JSON.parse(rawBody);
  } catch {
    return {
      status: 400,
      payload: { ok: false, error: 'Malformed JSON in webhook payload.' },
    };
  }

  if (eventIdHeader) {
    processedWebhookEvents.add(eventIdHeader);
  }

  const eventType = eventData.event || '';
  const paymentEntity = eventData.payload?.payment?.entity;
  const orderEntity = eventData.payload?.order?.entity;

  const rzpOrderId = paymentEntity?.order_id || orderEntity?.id || '';
  const rzpPaymentId = paymentEntity?.id || '';
  const nurseryOrderId =
    orderEntity?.receipt ||
    paymentEntity?.notes?.nurseryOrderId ||
    (rzpOrderId ? orderIdByRazorpayOrderId.get(rzpOrderId) : '') ||
    '';

  if (nurseryOrderId) {
    const existing = orderLedgerByOrderId.get(nurseryOrderId);
    const nowIso = new Date().toISOString();

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      if (rzpPaymentId) processedPaymentIds.add(rzpPaymentId);
      if (existing) {
        existing.paymentStatus = 'PAID';
        if (rzpPaymentId) existing.razorpayPaymentId = rzpPaymentId;
        existing.updatedAt = nowIso;
      } else {
        orderLedgerByOrderId.set(nurseryOrderId, {
          orderId: nurseryOrderId,
          razorpayOrderId: rzpOrderId,
          amountInPaise: Number(paymentEntity?.amount) || 0,
          subtotal: Math.round((Number(paymentEntity?.amount) || 0) / 100),
          deliveryFee: 0,
          total: Math.round((Number(paymentEntity?.amount) || 0) / 100),
          currency: 'INR',
          paymentStatus: 'PAID',
          razorpayPaymentId: rzpPaymentId || undefined,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
    } else if (eventType === 'payment.failed') {
      if (existing && existing.paymentStatus !== 'PAID') {
        existing.paymentStatus = 'FAILED';
        if (rzpPaymentId) existing.razorpayPaymentId = rzpPaymentId;
        existing.updatedAt = nowIso;
      }
    }
  }

  return {
    status: 200,
    payload: {
      ok: true,
      event: eventType,
      orderId: nurseryOrderId || null,
    },
  };
}

export function getRazorpayOrderStatusHandler(orderId: string): {
  status: number;
  payload: Record<string, unknown>;
} {
  const { mode } = getRazorpayCredentials();
  const record = orderLedgerByOrderId.get(orderId);
  if (!record) {
    return {
      status: 200,
      payload: {
        ok: true,
        found: false,
        mode,
      },
    };
  }
  return {
    status: 200,
    payload: {
      ok: true,
      found: true,
      mode,
      record,
    },
  };
}
