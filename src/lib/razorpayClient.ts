import type { DeliveryType, Order, StoredCartLine } from '../types/nursery';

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
  one_click_checkout?: boolean;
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

const scriptLoadingPromises = new Map<string, Promise<boolean>>();

async function loadRazorpayScript(scriptUrl: string): Promise<boolean> {
  const cached = scriptLoadingPromises.get(scriptUrl);
  if (cached) return cached;

  const pending = new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (loaded: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      if (!loaded) scriptLoadingPromises.delete(scriptUrl);
      resolve(loaded);
    };

    const timeoutId = window.setTimeout(() => {
      console.error(`[RazorpayClient] Timed out loading ${scriptUrl} after 10 seconds.`);
      finish(false);
    }, 10_000);

    const existing = document.querySelector<HTMLScriptElement>(`script[src="${scriptUrl}"]`);
    if (existing && window.Razorpay) {
      finish(true);
      return;
    }

    const script = existing || document.createElement('script');
    script.addEventListener('load', () => finish(Boolean(window.Razorpay)), { once: true });
    script.addEventListener('error', () => {
      console.error(`[RazorpayClient] Browser failed to load ${scriptUrl}.`);
      finish(false);
    }, { once: true });

    if (!existing) {
      script.src = scriptUrl;
      script.async = true;
      document.body.appendChild(script);
    }
  });

  scriptLoadingPromises.set(scriptUrl, pending);
  return pending;
}

/** Loads the official Magic Checkout script with a bounded wait. */
export function loadRazorpayMagicCheckoutScript(): Promise<boolean> {
  return loadRazorpayScript('https://checkout.razorpay.com/v1/magic-checkout.js');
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
      if (!res.ok) {
        console.error(`[RazorpayClient] HTTP ${res.status} from ${endpointPath}:`, parsed);
        return { ...fallbackObject, ...parsed, ok: false, error: (parsed as { error?: string }).error || `Checkout request failed (HTTP ${res.status}).` };
      }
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

  // Keep infrastructure details in browser diagnostics, never in customer UI.
  console.error(
    `[RazorpayClient] Request failed for ${endpointPath} (${res.status}):`,
    trimmed.slice(0, 500)
  );
  return {
    ...fallbackObject,
    ok: false,
    error: 'Online checkout is temporarily unavailable. Please try again in a moment or choose Nursery Pickup.',
  };
}

export interface CreateServerRazorpayOrderInput {
  /** Existing server-created pending order ID, used only for payment retries. */
  orderId?: string;
  lines: StoredCartLine[];
  deliveryType: DeliveryType;
  customerName: string;
  customerPhone: string;
  notes?: string;
  idToken?: string;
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
  savedOrder?: Order;
}

export async function createServerRazorpayOrder(
  input: CreateServerRazorpayOrderInput
): Promise<CreateServerRazorpayOrderResponse> {
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(input),
        signal: controller.signal,
      });
      return await safeParseJsonResponse<CreateServerRazorpayOrderResponse>(
        res,
        '/api/razorpay/create-order',
        { ok: false }
      );
    } finally {
      window.clearTimeout(timeoutId);
    }
  } catch (err) {
    console.error('[RazorpayClient] Create-order request failed:', err);
    return {
      ok: false,
      error: err instanceof Error && err.name === 'AbortError'
        ? 'Checkout preparation timed out after 15 seconds. Please try again.'
        : 'Online checkout is temporarily unavailable. Please try again in a moment or choose Nursery Pickup.',
    };
  }
}

