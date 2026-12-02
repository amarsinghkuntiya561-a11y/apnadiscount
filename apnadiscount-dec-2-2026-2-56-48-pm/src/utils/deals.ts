import { AffiliateSettings, DealCategory, DealItem, StorePlatform } from '../types/deal';

export const ALL_CATEGORIES: DealCategory[] = [
  'Mobiles',
  'Laptops',
  'TVs',
  'Electronics',
  'Home Appliances',
  'Fashion',
  'Accessories',
];

export const ALL_STORES: StorePlatform[] = ['Amazon', 'Flipkart'];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calculateDiscount(
  dealPrice?: number,
  mrp?: number
): { discountPercent: number; savings: number } {
  if (!dealPrice || !mrp || dealPrice <= 0 || mrp <= dealPrice) {
    return { discountPercent: 0, savings: 0 };
  }
  const savings = mrp - dealPrice;
  const discountPercent = Math.round((savings / mrp) * 100);
  return { discountPercent, savings };
}

export function sanitizeHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeImageSrc(rawSrc: string): string {
  const trimmed = rawSrc.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  if (trimmed.startsWith('data:image/jpeg;base64,') || trimmed.startsWith('data:image/png;base64,') || trimmed.startsWith('data:image/webp;base64,')) {
    return trimmed;
  }
  return sanitizeHttpUrl(trimmed) || '';
}

export function buildAffiliateUrl(deal: DealItem, settings: AffiliateSettings): string {
  const safeUrl = sanitizeHttpUrl(deal.affiliateUrl);
  if (!safeUrl) {
    return deal.store === 'Amazon' ? 'https://www.amazon.in/' : 'https://www.flipkart.com/';
  }

  try {
    const parsed = new URL(safeUrl);
    const host = parsed.hostname.toLowerCase();

    if (deal.store === 'Amazon' && settings.amazonTag.trim()) {
      if (host.includes('amazon.') && !parsed.searchParams.has('tag')) {
        parsed.searchParams.set('tag', settings.amazonTag.trim());
      }
    }

    if (deal.store === 'Flipkart' && settings.flipkartAffId.trim()) {
      if (host.includes('flipkart.') && !parsed.searchParams.has('affid')) {
        parsed.searchParams.set('affid', settings.flipkartAffId.trim());
      }
    }

    return parsed.toString();
  } catch {
    return safeUrl;
  }
}
