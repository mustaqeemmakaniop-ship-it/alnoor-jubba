import React from 'react';
import { Instagram, MessageCircle, Truck, ShieldCheck, MapPin } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { RoyalCrest, RoyalDivider } from './RoyalOrnaments';

interface FooterProps {
  onOpenSizeGuide: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenSizeGuide }) => {
  const { store } = useStore();
  const brand = store.brand;

  return (
    <footer className="bg-white border-t border-[#E8DBC0] pt-14 pb-24 sm:pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#F2E9D6]">
          {/* Brand */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <RoyalCrest size={52} />
              <div>
                <h3 className="font-display text-xl font-semibold tracking-[0.12em] text-[#1A1611] uppercase">
                  {brand.name}
                </h3>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#A88024]">
                  {brand.arabicTitle} • {brand.tagline}
                </p>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#655B4C] leading-relaxed max-w-md">
              Purveyors of royal Arbi &amp; Omani Jubbas, Egyptian Giza Cotton &amp; Lachka Armani
              Kurtas, Pathani Sets, and Azhari Taaj. Serving both {brand.tradeMode} patrons across
              India.
            </p>
            {brand.address && (
              <p className="inline-flex items-center gap-2 text-xs text-[#5A5041]">
                <MapPin className="w-3.5 h-3.5 text-[#B08727] shrink-0" />
                <span>{brand.address}</span>
              </p>
            )}
            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href={brand.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#E2D1AA] bg-[#FDFBF7] hover:border-[#C89F3C] text-xs font-medium text-[#5A5041] hover:text-[#8E6A18] transition-all"
              >
                <Instagram className="w-3.5 h-3.5 text-[#B08727]" />
                <span>{brand.handle}</span>
              </a>
              <a
                href={`https://wa.me/${brand.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#E2D1AA] bg-[#FDFBF7] hover:border-[#C89F3C] text-xs font-medium text-[#5A5041] hover:text-[#8E6A18] transition-all"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#B08727]" />
                <span>{brand.whatsappDisplay}</span>
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="font-display text-xs uppercase tracking-[0.2em] text-[#8E6A18] font-bold">
              Storefront
            </h4>
            <ul className="space-y-2 text-xs text-[#5D5343]">
              <li>
                <a href="#collections" className="hover:text-[#9A741E] transition-colors">
                  All Collections
                </a>
              </li>
              <li>
                <a href="#fabrics" className="hover:text-[#9A741E] transition-colors">
                  Signature Fabrics
                </a>
              </li>
              <li>
                <a href="#reels" className="hover:text-[#9A741E] transition-colors">
                  Instagram Reels Lookbook
                </a>
              </li>
              <li>
                <a href="#wholesale" className="hover:text-[#9A741E] transition-colors">
                  Wholesale &amp; Retail Orders
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSizeGuide}
                  className="hover:text-[#9A741E] transition-colors cursor-pointer"
                >
                  Size &amp; Fit Guide
                </button>
              </li>
            </ul>
          </div>

          {/* Shipping & Orders */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="font-display text-xs uppercase tracking-[0.2em] text-[#8E6A18] font-bold">
              Order &amp; Dispatch Policy
            </h4>
            <div className="space-y-3 text-xs text-[#5D5343]">
              <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#FDFBF7] border border-[#EFE5D0]">
                <Truck className="w-4 h-4 text-[#B08727] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1A1611]">{brand.shipping}</p>
                  <p className="text-[11px] text-[#756A58] mt-0.5">
                    PAN India dispatch on Retail &amp; Wholesale orders, confirmed directly on
                    WhatsApp with tracking details.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#FDFBF7] border border-[#EFE5D0]">
                <ShieldCheck className="w-4 h-4 text-[#B08727] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1A1611]">Direct DM &amp; WhatsApp Concierge</p>
                  <p className="text-[11px] text-[#756A58] mt-0.5">
                    Order straight via WhatsApp ({brand.whatsappDisplay}) or Instagram DM for live
                    stock &amp; wholesale pricing.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <RoyalDivider className="my-6" />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#8A7E6A]">
          <p>
            © {new Date().getFullYear()} {brand.name}. All rights reserved.
          </p>
          <p>
            Crafted in Pure White &amp; Royal Gold • {brand.handle}
          </p>
        </div>
      </div>
    </footer>
  );
};
