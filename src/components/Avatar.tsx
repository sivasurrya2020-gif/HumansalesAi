import React, { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  ringClassName?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 text-xl',
  '2xl': 'w-28 h-28 text-2xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  className = '',
  ringClassName = '',
}) => {
  const [failed, setFailed] = useState(false);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'HS';

  const base = `${SIZE_MAP[size]} rounded-full overflow-hidden shrink-0 select-none ${ringClassName} ${className}`;

  if (!src || failed) {
    return (
      <div
        className={`${base} flex items-center justify-center font-semibold text-white bg-gradient-to-br from-slate-700 to-blue-700`}
        aria-label={name}
      >
        {initials}
      </div>
    );
  }

  return (
    <div className={`${base} bg-slate-100`}>
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-top"
      />
    </div>
  );
};
