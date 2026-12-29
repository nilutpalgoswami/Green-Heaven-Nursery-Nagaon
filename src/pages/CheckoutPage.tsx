import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CreditCard,
  Landmark,
  Lock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { deliveryFeeFor, useNursery } from '../context/NurseryContext';
import { Link, navigate } from '../lib/router';
import { DeliveryType } from '../types/nursery';
import { checkPincode, inr, isValidPhone, isValidPincode } from '../lib/format';
import {
  COURIER_FEE,
  FREE_DELIVERY_ABOVE,
  LOCAL_DELIVERY_FEE,
  SHOP,
  STORE_CONFIG,
} from '../config/storeConfig';
import { PlantImage } from '../components/PlantImage';
import {
  createServerRazorpayOrder,
  launchRazorpayMagicCheckout,
} from '../lib/razorpayClient';

const field =
  'w-full border border-[#E1E7DE] rounded-xl px-4 py-3 text-base sm:text-sm bg-white text-[#173D2B] shadow-sm focus:border-[#668A65] focus:ring-2 focus:ring-[#668A65]/15 focus:outline-none transition';

const Err: React.FC<{ msg?: string }> = ({ msg }) =>
  msg ? (
    <p role="alert" className="text-xs text-[#B91C1C] mt-1 flex items-center gap-1">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{msg}</span>
    </p>
  ) : null;

const Section: React.FC<{ n: number; title: string; children: React.ReactNode }> = ({
  n,
  title,
  children,
}) => (
  <section className="bg-white rounded-2xl border border-[#E5EAE2] overflow-hidden shadow-[0_8px_28px_rgba(27,57,38,0.055)]">
    <div className="px-4 sm:px-5 py-4 bg-[#F6F7F1] border-b border-[#E8ECE5] flex items-center gap-3">
      <span className="w-7 h-7 rounded-full bg-[#214F36] text-white text-xs font-bold flex items-center justify-center tabular-nums shrink-0 shadow-sm">
        {n}
      </span>
      <h2 className="font-sans font-bold text-sm sm:text-base text-[#181C18]">{title}</h2>
    </div>
    <div className="p-4 sm:p-6 space-y-4">{children}</div>
  </section>
);

