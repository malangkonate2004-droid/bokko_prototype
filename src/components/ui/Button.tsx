import { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
type ButtonSize = 'md' | 'lg' | 'sm';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-white hover:bg-primary-hover active:scale-[0.99] disabled:bg-slate-200 disabled:text-slate-400',
  secondary:
    'bg-primary-light text-primary hover:bg-[#d8ebe4] active:scale-[0.99] disabled:bg-slate-100 disabled:text-slate-400',
  outline:
    'bg-white text-slate-900 border border-slate-300 hover:bg-slate-50 active:scale-[0.99] disabled:text-slate-400',
  danger:
    'bg-red-600 text-white hover:bg-red-700 active:scale-[0.99] disabled:bg-red-200',
  ghost:
    'bg-transparent text-slate-700 hover:bg-slate-100 active:scale-[0.99] disabled:text-slate-400',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-3.5 py-2 text-sm',
  md: 'min-h-[44px] px-5 py-2.5 text-sm',
  lg: 'min-h-[48px] px-6 py-3 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
