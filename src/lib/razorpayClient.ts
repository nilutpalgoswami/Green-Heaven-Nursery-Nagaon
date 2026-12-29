import type { DeliveryType, StoredCartLine } from '../types/nursery';

export interface RazorpaySuccessPayload {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayFailurePayload {
  error: {
    code?: string;
    description?: string;
    source?: string;
    step?: string;
    reason?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  image?: string;
  order_id: string;
  handler: (response: RazorpaySuccessPayload) => void;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
    escape?: boolean;
    confirm_close?: boolean;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: 'payment.failed', callback: (response: RazorpayFailurePayload) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

let scriptLoadingPromise: Promise<boolean> | null = null;

/**
 * Dynamically loads the official Razorpay Magic Checkout script (`https://checkout.razorpay.com/v1/magic-checkout.js`).
 */
export function loadRazorpayMagicCheckoutScript(): Promise<boolean> {
  if (scriptLoadingPromise) {
    return scriptLoadingPromise;
  }

  scriptLoadingPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/magic-checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => {
        scriptLoadingPromise = null;
        resolve(false);
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/magic-checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      scriptLoadingPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptLoadingPromise;
}

/**
 * Safely inspects HTTP status and Content-Type header before parsing JSON,
 * preventing cryptic "Unexpected token 'A', 'A server e'... is not valid JSON" errors
 * if a proxy or serverless platform returns a plain-text or HTML response.
 */
async function safeParseJsonResponse<T extends { ok: boolean; error?: string }>(
  res: Response,
  endpointPath: string,
  fallbackObject: T
): Promise<T> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const rawText = await res.text();
  const trimmed = rawText.trim();

  if (contentType.includes('application/json') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as T;
      return parsed;
    } catch {
      console.error(`[RazorpayClient] Malformed JSON from ${endpointPath} (HTTP ${res.status}):`, trimmed.slice(0, 200));
    }
  } else {
    console.error(
      `[RazorpayClient] Non-JSON response from ${endpointPath} (HTTP ${res.status}, content-type: ${contentType || 'none'}):`,
      trimmed.slice(0, 200)
    );
  }

  const statusDetail = `HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''}`;
  const cleanSnippet = trimmed
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);

  return {
    ...fallbackObject,
    ok: false,
    error:
      res.status === 404
        ? `Payment API endpoint (${endpointPath}) was not found (HTTP 404). Please verify the deployment routes.`
        : res.status >= 500
        ? `Payment server error (${statusDetail})${cleanSnippet ? `: ${cleanSnippet}` : ''}. Please verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your server environment variables.`
        : `Unexpected response from payment server (${statusDetail}).`,
  };
}

export interface CreateServerRazorpayOrderInput {
  orderId: string;
  lines: StoredCartLine[];
  deliveryType: DeliveryType;
  customerName: string;
  customerPhone: string;
}

export interface CreateServerRazorpayOrderResponse {
  ok: boolean;
  code?: string;
  alreadyPaid?: boolean;
  error?: string;
  keyId?: string;
  mode?: 'test' | 'live';
  orderId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  amount?: number;
  currency?: string;
  calculatedSubtotal?: number;
  calculatedDeliveryFee?: number;
  calculatedTotal?: number;
}

export async function createServerRazorpayOrder(
  input: CreateServerRazorpayOrderInput
): Promise<CreateServerRazorpayOrderResponse> {
  try {
    const res = await fetch('/api/razorpay/create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(input),
    });

    return await safeParseJsonResponse<CreateServerRazorpayOrderResponse>(
      res,
      '/api/razorpay/create-order',
      { ok: false }
    );
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Could not connect to payment server: ${err.message}`
          : 'Could not connect to payment server. Please check your internet connection and try again.',
    };
  }
}

export interface VerifyServerRazorpayPaymentInput {
  orderId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface VerifyServerRazorpayPaymentResponse {
  ok: boolean;
  verified: boolean;
  paymentStatus?: 'PAID' | 'FAILED' | 'PENDING';
  orderId?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  customerDetails?: {
    name?: string; contact?: string; email?: string;
    shippingAddress?: { name?: string; line1?: string; line2?: string; zipcode?: string; city?: string; state?: string; country?: string; landmark?: string; contact?: string } | null;
  };
  error?: string;
}

export async function verifyServerRazorpayPayment(
  input: VerifyServerRazorpayPaymentInput
): Promise<VerifyServerRazorpayPaymentResponse> {
  try {
    const res = await fetch('/api/razorpay/verify-payment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(input),
    });

    return await safeParseJsonResponse<VerifyServerRazorpayPaymentResponse>(
      res,
      '/api/razorpay/verify-payment',
      { ok: false, verified: false }
    );
  } catch (err) {
    return {
      ok: false,
      verified: false,
      error:
        err instanceof Error
          ? `Could not connect to payment verification server: ${err.message}`
          : 'Could not connect to payment verification server. Please do not pay twice; check your order status.',
    };
  }
}

export interface LaunchRazorpayMagicCheckoutParams {
  keyId: string;
  razorpayOrderId: string;
  amountInPaise: number;
  currency?: string;
  nurseryOrderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  description: string;
  onVerifiedSuccess: (verified: VerifyServerRazorpayPaymentResponse) => void;
  onVerificationFailed: (errorMsg: string, paymentId?: string) => void;
  onPaymentFailed: (errorMsg: string, paymentId?: string) => void;
  onDismissed: () => void;
}

export async function launchRazorpayMagicCheckout(
  params: LaunchRazorpayMagicCheckoutParams
): Promise<{ launched: boolean; error?: string }> {
  const loaded = await loadRazorpayMagicCheckoutScript();
  if (!loaded || !window.Razorpay) {
    return {
      launched: false,
      error:
        'Could not load Razorpay Magic Checkout script. Please check your internet connection or disable ad-blockers.',
    };
  }

  let handledCompletion = false;

  const rzp = new window.Razorpay({
    key: params.keyId,
    amount: params.amountInPaise,
    currency: params.currency || 'INR',
    name: 'Green Heaven Nursery',
    description: params.description,
    order_id: params.razorpayOrderId,
    prefill: {
      name: params.customerName,
      contact: `+91${params.customerPhone.replace(/\D/g, '').slice(-10)}`,
      email: params.customerEmail || undefined,
    },
    notes: {
      nurseryOrderId: params.nurseryOrderId,
      customerPhone: params.customerPhone,
    },
    theme: {
      color: '#1B4332',
    },
    modal: {
      confirm_close: true,
      escape: false,
      ondismiss: () => {
        if (!handledCompletion) {
          params.onDismissed();
        }
      },
    },
    handler: async (response: RazorpaySuccessPayload) => {
      handledCompletion = true;
      // Never mark an order as paid simply because the client callback ran!
      // Always perform server-side cryptographic signature verification and Razorpay API confirmation.
      const verification = await verifyServerRazorpayPayment({
        orderId: params.nurseryOrderId,
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      });

      if (verification.ok && verification.verified) {
        params.onVerifiedSuccess(verification);
      } else {
        params.onVerificationFailed(
          verification.error || 'Server-side payment signature verification failed.',
          response.razorpay_payment_id
        );
      }
    },
  });

  rzp.on('payment.failed', (failure: RazorpayFailurePayload) => {
    const desc =
      failure?.error?.description ||
      failure?.error?.reason ||
      'Payment could not be completed by your bank or UPI app.';
    const paymentId = failure?.error?.metadata?.payment_id;
    params.onPaymentFailed(desc, paymentId);
  });

  rzp.open();
  return { launched: true };
}