const Radio: React.FC<{
  name: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  sub: string;
  right: string;
  disabled?: boolean;
}> = ({ name, checked, onChange, title, sub, right, disabled }) => (
  <label
    className={`flex items-start sm:items-center gap-3 p-4 rounded-xl border transition-all ${
      disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
    } ${
      checked
        ? 'border-[#1B4332] bg-[#E8F1EC]/60'
        : 'border-[#E4E8E5] bg-white hover:bg-[#FAF9F6]'
    }`}
  >
    <input
      type="radio"
      name={name}
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      className="accent-[#1B4332] mt-1 sm:mt-0 shrink-0"
    />
    <span className="flex-1 min-w-0">
      <span className="block font-semibold text-sm text-[#181C18] leading-snug">{title}</span>
      <span className="block text-xs text-[#525B54] mt-0.5">{sub}</span>
    </span>
    {right && (
      <span className="font-bold text-sm text-[#181C18] tabular-nums shrink-0">{right}</span>
    )}
  </label>
);

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartTotal,
    cartHasOnlyServices,
    upsertServerOrder,
    clearCart,
    pushToast,
    customerUser,
    customerLogin,
    customerGoogleSignIn,
    firebaseUser,
    setAuthModalOpen,
  } = useNursery();

  const [notes, setNotes] = useState('');
  const [delivery, setDelivery] = useState<DeliveryType>(cartHasOnlyServices ? 'Nursery Pickup (Kawaimari)' : 'Local Delivery (Nagaon)');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  // Razorpay Magic Checkout lifecycle state (prevents duplicate orders & handles retries)
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentStageText, setPaymentStageText] = useState('');
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [paymentErrorBanner, setPaymentErrorBanner] = useState<string | null>(null);

  // Inline sign-in state when not signed in
  const [loginName, setLoginName] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginErr, setLoginErr] = useState('');

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#0F4229]">Your cart is empty</h1>
        <p className="text-sm text-[#525368] mt-1">Add plants to your cart before checking out.</p>
        <Link
          to="/search"
          className="inline-block mt-5 bg-[#348E38] text-white font-semibold text-sm px-6 py-2.5 rounded-[8px] hover:bg-[#2A742E]"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  if (!customerUser) {
    const handleInlineSignIn = (e: React.FormEvent) => {
      e.preventDefault();
      if (loginName.trim().length < 2) {
        setLoginErr('Please enter your full name.');
        return;
      }
      if (!isValidPhone(loginPhone)) {
        setLoginErr('Please enter a valid 10-digit Indian mobile number.');
        return;
      }
      customerLogin({
        name: loginName.trim(),
        phone: loginPhone.trim(),
        email: loginEmail.trim() || firebaseUser?.email || undefined,
      });
    };

    const handleGoogleFill = async () => {
      setLoginErr('');
      const res = await customerGoogleSignIn();
      if (res.ok) {
        if (res.name && !loginName) setLoginName(res.name);
        if (res.email && !loginEmail) setLoginEmail(res.email);
      } else if (res.error) {
        setLoginErr(res.error);
      }
    };

    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white rounded-[12px] border border-[#E4E8E5] shadow-md p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="w-12 h-12 rounded-full bg-[#E8F5E9] text-[#348E38] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F4229]">
              Sign In Required to Order
            </h1>
            <p className="text-xs sm:text-sm text-[#525368]">
              Please sign in with your name and mobile number to proceed with your Green Heaven Nursery order.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleFill}
            className="w-full py-2.5 px-4 rounded-[8px] border border-[#E4E8E5] bg-[#FAF9F6] hover:bg-[#F2F5F3] text-xs font-semibold text-[#181C18] flex items-center justify-center gap-2 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4 text-[#1E7E4E]" />
            <span>
              {firebaseUser
                ? `Connected Google Account (${firebaseUser.email})`
                : 'Connect Google Account for Cloud Order Sync'}
            </span>
          </button>

          <form onSubmit={handleInlineSignIn} className="space-y-4">
            <div>
              <label htmlFor="login-name" className="block text-xs font-semibold text-[#0F4229] mb-1">
                Full Name *
              </label>
              <input
                id="login-name"
                type="text"
                value={loginName}
                onChange={(e) => {
                  setLoginName(e.target.value);
                  setLoginErr('');
                }}
                placeholder="Enter your full name"
                className={field}
              />
            </div>

            <div>
              <label htmlFor="login-phone" className="block text-xs font-semibold text-[#0F4229] mb-1">
                10-Digit Mobile / WhatsApp Number *
              </label>
              <input
                id="login-phone"
                type="tel"
                inputMode="numeric"
                value={loginPhone}
                onChange={(e) => {
                  setLoginPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                  setLoginErr('');
                }}
                placeholder="e.g. 9954277057"
                className={`${field} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#0F4229] mb-1">
                Email Address (optional)
              </label>
              <input
                id="login-email"
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="you@example.com"
                className={field}
              />
            </div>

            {loginErr && (
              <p role="alert" className="text-xs text-[#B91C1C] font-medium">
                {loginErr}
              </p>
            )}

            <button
              type="submit"
              className="w-full bg-[#348E38] hover:bg-[#2A742E] text-white font-semibold py-3 rounded-[8px] text-sm transition-colors"
            >
              Sign In &amp; Continue to Checkout
            </button>
          </form>

          <div className="pt-2 border-t border-[#E4E8E5] flex items-center justify-between text-xs">
            <Link to="/cart" className="font-semibold text-[#525368] hover:text-[#0F4229]">
              ← Back to Cart
            </Link>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="font-semibold text-[#348E38] hover:underline"
            >
              Open Account Modal
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pickup = delivery === 'Nursery Pickup (Kawaimari)';
  const fee = deliveryFeeFor(delivery, cartTotal);
  const total = cartTotal + fee;
  const pickDelivery = (d: DeliveryType) => {
    setDelivery(d);
    setActiveOrderId(null);
  };

  const buildFullAddress = () => pickup || cartHasOnlyServices
    ? `Store Pickup / Visit: ${SHOP.address}`
    : 'Awaiting delivery address from Razorpay Magic Checkout';

  const handleRazorpayCheckout = async () => {
    if (isProcessingPayment || cart.length === 0) return;
    setFormError('');
    setPaymentErrorBanner(null);
    setIsProcessingPayment(true);
    setPaymentStageText('Preparing your order...');

    const orderLines = cart.map(({ product, quantity }) => ({ productId: product.id, quantity }));

    try {
      const idToken = firebaseUser ? await firebaseUser.getIdToken() : undefined;
      const serverOrder = await createServerRazorpayOrder({
        orderId: activeOrderId || undefined,
        lines: orderLines,
        deliveryType: cartHasOnlyServices ? 'Nursery Pickup (Kawaimari)' : delivery,
        customerName: customerUser?.name?.trim() || '',
        customerPhone: customerUser?.phone?.trim() || '',
        notes,
        idToken,
      });

      if (serverOrder.alreadyPaid && serverOrder.savedOrder) {
        upsertServerOrder(serverOrder.savedOrder);
        clearCart();
        setIsProcessingPayment(false);
        setPaymentStageText('');
        navigate(`/order/${serverOrder.orderId}?placed=1`);
        return;
      }
      if (!serverOrder.ok || !serverOrder.orderId || !serverOrder.razorpayOrderId || !serverOrder.keyId || !serverOrder.amount) {
        throw new Error(serverOrder.error || 'We could not prepare secure checkout. Please try again.');
      }

      const currentOrderId = serverOrder.orderId;
      setActiveOrderId(currentOrderId);
      setPaymentStageText('Opening Secure Checkout...');

      const launchResult = await launchRazorpayMagicCheckout({
        keyId: serverOrder.keyId,
        razorpayOrderId: serverOrder.razorpayOrderId,
        amountInPaise: serverOrder.amount,
        currency: serverOrder.currency || 'INR',
        nurseryOrderId: currentOrderId,
        customerName: customerUser?.name?.trim() || '',
        customerPhone: customerUser?.phone?.trim() || '',
        customerEmail: customerUser?.email || firebaseUser?.email || undefined,
        idToken,
        description: `Green Heaven Nursery order · ${cart.length} item(s)`,
        onVerifiedSuccess: async (verified) => {
          if (!verified.savedOrder) {
            setIsProcessingPayment(false);
            setPaymentStageText('');
            setPaymentErrorBanner('Payment was verified, but the saved order details could not be loaded. Please contact the nursery before retrying.');
            return;
          }
          upsertServerOrder(verified.savedOrder);
          clearCart();
          setIsProcessingPayment(false);
          setPaymentStageText('');
          pushToast({ message: `Payment confirmed! Order ${currentOrderId} is saved.` });
          navigate(`/order/${currentOrderId}?placed=1`);
        },
        onVerificationFailed: async (errorMsg) => {
          setIsProcessingPayment(false);
          setPaymentStageText('');
          setPaymentErrorBanner(`We could not verify the payment yet: ${errorMsg}. Please contact the nursery with order ${currentOrderId} before trying again.`);
        },
        onPaymentFailed: async (errorMsg) => {
          setIsProcessingPayment(false);
          setPaymentStageText('');
          setPaymentErrorBanner(`Payment was not completed: ${errorMsg}. You can try placing the order again.`);
        },
        onDismissed: () => {
          setIsProcessingPayment(false);
          setPaymentStageText('');
          setPaymentErrorBanner(`Checkout was closed before payment was completed for order ${currentOrderId}.`);
        },
      });

      if (!launchResult.launched) throw new Error(launchResult.error || 'Could not open secure checkout.');
    } catch (err) {
      console.error('[Checkout] Secure checkout setup failed:', err);
      setPaymentErrorBanner(
        err instanceof Error
          ? err.name === 'AbortError'
            ? 'Checkout preparation timed out. Please try again.'
            : err.message
          : 'We could not start checkout. Please try again.'
      );
    } finally {
      // The modal owns payment interaction after open(); never leave the page CTA spinning.
      setIsProcessingPayment(false);
      setPaymentStageText('');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6F0]"><div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-9 pb-32 lg:pb-10 grid lg:grid-cols-3 gap-5 sm:gap-7 items-start">
      <div className="lg:col-span-2 space-y-4 sm:space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-xl sm:text-2xl font-bold text-[#181C18]">Secure Nursery Checkout</h1>
          <Link to="/cart" className="text-xs font-semibold text-[#1B4332] hover:underline">
            ← Edit Cart
          </Link>
        </div>

        {formError && (
          <div
            role="alert"
            className="p-3.5 rounded-[8px] bg-[#FEE2E2] border border-[#B91C1C]/30 text-[#B91C1C] text-sm flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {paymentErrorBanner && (
          <div
            role="alert"
            className="p-4 rounded-[12px] bg-[#FEF3C7] border border-[#B45309]/40 text-[#92400E] text-xs sm:text-sm space-y-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold text-[#78350F]">Payment Not Completed</div>
                <p>{paymentErrorBanner}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pl-7">
              <button
                type="button"
                onClick={() => void handleRazorpayCheckout()}
                disabled={isProcessingPayment}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#1B4332] hover:bg-[#133124] text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Razorpay Payment</span>
              </button>
              {activeOrderId && (
                <Link
                  to={`/order/${activeOrderId}`}
                  className="text-xs font-semibold text-[#1B4332] underline"
                >
                  View Order #{activeOrderId}
                </Link>
              )}
            </div>
          </div>
        )}

        <Section n={1} title="Delivery Method">
          <div className="space-y-2.5">
            {!cartHasOnlyServices && <>
              <Radio name="delivery_method" checked={delivery === 'Local Delivery (Nagaon)'} onChange={() => pickDelivery('Local Delivery (Nagaon)')} title="Nagaon Local Nursery Delivery" sub="For eligible Nagaon addresses; enter your PIN inside Razorpay checkout." right={cartTotal >= FREE_DELIVERY_ABOVE ? 'FREE' : inr(LOCAL_DELIVERY_FEE)} />
              <Radio name="delivery_method" checked={delivery === 'Express Courier (Assam)'} onChange={() => pickDelivery('Express Courier (Assam)')} title="Assam & All-India Prepaid Courier" sub="Enter your full delivery address and PIN directly inside Razorpay Magic Checkout." right={inr(COURIER_FEE)} />
            </>}
            <Radio name="delivery_method" checked={pickup || cartHasOnlyServices} onChange={() => pickDelivery('Nursery Pickup (Kawaimari)')} title={cartHasOnlyServices ? 'On-Site Garden Consultation' : 'Direct Nursery Pickup (Kawaimari, Haibargaon)'} sub={SHOP.address} right="FREE" />
          </div>
        </Section>
        <Section n={2} title="Customer Details & Delivery Address">
          <div className="rounded-xl border border-[#DCE8DD] bg-[#F5F8F3] p-4 text-sm text-[#244B32]">Enter your name, mobile number and complete delivery address directly in Razorpay Magic Checkout. Verified details will be saved to your order after payment confirmation.</div>
          <div><label htmlFor="notes" className="block text-xs font-semibold text-[#181C18] mb-1">Special Packing / Sapling Instructions (optional)</label><input id="notes" type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional order instructions" className={field} /></div>
        </Section>

        <div className="flex items-center gap-2 rounded-xl border border-[#DCE8DD] bg-[#F5F8F3] px-4 py-3 text-xs text-[#244B32]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>100% Secure Checkout · UPI, Cards &amp; Netbanking</span>
        </div>
      </div>

      {/* Right Column: Order Summary */}
      <aside className="space-y-4 lg:sticky lg:top-24">
        <div className="bg-white rounded-2xl border border-[#E5EAE2] p-4 sm:p-6 space-y-4 shadow-[0_10px_32px_rgba(27,57,38,0.07)]">
          <h2 className="font-sans text-sm font-bold text-[#181C18] pb-2 border-b border-[#E4E8E5]">
            Order Summary ({cart.reduce((s, c) => s + c.quantity, 0)} {cart.reduce((s, c) => s + c.quantity, 0) === 1 ? 'item' : 'items'})
          </h2>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {cart.map(({ product: p, quantity }) => (
              <div key={p.id} className="flex gap-3 text-sm items-center">
                <PlantImage
                  plant={p}
                  compact
                  hoverZoom={false}
                  enableAdminSwap={false}
                  wrapperClassName="relative w-11 h-11 rounded-[6px] overflow-hidden border border-[#E4E8E5] shrink-0"
                  className="w-full h-full object-cover"
                />
                <span className="flex-1 text-xs font-medium text-[#181C18] line-clamp-2">
                  {p.name} × {quantity}
                </span>
                <span className="font-semibold text-xs text-[#181C18] tabular-nums shrink-0">
                  {inr(p.price * quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#E4E8E5] pt-3 text-sm space-y-1.5 tabular-nums">
            <div className="flex justify-between text-xs text-[#525B54]">
              <span>Subtotal</span>
              <span>{inr(cartTotal)}</span>
            </div>
            <div className="flex justify-between text-xs text-[#525B54]">
              <span>Shipping ({delivery.split(' ')[0]})</span>
              <span>{fee === 0 ? 'FREE' : inr(fee)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#181C18] pt-2 border-t border-[#E4E8E5]">
              <span>Total</span>
              <span>{inr(total)}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleRazorpayCheckout()}
          disabled={isProcessingPayment}
          className="hidden lg:flex w-full bg-[#214F36] hover:bg-[#173D2B] active:bg-[#102D1F] disabled:opacity-60 text-white font-semibold py-4 px-5 rounded-full text-sm transition-all hover:-translate-y-0.5 shadow-[0_10px_24px_rgba(33,79,54,0.18)] items-center justify-center gap-2 tabular-nums"
        >
          {isProcessingPayment ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{paymentStageText || 'Opening Secure Checkout...'}</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" />
              <span>Place Order • {inr(total)}</span>
            </>
          )}
        </button>

        <p className="text-xs text-[#525B54] text-center leading-relaxed">
          Need checkout assistance? Call or WhatsApp Green Heaven Nursery at{' '}
          <strong className="text-[#181C18] tabular-nums">
            {STORE_CONFIG.merchantPhoneFormatted}
          </strong>
          .
        </p>
      </aside>

      {/* Mobile Sticky Bottom Place Order Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xl border-t border-[#E5EAE2] px-4 pt-2.5 pb-2 shadow-[0_-8px_30px_rgba(27,57,38,0.09)] flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <div className="shrink-0">
            <div className="text-[11px] text-[#525B54] font-medium">Order Total</div>
            <div className="text-lg font-bold text-[#181C18] tabular-nums">{inr(total)}</div>
          </div>
          <button
            type="button"
            onClick={() => void handleRazorpayCheckout()}
            disabled={isProcessingPayment}
            className="flex-1 max-w-[250px] bg-[#214F36] active:bg-[#102D1F] disabled:opacity-60 text-white font-semibold py-3 px-4 rounded-full text-sm shadow-md flex items-center justify-center gap-2 tabular-nums"
          >
            {isProcessingPayment ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span className="truncate">Opening Secure Checkout...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Place Order • {inr(total)}</span>
              </>
            )}
          </button>
        </div>
        <div className="text-[10px] text-[#657267] text-center flex items-center justify-center gap-1.5">
          <Lock className="w-3 h-3" /><Smartphone className="w-3 h-3" /><CreditCard className="w-3 h-3" /><Landmark className="w-3 h-3" />
          <span>100% Secure Checkout · UPI, Cards &amp; Netbanking</span>
        </div>
      </div>
    </div></div>
  );
};
