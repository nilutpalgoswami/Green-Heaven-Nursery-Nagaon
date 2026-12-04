import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Info,
  QrCode,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  STORE_CONFIG,
  UPI_VPA,
  buildVerifiedUpiUri,
} from '../../config/storeConfig';
import { inr } from '../../lib/format';

interface UpiPaymentPanelProps {
  total: number;
  utr: string;
  onUtrChange: (val: string) => void;
  orderId?: string;
}

export const UpiPaymentPanel: React.FC<UpiPaymentPanelProps> = ({
  total,
  utr,
  onUtrChange,
  orderId,
}) => {
  const [qrMode, setQrMode] = useState<'official' | 'dynamic'>('official');
  const [copiedField, setCopiedField] = useState<'upi' | 'phone' | 'amount' | null>(null);
  const [appLaunchHint, setAppLaunchHint] = useState<string>('');

  // Exact verified merchant URI with pre-filled amount
  const dynamicQrUpiUri = buildVerifiedUpiUri(total, true);

  const copyText = (text: string, type: 'upi' | 'phone' | 'amount') => {
    navigator.clipboard?.writeText(text);
    setCopiedField(type);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleDirectUpiClick = () => {
    navigator.clipboard?.writeText(String(total));
    setAppLaunchHint(
      `Opening UPI App for ${STORE_CONFIG.brandName} (${UPI_VPA}) with pre-filled amount ${inr(total)}.`
    );
  };

  return (
    <div className="rounded-[12px] border border-[#E4E8E5] bg-[#FAF9F6] p-4 sm:p-5 space-y-4">
      {/* Header & QR Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E8E5]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1B4332]">
          <QrCode className="w-4 h-4 shrink-0" />
          <span>Verified Google Pay Business Merchant QR</span>
        </div>
        <div className="inline-flex rounded-[8px] bg-[#E8F1EC] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setQrMode('official')}
            className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors ${
              qrMode === 'official'
                ? 'bg-white text-[#181C18] shadow-xs'
                : 'text-[#525B54] hover:text-[#181C18]'
            }`}
          >
            Official GPay QR
          </button>
          <button
            type="button"
            onClick={() => setQrMode('dynamic')}
            className={`px-2.5 py-1 rounded-[6px] font-semibold transition-colors tabular-nums ${
              qrMode === 'dynamic'
                ? 'bg-white text-[#181C18] shadow-xs'
                : 'text-[#525B54] hover:text-[#181C18]'
            }`}
          >
            Amount QR ({inr(total)})
          </button>
        </div>
      </div>

      {/* Why Mobile Redirect Fails & 100% Error-Free Mobile Guide */}
      <div className="p-3.5 rounded-[10px] bg-[#E8F1EC]/80 border border-[#1B4332]/20 text-xs text-[#181C18] space-y-1.5">
        <div className="font-bold text-[#1B4332] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>100% Error-Free Mobile Payment Guide (Recommended)</span>
        </div>
        <p className="text-[#525B54] leading-relaxed">
          Due to NPCI bank security rules, direct browser redirect links can sometimes show a limit or security error in Google Pay / PhonePe. For <strong>zero error on mobile</strong>:
        </p>
        <ol className="list-decimal list-inside space-y-1 text-[#181C18] font-medium pt-0.5">
          <li>
            Tap <strong>&ldquo;Download Official QR&rdquo;</strong> below (or take a screenshot).
          </li>
          <li>
            Open <strong>Google Pay, PhonePe, or Paytm</strong> → Tap <strong>Scan any QR</strong> → Tap <strong>Upload from Gallery</strong>.
          </li>
          <li>
            Select the QR image, enter <strong className="tabular-nums text-[#1B4332]">{inr(total)}</strong>, and pay securely to <strong>{STORE_CONFIG.merchantPayeeName}</strong>.
          </li>
        </ol>
      </div>

      {/* Main Content: QR Image + Copy & App Launch Controls */}
      <div className="flex flex-col md:flex-row gap-5 items-center md:items-start">
        {/* Left: QR Card + Download Button */}
        <div className="w-full sm:w-auto bg-white p-3.5 rounded-[12px] border border-[#E4E8E5] shrink-0 flex flex-col items-center">
          {qrMode === 'official' ? (
            <img
              src={STORE_CONFIG.staticQrPath}
              alt={`Google Pay Business QR for ${STORE_CONFIG.brandName} (${UPI_VPA})`}
              className="w-56 sm:w-60 h-auto rounded-[8px] object-contain"
            />
          ) : (
            <div className="p-3 flex flex-col items-center">
              <QRCodeSVG value={dynamicQrUpiUri} size={200} level="M" />
              <div className="text-xs text-center text-[#181C18] mt-2.5 font-bold tabular-nums">
                Scan to Pay {inr(total)}
              </div>
              <div className="text-[11px] text-center text-[#525B54]">
                {STORE_CONFIG.merchantPayeeName}
              </div>
            </div>
          )}

          <div className="w-full mt-3 pt-2.5 border-t border-[#E4E8E5] flex flex-col gap-2">
            <a
              href={STORE_CONFIG.staticQrPath}
              download="Green-Heaven-Nursery-GPay-QR.png"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-[8px] bg-[#1B4332] text-white font-semibold text-xs hover:bg-[#133124] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>1. Download Official QR Image</span>
            </a>
          </div>
        </div>

        {/* Right: Verified Merchant Info + Copy Buttons + Direct App Launch */}
        <div className="flex-1 space-y-3.5 text-sm w-full">
          {/* Verified Merchant Identity */}
          <div className="p-3.5 rounded-[10px] bg-white border border-[#E4E8E5] space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] uppercase tracking-wider font-semibold text-[#1E7E4E]">
                  Verified Google Pay Business Account
                </div>
                <div className="font-bold text-base text-[#181C18] mt-0.5">
                  {STORE_CONFIG.brandName}
                </div>
                <div className="text-xs text-[#525B54]">
                  Banking Name: <strong className="text-[#181C18]">{STORE_CONFIG.merchantPayeeName}</strong>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[11px] text-[#525B54]">Payable Amount</div>
                <div className="font-bold text-lg text-[#1B4332] tabular-nums">{inr(total)}</div>
              </div>
            </div>

            {/* Copy UPI ID Row */}
            <div className="pt-2 border-t border-[#E4E8E5] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] text-[#525B54] block">Verified Merchant UPI ID:</span>
                <code className="font-mono font-bold text-xs sm:text-sm text-[#1B4332] break-all">
                  {UPI_VPA}
                </code>
              </div>
              <button
                type="button"
                onClick={() => copyText(UPI_VPA, 'upi')}
                className="px-3 py-2 rounded-[8px] bg-[#F2F5F3] hover:bg-[#E8F1EC] text-xs font-semibold text-[#181C18] inline-flex items-center gap-1.5 shrink-0 border border-[#E4E8E5]"
              >
                {copiedField === 'upi' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1E7E4E]" />
                    <span className="text-[#1E7E4E]">Copied ID</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy UPI ID</span>
                  </>
                )}
              </button>
            </div>

            {/* Copy GPay Number & Exact Amount Row */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => copyText(STORE_CONFIG.merchantPhone, 'phone')}
                className="px-2.5 py-2 rounded-[8px] bg-[#FAF9F6] hover:bg-[#E8F1EC] border border-[#E4E8E5] text-xs font-semibold text-[#181C18] flex items-center justify-center gap-1.5 tabular-nums"
              >
                {copiedField === 'phone' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1E7E4E]" />
                    <span className="text-[#1E7E4E]">Copied Number</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#525B54]" />
                    <span>GPay No: {STORE_CONFIG.merchantPhone}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => copyText(String(total), 'amount')}
                className="px-2.5 py-2 rounded-[8px] bg-[#FAF9F6] hover:bg-[#E8F1EC] border border-[#E4E8E5] text-xs font-semibold text-[#181C18] flex items-center justify-center gap-1.5 tabular-nums"
              >
                {copiedField === 'amount' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1E7E4E]" />
                    <span className="text-[#1E7E4E]">Copied {inr(total)}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#525B54]" />
                    <span>Copy Amount ({inr(total)})</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Direct UPI App Launch Section */}
          <div className="p-3.5 rounded-[10px] bg-white border border-[#E4E8E5] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0F4229] flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-[#348E38]" />
                <span>Direct Mobile UPI App Payment</span>
              </span>
              <span className="text-[11px] font-medium text-[#525368]">MCC {STORE_CONFIG.merchantCategoryCode}</span>
            </div>

            <a
              href={dynamicQrUpiUri}
              target="_top"
              rel="noopener noreferrer"
              onClick={handleDirectUpiClick}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#348E38] text-white font-semibold text-xs px-4 py-3 rounded-[8px] hover:bg-[#2A742E] transition-colors"
            >
              <Smartphone className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">Open Any UPI App ({inr(total)})</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>

            {appLaunchHint && (
              <div className="p-2.5 rounded-[8px] bg-[#E8F5E9] text-[#0F4229] text-xs flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#348E38]" />
                <span>{appLaunchHint}</span>
              </div>
            )}
          </div>

          {/* 12-Digit UTR Input */}
          <div>
            <label htmlFor={orderId ? `utr-${orderId}` : 'utr'} className="block text-xs font-semibold text-[#181C18] mb-1">
              12-Digit UPI Reference / UTR Number (optional, speeds up verification)
            </label>
            <input
              id={orderId ? `utr-${orderId}` : 'utr'}
              value={utr}
              onChange={(e) => onUtrChange(e.target.value.replace(/\D/g, '').slice(0, 12))}
              inputMode="numeric"
              placeholder="Enter 12-digit UTR after paying (or send screenshot on WhatsApp)"
              className="w-full border border-[#E4E8E5] rounded-[8px] px-3 py-2.5 text-base sm:text-sm bg-white text-[#181C18] focus:border-[#1B4332] focus:outline-none tabular-nums"
            />
            <p className="text-[11px] text-[#525B54] mt-1">
              You can also place your order now and share your payment screenshot on WhatsApp ({STORE_CONFIG.merchantPhoneFormatted}).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
