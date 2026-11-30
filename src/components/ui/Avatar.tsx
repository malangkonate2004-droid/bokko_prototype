import { getInitials } from '@/src/lib/format';

interface AvatarProps {
  firstName: string;
  lastName: string;
  imageDataUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
};

// Couleurs dérivées strictement de la palette du logo + neutres sobres
const bgTones = [
  'bg-primary-light text-primary',
  'bg-accent-light text-accent-text',
  'bg-slate-200 text-slate-800',
];

function getToneIndex(name: string): number {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) {
    sum += name.charCodeAt(i);
  }
  return sum % bgTones.length;
}

export function Avatar({
  firstName,
  lastName,
  imageDataUrl,
  size = 'md',
}: AvatarProps) {
  const initials = getInitials(firstName, lastName);

  if (imageDataUrl) {
    return (
      <img
        src={imageDataUrl}
        alt={`${firstName} ${lastName}`}
        className={`${sizeClasses[size]} rounded-full object-cover border border-slate-200 shrink-0`}
      />
    );
  }

  const toneClass = bgTones[getToneIndex(`${firstName}${lastName}`)];

  return (
    <div
      aria-label={`${firstName} ${lastName}`}
      className={`${sizeClasses[size]} ${toneClass} rounded-full flex items-center justify-center font-semibold shrink-0 select-none`}
    >
      {initials}
    </div>
  );
}
