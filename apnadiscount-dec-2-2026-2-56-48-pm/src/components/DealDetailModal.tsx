import { ExternalLink, ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';
import { AffiliateSettings, DealItem } from '../types/deal';
import { buildAffiliateUrl, calculateDiscount, formatINR } from '../utils/deals';
import { ProductImage } from './ProductImage';

interface DealDetailModalProps {
  deal: DealItem | null;
  settings: AffiliateSettings;
  onClose: () => void;
}

export function DealDetailModal({ deal, settings, onClose }: DealDetailModalProps) {
  useEffect(() => {
    if (!deal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deal, onClose]);

  if (!deal) return null;

  const { discountPercent, savings } = calculateDiscount(deal.dealPrice, deal.mrp);
  const outboundUrl = buildAffiliateUrl(deal, settings);
  const isAmazon = deal.store === 'Amazon';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="deal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className={isAmazon ? 'text-blue-700 font-semibold' : 'text-orange-700 font-semibold'}>
              {deal.store} India
            </span>
            <span aria-hidden="true">·</span>
            <span>{deal.category}</span>
            <span aria-hidden="true">·</span>
            <span>Brand: {deal.brand}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close deal details"
            className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-slate-50 border border-slate-200">
            <ProductImage src={deal.imageUrl} alt={deal.title} category={deal.category} />
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2 text-xs font-semibold mb-2">
              {deal.isBestDeal && <span className="text-orange-700">Best Deal</span>}
              {deal.isBestDeal && deal.isTrending && <span className="text-slate-300">·</span>}
              {deal.isTrending && <span className="text-blue-700">Trending Product</span>}
            </div>

            <h2
              id="deal-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-tight text-balance"
            >
              {deal.title}
            </h2>

            <p className="mt-3 text-sm font-medium text-blue-800">{deal.highlight}</p>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">{deal.description}</p>

            <div className="mt-6 pt-5 border-t border-slate-100">
              {deal.pricingMode === 'verified' && deal.dealPrice && deal.dealPrice > 0 ? (
                <div>
                  <div className="flex items-baseline flex-wrap gap-3">
                    <span className="text-2xl font-bold text-slate-900 tabular-nums">
                      {formatINR(deal.dealPrice)}
                    </span>
                    {deal.mrp && deal.mrp > deal.dealPrice && (
                      <span className="text-base text-slate-500 line-through tabular-nums">
                        MRP {formatINR(deal.mrp)}
                      </span>
                    )}
                  </div>
                  {discountPercent > 0 && (
                    <p className="mt-1 text-sm font-semibold text-orange-700 tabular-nums">
                      {discountPercent}% Off · You save {formatINR(savings)}
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <p className="text-lg font-semibold text-slate-900">
                    Live Merchant Pricing
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Click below to check today&apos;s live price and bank offers directly on {deal.store}.
                  </p>
                </div>
              )}

              <a
                href={outboundUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className={`mt-5 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-white transition-colors min-h-[44px] ${
                  isAmazon ? 'bg-blue-700 hover:bg-blue-800' : 'bg-orange-700 hover:bg-orange-800'
                }`}
              >
                <span>Buy Now on {deal.store}</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <div className="mt-4 flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  Last checked {deal.lastChecked}. Prices and stock on {deal.store} India change frequently; always verify the final checkout price on the store page.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
