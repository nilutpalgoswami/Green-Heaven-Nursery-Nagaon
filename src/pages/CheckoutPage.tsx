import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CreditCard,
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
import { PriceBox } from './CartPage';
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
    placeOrder,
    updateOrderPayment,
    pushToast,
    customerUser,
    customerLogin,
    customerGoogleSignIn,
    firebaseUser,
    setAuthModalOpen,
  } = useNursery();

  const [name, setName] = useState(customerUser?.name ?? '');
  const [phone, setPhone] = useState(customerUser?.phone ?? '');
  const [pin, setPin] = useState(customerUser?.defaultPincode ?? '');
  const [addr, setAddr] = useState(customerUser?.defaultAddress ?? '');
  const [landmark, setLandmark] = useState('');
  const [notes, setNotes] = useState('');
  const [delivery, setDelivery] = useState<DeliveryType>('Local Delivery (Nagaon)');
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

  React.useEffect(() => {
    if (customerUser) {
      setName((prev) => prev || customerUser.name);
      setPhone((prev) => prev || customerUser.phone);
      setPin((prev) => prev || (customerUser.defaultPincode ?? ''));
      setAddr((prev) => prev || (customerUser.defaultAddress ?? ''));
    }
  }, [customerUser]);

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
  const svc = pin.length === 6 ? checkPincode(pin) : null;

  const pickDelivery = (d: DeliveryType) => {
    setDelivery(d);
    setActiveOrderId(null);
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = 'Enter your full name';
    if (!isValidPhone(phone)) e.phone = 'Enter a valid 10-digit Indian mobile number';
    if (!pickup && !cartHasOnlyServices) {
      if (!isValidPincode(pin)) {
        e.pin = 'Enter a valid 6-digit Indian PIN code';
      } else if (
        delivery === 'Local Delivery (Nagaon)' &&
        !pin.startsWith('7820')
      ) {
        e.pin =
          'Nagaon Local Delivery is for Nagaon PIN codes (7820xx). Select All-India / Assam Courier for your PIN.';
      }
      if (addr.trim().length < 6)
        e.addr = 'Enter your complete delivery address (house, street, area)';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildFullAddress = () =>
    pickup || cartHasOnlyServices
      ? `Store Pickup / Visit: ${SHOP.address}`
      : [
          addr.trim(),
          landmark.trim() && `Landmark: ${landmark.trim()}`,
          `PIN ${pin}`,
        ]
          .filter(Boolean)
          .join(', ');

  const handleRazorpayCheckout = async () => {
    if (isProcessingPayment) return;
    setFormError('');
    setPaymentErrorBanner(null);

    if (!validate()) {
      setFormError('Please review the highlighted fields before proceeding to payment.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const orderLines = cart.map((c) => ({ productId: c.product.id, quantity: c.quantity }));
    const fullAddress = buildFullAddress();

    setIsProcessingPayment(true);
    setPaymentStageText('Creating secure order & validating prices on server...');

    try {
    // 1. Create or reuse pending order (prevents duplicate orders on retry)
    let currentOrderId = activeOrderId;
    if (!currentOrderId) {
      const placed = placeOrder({
        customerName: name,
        customerPhone: phone,
        customerAddress: fullAddress,
        pincode: pickup ? undefined : pin,
        lines: orderLines,
        deliveryType: delivery,
        paymentMethod: 'RAZORPAY',
        paymentStatus: 'PENDING',
        notes,
        deferCartClear: true,
      });

      if (!placed.ok) {
        setIsProcessingPayment(false);
        setPaymentStageText('');
        setFormError(placed.error);
        pushToast({ message: placed.error });
        return;
      }
      currentOrderId = placed.order.id;
      setActiveOrderId(currentOrderId);
    }

    // 2. Request Razorpay order from secure backend (server calculates amount from trusted catalog prices)
    const serverOrder = await createServerRazorpayOrder({
      orderId: currentOrderId,
      lines: orderLines,
      deliveryType: delivery,
      customerName: name.trim(),
      customerPhone: phone.trim(),
    });

    if (serverOrder.alreadyPaid) {
      await updateOrderPayment(currentOrderId, {
        paymentMethod: 'RAZORPAY',
        paymentStatus: 'PAID',
        razorpayOrderId: serverOrder.razorpayOrderId,
        razorpayPaymentId: serverOrder.razorpayPaymentId,
        note: 'Payment already verified on server',
        clearCartLines: orderLines,
      });
      setIsProcessingPayment(false);
      setPaymentStageText('');
      navigate(`/order/${currentOrderId}?placed=1`);
      return;
    }

    if (!serverOrder.ok || !serverOrder.razorpayOrderId || !serverOrder.keyId || !serverOrder.amount) {
      setIsProcessingPayment(false);
      setPaymentStageText('');
      const errMsg =
        serverOrder.error ||
        'Unable to initialize Razorpay payment gateway. Please check your connection and try again.';
      setPaymentErrorBanner(errMsg);
      pushToast({ message: errMsg });
      return;
    }

    // Save the Razorpay Order ID on the pending order record in Firestore
    await updateOrderPayment(currentOrderId, {
      paymentMethod: 'RAZORPAY',
      paymentStatus: 'PENDING',
      razorpayOrderId: serverOrder.razorpayOrderId,
      note: `Razorpay order ${serverOrder.razorpayOrderId} created (${inr(
        serverOrder.calculatedTotal ?? total
      )})`,
    });

    setPaymentStageText('Opening Razorpay Magic Checkout...');

    // 3. Open Razorpay Magic Checkout
    const launchResult = await launchRazorpayMagicCheckout({
      keyId: serverOrder.keyId,
      razorpayOrderId: serverOrder.razorpayOrderId,
      amountInPaise: serverOrder.amount,
      currency: serverOrder.currency || 'INR',
      nurseryOrderId: currentOrderId,
      customerName: name.trim(),
      customerPhone: phone.trim(),
      customerEmail: customerUser.email || firebaseUser?.email || undefined,
      description: `Order ${currentOrderId} · ${cart.length} item(s)`,
      onVerifiedSuccess: async (verified) => {
        setPaymentStageText('Payment signature verified! Finalizing order...');
        await updateOrderPayment(currentOrderId!, {
          paymentMethod: 'RAZORPAY',
          paymentStatus: 'PAID',
          razorpayOrderId: verified.razorpayOrderId || serverOrder.razorpayOrderId,
          razorpayPaymentId: verified.razorpayPaymentId,
          razorpaySignature: verified.razorpaySignature,
          note: `Razorpay payment verified (${verified.razorpayPaymentId})`,
          clearCartLines: orderLines,
        });
        setIsProcessingPayment(false);
        setPaymentStageText('');
        pushToast({ message: `Payment verified! Order ${currentOrderId} confirmed.` });
        navigate(`/order/${currentOrderId}?placed=1`);
      },
      onVerificationFailed: async (errorMsg, paymentId) => {
        await updateOrderPayment(currentOrderId!, {
          paymentMethod: 'RAZORPAY',
          paymentStatus: 'FAILED',
          razorpayOrderId: serverOrder.razorpayOrderId,
          razorpayPaymentId: paymentId,
          note: `Signature verification failed: ${errorMsg}`,
        });
        setIsProcessingPayment(false);
        setPaymentStageText('');
        setPaymentErrorBanner(
          `Payment verification failed: ${errorMsg}. Your order ${currentOrderId} is saved as FAILED/PENDING. You can retry safely below.`
        );
      },
      onPaymentFailed: async (errorMsg, paymentId) => {
        await updateOrderPayment(currentOrderId!, {
          paymentMethod: 'RAZORPAY',
          paymentStatus: 'FAILED',
          razorpayOrderId: serverOrder.razorpayOrderId,
          razorpayPaymentId: paymentId,
          note: `Payment failed: ${errorMsg}`,
        });
        setIsProcessingPayment(false);
        setPaymentStageText('');
        setPaymentErrorBanner(
          `Payment was not completed (${errorMsg}). You can retry Razorpay checkout below.`
        );
      },
      onDismissed: () => {
        setIsProcessingPayment(false);
        setPaymentStageText('');
        setPaymentErrorBanner(
          `Checkout window was closed before completing payment for order ${currentOrderId}. Click "Retry Razorpay Payment" below whenever you are ready.`
        );
      },
    });

    if (!launchResult.launched) {
      setIsProcessingPayment(false);
      setPaymentStageText('');
      setPaymentErrorBanner(
        launchResult.error || 'Could not launch Razorpay Magic Checkout window.'
      );
    }
    } catch (err) {
      console.error('[Checkout] Payment flow error:', err);
      setIsProcessingPayment(false);
      setPaymentStageText('');
      setPaymentErrorBanner(
        'We could not complete the checkout setup. Your order has not been confirmed as paid. Please check your order status before retrying.'
      );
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

        {/* Step 1: Contact */}
        <Section n={1} title="Customer Contact Details">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-xs font-semibold text-[#181C18] mb-1">
                Full Name *
              </label>
              <input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                placeholder="Enter your full name"
                className={field}
              />
              <Err msg={errors.name} />
            </div>
            <div>
              <label htmlFor="phone" className="block text-xs font-semibold text-[#181C18] mb-1">
                Mobile / WhatsApp Number *
              </label>
              <input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="10-digit mobile number"
                className={`${field} tabular-nums`}
              />
              <Err msg={errors.phone} />
            </div>
          </div>
        </Section>

        {/* Step 2: Delivery */}
        <Section n={2} title="Delivery Method & Shipping Address">
          <div className="space-y-2.5">
            {!cartHasOnlyServices && (
              <>
                <Radio
                  name="delivery_method"
                  checked={delivery === 'Local Delivery (Nagaon)'}
                  onChange={() => pickDelivery('Local Delivery (Nagaon)')}
                  title="Nagaon Local Nursery Delivery (PIN 7820xx)"
                  sub="Direct doorstep delivery in Nagaon · 1–2 days"
                  right={cartTotal >= FREE_DELIVERY_ABOVE ? 'FREE' : inr(LOCAL_DELIVERY_FEE)}
                />
                <Radio
                  name="delivery_method"
                  checked={delivery === 'Express Courier (Assam)'}
                  onChange={() => pickDelivery('Express Courier (Assam)')}
                  title="Assam & All-India Live-Plant Safe Courier"
                  sub="Breathable packaging across Assam & All India · 3–7 days"
                  right={inr(COURIER_FEE)}
                />
              </>
            )}
            <Radio
              name="delivery_method"
              checked={pickup || cartHasOnlyServices}
              onChange={() => pickDelivery('Nursery Pickup (Kawaimari)')}
              title={
                cartHasOnlyServices
                  ? 'On-Site Garden Consultation (We will coordinate by phone)'
                  : 'Direct Nursery Pickup (Kawaimari, Haibargaon)'
              }
              sub={SHOP.address}
              right="FREE"
            />
          </div>

          {!pickup && !cartHasOnlyServices && (
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="pin" className="block text-xs font-semibold text-[#181C18] mb-1">
                  6-Digit PIN Code (All India) *
                </label>
                <input
                  id="pin"
                  type="text"
                  value={pin}
                  onChange={(e) => {
                    const nextPin = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setPin(nextPin);
                    if (
                      nextPin.length === 6 &&
                      !nextPin.startsWith('7820') &&
                      delivery === 'Local Delivery (Nagaon)'
                    ) {
                      pickDelivery('Express Courier (Assam)');
                    }
                  }}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="e.g. 782002"
                  className={`${field} tabular-nums`}
                />
                {svc?.ok && (
                  <p className="text-xs text-[#1E7E4E] mt-1 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {svc.eta} · {svc.label}
                    </span>
                  </p>
                )}
                <Err msg={errors.pin} />
              </div>

              <div>
                <label
                  htmlFor="landmark"
                  className="block text-xs font-semibold text-[#181C18] mb-1"
                >
                  Landmark (optional)
                </label>
                <input
                  id="landmark"
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near school, road, or market"
                  className={field}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="addr" className="block text-xs font-semibold text-[#181C18] mb-1">
                  Full Delivery Address (House No., Street, Area, Town/City) *
                </label>
                <textarea
                  id="addr"
                  rows={2}
                  value={addr}
                  onChange={(e) => setAddr(e.target.value)}
                  autoComplete="street-address"
                  placeholder="House/Flat No., Street, Locality, City, State"
                  className={field}
                />
                <Err msg={errors.addr} />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="notes" className="block text-xs font-semibold text-[#181C18] mb-1">
              Special Packing / Sapling Instructions (optional)
            </label>
            <input
              id="notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Gift note or preferred delivery time window"
              className={field}
            />
          </div>
        </Section>

        {/* Step 3: Payment Method (Razorpay Magic Checkout Only) */}
        <Section n={3} title="Payment Method (Razorpay Secure Checkout)">
          <div className="p-4 rounded-[10px] border border-[#1B4332] bg-[#E8F1EC]/70 flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-sm text-[#0F4229] flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-[#1B4332]" />
                  <span>Razorpay Magic Checkout (Instant Auto-Verification)</span>
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#1B4332] text-white">
                  100% Secure Prepaid
                </span>
              </div>
              <p className="text-xs text-[#525B54] mt-1">
                Pay seamlessly via UPI (Google Pay, PhonePe, Paytm, BHIM), Debit/Credit Cards, or Netbanking with automatic server-side payment verification.
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2.5">
                {['UPI / GPay / PhonePe', 'Debit & Credit Cards', 'Netbanking'].map((badge) => (
                  <span
                    key={badge}
                    className="text-[11px] font-medium px-2.5 py-1 rounded-[6px] bg-white border border-[#E4E8E5] text-[#181C18] flex items-center gap-1"
                  >
                    <Smartphone className="w-3 h-3 text-[#1E7E4E]" />
                    {badge}
                  </span>
                ))}
              </div>
            </div>
            <span className="font-bold text-sm text-[#0F4229] tabular-nums shrink-0">
              {inr(total)}
            </span>
          </div>
        </Section>
      </div>

      {/* Right Column: Order Summary */}
      <aside className="space-y-4 lg:sticky lg:top-24">
        <div className="bg-white rounded-2xl border border-[#E5EAE2] p-4 sm:p-6 space-y-4 shadow-[0_10px_32px_rgba(27,57,38,0.07)]">
          <h2 className="font-sans text-sm font-bold text-[#181C18] pb-2 border-b border-[#E4E8E5]">
            Order Summary ({cart.reduce((s, c) => s + c.quantity, 0)} items)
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
              <span>Total Payable (Razorpay)</span>
              <span>{inr(total)}</span>
            </div>
          </div>
        </div>

        <PriceBox />

        <button
          type="button"
          onClick={() => void handleRazorpayCheckout()}
          disabled={isProcessingPayment}
          className="hidden lg:flex w-full bg-[#214F36] hover:bg-[#173D2B] active:bg-[#102D1F] disabled:opacity-60 text-white font-semibold py-4 px-5 rounded-full text-sm transition-all hover:-translate-y-0.5 shadow-[0_10px_24px_rgba(33,79,54,0.18)] items-center justify-center gap-2 tabular-nums"
        >
          {isProcessingPayment ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{paymentStageText || 'Processing Payment...'}</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" />
              <span>Pay Now with Razorpay · {inr(total)}</span>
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
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xl border-t border-[#E5EAE2] px-4 py-3.5 shadow-[0_-8px_30px_rgba(27,57,38,0.09)] flex items-center justify-between gap-3">
        <div>
          <div className="text-[11px] text-[#525B54] font-medium">Total Payable (Razorpay)</div>
          <div className="text-lg font-bold text-[#181C18] tabular-nums">{inr(total)}</div>
        </div>
        <button
          type="button"
          onClick={() => void handleRazorpayCheckout()}
          disabled={isProcessingPayment}
          className="flex-1 max-w-[250px] bg-[#214F36] active:bg-[#102D1F] disabled:opacity-60 text-white font-semibold py-3.5 px-4 rounded-full text-sm shadow-md flex items-center justify-center gap-2 tabular-nums"
        >
          {isProcessingPayment ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span className="truncate">Verifying...</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Pay with Razorpay</span>
            </>
          )}
        </button>
      </div>
    </div></div>
  );
};
