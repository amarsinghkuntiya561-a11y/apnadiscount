import {
  ArrowRight,
  Clock,
  Search,
  SlidersHorizontal,
  Tag,
  TrendingUp,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { HERO_SHOWCASE_IMAGE } from '../data/starterDeals';
import { AffiliateSettings, DealCategory, DealItem, StorePlatform } from '../types/deal';
import { ALL_CATEGORIES, calculateDiscount } from '../utils/deals';
import { ProductCard } from './ProductCard';

interface HomePageProps {
  deals: DealItem[];
  loadingDeals?: boolean;
  settings: AffiliateSettings;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedStore: StorePlatform | 'All';
  onStoreChange: (store: StorePlatform | 'All') => void;
  selectedCategory: DealCategory | 'All';
  onCategoryChange: (cat: DealCategory | 'All') => void;
  selectedCollection: 'all' | 'best' | 'latest' | 'trending';
  onCollectionChange: (col: 'all' | 'best' | 'latest' | 'trending') => void;
  onSelectDeal: (deal: DealItem) => void;
}

type SortOption = 'featured' | 'newest' | 'discount' | 'price_asc' | 'price_desc';

export function HomePage({
  deals,
  loadingDeals = false,
  settings,
  searchQuery,
  onSearchChange,
  selectedStore,
  onStoreChange,
  selectedCategory,
  onCategoryChange,
  selectedCollection,
  onCollectionChange,
  onSelectDeal,
}: HomePageProps) {
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const isFilteredView =
    searchQuery.trim() !== '' ||
    selectedStore !== 'All' ||
    selectedCategory !== 'All' ||
    selectedCollection !== 'all' ||
    sortBy !== 'featured';

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = deals.filter((deal) => {
      if (selectedStore !== 'All' && deal.store !== selectedStore) return false;
      if (selectedCategory !== 'All' && deal.category !== selectedCategory) return false;
      if (selectedCollection === 'best' && !deal.isBestDeal) return false;
      if (selectedCollection === 'latest' && !deal.isLatest) return false;
      if (selectedCollection === 'trending' && !deal.isTrending) return false;

      if (q) {
        const haystack = `${deal.title} ${deal.brand} ${deal.category} ${deal.store} ${deal.highlight}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'newest') {
        return b.createdAt.localeCompare(a.createdAt);
      }
      if (sortBy === 'discount') {
        const discA = calculateDiscount(a.dealPrice, a.mrp).discountPercent;
        const discB = calculateDiscount(b.dealPrice, b.mrp).discountPercent;
        return discB - discA;
      }
      if (sortBy === 'price_asc') {
        const pA = a.pricingMode === 'verified' && a.dealPrice ? a.dealPrice : Number.MAX_SAFE_INTEGER;
        const pB = b.pricingMode === 'verified' && b.dealPrice ? b.dealPrice : Number.MAX_SAFE_INTEGER;
        return pA - pB;
      }
      if (sortBy === 'price_desc') {
        const pA = a.pricingMode === 'verified' && a.dealPrice ? a.dealPrice : 0;
        const pB = b.pricingMode === 'verified' && b.dealPrice ? b.dealPrice : 0;
        return pB - pA;
      }
      const scoreA = (a.isBestDeal ? 2 : 0) + (a.isTrending ? 1 : 0);
      const scoreB = (b.isBestDeal ? 2 : 0) + (b.isTrending ? 1 : 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [deals, searchQuery, selectedStore, selectedCategory, selectedCollection, sortBy]);

  const bestDealsList = useMemo(
    () => deals.filter((d) => d.isBestDeal).slice(0, 3),
    [deals]
  );

  const latestDealsList = useMemo(() => {
    const sortedByDate = [...deals].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const flagged = sortedByDate.filter((d) => d.isLatest);
    return (flagged.length >= 3 ? flagged : sortedByDate).slice(0, 3);
  }, [deals]);

  const trendingDealsList = useMemo(
    () => deals.filter((d) => d.isTrending).slice(0, 3),
    [deals]
  );

  const amazonDealsList = useMemo(
    () => deals.filter((d) => d.store === 'Amazon').slice(0, 3),
    [deals]
  );

  const flipkartDealsList = useMemo(
    () => deals.filter((d) => d.store === 'Flipkart').slice(0, 3),
    [deals]
  );

  const resetAllFilters = () => {
    onSearchChange('');
    onStoreChange('All');
    onCategoryChange('All');
    onCollectionChange('all');
    setSortBy('featured');
  };

  const scrollToElement = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const getFilteredTitle = () => {
    if (selectedCollection === 'best') return 'Best Deals';
    if (selectedCollection === 'latest') return 'Latest Deals';
    if (selectedCollection === 'trending') return 'Trending Products';
    if (selectedStore !== 'All' && selectedCategory !== 'All') {
      return `${selectedStore} ${selectedCategory} Deals`;
    }
    if (selectedStore !== 'All') return `${selectedStore} Deals`;
    if (selectedCategory !== 'All') return `${selectedCategory} Deals`;
    return 'Matching Deals';
  };

  return (
    <div>
      {/* Section 1: Hero Showcase */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Content Column */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-blue-700 mb-3">
                Curated Indian Shopping Deals · Amazon &amp; Flipkart
              </p>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-900 leading-[1.15] tracking-tight text-balance">
                Genuine savings on mobiles, laptops, TVs, and daily essentials
              </h1>

              <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                Compare hand-checked offers from Amazon India and Flipkart with transparent MRP, verified selling prices, accurate discount math, and direct store checkout links.
              </p>

              {/* Inline Search Bar */}
              <div className="mt-7 max-w-xl">
                <label htmlFor="hero-search" className="sr-only">
                  Search deals by product, brand, or category
                </label>
                <div className="relative flex items-center">
                  <Search className="w-5 h-5 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    id="hero-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') scrollToElement('deals-catalog');
                    }}
                    placeholder="Search mobiles, laptops, TVs, headphones, brands..."
                    className="w-full pl-11 pr-24 py-3 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700 transition-colors"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => onSearchChange('')}
                      aria-label="Clear search"
                      className="absolute right-20 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => scrollToElement('deals-catalog')}
                    className="absolute right-1.5 px-4 py-2 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Search
                  </button>
                </div>
              </div>

              {/* Primary & Secondary Actions */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onCollectionChange('best');
                    scrollToElement('deals-catalog');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-orange-700 hover:bg-orange-800 text-white transition-colors min-h-[44px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700"
                >
                  <span>Explore Best Deals</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onCollectionChange('latest');
                    scrollToElement('deals-catalog');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 transition-colors min-h-[44px] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  <Clock className="w-4 h-4 text-blue-700" />
                  <span>Latest Deals</span>
                </button>
              </div>
            </div>

            {/* Right Visual Showcase Column */}
            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 aspect-[16/9] lg:aspect-auto lg:min-h-[380px]">
                <img
                  src={HERO_SHOWCASE_IMAGE}
                  alt="Curated workspace electronics including laptop, smartphone, wireless headphones, and smartwatch"
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Search, Store & Category Filter Bar */}
      <section id="deals-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-4">
        <div className="space-y-4 pb-6 border-b border-slate-200">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* Collection Switch */}
              <div
                role="group"
                aria-label="Filter by collection"
                className="inline-flex items-center p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full"
              >
                <button
                  type="button"
                  onClick={() => onCollectionChange('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                    selectedCollection === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Sections
                </button>
                <button
                  type="button"
                  onClick={() => onCollectionChange('best')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                    selectedCollection === 'best'
                      ? 'bg-white text-orange-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>Best Deals</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCollectionChange('latest')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                    selectedCollection === 'latest'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Latest Deals</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCollectionChange('trending')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                    selectedCollection === 'trending'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Trending</span>
                </button>
              </div>

              {/* Store Switch */}
              <div
                role="group"
                aria-label="Filter by store"
                className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
              >
                {(['All', 'Amazon', 'Flipkart'] as const).map((store) => (
                  <button
                    key={store}
                    type="button"
                    onClick={() => onStoreChange(store)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                      selectedStore === store
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {store === 'All' ? 'All Stores' : store}
                  </button>
                ))}
              </div>
            </div>

            {/* Sort Dropdown */}
            <div className="inline-flex items-center gap-2 self-start lg:self-auto">
              <SlidersHorizontal className="w-4 h-4 text-slate-500 hidden sm:block" />
              <label htmlFor="sort-deals" className="sr-only">
                Sort deals
              </label>
              <select
                id="sort-deals"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 min-h-[40px] cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="newest">Newest First</option>
                <option value="discount">Highest Discount</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Category Filter Bar (7 Categories) */}
          <div className="flex items-center justify-between gap-4 flex-wrap pt-1">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => onCategoryChange('All')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  selectedCategory === 'All'
                    ? 'bg-blue-700 border-blue-700 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                All Categories
              </button>
              {ALL_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => onCategoryChange(category)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                    selectedCategory === category
                      ? 'bg-blue-700 border-blue-700 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {isFilteredView && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-orange-700 hover:text-orange-800 underline underline-offset-4 whitespace-nowrap cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </section>

      {loadingDeals ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="border border-slate-200 rounded-xl overflow-hidden bg-white p-5 space-y-4"
              >
                <div className="aspect-[4/3] w-full bg-slate-100 rounded-lg" />
                <div className="h-4 w-2/3 bg-slate-100 rounded" />
                <div className="h-4 w-1/2 bg-slate-100 rounded" />
                <div className="h-10 w-full bg-slate-100 rounded-lg" />
              </div>
            ))}
          </div>
        </section>
      ) : isFilteredView ? (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-baseline justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                {getFilteredTitle()}
              </h2>
              <p className="mt-1 text-sm text-slate-600 tabular-nums">
                Showing {filteredDeals.length}{' '}
                {filteredDeals.length === 1 ? 'listing' : 'listings'}
              </p>
            </div>
          </div>

          {filteredDeals.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {filteredDeals.map((deal) => (
                <ProductCard
                  key={deal.id}
                  deal={deal}
                  settings={settings}
                  onSelectDeal={onSelectDeal}
                />
              ))}
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-10 text-center max-w-xl mx-auto">
              <h3 className="font-display text-lg font-bold text-slate-900">
                No matching deals found
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Try clearing your search terms or switching store and category filters to view all active offers.
              </p>
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 transition-colors cursor-pointer min-h-[44px]"
                >
                  Show All Sections
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 py-8">
          {/* 1. Best Deals Section */}
          {bestDealsList.length > 0 && (
            <section id="best-deals" aria-labelledby="best-deals-heading">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs font-semibold text-orange-700 mb-1">
                    Top Value Picks
                  </p>
                  <h2
                    id="best-deals-heading"
                    className="font-display text-2xl sm:text-3xl font-bold text-slate-900"
                  >
                    Best Deals
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onCollectionChange('best');
                    scrollToElement('deals-catalog');
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                >
                  <span>View all Best Deals</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {bestDealsList.map((deal) => (
                  <ProductCard
                    key={deal.id}
                    deal={deal}
                    settings={settings}
                    onSelectDeal={onSelectDeal}
                  />
                ))}
              </div>
            </section>
          )}

          {/* 2. Latest Deals Section */}
          {latestDealsList.length > 0 && (
            <section
              id="latest-deals"
              aria-labelledby="latest-deals-heading"
              className="pt-8 border-t border-slate-200"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs font-semibold text-blue-700 mb-1">
                    Recently Checked Offers
                  </p>
                  <h2
                    id="latest-deals-heading"
                    className="font-display text-2xl sm:text-3xl font-bold text-slate-900"
                  >
                    Latest Deals
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSortBy('newest');
                    scrollToElement('deals-catalog');
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                >
                  <span>View all Latest Deals</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {latestDealsList.map((deal) => (
                  <ProductCard
                    key={deal.id}
                    deal={deal}
                    settings={settings}
                    onSelectDeal={onSelectDeal}
                  />
                ))}
              </div>
            </section>
          )}

          {/* 3. Trending Products Section */}
          {trendingDealsList.length > 0 && (
            <section
              id="trending-products"
              aria-labelledby="trending-heading"
              className="pt-8 border-t border-slate-200"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs font-semibold text-blue-700 mb-1">
                    Popular Shopper Categories
                  </p>
                  <h2
                    id="trending-heading"
                    className="font-display text-2xl sm:text-3xl font-bold text-slate-900"
                  >
                    Trending Products
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onCollectionChange('trending');
                    scrollToElement('deals-catalog');
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                >
                  <span>View all Trending</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {trendingDealsList.map((deal) => (
                  <ProductCard
                    key={deal.id}
                    deal={deal}
                    settings={settings}
                    onSelectDeal={onSelectDeal}
                  />
                ))}
              </div>
            </section>
          )}

          {/* 4. Separate Amazon India Deals Section */}
          {amazonDealsList.length > 0 && (
            <section
              id="amazon-deals"
              aria-labelledby="amazon-deals-heading"
              className="pt-8 border-t border-slate-200"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs font-semibold text-blue-700 mb-1">
                    Amazon India Storefront
                  </p>
                  <h2
                    id="amazon-deals-heading"
                    className="font-display text-2xl sm:text-3xl font-bold text-slate-900"
                  >
                    Amazon Deals
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onStoreChange('Amazon');
                    scrollToElement('deals-catalog');
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
                >
                  <span>Browse all Amazon Deals</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {amazonDealsList.map((deal) => (
                  <ProductCard
                    key={deal.id}
                    deal={deal}
                    settings={settings}
                    onSelectDeal={onSelectDeal}
                  />
                ))}
              </div>
            </section>
          )}

          {/* 5. Separate Flipkart Deals Section */}
          {flipkartDealsList.length > 0 && (
            <section
              id="flipkart-deals"
              aria-labelledby="flipkart-deals-heading"
              className="pt-8 border-t border-slate-200"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs font-semibold text-orange-700 mb-1">
                    Flipkart Storefront
                  </p>
                  <h2
                    id="flipkart-deals-heading"
                    className="font-display text-2xl sm:text-3xl font-bold text-slate-900"
                  >
                    Flipkart Deals
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onStoreChange('Flipkart');
                    scrollToElement('deals-catalog');
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-700 hover:text-orange-800 whitespace-nowrap cursor-pointer"
                >
                  <span>Browse all Flipkart Deals</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {flipkartDealsList.map((deal) => (
                  <ProductCard
                    key={deal.id}
                    deal={deal}
                    settings={settings}
                    onSelectDeal={onSelectDeal}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Section 3: Transparent Curation Principles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 sm:p-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-slate-900 text-balance">
              Built for honest Indian deal discovery
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              ApnaDiscount avoids inflated MRP tricks, fake countdown clocks, and fabricated star ratings.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-slate-200">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                01. Official Store Links
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Every Buy Now button links directly to Amazon India or Flipkart so your warranty, returns, and checkout stay 100% with the official retailer.
              </p>
            </div>

            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                02. Truthful Price Math
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Discount percentages are computed strictly from MRP and selling price, or clearly shown as Check Live Price when store rates fluctuate rapidly.
              </p>
            </div>

            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                03. Zero Fake Reviews
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                We never fabricate customer ratings or copy-pasted reviews—always review verified buyer feedback directly on Amazon or Flipkart.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
