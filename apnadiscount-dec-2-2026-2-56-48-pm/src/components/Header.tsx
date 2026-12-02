import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { PageView } from '../types/deal';

interface HeaderProps {
  activePage: PageView;
  onNavigate: (page: PageView, sectionId?: string) => void;
}

export function Header({ activePage, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: PageView, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(page, sectionId);
  };

  const desktopNavItems: { label: string; page: PageView; sectionId?: string }[] = [
    { label: 'Home', page: 'home' },
    { label: 'Amazon Deals', page: 'home', sectionId: 'amazon-deals' },
    { label: 'Flipkart Deals', page: 'home', sectionId: 'flipkart-deals' },
    { label: 'About Us', page: 'about' },
    { label: 'Contact Us', page: 'contact' },
  ];

  const mobileNavItems: { label: string; page: PageView; sectionId?: string }[] = [
    ...desktopNavItems,
    { label: 'Privacy Policy', page: 'privacy' },
    { label: 'Affiliate Disclosure', page: 'disclosure' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 cursor-pointer"
        >
          Apna<span className="text-blue-700">Discount</span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {desktopNavItems.map((item) => {
            const isActive = activePage === item.page && !item.sectionId;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNav(item.page, item.sectionId)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 ${
                  isActive
                    ? 'border-blue-700 text-slate-900 font-semibold'
                    : 'border-transparent hover:text-blue-700 hover:border-blue-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Public Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('home', 'best-deals')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-lg bg-orange-700 text-white hover:bg-orange-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700"
          >
            Best Deals
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-700 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
          {mobileNavItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.page, item.sectionId)}
              className={`w-full text-left px-3 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
                activePage === item.page && !item.sectionId
                  ? 'bg-blue-50 text-blue-800 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => handleNav('home', 'best-deals')}
              className="w-full px-4 py-3 rounded-lg text-sm font-semibold bg-orange-700 text-white hover:bg-orange-800 transition-colors cursor-pointer min-h-[44px]"
            >
              Best Deals
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