export interface VerifyServerRazorpayPaymentInput {
  orderId: string;
  idToken?: string;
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
  savedOrder?: Order;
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
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch('/api/razorpay/verify-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(input),
        signal: controller.signal,
      });
      return await safeParseJsonResponse<VerifyServerRazorpayPaymentResponse>(
        res,
        '/api/razorpay/verify-payment',
        { ok: false, verified: false }
      );
    } finally {
      window.clearTimeout(timeoutId);
    }
  } catch (err) {
    console.error('[RazorpayClient] Payment verification request failed:', err);
    return {
      ok: false,
      verified: false,
      error: err instanceof Error && err.name === 'AbortError'
        ? 'Payment verification timed out. Please check your order status before retrying.'
        : 'We could not verify the payment just now. Please do not retry payment until you check your order status.',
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
  idToken?: string;
  onVerifiedSuccess: (verified: VerifyServerRazorpayPaymentResponse) => void;
  onVerificationFailed: (errorMsg: string, paymentId?: string) => void;
  onPaymentFailed: (errorMsg: string, paymentId?: string) => void;
  onDismissed: () => void;
}

export async function launchRazorpayMagicCheckout(
  params: LaunchRazorpayMagicCheckoutParams
): Promise<{ launched: boolean; error?: string }> {
  let handledCompletion = false;

  const makeOptions = (magic: boolean): RazorpayCheckoutOptions => ({
    ...(magic ? { one_click_checkout: true } : {}),
    key: params.keyId,
    amount: params.amountInPaise,
    currency: params.currency || 'INR',
    name: 'Green Heaven Nursery',
    description: params.description,
    order_id: params.razorpayOrderId,
    prefill: {
      name: params.customerName,
      contact: `+91${params.customerPhone.replace(/\\D/g, '').slice(-10)}`,
      email: params.customerEmail || undefined,
    },
    notes: { nurseryOrderId: params.nurseryOrderId, customerPhone: params.customerPhone },
    theme: { color: '#1B4332' },
    modal: {
      confirm_close: true,
      escape: false,
      ondismiss: () => {
        if (!handledCompletion) {
          try { params.onDismissed(); }
          catch (err) { console.error('[RazorpayClient] Dismiss callback failed:', err); }
        }
      },
    },
    handler: async (response: RazorpaySuccessPayload) => {
      handledCompletion = true;
      try {
        const verification = await verifyServerRazorpayPayment({
          orderId: params.nurseryOrderId,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
          idToken: params.idToken,
        });
        if (verification.ok && verification.verified) {
          await params.onVerifiedSuccess(verification);
        } else {
          await params.onVerificationFailed(
            verification.error || 'Server-side payment signature verification failed.',
            response.razorpay_payment_id
          );
        }
      } catch (err) {
        console.error('[RazorpayClient] Payment verification callback failed:', err);
        await params.onVerificationFailed(
          err instanceof Error ? err.message : 'Payment verification could not be completed.',
          response.razorpay_payment_id
        );
      }
    },
  });

  const attemptCheckout = async (scriptUrl: string, magic: boolean): Promise<boolean> => {
    const loaded = await loadRazorpayScript(scriptUrl);
    if (!loaded || !window.Razorpay) {
      console.error(`[RazorpayClient] ${magic ? 'Magic' : 'Standard'} Checkout script unavailable: ${scriptUrl}`);
      return false;
    }
    try {
      const instance = new window.Razorpay(makeOptions(magic));
      instance.on('payment.failed', (failure: RazorpayFailurePayload) => {
        handledCompletion = true;
        const description = failure?.error?.description ||
          failure?.error?.reason ||
          'Payment could not be completed by your bank or UPI app.';
        try {
          params.onPaymentFailed(description, failure?.error?.metadata?.payment_id);
        } catch (err) {
          console.error('[RazorpayClient] Payment-failed callback failed:', err);
        }
      });
      instance.open();
      return true;
    } catch (err) {
      console.error(`[RazorpayClient] ${magic ? 'Magic' : 'Standard'} Checkout initialization/open failed:`, err);
      return false;
    }
  };

  if (await attemptCheckout('https://checkout.razorpay.com/v1/magic-checkout.js', true)) {
    return { launched: true };
  }

  console.warn('[RazorpayClient] Magic Checkout unavailable; falling back to standard Razorpay Checkout.');
  if (await attemptCheckout('https://checkout.razorpay.com/v1/checkout.js', false)) {
    return { launched: true };
  }

  return {
    launched: false,
    error: 'Secure checkout could not be opened. Please check your connection and try again, or contact Green Heaven Nursery.',
  };
}
