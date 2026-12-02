export type StorePlatform = 'Amazon' | 'Flipkart';

export type DealCategory =
  | 'Mobiles'
  | 'Laptops'
  | 'TVs'
  | 'Electronics'
  | 'Home Appliances'
  | 'Fashion'
  | 'Accessories';

export type PricingMode = 'verified' | 'live_check';

export type PageView = 'home' | 'about' | 'contact' | 'privacy' | 'disclosure';

export interface DealItem {
  id: string;
  title: string;
  brand: string;
  store: StorePlatform;
  category: DealCategory;
  highlight: string;
  description: string;
  imageUrl: string;
  pricingMode: PricingMode;
  dealPrice?: number;
  mrp?: number;
  affiliateUrl: string;
  isBestDeal: boolean;
  isLatest: boolean;
  isTrending: boolean;
  lastChecked: string;
  createdBy?: string;
  createdAt: string;
}

export interface AffiliateSettings {
  amazonTag: string;
  flipkartAffId: string;
  catalogInitialized?: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  topic: 'Suggest a Deal' | 'Report Price Change' | 'Business Inquiry' | 'General Question';
  message: string;
  createdAt: string;
  resolved: boolean;
}
