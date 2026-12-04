export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');

export const discountPct = (price: number, mrp?: number) =>
  mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

export const fmtDate = (iso: string, withTime = false) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  });

export const isValidPhone = (p: string) => /^[6-9]\d{9}$/.test(p.trim());
export const isValidPincode = (p: string) => /^[1-9]\d{5}$/.test(p.trim());

export type Serviceability =
  | { ok: true; kind: 'local' | 'courier'; label: string; eta: string }
  | { ok: false; label: string };

/** Nagaon PINs start 7820xx; rest of Assam starts 78; All-India serviceable via live-plant courier. */
export const checkPincode = (pin: string): Serviceability => {
  const p = pin.trim();
  if (!isValidPincode(p)) return { ok: false, label: 'Enter a valid 6-digit Indian PIN code' };
  if (p.startsWith('7820')) {
    return {
      ok: true,
      kind: 'local',
      label: 'Nagaon local nursery delivery (Free above ₹600)',
      eta: 'Estimated delivery in 1–2 days',
    };
  }
  if (p.startsWith('78')) {
    return {
      ok: true,
      kind: 'courier',
      label: 'Assam regional breathable-pack courier',
      eta: 'Estimated delivery in 2–4 days',
    };
  }
  return {
    ok: true,
    kind: 'courier',
    label: 'All-India live-plant safe courier service',
    eta: 'Estimated delivery in 4–7 days',
  };
};

export const estimateDelivery = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
};
