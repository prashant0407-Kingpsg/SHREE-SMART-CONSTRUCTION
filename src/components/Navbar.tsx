import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PlatformRoute } from '../types';
import { ShreeDattaWordmark } from './BrandLogo';

interface NavbarProps {
  activeRoute: PlatformRoute;
  onNavigate: (route: PlatformRoute) => void;
  enquiryCount: number;
}

const DESKTOP_LINKS: { id: PlatformRoute; label: string; fullLabel: string }[] = [
  { id: 'home', label: 'Home', fullLabel: 'Home' },
  { id: 'about', label: 'About Us', fullLabel: 'About Us' },
  { id: 'services', label: 'Services', fullLabel: 'Services' },
  { id: 'projects', label: 'Projects', fullLabel: 'Projects' },
  { id: 'ai-assistant', label: 'AI Assistant', fullLabel: 'RUTUILOVEX AI Assistant' },
  { id: 'data-intelligence', label: 'Data Intelligence', fullLabel: 'RUTUILOVEX Data Intelligence' },
  { id: 'design-studio', label: 'Design Studio', fullLabel: 'RUTUILOVEX Design Studio' },
];

export const Navbar: React.FC<NavbarProps> = ({ activeRoute, onNavigate, enquiryCount }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (route: PlatformRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0A192F]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37]"
          aria-label="Shree Datta Constructions Home"
        >
          <ShreeDattaWordmark size="sm" />
        </button>

        {/* Zone 2: Single-line Primary Navigation Links */}
        <nav
          aria-label="Main Navigation"
          className="hidden xl:flex items-center gap-5 text-[13.5px] font-medium"
        >
          {DESKTOP_LINKS.map((item) => {
            const isActive = activeRoute === item.id;
            const isAiModule =
              item.id === 'ai-assistant' ||
              item.id === 'data-intelligence' ||
              item.id === 'design-studio';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                title={item.fullLabel}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#D4AF37]'
                    : isAiModule
                    ? 'text-white hover:text-[#F0C75E]'
                    : 'text-[#A8B8CC] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D4AF37]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('contact')}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0A192F] hover:bg-[#F0C75E] transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[40px]"
          >
            Contact Us{enquiryCount > 0 ? ` (${enquiryCount})` : ''}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex xl:hidden items-center justify-center rounded-md border border-white/15 bg-[#112240] p-2 text-white hover:border-[#D4AF37]/60 min-w-[44px] min-h-[44px]"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-white/10 bg-[#112240] px-4 py-4">
          <nav aria-label="Mobile Navigation" className="grid gap-1">
            {DESKTOP_LINKS.map((item) => {
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex items-center justify-between rounded-md px-3.5 py-3 text-left text-sm font-medium transition-colors min-h-[44px] ${
                    isActive
                      ? 'bg-[#1B2B45] text-[#D4AF37]'
                      : 'text-[#A8B8CC] hover:bg-[#1B2B45]/60 hover:text-white'
                  }`}
                >
                  <span>{item.fullLabel}</span>
                  {isActive && <span className="text-xs text-[#D4AF37]">Active</span>}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav('contact')}
              className="mt-2 flex items-center justify-center rounded-md bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-[#0A192F] hover:bg-[#F0C75E] min-h-[44px]"
            >
              Contact Us{enquiryCount > 0 ? ` (${enquiryCount})` : ''}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
