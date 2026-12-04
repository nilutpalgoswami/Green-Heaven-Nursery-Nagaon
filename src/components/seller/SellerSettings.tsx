import React, { useState } from 'react';
import { useNursery } from '../../context/NurseryContext';
import { STORE_CONFIG, UPI_VPA } from '../../config/storeConfig';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  MapPin,
  Megaphone,
  MessageCircle,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';

export const SellerSettings: React.FC = () => {
  const { resetToDefaults, loadDemoOrders, bannerConfig, updateBannerConfig, pushToast } =
    useNursery();
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const [announcementText, setAnnouncementText] = useState(bannerConfig.announcementText);
  const [promoTitle, setPromoTitle] = useState(bannerConfig.promoTitle);
  const [promoSubtitle, setPromoSubtitle] = useState(bannerConfig.promoSubtitle);
  const [promoCtaLabel, setPromoCtaLabel] = useState(bannerConfig.promoCtaLabel);
  const [promoCtaLink, setPromoCtaLink] = useState(bannerConfig.promoCtaLink);

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(UPI_VPA);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleSaveBanners = (e: React.FormEvent) => {
    e.preventDefault();
    updateBannerConfig({
      announcementText,
      promoTitle,
      promoSubtitle,
      promoCtaLabel,
      promoCtaLink,
    });
    pushToast({ message: 'Storefront announcement & promotional banner updated' });
  };

  const handleConfirmReset = async () => {
    await resetToDefaults();
    setAnnouncementText(STORE_CONFIG.defaultBanners.announcementText);
    setPromoTitle(STORE_CONFIG.defaultBanners.promoTitle);
    setPromoSubtitle(STORE_CONFIG.defaultBanners.promoSubtitle);
    setPromoCtaLabel(STORE_CONFIG.defaultBanners.promoCtaLabel);
    setPromoCtaLink(STORE_CONFIG.defaultBanners.promoCtaLink);
    setConfirmingReset(false);
    setResetSuccess(true);
    setTimeout(() => setResetSuccess(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Cloud Catalogue & Manual UPI Verification Notice */}
      <div className="bg-[#E8F5E9] border border-[#348E38]/30 p-4 rounded-[12px] flex items-start gap-3 text-xs text-[#181C18]">
        <Info className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-[#0F4229]">
            Live Firebase Firestore Cloud Catalogue &amp; Manual UPI Verification
          </div>
          <p className="text-[#525B54] leading-relaxed">
            Product catalogue changes, uploaded plant photos, prices, stock levels, and publish/draft status are stored in the shared{' '}
            <strong>Firebase Firestore Cloud Database</strong> so every customer across every device and browser receives live updates immediately. Customer UPI payments to{' '}
            <strong>{UPI_VPA}</strong> are verified manually in your Google Pay Business app before clicking &ldquo;Accept&rdquo; on pending orders.
          </p>
        </div>
      </div>

      {/* Verified Business & UPI Configuration Card */}
      <div className="bg-white p-6 rounded-[12px] border border-[#E4E8E5] space-y-5 text-xs">
        <div className="border-b border-[#E4E8E5] pb-3">
          <h3 className="font-sans font-bold text-base text-[#181C18]">
            Verified Nursery &amp; UPI Merchant Profile
          </h3>
          <p className="text-xs text-[#525B54] mt-0.5">
            Official business details and static + dynamic QR configuration for{' '}
            {STORE_CONFIG.brandName}.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-4 border-b border-[#E4E8E5]">
          <div className="space-y-3">
            <div>
              <span className="text-[11px] font-semibold text-[#525B54] block mb-1">
                Brand Name
              </span>
              <div className="font-serif font-bold text-lg text-[#1B4332]">
                {STORE_CONFIG.brandName}
              </div>
              <div className="text-xs text-[#525B54] mt-0.5">
                Support Phone / WhatsApp:{' '}
                <strong className="text-[#181C18] tabular-nums">
                  {STORE_CONFIG.merchantPhoneFormatted}
                </strong>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-[#525B54] block mb-1">
                Verified Merchant UPI ID
              </span>
              <div className="flex items-center gap-2">
                <code className="font-mono font-bold text-sm bg-[#E8F1EC] text-[#1B4332] px-3 py-1.5 rounded-[8px] border border-[#E4E8E5]">
                  {UPI_VPA}
                </code>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="p-2 rounded-[8px] border border-[#E4E8E5] hover:bg-[#F2F5F3] text-[#181C18]"
                  title="Copy UPI ID"
                >
                  {copiedUpi ? (
                    <Check className="w-4 h-4 text-[#1E7E4E]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-semibold text-[#525B54] block mb-1">
                Physical Address &amp; Delivery Coverage
              </span>
              <p className="font-semibold text-[#181C18]">{STORE_CONFIG.address}</p>
              <p className="text-[#525B54] mt-0.5">
                Serviceable PIN Codes: <strong>{STORE_CONFIG.LOCAL_DELIVERY_PINCODES}</strong> ·
                Free local delivery above ₹{STORE_CONFIG.SHIPPING_RULES.freeDeliveryThreshold}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center bg-[#FAF9F6] p-4 rounded-[12px] border border-[#E4E8E5]">
            <span className="text-[11px] font-semibold text-[#525B54] mb-2">
              Official Static Google Pay Business QR ({STORE_CONFIG.staticQrPath})
            </span>
            <img
              src={STORE_CONFIG.staticQrPath}
              alt="Official Google Pay Business QR"
              className="w-36 h-auto rounded-[8px] border border-[#E4E8E5]"
            />
          </div>
        </div>

        {/* Direct External Channels */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <a
            href={STORE_CONFIG.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-[8px] bg-[#FAF9F6] border border-[#E4E8E5] flex items-center justify-between hover:bg-[#E8F1EC]/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-[#1B4332]" />
              <span className="font-semibold text-[#181C18]">WhatsApp Support</span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-[#525B54]" />
          </a>

          <a
            href={STORE_CONFIG.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-[8px] bg-[#FAF9F6] border border-[#E4E8E5] flex items-center justify-between hover:bg-[#E8F1EC]/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#1B4332]" />
              <span className="font-semibold text-[#181C18]">Google Maps Pin</span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-[#525B54]" />
          </a>

          <a
            href={STORE_CONFIG.meeshoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-3 rounded-[8px] bg-[#FAF9F6] border border-[#E4E8E5] flex items-center justify-between hover:bg-[#E8F1EC]/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#1B4332]" />
              <span className="font-semibold text-[#181C18]">Meesho Catalog</span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-[#525B54]" />
          </a>
        </div>
      </div>

      {/* Admin Banner Management */}
      <form
        onSubmit={handleSaveBanners}
        className="bg-white p-6 rounded-[12px] border border-[#E4E8E5] space-y-4 text-xs"
      >
        <div className="flex items-center gap-2 pb-3 border-b border-[#E4E8E5]">
          <Megaphone className="w-4 h-4 text-[#1B4332]" />
          <div>
            <h3 className="font-sans font-bold text-base text-[#181C18]">
              Admin Banner Management
            </h3>
            <p className="text-xs text-[#525B54]">
              Customize the storefront top announcement bar and mid-page promotional banner.
            </p>
          </div>
        </div>

        <div>
          <label className="block font-semibold text-[#181C18] mb-1">
            Top Announcement Bar Text
          </label>
          <input
            type="text"
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            className="w-full px-3 py-2 rounded-[8px] border border-[#E4E8E5] text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-[#181C18] mb-1">
              Mid-Page Promotional Banner Title
            </label>
            <input
              type="text"
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-[8px] border border-[#E4E8E5] text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#181C18] mb-1">
              Promotional CTA Button Label
            </label>
            <input
              type="text"
              value={promoCtaLabel}
              onChange={(e) => setPromoCtaLabel(e.target.value)}
              className="w-full px-3 py-2 rounded-[8px] border border-[#E4E8E5] text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-[#181C18] mb-1">
            Mid-Page Promotional Subtitle
          </label>
          <textarea
            rows={2}
            value={promoSubtitle}
            onChange={(e) => setPromoSubtitle(e.target.value)}
            className="w-full px-3 py-2 rounded-[8px] border border-[#E4E8E5] text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-[8px] bg-[#1B4332] text-white font-semibold text-xs hover:bg-[#133124]"
          >
            Save Banner Settings
          </button>
        </div>
      </form>

      {/* Reset / Sample Data Controls */}
      <div className="bg-white p-5 rounded-[12px] border border-[#E4E8E5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="font-sans font-bold text-sm text-[#181C18]">
            Restore Default Catalog &amp; Sample Orders
          </h4>
          <p className="text-xs text-[#525B54] mt-0.5">
            Reset local browser storage back to the initial 13 nursery items and sample orders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadDemoOrders}
            className="px-4 py-2 bg-[#F2F5F3] hover:bg-[#E8F1EC] border border-[#E4E8E5] rounded-[8px] text-xs font-semibold text-[#181C18]"
          >
            Load Sample Orders
          </button>
          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="px-4 py-2 bg-[#FEE2E2] hover:bg-[#FEE2E2]/80 text-[#B91C1C] rounded-[8px] text-xs font-semibold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Store Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleConfirmReset()}
                className="px-3.5 py-2 bg-[#B91C1C] text-white rounded-[8px] text-xs font-semibold"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="px-3 py-2 bg-white border border-[#E4E8E5] text-[#181C18] rounded-[8px] text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {resetSuccess && (
        <div className="p-3 rounded-[8px] bg-[#EAF6EF] border border-[#1E7E4E]/30 text-[#1E7E4E] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Catalog, banners, and sample orders restored to default state.</span>
        </div>
      )}
    </div>
  );
};
