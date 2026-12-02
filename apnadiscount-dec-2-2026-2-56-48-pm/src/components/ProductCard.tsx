import { ExternalLink } from 'lucide-react';
import { AffiliateSettings, DealItem } from '../types/deal';
import { buildAffiliateUrl, calculateDiscount, formatINR } from '../utils/deals';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  deal: DealItem;
  settings: AffiliateSettings;
  onSelectDeal: (deal: DealItem) => void;
}

export function ProductCard({ deal, settings, onSelectDeal }: ProductCardProps) {
  const { discountPercent, savings } = calculateDiscount(deal.dealPrice, deal.mrp);
  const outboundUrl = buildAffiliateUrl(deal, settings);
  const isAmazon = deal.store === 'Amazon';

  const badgeLabel = deal.isBestDeal
    ? 'Best Deal'
    : deal.isLatest
    ? 'Latest'
    : deal.isTrending
    ? 'Trending'
    : null;

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300">
      {/* Visual Backdrop */}
      <button
        type="button"
        onClick={() => onSelectDeal(deal)}
        className="relative aspect-[4/3] w-full bg-slate-50 overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-700"
      >
        <ProductImage
          src={deal.imageUrl}
          alt={deal.title}
          category={deal.category}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      {/* Card Content */}
      <div className="p-5 flex-1 flex flex-col">
        {/* Unboxed Metadata Line */}
        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs font-medium text-slate-500 mb-2">
          <span className={isAmazon ? 'text-blue-700 font-semibold' : 'text-orange-700 font-semibold'}>
            {deal.store}
          </span>
          <span aria-hidden="true">·</span>
          <span>{deal.category}</span>
          {badgeLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className={badgeLabel === 'Best Deal' ? 'text-orange-700 font-semibold' : 'text-blue-700 font-semibold'}>
                {badgeLabel}
              </span>
            </>
          )}
        </div>

        {/* Product Name */}
        <button
          type="button"
          onClick={() => onSelectDeal(deal)}
          className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 rounded"
        >
          <h3 className="font-display text-base font-semibold text-slate-900 leading-snug line-clamp-2 min-h-[2.75rem] group-hover:text-blue-700 transition-colors">
            {deal.title}
          </h3>
        </button>

        {/* 1-Line Spec Highlight */}
        <p className="mt-1.5 text-sm text-slate-600 truncate">{deal.highlight}</p>

        {/* Price, MRP, and Calculated Discount */}
        <div className="mt-auto pt-4">
          {deal.pricingMode === 'verified' && deal.dealPrice && deal.dealPrice > 0 ? (
            <div className="mb-4 space-y-1">
              <div className="flex items-baseline flex-wrap gap-x-2.5 gap-y-1">
                <span className="text-xl font-bold text-slate-900 tabular-nums">
                  {formatINR(deal.dealPrice)}
                </span>
                {deal.mrp && deal.mrp > deal.dealPrice && (
                  <span className="text-sm text-slate-500 line-through tabular-nums">
                    MRP {formatINR(deal.mrp)}
                  </span>
                )}
              </div>
              {discountPercent > 0 && (
                <p className="text-sm font-semibold text-orange-700 tabular-nums">
                  {discountPercent}% Off · Save {formatINR(savings)}
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-baseline justify-between gap-2 mb-4">
              <span className="text-base font-semibold text-slate-900">
                Check Live Price
              </span>
              <span className="text-xs font-medium text-slate-500">
                Live on {deal.store}
              </span>
            </div>
          )}

          {/* Primary Affiliate Buy Now Button */}
          <a
            href={outboundUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white transition-colors duration-150 min-h-[44px] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isAmazon
                ? 'bg-blue-700 hover:bg-blue-800 focus-visible:outline-blue-700'
                : 'bg-orange-700 hover:bg-orange-800 focus-visible:outline-orange-700'
            }`}
          >
            <span>Buy Now on {deal.store}</span>
            <ExternalLink className="w-4 h-4 shrink-0" />
          </a>

          <p className="mt-2.5 text-xs text-slate-500 text-center">
            Checked {deal.lastChecked} · Verify live price on {deal.store}
          </p>
        </div>
      </div>
    </article>
  );
}
