import React from 'react';

export const RoyalDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-4 ${className}`}>
    <span className="h-[1px] w-16 sm:w-24 bg-gradient-to-r from-transparent via-[#C89F3C]/60 to-[#C89F3C]" />
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      className="text-[#C89F3C] shrink-0"
      aria-hidden="true"
    >
      <path
        d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"
        stroke="currentColor"
        strokeWidth="1.2"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
    <span className="h-[1px] w-16 sm:w-24 bg-gradient-to-l from-transparent via-[#C89F3C]/60 to-[#C89F3C]" />
  </div>
);

export const RoyalCrest: React.FC<{ size?: number; className?: string }> = ({
  size = 44,
  className = '',
}) => (
  <img
    src="/images/al-noor-logo.png"
    alt="Al Noor Jubba Official Logo"
    width={size}
    height={size}
    style={{ width: size, height: size }}
    className={`rounded-full object-cover shrink-0 shadow-[0_2px_10px_rgba(168,128,36,0.18)] ${className}`}
  />
);
