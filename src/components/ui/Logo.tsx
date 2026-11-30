import { useState } from 'react';
import { APP_NAME } from '@/src/config';

interface LogoProps {
  className?: string;
  height?: number;
}

export function Logo({ className = '', height = 28 }: LogoProps) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <span
        className={`inline-flex items-center font-bold tracking-tight text-primary whitespace-nowrap select-none ${className}`}
        style={{ fontSize: `${Math.max(18, Math.round(height * 0.78))}px` }}
      >
        {APP_NAME}
      </span>
    );
  }

  return (
    <img
      src="/logo.png"
      alt={APP_NAME}
      onError={() => setImgError(true)}
      style={{ height: `${height}px`, width: 'auto' }}
      className={`block shrink-0 object-contain select-none ${className}`}
    />
  );
}
