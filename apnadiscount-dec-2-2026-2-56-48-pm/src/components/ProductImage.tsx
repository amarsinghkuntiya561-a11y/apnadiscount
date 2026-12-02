import { Package } from 'lucide-react';
import { useState } from 'react';
import { sanitizeImageSrc } from '../utils/deals';

interface ProductImageProps {
  src: string;
  alt: string;
  category: string;
  className?: string;
  priority?: boolean;
}

export function ProductImage({
  src,
  alt,
  category,
  className = '',
  priority = false,
}: ProductImageProps) {
  const [hasError, setHasError] = useState(false);
  const safeSrc = sanitizeImageSrc(src);

  if (!safeSrc || hasError) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-slate-100 via-blue-50/50 to-orange-50/40 flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center mb-3 text-blue-700">
          <Package className="w-6 h-6" />
        </div>
        <span className="text-xs font-medium text-slate-600 line-clamp-2 max-w-[200px]">
          {category}
        </span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
