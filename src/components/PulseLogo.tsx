interface PulseLogoProps {
  className?: string;
  showWordmark?: boolean;
}

export function PulseLogo({ className = '', showWordmark = true }: PulseLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="22"
          height="22"
          rx="6"
          fill="#121A31"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1"
        />
        <path
          d="M4.5 12.5H7.75L9.8 7.5L12.6 16.5L15 10.25L16.5 12.5H19.5"
          stroke="url(#pulse-logo-grad)"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <defs>
          <linearGradient id="pulse-logo-grad" x1="4.5" y1="12" x2="19.5" y2="12" gradientUnits="userSpaceOnUse">
            <stop stopColor="#5CA2FF" />
            <stop offset="0.52" stopColor="#B8A9FF" />
            <stop offset="1" stopColor="#6EE7B7" />
          </linearGradient>
        </defs>
      </svg>
      {showWordmark && (
        <span
          className="text-[17px] font-semibold tracking-[0.06em] text-[#F4F7FF]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          PULSE
        </span>
      )}
    </span>
  );
}
