import { Star } from 'lucide-react';

interface RatingDisplayProps {
  value: number;
  count?: number;
}

export function RatingDisplay({ value, count }: RatingDisplayProps) {
  const label = value > 0 ? value.toFixed(1).replace('.', ',') : 'Nouveau';
  return (
    <span className="inline-flex items-center gap-1 text-sm text-slate-700 tabular-nums">
      <Star
        size={15}
        strokeWidth={1.75}
        className={value > 0 ? 'text-accent fill-accent' : 'text-slate-300'}
        aria-hidden="true"
      />
      <span className="font-medium text-slate-900">{label}</span>
      {typeof count === 'number' && count > 0 && (
        <span className="text-xs text-slate-500">({count} trajets)</span>
      )}
    </span>
  );
}

interface RatingInputProps {
  value: number;
  onChange: (rating: number) => void;
}

export function RatingInput({ value, onChange }: RatingInputProps) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Note sur 5">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`${star} étoile${star > 1 ? 's' : ''}`}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Star
              size={24}
              strokeWidth={1.75}
              className={active ? 'text-accent fill-accent' : 'text-slate-300'}
            />
          </button>
        );
      })}
    </div>
  );
}
