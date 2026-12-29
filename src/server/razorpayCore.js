import crypto from 'node:crypto';
import RazorpayPkg from 'razorpay';
import { FieldValue, getAdminAuth, getAdminFirestore } from './firebaseAdmin.js';

// Handle both native ESM import and CommonJS default interop in @vercel/node
const Razorpay =
  typeof RazorpayPkg === 'function'
    ? RazorpayPkg
    : RazorpayPkg && typeof RazorpayPkg.default === 'function'
    ? RazorpayPkg.default
    : RazorpayPkg;


const FREE_DELIVERY_ABOVE = 600;
const LOCAL_DELIVERY_FEE = 40;
const COURIER_FEE = 80;
const MAX_QTY_PER_ITEM = 10;

const ALLOWED_DELIVERY_TYPES = [
  'Nursery Pickup (Kawaimari)',
  'Local Delivery (Nagaon)',
  'Express Courier (Assam)',
];

// In-memory idempotency and payment status ledger
const orderLedgerByOrderId = new Map();
const orderIdByRazorpayOrderId = new Map();
const processedPaymentIds = new Set();
const processedWebhookEvents = new Set();

function cleanEnvValue(val) {
  if (!val || typeof val !== 'string') return '';
  return val.trim().replace(/^['"]|['"]$/g, '').trim();
}

export function getRazorpayCredentials() {
  // Keep payment credentials server-only. The public key ID is returned to the
  // browser by the create-order API; no VITE_/NEXT_PUBLIC_ alias is required.
  const keyId = cleanEnvValue(process.env.RAZORPAY_KEY_ID);
  const keySecret = cleanEnvValue(process.env.RAZORPAY_KEY_SECRET);
  const webhookSecret = cleanEnvValue(process.env.RAZORPAY_WEBHOOK_SECRET);

  const mode =
    !keyId || !keySecret
      ? 'unconfigured'
      : keyId.startsWith('rzp_live_')
      ? 'live'
      : 'test';

  return { keyId, keySecret, webhookSecret, mode };
}

function getRazorpayClient() {
  const { keyId, keySecret, mode } = getRazorpayCredentials();
  if (!keyId || !keySecret || mode === 'unconfigured') {
    const missing = [];
    if (!keyId) missing.push('RAZORPAY_KEY_ID');
    if (!keySecret) missing.push('RAZORPAY_KEY_SECRET');
    throw new Error(
      `Razorpay API credentials (${missing.join(', ')}) are not configured on the server. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your Vercel Project Settings -> Environment Variables and redeploy.`
    );
  }
  if (typeof Razorpay !== 'function') {
    throw new Error('Razorpay SDK constructor failed to initialize on the server.');
  }
  const client = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
  return { client, keyId, keySecret, mode };
}

function calculateDeliveryFee(type, subtotal) {
  if (type === 'Nursery Pickup (Kawaimari)') return 0;
  if (type === 'Local Delivery (Nagaon)') {
    return subtotal >= FREE_DELIVERY_ABOVE ? 0 : LOCAL_DELIVERY_FEE;
  }
  return COURIER_FEE;
}

function normalizeShippingDetails(order, payment) {
  const oc = order?.customer_details || {};
  const pc = payment?.customer_details || {};
  const address = oc.shipping_address || pc.shipping_address || order?.shipping_address || payment?.shipping_address || {};
  const name = String(oc.name || address.name || pc.name || payment?.notes?.customerName || order?.notes?.customerName || '').trim();
  const phone = String(oc.contact || address.contact || pc.contact || payment?.contact || order?.notes?.customerPhone || '').trim();
  const email = String(oc.email || pc.email || payment?.email || '').trim();
  const pincode = String(address.zipcode || address.pincode || address.postal_code || '').replace(/\D/g, '').slice(0, 6);
  const parts = [address.line1, address.line2, address.landmark ? 'Landmark: ' + address.landmark : '', address.city, address.state, pincode ? 'PIN ' + pincode : '', address.country].filter((v) => typeof v === 'string' && v.trim());
  return { customerName: name, customerPhone: phone, customerEmail: email, shippingAddress: address, customerAddress: parts.join(', ').slice(0, 600), pincode };
}

async function persistVerifiedPayment({ orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature, payment, razorpayOrder, source }) {
  const db = getAdminFirestore();
  const orderRef = db.collection('orders').doc(orderId);
  const paymentRef = db.collection('payment_records').doc(razorpayPaymentId);
  const customer = normalizeShippingDetails(razorpayOrder, payment);
  return db.runTransaction(async (tx) => {
    const [orderSnapshot, paymentSnapshot] = await Promise.all([tx.get(orderRef), tx.get(paymentRef)]);
    if (!orderSnapshot.exists) throw new Error('Order ' + orderId + ' does not exist in Firestore; refusing to confirm payment.');
    const stored = orderSnapshot.data() || {};
    const expectedAmount = Number(stored.paymentAmountInPaise);
    if (!Number.isSafeInteger(expectedAmount) || expectedAmount < 100 || expectedAmount !== Number(payment.amount)) {
      throw new Error('Captured payment amount does not match the server-calculated Firestore order amount.');
    }
    if (paymentSnapshot.exists) {
      const prior = paymentSnapshot.data() || {};
      if (prior.orderId !== orderId || prior.razorpayOrderId !== razorpayOrderId) throw new Error('Payment ID is already linked to another order.');
      return { alreadyProcessed: true, customerDetails: customer };
    }
    const alreadyPaid = stored.paymentStatus === 'PAID';
    const samePayment = stored.razorpayPaymentId === razorpayPaymentId;
    const duplicateCapture = alreadyPaid && !samePayment;
    const now = FieldValue.serverTimestamp();
    tx.create(paymentRef, {
      orderId, customerId: stored.customerId || null, razorpayOrderId, razorpayPaymentId,
      razorpaySignature: razorpaySignature || null, amountInPaise: Number(payment.amount),
      amount: Number(payment.amount) / 100, currency: String(payment.currency || 'INR').toUpperCase(),
      method: String(payment.method || ''), status: duplicateCapture ? 'PAID_DUPLICATE_REVIEW' : 'PAID', source,
      customerName: customer.customerName || stored.customerName || '',
      customerPhone: customer.customerPhone || stored.customerPhone || '',
      customerEmail: customer.customerEmail,
      shippingAddress: customer.shippingAddress || {},
      customerAddress: customer.customerAddress || stored.customerAddress || '',
      pincode: customer.pincode || stored.pincode || '',
      createdAt: now, updatedAt: now,
    });
    if (!alreadyPaid || samePayment) {
      const update = { paymentMethod: 'RAZORPAY', paymentStatus: 'PAID', razorpayOrderId, razorpayPaymentId, razorpaySignature: razorpaySignature || null, paymentVerifiedAt: now, updatedAt: now, timeline: [...(Array.isArray(stored.timeline) ? stored.timeline : []), { status: stored.status || 'Pending', at: new Date().toISOString(), note: 'Payment verified successfully' }] };
      if (customer.customerName) update.customerName = customer.customerName.slice(0, 120);
      if (customer.customerPhone) update.customerPhone = customer.customerPhone.replace(/\D/g, '').slice(-10);
      if (customer.customerEmail) update.customerEmail = customer.customerEmail.slice(0, 160);
      if (customer.customerAddress) update.customerAddress = customer.customerAddress;
      if (customer.pincode) update.pincode = customer.pincode;
      tx.update(orderRef, update);
    }
    return { alreadyProcessed: false, duplicateCapture, customerDetails: customer };
  });
}

function safeCompareHexSignature(expectedHex, receivedHex) {
  if (!expectedHex || !receivedHex || !/^[a-f0-9]{64}$/i.test(String(receivedHex))) return false;
  const expectedBuf = Buffer.from(String(expectedHex), 'utf8');
  const receivedBuf = Buffer.from(String(receivedHex), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export async function createRazorpayOrderHandler(body) {
  if (!body || typeof body !== 'object') return { status: 400, payload: { ok: false, error: 'Invalid request payload.' } };

  const deliveryType = body.deliveryType;
  if (!ALLOWED_DELIVERY_TYPES.includes(deliveryType)) return { status: 400, payload: { ok: false, error: 'Invalid delivery method selected.' } };
  const lines = Array.isArray(body.lines) ? body.lines : Array.isArray(body.items) ? body.items : [];
  if (!lines.length || lines.length > 50) return { status: 400, payload: { ok: false, error: 'Order must contain at least one valid product.' } };

  let customerId = null;
  const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
  if (idToken) {
    try {
      const decoded = await getAdminAuth().verifyIdToken(idToken);
      customerId = decoded.uid;
    } catch (err) {
      console.error('[RazorpayCore] Optional Firebase ID token verification failed:', err instanceof Error ? err.message : 'Unknown error');
      return { status: 401, payload: { ok: false, error: 'Your sign-in session expired. Please sign in again and retry.' } };
    }
  }

  const mergedQuantities = new Map();
  for (const line of lines) {
    if (!line || typeof line.productId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(line.productId)) {
      return { status: 400, payload: { ok: false, error: 'Invalid product line in order.' } };
    }
    const qty = Number(line.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_ITEM) return { status: 400, payload: { ok: false, error: 'Each item quantity must be between 1 and ' + MAX_QTY_PER_ITEM + '.' } };
    mergedQuantities.set(line.productId, (mergedQuantities.get(line.productId) || 0) + qty);
  }

  const db = getAdminFirestore();
  const verifiedItems = [];
  for (const [productId, quantity] of mergedQuantities.entries()) {
    let snapshot;
    try { snapshot = await db.collection('products').doc(productId).get(); }
    catch (err) {
      console.error('[RazorpayCore] Firestore product read failed:', { productId, message: err instanceof Error ? err.message : 'Unknown error' });
      return { status: 503, payload: { ok: false, error: 'We could not validate your cart. Please try again shortly.' } };
    }
    if (!snapshot.exists) {
      console.warn('[RazorpayCore] Product lookup rejected: Firestore document missing', { productId });
      return { status: 400, payload: { ok: false, error: 'A product in your cart is no longer available. Refresh your cart and try again.' } };
    }
    const product = snapshot.data() || {};
    const price = Number(product.price);
    const stock = Number(product.stock);
    if (product.status !== 'published' || product.isAvailable === false || !Number.isFinite(price) || price <= 0) {
      return { status: 400, payload: { ok: false, error: 'A product in your cart is no longer available.' } };
    }
    if (!Number.isFinite(stock) || stock < quantity) return { status: 400, payload: { ok: false, error: String(product.name || 'This item') + ' does not have enough stock.' } };
    verifiedItems.push({
      productId, name: String(product.name || 'Nursery Plant').slice(0, 160),
      price: Math.round(price), quantity, lineTotal: Math.round(price) * quantity,
      image: typeof product.image === 'string' ? product.image : '/images/indoor_plants.jpg',
    });
  }

  const subtotal = verifiedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const deliveryFee = calculateDeliveryFee(deliveryType, subtotal);
  const total = subtotal + deliveryFee;
  const amountInPaise = Math.round(total * 100);
  if (!Number.isSafeInteger(amountInPaise) || amountInPaise < 100) return { status: 400, payload: { ok: false, error: 'Order total must be at least ₹1.00.' } };

  let razorpayInstance;
  try { razorpayInstance = getRazorpayClient(); }
  catch (err) {
    console.error('[RazorpayCore] Razorpay credentials unavailable:', err instanceof Error ? err.message : 'Unknown error');
    return { status: 503, payload: { ok: false, code: 'RAZORPAY_NOT_CONFIGURED', error: 'Online checkout is temporarily unavailable. Please try again shortly.' } };
  }

  const requestedOrderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
  if (requestedOrderId && !/^[a-zA-Z0-9_-]{3,64}$/.test(requestedOrderId)) {
    return { status: 400, payload: { ok: false, error: 'Invalid order reference for payment retry.' } };
  }
  let existingOrderData = null;
  if (requestedOrderId) {
    try {
      const existingSnapshot = await db.collection('orders').doc(requestedOrderId).get();
      if (!existingSnapshot.exists) return { status: 404, payload: { ok: false, error: 'The saved order for this payment retry could not be found.' } };
      existingOrderData = existingSnapshot.data() || {};
      if (existingOrderData.paymentStatus === 'PAID') {
        return { status: 200, payload: {
          ok: true, alreadyPaid: true, orderId: requestedOrderId,
          razorpayOrderId: existingOrderData.razorpayOrderId || '',
          razorpayPaymentId: existingOrderData.razorpayPaymentId || '',
          savedOrder: {
            id: requestedOrderId, date: existingOrderData.date || new Date().toISOString(),
            customerId: existingOrderData.customerId || undefined,
            customerName: existingOrderData.customerName || '', customerPhone: existingOrderData.customerPhone || '',
            customerAddress: existingOrderData.customerAddress || '',
            pincode: existingOrderData.pincode || undefined,
            items: Array.isArray(existingOrderData.items) ? existingOrderData.items : [],
            subtotal: Number(existingOrderData.subtotal || 0), deliveryFee: Number(existingOrderData.deliveryFee || 0),
            total: Number(existingOrderData.total || 0), deliveryType: existingOrderData.deliveryType,
            paymentMethod: 'RAZORPAY', paymentStatus: 'PAID',
            razorpayOrderId: existingOrderData.razorpayOrderId || '',
            razorpayPaymentId: existingOrderData.razorpayPaymentId || '',
            status: existingOrderData.status || 'Pending', notes: existingOrderData.notes || undefined,
            timeline: Array.isArray(existingOrderData.timeline) ? existingOrderData.timeline : [],
          },
        } };
      }
      if (existingOrderData.customerId && existingOrderData.customerId !== customerId) {
        return { status: 403, payload: { ok: false, error: 'Sign in to the account that placed this order before retrying payment.' } };
      }
    } catch (err) {
      console.error('[RazorpayCore] Existing retry order lookup failed:', err instanceof Error ? err.message : 'Unknown error');
      return { status: 503, payload: { ok: false, error: 'We could not load the saved order. Please try again shortly.' } };
    }
  }
  const orderId = requestedOrderId || 'GHN-' + db.collection('orders').doc().id;
  const orderRef = db.collection('orders').doc(orderId);
  const customerName = String(body.customerName || existingOrderData?.customerName || '').trim().slice(0, 120);
  const customerPhone = String(body.customerPhone || existingOrderData?.customerPhone || '').replace(/\D/g, '').slice(-10);
  const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 500) : String(existingOrderData?.notes || '').slice(0, 500);
  const nowIso = new Date().toISOString();
  const orderDocument = {
    customerId: customerId || existingOrderData?.customerId || null,
    userId: customerId || existingOrderData?.userId || existingOrderData?.customerId || null,
    customerName, customerPhone,
    customerAddress: existingOrderData?.customerAddress || (deliveryType === 'Nursery Pickup (Kawaimari)' ? 'Store Pickup' : 'Awaiting delivery address from Razorpay Magic Checkout'),
    items: verifiedItems.map(({ productId, name, price, quantity, image }) => ({ productId, name, price, quantity, image })),
    subtotal, deliveryFee, total, deliveryType, paymentMethod: 'RAZORPAY', paymentStatus: 'PENDING',
    paymentAmountInPaise: amountInPaise, paymentSubtotal: subtotal, paymentDeliveryFee: deliveryFee,
    status: existingOrderData?.status || 'Pending', notes: notes || null,
    date: existingOrderData?.date || nowIso,
    timeline: Array.isArray(existingOrderData?.timeline) ? existingOrderData.timeline : [{ status: 'Pending', at: nowIso, note: 'Order created securely — awaiting payment verification' }],
    createdAt: existingOrderData?.createdAt || FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  };

  try {
    await orderRef.set(orderDocument, { merge: true });
    const magicLineItems = verifiedItems.map((item) => ({
      type: 'e-commerce', sku: String(item.productId).slice(0, 40), variant_id: String(item.productId).slice(0, 40),
      price: Math.round(item.price * 100), offer_price: Math.round(item.price * 100), tax_amount: 0,
      quantity: item.quantity, name: String(item.name).slice(0, 255), description: String(item.name).slice(0, 255),
    }));
    const rzpOrder = await razorpayInstance.client.orders.create({
      amount: amountInPaise, currency: 'INR', receipt: orderId.slice(0, 40),
      line_items_total: Math.round(subtotal * 100), line_items: magicLineItems,
      ...(deliveryFee > 0 ? { shipping_fee: Math.round(deliveryFee * 100) } : {}),
      notes: { nurseryOrderId: orderId.slice(0, 40), deliveryType: String(deliveryType).slice(0, 60), itemsCount: String(verifiedItems.reduce((s, i) => s + i.quantity, 0)) },
    });
    await orderRef.update({ razorpayOrderId: rzpOrder.id, updatedAt: FieldValue.serverTimestamp() });
    const record = { orderId, razorpayOrderId: rzpOrder.id, amountInPaise, subtotal, deliveryFee, total, currency: 'INR', paymentStatus: 'PENDING', createdAt: nowIso, updatedAt: nowIso };
    orderLedgerByOrderId.set(orderId, record);
    orderIdByRazorpayOrderId.set(rzpOrder.id, orderId);
    return { status: 200, payload: { ok: true, orderId, razorpayOrderId: rzpOrder.id, amount: amountInPaise, keyId: razorpayInstance.keyId, currency: 'INR', calculatedSubtotal: subtotal, calculatedDeliveryFee: deliveryFee, calculatedTotal: total, verifiedItems } };
  } catch (err) {
    console.error('[RazorpayCore] Secure order creation failed:', { orderId, amountInPaise, message: err instanceof Error ? err.message : 'Unknown error', stack: err instanceof Error ? err.stack : undefined });
    try { await orderRef.update({ paymentStatus: 'FAILED', updatedAt: FieldValue.serverTimestamp() }); } catch (updateErr) { console.error('[RazorpayCore] Could not mark failed pending order:', updateErr instanceof Error ? updateErr.message : 'Unknown error'); }
    const status = err && typeof err === 'object' && 'statusCode' in err ? Number(err.statusCode) : 502;
    return { status: status >= 400 && status < 600 ? status : 502, payload: { ok: false, code: 'ORDER_CREATION_FAILED', error: 'We could not start secure checkout. Please try again.' } };
  }
}

export async function verifyRazorpayPaymentHandler(body) {
  if (!body || typeof body !== 'object') {
    return {
      status: 400,
      payload: { ok: false, verified: false, error: 'Invalid verification request body.' },
    };
  }

  const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
  const rzpOrderId =
    typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
  const rzpPaymentId =
    typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
  const rzpSignature =
    typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';

  if (
    !orderId ||
    !/^[a-zA-Z0-9_-]{3,64}$/.test(orderId) ||
    !rzpOrderId ||
    !rzpPaymentId ||
    !rzpSignature
  ) {
    return {
      status: 400,
      payload: {
        ok: false,
        verified: false,
        error: 'A valid orderId and all Razorpay payment verification fields are required.',
      },
    };
  }

  let verifiedUid = null;
  if (typeof body.idToken === 'string' && body.idToken.trim()) {
    try { verifiedUid = (await getAdminAuth().verifyIdToken(body.idToken.trim())).uid; }
    catch (err) {
      console.error('[RazorpayCore] Verification ID token rejected:', err instanceof Error ? err.message : 'Unknown error');
      return { status: 401, payload: { ok: false, verified: false, error: 'Your sign-in session expired. Please sign in again.' } };
    }
  }
  let persistedOrderSnapshot;
  try { persistedOrderSnapshot = await getAdminFirestore().collection('orders').doc(orderId).get(); }
  catch (err) {
    console.error('[RazorpayCore] Order lookup before payment verification failed:', err instanceof Error ? err.message : 'Unknown error');
    return { status: 503, payload: { ok: false, verified: false, error: 'We could not load your order for verification. Please try again shortly.' } };
  }
  if (!persistedOrderSnapshot.exists) return { status: 404, payload: { ok: false, verified: false, error: 'The order for this payment could not be found.' } };
  const persistedOrderData = persistedOrderSnapshot.data() || {};
  if (persistedOrderData.razorpayOrderId !== rzpOrderId) return { status: 400, payload: { ok: false, verified: false, error: 'This payment does not match the saved nursery order.' } };
  if (verifiedUid && persistedOrderData.customerId && persistedOrderData.customerId !== verifiedUid) return { status: 403, payload: { ok: false, verified: false, error: 'This order belongs to a different signed-in account.' } };

  let razorpayInstance;
  try {
    razorpayInstance = getRazorpayClient();
  } catch (err) {
    console.error(
      '[RazorpayCore] Credentials check failed during verify:',
      err instanceof Error ? err.message : 'Unknown error'
    );
    return {
      status: 503,
      payload: {
        ok: false,
        verified: false,
        error: 'Online checkout is temporarily unavailable. Please try again in a moment or choose Nursery Pickup.',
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
    console.error('[RazorpayCore] Signature mismatch for order:', {
      orderId: resolvedId || orderId,
      rzpOrderId,
      rzpPaymentId,
    });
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
    // Verify the order identity against Razorpay's own persisted order record.
    // This also works when Vercel routes verification to a different serverless instance.
    const [payment, razorpayOrder] = await Promise.all([
      razorpayInstance.client.payments.fetch(rzpPaymentId),
      razorpayInstance.client.orders.fetch(rzpOrderId),
    ]);

    const receiptMatches = String(razorpayOrder.receipt || '') === orderId;
    const noteOrderId = String(razorpayOrder.notes?.nurseryOrderId || '');
    if (
      payment.order_id !== rzpOrderId ||
      (!receiptMatches && noteOrderId !== orderId)
    ) {
      return {
        status: 400,
        payload: {
          ok: false,
          verified: false,
          paymentStatus: 'FAILED',
          error: 'Payment does not belong to this Green Heaven Nursery order.',
        },
      };
    }

    if (
      Number(payment.amount) !== Number(razorpayOrder.amount) ||
      String(razorpayOrder.currency || '').toUpperCase() !== 'INR' ||
      (existingRecord && Number(payment.amount) !== existingRecord.amountInPaise)
    ) {
      return {
        status: 400,
        payload: {
          ok: false,
          verified: false,
          paymentStatus: 'FAILED',
          error: 'Paid amount or currency does not match the Razorpay order total.',
        },
      };
    }

    // Only captured payments are fulfilled. An authorised-but-uncaptured payment
    // must not be treated as a completed sale.
    if (payment.status !== 'captured') {
      return {
        status: 409,
        payload: {
          ok: false,
          verified: false,
          paymentStatus: 'PENDING',
          error: `Payment is currently "${payment.status}". The order will be confirmed only after Razorpay captures the payment.`,
        },
      };
    }

    const persisted = await persistVerifiedPayment({ orderId: resolvedOrderId, razorpayOrderId: rzpOrderId, razorpayPaymentId: rzpPaymentId, razorpaySignature: rzpSignature, payment, razorpayOrder, source: 'checkout_verification' });
    processedPaymentIds.add(rzpPaymentId);
    const savedSnapshot = await getAdminFirestore().collection('orders').doc(resolvedOrderId).get();
    const savedData = savedSnapshot.data() || {};
    const savedOrder = {
      id: resolvedOrderId, date: savedData.date || new Date().toISOString(),
      customerId: savedData.customerId || undefined,
      customerName: persisted.customerDetails.customerName || savedData.customerName || '',
      customerPhone: persisted.customerDetails.customerPhone || savedData.customerPhone || '',
      customerAddress: persisted.customerDetails.customerAddress || savedData.customerAddress || '',
      pincode: persisted.customerDetails.pincode || savedData.pincode || undefined,
      items: Array.isArray(savedData.items) ? savedData.items : [],
      subtotal: Number(savedData.subtotal || 0), deliveryFee: Number(savedData.deliveryFee || 0), total: Number(savedData.total || 0),
      deliveryType: savedData.deliveryType, paymentMethod: 'RAZORPAY', paymentStatus: 'PAID',
      razorpayOrderId: rzpOrderId, razorpayPaymentId: rzpPaymentId, razorpaySignature: rzpSignature,
      status: savedData.status || 'Pending', notes: savedData.notes || undefined,
      timeline: Array.isArray(savedData.timeline) ? savedData.timeline : [],
    };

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
        alreadyProcessed: Boolean(persisted.alreadyProcessed),
        savedOrder,
        customerDetails: {
          name: persisted.customerDetails.customerName,
          contact: persisted.customerDetails.customerPhone,
          email: persisted.customerDetails.customerEmail,
          shippingAddress: persisted.customerDetails.shippingAddress,
          pincode: persisted.customerDetails.pincode,
          formattedAddress: persisted.customerDetails.customerAddress,
        },
      },
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Unable to confirm payment status with Razorpay servers.';
    console.error('[RazorpayCore] payments.fetch verification error:', {
      rzpOrderId,
      rzpPaymentId,
      message,
    });
    return {
      status: 502,
      payload: {
        ok: false,
        verified: false,
        error: 'We could not verify the payment just now. Please do not retry payment until you check your order status.',
      },
    };
  }
}

export async function razorpayWebhookHandler(rawBody, signatureHeader, eventIdHeader) {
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
    console.error('[RazorpayCore] Invalid webhook signature received.');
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

  let eventData;
  try {
    eventData = JSON.parse(rawBody);
  } catch {
    return {
      status: 400,
      payload: { ok: false, error: 'Malformed JSON in webhook payload.' },
    };
  }

  const eventType = eventData.event || '';
  const paymentEntity = eventData.payload?.payment?.entity;
  const orderEntity = eventData.payload?.order?.entity;

  const rzpOrderId = paymentEntity?.order_id || orderEntity?.id || '';
  const rzpPaymentId = paymentEntity?.id || '';
  let nurseryOrderId =
    orderEntity?.receipt ||
    paymentEntity?.notes?.nurseryOrderId ||
    orderEntity?.notes?.nurseryOrderId ||
    (rzpOrderId ? orderIdByRazorpayOrderId.get(rzpOrderId) : '') ||
    '';
  if (!nurseryOrderId && rzpOrderId) {
    try {
      const matches = await getAdminFirestore().collection('orders').where('razorpayOrderId', '==', rzpOrderId).limit(1).get();
      if (!matches.empty) nurseryOrderId = matches.docs[0].id;
    } catch (err) { console.error('[RazorpayCore] Webhook order lookup failed:', err instanceof Error ? err.message : 'Unknown error'); }
  }

  if (nurseryOrderId) {
    const existing = orderLedgerByOrderId.get(nurseryOrderId);
    const nowIso = new Date().toISOString();

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      if (!rzpPaymentId) return { status: 200, payload: { ok: true, ignored: true, reason: 'No payment entity in event.' } };
      try {
        const client = getRazorpayClient();
        const [verifiedPayment, verifiedOrder] = await Promise.all([client.client.payments.fetch(rzpPaymentId), client.client.orders.fetch(rzpOrderId)]);
        if (verifiedPayment.status !== 'captured' || verifiedPayment.order_id !== rzpOrderId || Number(verifiedPayment.amount) !== Number(verifiedOrder.amount) || String(verifiedOrder.currency || '').toUpperCase() !== 'INR' || (String(verifiedOrder.receipt || '') !== nurseryOrderId && String(verifiedOrder.notes?.nurseryOrderId || '') !== nurseryOrderId)) {
          return { status: 409, payload: { ok: false, error: 'Webhook payment did not match a captured nursery order.' } };
        }
        await persistVerifiedPayment({ orderId: nurseryOrderId, razorpayOrderId: rzpOrderId, razorpayPaymentId: rzpPaymentId, razorpaySignature: null, payment: verifiedPayment, razorpayOrder: verifiedOrder, source: eventIdHeader ? 'webhook:' + eventIdHeader : 'webhook' });
      } catch (err) {
        console.error('[RazorpayCore] Webhook Firestore persistence failed:', err instanceof Error ? err.message : 'Unknown error');
        return { status: 500, payload: { ok: false, error: 'Webhook payment could not be durably recorded.' } };
      }
      if (eventIdHeader) processedWebhookEvents.add(eventIdHeader);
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

  if (eventIdHeader) processedWebhookEvents.add(eventIdHeader);
  return {
    status: 200,
    payload: {
      ok: true,
      event: eventType,
      orderId: nurseryOrderId || null,
    },
  };
}

export function getRazorpayOrderStatusHandler(orderId) {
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
