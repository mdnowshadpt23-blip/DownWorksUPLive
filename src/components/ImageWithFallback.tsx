import { useState } from 'react';

interface ImageWithFallbackProps {
  src?: string;
  alt: string;
  fallbackLabel: string;
  className?: string;
  variant?: 'avatar' | 'banner';
}

export function ImageWithFallback({
  src,
  alt,
  fallbackLabel,
  className = '',
  variant = 'avatar',
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  const initials = fallbackLabel
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (!src || failed) {
    if (variant === 'banner') {
      return (
        <div
          aria-label={alt}
          className={`flex flex-col items-center justify-center bg-[#EDF1EE] text-[#4A524D] border border-[#D8DFDA] ${className}`}
        >
          <span className="font-display text-lg font-semibold tracking-tight text-[#0A0C0B]">
            {fallbackLabel}
          </span>
        </div>
      );
    }

    return (
      <div
        aria-label={alt}
        className={`flex items-center justify-center bg-[#E8F4EF] text-[#004432] font-display font-semibold border border-[#D8DFDA] select-none ${className}`}
      >
        {initials || 'DW'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
