export interface HandlerResult {
  status: number;
  payload: Record<string, unknown>;
}

export function getRazorpayCredentials(): {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  mode: 'test' | 'live' | 'unconfigured';
};

export function createRazorpayOrderHandler(body: unknown): Promise<HandlerResult>;

export function verifyRazorpayPaymentHandler(body: unknown): Promise<HandlerResult>;

export function razorpayWebhookHandler(
  rawBody: string,
  signatureHeader: string | undefined,
  eventIdHeader?: string | undefined
): Promise<HandlerResult>;

export function getRazorpayOrderStatusHandler(orderId: string): HandlerResult;
