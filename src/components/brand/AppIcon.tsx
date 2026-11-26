import React from 'react';

interface AppIconProps {
  size?: number | string;
  className?: string;
}

export const AppIcon: React.FC<AppIconProps> = ({ size = 32, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    {/* Left Stroke - connected at upper center arch, separated foot at bottom */}
    <path
      d="M 19 82 C 17 58, 20 32, 26 20 C 34 26, 44 40, 50 49 L 50 60 C 42 49, 35 36, 29 31 C 25 45, 25 66, 27 82 C 24 84, 20 84, 19 82 Z"
      fill="var(--accent-brand, #B07D85)"
      className="transition-colors duration-200"
    />
    {/* Right Stroke - connected at upper center arch, separated foot at bottom */}
    <path
      d="M 50 49 C 56 40, 66 26, 74 20 C 80 32, 83 58, 81 82 C 80 84, 76 84, 73 82 C 75 66, 75 45, 71 31 C 65 36, 58 49, 50 60 Z"
      fill="var(--accent-brand, #B07D85)"
      className="transition-colors duration-200"
    />
  </svg>
);
