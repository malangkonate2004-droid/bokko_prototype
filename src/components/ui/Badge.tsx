import { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';

type BadgeVariant = 'verified' | 'women' | 'parcel' | 'danger' | 'neutral' | 'primary';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  verified: 'bg-primary-light text-primary border border-primary-border',
  primary: 'bg-primary-light text-primary',
  women: 'bg-accent-light text-accent-text border border-[#F2DF99]',
  parcel: 'bg-primary-light text-primary',
  danger: 'bg-red-50 text-red-700 border border-red-200',
  neutral: 'bg-slate-100 text-slate-700',
};

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${variantStyles[variant]} ${className}`}
    >
      {variant === 'verified' && <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />}
      {children}
    </span>
  );
}
