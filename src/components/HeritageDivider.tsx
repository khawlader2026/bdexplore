import React from 'react';

interface HeritageDividerProps {
  label?: string;
}

/**
 * Whisper-quiet hairline divider inspired by Bengal Jamdani & Alpana diamond geometry
 * rendered in brushed brass to separate editorial chapters cleanly.
 */
export const HeritageDivider: React.FC<HeritageDividerProps> = ({ label }) => {
  return (
    <div
      className="flex items-center justify-center gap-4 py-1 select-none"
      aria-hidden="true"
    >
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--season-divider)] to-[var(--season-brass)] opacity-45" />
      <div className="flex items-center gap-2.5 text-[var(--season-brass)]/75">
        <svg
          width="48"
          height="14"
          viewBox="0 0 48 14"
          fill="none"
          className="shrink-0"
        >
          <path
            d="M2 7H14M34 7H46"
            stroke="currentColor"
            strokeWidth="1"
            strokeOpacity="0.65"
          />
          <path
            d="M24 1.5L29.5 7L24 12.5L18.5 7L24 1.5Z"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M24 4.2L26.8 7L24 9.8L21.2 7L24 4.2Z"
            fill="currentColor"
            fillOpacity="0.45"
          />
          <path
            d="M15 7L17 5L19 7L17 9L15 7ZM29 7L31 5L33 7L31 9L29 7Z"
            fill="currentColor"
            fillOpacity="0.35"
          />
        </svg>
        {label && (
          <span className="text-[11px] font-medium tracking-wider text-[#9CB3AA]/80 whitespace-nowrap">
            {label}
          </span>
        )}
      </div>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--season-divider)] to-[var(--season-brass)] opacity-45" />
    </div>
  );
};
