import {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

interface FieldWrapperProps {
  label?: string;
  error?: string;
  hint?: string;
  id?: string;
  children: ReactNode;
}

function FieldWrapper({ label, error, hint, id, children }: FieldWrapperProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-slate-800">
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({
  label,
  error,
  hint,
  id,
  className = '',
  ...props
}: InputProps) {
  const inputId = id || (label ? `fld-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  return (
    <FieldWrapper label={label} error={error} hint={hint} id={inputId}>
      <input
        id={inputId}
        className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white text-sm text-slate-900 placeholder:text-slate-400 transition-colors ${
          error ? 'border-red-500' : 'border-slate-300 focus:border-primary'
        } disabled:bg-slate-100 disabled:text-slate-500 ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

export function Select({
  label,
  error,
  hint,
  id,
  className = '',
  children,
  ...props
}: SelectProps) {
  const selectId = id || (label ? `sel-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  return (
    <FieldWrapper label={label} error={error} hint={hint} id={selectId}>
      <select
        id={selectId}
        className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white text-sm text-slate-900 transition-colors ${
          error ? 'border-red-500' : 'border-slate-300 focus:border-primary'
        } disabled:bg-slate-100 disabled:text-slate-500 ${className}`}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({
  label,
  error,
  hint,
  id,
  className = '',
  ...props
}: TextareaProps) {
  const areaId = id || (label ? `txt-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
  return (
    <FieldWrapper label={label} error={error} hint={hint} id={areaId}>
      <textarea
        id={areaId}
        className={`w-full min-h-[88px] px-3.5 py-2.5 rounded-xl border bg-white text-sm text-slate-900 placeholder:text-slate-400 transition-colors ${
          error ? 'border-red-500' : 'border-slate-300 focus:border-primary'
        } ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}
