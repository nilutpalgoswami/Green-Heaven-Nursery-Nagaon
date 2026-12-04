import React, { useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Check,
  ShieldCheck,
} from 'lucide-react';
import { deliveryFeeFor, useNursery } from '../context/NurseryContext';
import { Link, navigate } from '../lib/router';
import { DeliveryType, PaymentMethod } from '../types/nursery';
import { checkPincode, inr, isValidPhone, isValidPincode } from '../lib/format';
import {
  COURIER_FEE,
  FREE_DELIVERY_ABOVE,
  LOCAL_DELIVERY_FEE,
  SHOP,
  STORE_CONFIG,
  UPI_VPA,
} from '../config/storeConfig';
import { PriceBox } from './CartPage';
import { BotanicalImage } from '../components/shop/Bits';
import { UpiPaymentPanel } from '../components/shop/UpiPaymentPanel';

const field =
  'w-full border border-[#E4E8E5] rounded-[8px] px-3 py-2.5 text-base sm:text-sm bg-white text-[#181C18] focus:border-[#1B4332] focus:outline-none';

const Err: React.FC<{ msg?: string }> = ({ msg }) =>
  msg ? (
    <p role="alert" className="text-xs text-[#B91C1C] mt-1 flex items-center gap-1">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{msg}</span>
    </p>
  ) : null;

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    cartTotal,
    cartHasOnlyServices,
    placeOrder,
    pushToast,
    customerUser,
    customerLogin,
    setAuthModalOpen,
  } = useNursery();

  const [name, setName] = useState(customerUser?.name ?? '');
  const [phone, setPhone] = useState(customerUser?.phone ?? '');
  const [pin, setPin] = useState(customerUser?.defaultPincode ?? '');
  const [addr, setAddr] = useState(customerUser?.defaultAddress ?? '');
  const [landmark, setLandmark] = useState('');
  const [notes, setNotes] = useState('');
  const [delivery, setDelivery] = useState<DeliveryType>('Local Delivery (Nagaon)');
  const [pay, setPay] = useState<PaymentMethod>('UPI');
  const [utr, setUtr] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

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
        email: loginEmail.trim() || undefined,
      });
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

  const codAllowed = delivery !== 'Express Courier (Assam)' && !cartHasOnlyServices;

  const pickDelivery = (d: DeliveryType) => {
    setDelivery(d);
    if (d === 'Express Courier (Assam)' && pay === 'Cash on Delivery') {
      setPay('UPI');
    }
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
      if (addr.trim().length < 6) e.addr = 'Enter your complete delivery address (house, street, area)';
    }
    if (pay === 'Cash on Delivery' && !codAllowed) {
      e.pay = 'Cash on Delivery is only available for Nagaon local delivery or nursery pickup';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    setFormError('');
    if (!validate()) {
      setFormError('Please review the highlighted fields before placing your order.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const full =
      pickup || cartHasOnlyServices
        ? `Store Pickup / Visit: ${SHOP.address}`
        : [
            addr.trim(),
            landmark.trim() && `Landmark: ${landmark.trim()}`,
            `PIN ${pin}`,
          ]
            .filter(Boolean)
            .join(', ');

    const res = placeOrder({
      customerName: name,
      customerPhone: phone,
      customerAddress: full,
      pincode: pickup ? undefined : pin,
      lines: cart.map((c) => ({ productId: c.product.id, quantity: c.quantity })),
      deliveryType: delivery,
      paymentMethod: pay,
      upiRefNumber: pay === 'UPI' ? utr : undefined,
      notes,
    });

    if (!res.ok) {
      setFormError(res.error);
      pushToast({ message: res.error });
      return;
    }
    navigate(`/order/${res.order.id}?placed=1`);
  };

  const Section: React.FC<{ n: number; title: string; children: React.ReactNode }> = ({
    n,
    title,
    children,
  }) => (
    <section className="bg-white rounded-[12px] border border-[#E4E8E5] overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 bg-[#F2F5F3] border-b border-[#E4E8E5] flex items-center gap-3">
        <span className="w-6 h-6 rounded-full bg-[#1B4332] text-white text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
          {n}
        </span>
        <h2 className="font-sans font-bold text-sm sm:text-base text-[#181C18]">{title}</h2>
      </div>
      <div className="p-4 sm:p-5 space-y-4">{children}</div>
    </section>
  );

  const Radio: React.FC<{
    checked: boolean;
    onChange: () => void;
    title: string;
    sub: string;
    right: string;
    disabled?: boolean;
  }> = ({ checked, onChange, title, sub, right, disabled }) => (
    <label
      className={`flex items-start sm:items-center gap-3 p-3.5 rounded-[8px] border transition-colors ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${
        checked
          ? 'border-[#1B4332] bg-[#E8F1EC]/60'
          : 'border-[#E4E8E5] bg-white hover:bg-[#FAF9F6]'
      }`}
    >
      <input
        type="radio"
        name={title.slice(0, 8)}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="accent-[#1B4332] mt-1 sm:mt-0 shrink-0"
      />
      <span className="flex-1 min-w-0">
        <span className="block font-semibold text-sm text-[#181C18] leading-snug">{title}</span>
        <span className="block text-xs text-[#525B54] mt-0.5">{sub}</span>
      </span>
      {right && <span className="font-bold text-sm text-[#181C18] tabular-nums shrink-0">{right}</span>}
    </label>
  );

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-28 lg:pb-8 grid lg:grid-cols-3 gap-5 sm:gap-6 items-start">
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
                  checked={delivery === 'Local Delivery (Nagaon)'}
                  onChange={() => pickDelivery('Local Delivery (Nagaon)')}
                  title="Nagaon Local Nursery Delivery (PIN 7820xx)"
                  sub="Direct doorstep delivery in Nagaon · 1–2 days"
                  right={cartTotal >= FREE_DELIVERY_ABOVE ? 'FREE' : inr(LOCAL_DELIVERY_FEE)}
                />
                <Radio
                  checked={delivery === 'Express Courier (Assam)'}
                  onChange={() => pickDelivery('Express Courier (Assam)')}
                  title="Assam & All-India Live-Plant Safe Courier"
                  sub="Breathable packaging across Assam & All India · 3–7 days"
                  right={inr(COURIER_FEE)}
                />
              </>
            )}
            <Radio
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
                  value={pin}
                  onChange={(e) => {
                    const nextPin = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setPin(nextPin);
                    if (nextPin.length === 6 && !nextPin.startsWith('7820') && delivery === 'Local Delivery (Nagaon)') {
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
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Gift note or preferred delivery time window"
              className={field}
            />
          </div>
        </Section>

        {/* Step 3: Payment */}
        <Section n={3} title="Payment Method (Verified Merchant UPI)">
          <div className="space-y-2.5">
            <Radio
              checked={pay === 'UPI'}
              onChange={() => setPay('UPI')}
              title={`Instant UPI Online Payment (${UPI_VPA})`}
              sub={`Verified Merchant: ${STORE_CONFIG.merchantPayeeName} · ${STORE_CONFIG.supportedUpiApps.join(', ')}`}
              right={inr(total)}
            />
            <Radio
              checked={pay === 'Cash on Delivery'}
              onChange={() => setPay('Cash on Delivery')}
              title="Pay on Delivery / Pickup (COD)"
              sub={
                codAllowed
                  ? 'Pay in cash or UPI scan when receiving your plants in Nagaon'
                  : 'Not available for courier dispatches outside Nagaon'
              }
              right={codAllowed ? inr(total) : ''}
              disabled={!codAllowed}
            />
          </div>
          <Err msg={errors.pay} />

          {pay === 'UPI' && (
            <UpiPaymentPanel total={total} utr={utr} onUtrChange={setUtr} />
          )}

          {pay === 'Cash on Delivery' && (
            <p className="text-sm text-[#525B54] flex items-center gap-2 tabular-nums">
              <Banknote className="w-4 h-4 text-[#1B4332] shrink-0" />
              <span>Please keep {inr(total)} ready at the time of delivery or pickup.</span>
            </p>
          )}
        </Section>
      </div>

      {/* Right Column: Order Summary */}
      <aside className="space-y-4 lg:sticky lg:top-24">
        <div className="bg-white rounded-[12px] border border-[#E4E8E5] p-4 sm:p-5 space-y-3">
          <h2 className="font-sans text-sm font-bold text-[#181C18] pb-2 border-b border-[#E4E8E5]">
            Order Summary ({cart.reduce((s, c) => s + c.quantity, 0)} items)
          </h2>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {cart.map(({ product: p, quantity }) => (
              <div key={p.id} className="flex gap-3 text-sm items-center">
                <BotanicalImage
                  src={p.image}
                  alt={p.name}
                  className="w-11 h-11 rounded-[6px] object-cover border border-[#E4E8E5] shrink-0"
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
              <span>Total Payable</span>
              <span>{inr(total)}</span>
            </div>
          </div>
        </div>

        <PriceBox />

        <button
          type="button"
          onClick={submit}
          className="hidden lg:flex w-full bg-[#1B4332] hover:bg-[#133124] active:bg-[#0E241A] text-white font-semibold py-3.5 px-5 rounded-[8px] text-sm transition-colors items-center justify-center gap-2 tabular-nums"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>
            {pay === 'UPI'
              ? `Place Order · ${inr(total)}`
              : `Confirm Order (COD) · ${inr(total)}`}
          </span>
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
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E4E8E5] px-4 py-3 shadow-lg flex items-center justify-between gap-3">
        <div>
          <div className="text-[11px] text-[#525B54] font-medium">Total Payable ({pay})</div>
          <div className="text-lg font-bold text-[#181C18] tabular-nums">{inr(total)}</div>
        </div>
        <button
          type="button"
          onClick={submit}
          className="flex-1 max-w-[240px] bg-[#1B4332] active:bg-[#0E241A] text-white font-semibold py-3 px-5 rounded-[8px] text-sm flex items-center justify-center gap-2 tabular-nums"
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Place Order</span>
        </button>
      </div>
    </div>
  );
};

