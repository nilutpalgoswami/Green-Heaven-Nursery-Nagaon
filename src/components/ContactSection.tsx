import React from 'react';
import { MapPin, Phone, MessageCircle, ShoppingBag, Clock, Navigation, Compass, ExternalLink } from 'lucide-react';
import { BUSINESS_INFO } from '../data/nurseryData.ts';

export const ContactSection: React.FC = () => {
  return (
    <section id="contact" className="py-24 bg-[#F5F2EB] relative border-t border-[#E8E1D2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs uppercase tracking-widest font-semibold text-[#2D6A4F] px-3.5 py-1 rounded-full bg-[#E8F3EE] inline-block mb-3">
            Get in Touch
          </span>
          <h2
            id="contact-heading"
            className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#0F291E] tracking-tight mb-4"
          >
            Let's Grow Something Beautiful Together
          </h2>
          <p className="text-base sm:text-lg text-[#405448]">
            Visit our nursery in Nagaon or connect with us directly via phone, WhatsApp, or Meesho.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Contact Details & Direct Action Buttons */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-8 sm:p-10 border border-[#E5DEC9] shadow-sm flex flex-col justify-between">
            <div className="space-y-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                  Assam Plant Nursery
                </span>
                <h3 className="font-serif text-3xl font-bold text-[#0F291E] mt-1">
                  {BUSINESS_INFO.name}
                </h3>
              </div>

              {/* Physical Address */}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#E8F3EE] flex items-center justify-center shrink-0 text-[#2D6A4F]">
                  <MapPin className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B7D72] mb-1">
                    Nursery Address
                  </h4>
                  <p className="text-base font-semibold text-[#0F291E]">
                    {BUSINESS_INFO.fullAddress}
                  </p>
                  <p className="text-xs text-[#52665A] mt-1">
                    Kawaimari • Haibargaon • Nagaon District, Assam
                  </p>
                </div>
              </div>

              {/* Phone */}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#E8F3EE] flex items-center justify-center shrink-0 text-[#2D6A4F]">
                  <Phone className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B7D72] mb-1">
                    Phone Inquiries
                  </h4>
                  <p className="text-xl font-bold text-[#0F291E]">
                    {BUSINESS_INFO.phone}
                  </p>
                  <p className="text-xs text-[#52665A] mt-1">
                    Direct call for plant availability & care advice
                  </p>
                </div>
              </div>

              {/* Operating Timings */}
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#E8F3EE] flex items-center justify-center shrink-0 text-[#2D6A4F]">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#6B7D72] mb-1">
                    Visiting Hours
                  </h4>
                  <p className="text-sm font-semibold text-[#0F291E]">
                    {BUSINESS_INFO.timings}
                  </p>
                  <p className="text-xs text-[#52665A] mt-1">
                    Open for in-person plant selection & gardening consultations
                  </p>
                </div>
              </div>
            </div>

            {/* Three Required Action Buttons */}
            <div className="pt-8 mt-8 border-t border-[#F0EBE1] flex flex-col sm:flex-row gap-3">
              {/* Call Now */}
              <a
                id="contact-call-btn"
                href={`tel:${BUSINESS_INFO.phone}`}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-[#0F291E] hover:bg-[#1B4332] active:bg-[#0A1F14] transition-colors shadow-sm"
              >
                <Phone className="w-4 h-4 text-[#74C69D]" />
                <span>Call Now</span>
              </a>

              {/* WhatsApp */}
              <a
                id="contact-whatsapp-btn"
                href={BUSINESS_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-sm font-bold text-[#0A1F14] bg-[#74C69D] hover:bg-[#52B788] active:bg-[#40916C] transition-colors shadow-sm"
              >
                <MessageCircle className="w-4 h-4 fill-[#0A1F14]" />
                <span>WhatsApp</span>
              </a>

              {/* Visit Meesho */}
              <a
                id="contact-meesho-btn"
                href={BUSINESS_INFO.meeshoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-sm font-bold text-[#0A1F14] bg-[#D4AF37] hover:bg-[#E5C158] transition-colors shadow-sm"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Visit Meesho</span>
              </a>
            </div>
          </div>

          {/* Clean Location / Map-style Visual */}
          <div className="lg:col-span-6 bg-[#0F291E] rounded-3xl p-8 sm:p-10 border border-[#2D6A4F]/40 text-white flex flex-col justify-between relative overflow-hidden">
            {/* Top Badge */}
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#D8F3DC] text-xs font-semibold uppercase tracking-wider">
                  <Navigation className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Nagaon Location Guide</span>
                </div>
                <span className="text-xs text-[#95D5B2]">Assam, India</span>
              </div>

              <h4 className="font-serif text-2xl font-bold text-white mb-2">
                How to Reach Us
              </h4>
              <p className="text-sm text-[#D8E6DF] leading-relaxed mb-6">
                Green Heaven Nursery is conveniently located in Kawaimari, Haibargaon in Nagaon, easily accessible from the town center and surrounding areas.
              </p>
            </div>

            {/* Stylized Botanical Map Card */}
            <div className="relative z-10 rounded-2xl bg-[#163827] p-6 border border-[#2D6A4F]/60 my-4 shadow-inner">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#2D6A4F] flex items-center justify-center text-[#D8F3DC] shrink-0">
                    <Compass className="w-6 h-6 text-[#D4AF37]" />
                  </div>
                  <div>
                    <p className="text-xs uppercase font-bold tracking-wider text-[#95D5B2]">
                      Google Verified Nursery
                    </p>
                    <p className="text-base font-bold text-white">
                      Green Heaven Nursery
                    </p>
                    <p className="text-xs text-[#B7E4C7]">
                      Kawaimari • Haibargaon, Nagaon 782002
                    </p>
                  </div>
                </div>
                <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#2D6A4F]/70 text-[#95D5B2] border border-[#52B788]/30">
                  Open Today
                </span>
              </div>

              {/* Wayfinding landmarks */}
              <div className="space-y-2 pt-2 border-t border-white/10 text-xs text-[#D8E6DF]">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#D4AF37]" />
                  <span>Accessible via Haibargaon main road & Kawaimari link</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#74C69D]" />
                  <span>Spacious nursery grounds with parking for plant loading</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#52B788]" />
                  <span>Assistance available for sapling vehicle placement</span>
                </div>
              </div>
            </div>

            {/* External Google Maps Action */}
            <div className="relative z-10 pt-4">
              <a
                id="external-directions-btn"
                href={BUSINESS_INFO.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-[#2D6A4F] hover:bg-[#40916C] active:bg-[#1B4332] border border-[#52B788]/50 shadow-md transition-all hover:scale-[1.01]"
              >
                <MapPin className="w-4 h-4 text-[#D4AF37]" />
                <span>Open in Google Maps / Directions</span>
                <ExternalLink className="w-3.5 h-3.5 text-white/80" />
              </a>
            </div>

            {/* Ambient pattern */}
            <div className="absolute -bottom-10 -right-10 w-64 h-64 bg-[#2D6A4F]/20 rounded-full blur-2xl pointer-events-none" />
          </div>
        </div>
      </div>
    </section>
  );
};
