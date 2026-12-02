import { DealCategory, PageView, StorePlatform } from '../types/deal';
import { ALL_CATEGORIES } from '../utils/deals';

interface FooterProps {
  onNavigate: (page: PageView, sectionId?: string) => void;
  onQuickFilter: (opts: {
    store?: StorePlatform | 'All';
    category?: DealCategory | 'All';
    collection?: 'all' | 'best' | 'latest' | 'trending';
  }) => void;
}

export function Footer({ onNavigate, onQuickFilter }: FooterProps) {
  return (
    <footer className="bg-slate-50 border-t border-slate-200 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand & Disclosure */}
          <div className="lg:col-span-1">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-display text-xl font-extrabold tracking-tight text-slate-900 cursor-pointer"
            >
              Apna<span className="text-blue-700">Discount</span>
            </button>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Curated Indian shopping deals across Amazon India and Flipkart with honest pricing, real discount calculations, and zero fabricated reviews.
            </p>
            <p className="mt-4 text-xs text-slate-500 leading-relaxed">
              Affiliate Disclosure: As an Amazon Associate and Flipkart Affiliate participant, ApnaDiscount may earn a commission from qualifying purchases at no extra cost to you.
            </p>
          </div>

          {/* Categories */}
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-4">
              Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              {ALL_CATEGORIES.map((category) => (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => onQuickFilter({ category, store: 'All', collection: 'all' })}
                    className="hover:text-blue-700 transition-colors cursor-pointer text-left"
                  >
                    {category}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Curated Stores & Collections */}
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-4">
              Explore Deals
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'best-deals')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Best Deals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'latest-deals')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Latest Deals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'trending-products')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Trending Products
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'amazon-deals')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Amazon Deals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'flipkart-deals')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Flipkart Deals
                </button>
              </li>
            </ul>
          </div>

          {/* Public Info & Policies */}
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-4">
              Company &amp; Policies
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('disclosure')}
                  className="hover:text-blue-700 transition-colors cursor-pointer"
                >
                  Affiliate Disclosure
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} ApnaDiscount. All rights reserved.</p>
          <p>Product prices, MRP, and availability are subject to change on Amazon and Flipkart.</p>
        </div>
      </div>
    </footer>
  );
}
