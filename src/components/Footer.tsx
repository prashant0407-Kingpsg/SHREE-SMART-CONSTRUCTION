import React from 'react';
import { MapPin, Phone, Users } from 'lucide-react';
import { COMPANY_INFO } from '../data/platformData';
import { PlatformRoute } from '../types';
import { InstagramIcon, ShreeDattaWordmark, WhatsAppIcon } from './BrandLogo';

interface FooterProps {
  onNavigate: (route: PlatformRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="border-t border-white/10 bg-[#071222]">
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <ShreeDattaWordmark size="md" />
            <p className="max-w-md text-sm leading-relaxed text-[#A8B8CC]">
              {COMPANY_INFO.motto} Led by{' '}
              <span className="font-semibold text-white">{COMPANY_INFO.ownerName}</span> (
              {COMPANY_INFO.ownerQualification}), uniting Autocad Planning, 3D Design, Working
              Drawings, and AI Smart Construction tools in {COMPANY_INFO.locationShort}.
            </p>

            {/* Direct Phone, WhatsApp, WhatsApp Group & Instagram Links */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={COMPANY_INFO.phoneHref}
                className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#112240] px-3 py-2 text-xs font-mono text-white hover:border-[#D4AF37] hover:text-[#F0C75E] transition-colors tabular-nums"
              >
                <Phone className="h-3.5 w-3.5 text-[#D4AF37]" />
                {COMPANY_INFO.phoneDisplay}
              </a>

              <a
                href={COMPANY_INFO.whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-emerald-500/40 bg-emerald-950/35 px-3 py-2 text-xs font-medium text-emerald-300 hover:border-emerald-400 hover:text-white transition-colors"
                aria-label={`WhatsApp ${COMPANY_INFO.phoneDisplay}`}
              >
                <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-400" />
                WhatsApp Chat
              </a>

              <a
                href={COMPANY_INFO.whatsappGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-emerald-500/35 bg-[#112240] px-3 py-2 text-xs font-medium text-[#A8B8CC] hover:border-emerald-400 hover:text-emerald-300 transition-colors"
              >
                <Users className="h-3.5 w-3.5 text-emerald-400" />
                WhatsApp Group
              </a>

              <a
                href={COMPANY_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#112240] px-3 py-2 text-xs font-medium text-[#A8B8CC] hover:border-[#D4AF37] hover:text-[#F0C75E] transition-colors"
              >
                <InstagramIcon className="h-3.5 w-3.5 text-[#D4AF37]" />
                {COMPANY_INFO.instagramHandle}
              </a>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <div className="text-xs font-semibold tracking-wide text-[#D4AF37]">Company</div>
            <div className="flex flex-col items-start gap-2 text-sm text-[#A8B8CC]">
              <button type="button" onClick={() => onNavigate('home')} className="hover:text-white transition-colors">
                Home
              </button>
              <button type="button" onClick={() => onNavigate('about')} className="hover:text-white transition-colors">
                About Us
              </button>
              <button type="button" onClick={() => onNavigate('services')} className="hover:text-white transition-colors">
                Services
              </button>
              <button type="button" onClick={() => onNavigate('projects')} className="hover:text-white transition-colors">
                Projects
              </button>
              <button type="button" onClick={() => onNavigate('contact')} className="hover:text-white transition-colors">
                Contact Us
              </button>
            </div>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <div className="text-xs font-semibold tracking-wide text-[#D4AF37]">Smart AI Platform</div>
            <div className="flex flex-col items-start gap-2 text-sm text-[#A8B8CC]">
              <button
                type="button"
                onClick={() => onNavigate('ai-assistant')}
                className="hover:text-white transition-colors"
              >
                RUTUILOVEX AI Assistant — Marathi, Hindi & English Support
              </button>
              <button
                type="button"
                onClick={() => onNavigate('data-intelligence')}
                className="hover:text-white transition-colors"
              >
                RUTUILOVEX Data Intelligence — Construction Analytics & Delay Risk
              </button>
              <button
                type="button"
                onClick={() => onNavigate('design-studio')}
                className="hover:text-white transition-colors"
              >
                RUTUILOVEX Design Studio — 2D Plans, Blueprint Reader & BOQ
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-[#A8B8CC]/80 sm:flex-row sm:items-center sm:justify-between">
          <span>
            © {new Date().getFullYear()} {COMPANY_INFO.brandName} · Owner: {COMPANY_INFO.ownerName} ({COMPANY_INFO.ownerQualification})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
            {COMPANY_INFO.addressFull} · {COMPANY_INFO.phoneDisplay}
          </span>
        </div>
      </div>
    </footer>
  );
};
