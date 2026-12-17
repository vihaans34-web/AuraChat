import { useState } from 'react';
import { UserRound } from 'lucide-react';

interface PersonaAvatarProps {
  src: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
}

export function PersonaAvatar({ src, alt, size = 'md' }: PersonaAvatarProps) {
  const [failed, setFailed] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 rounded-lg'
      : size === 'lg'
        ? 'w-14 h-14 rounded-xl'
        : 'w-11 h-11 rounded-lg';

  if (failed) {
    return (
      <div
        className={`${sizeClass} shrink-0 flex items-center justify-center bg-slate-800 border border-white/10 text-lime-400`}
        aria-label={alt}
      >
        <UserRound className="w-5 h-5" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 object-cover border border-white/10 bg-slate-900`}
    />
  );
}
