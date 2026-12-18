import { useId } from "react";

interface WaveLogoProps {
  size?: number;
  framed?: boolean;
  className?: string;
}

/**
 * Unified Wavelord Tech emblem:
 * A single continuous glowing cyber-wave sculpted into a bold, razor-sharp "W"
 * with Cyan (#00F0FF) -> Royal Purple (#7B2CFF) -> Gold (#D4AF37) gradient.
 * Identical mark used in Header (28px), Hero (96px), Favicon, and VR Room Hologram.
 */
export default function WaveLogo({ size = 28, framed = true, className }: WaveLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `wl-grad-${uid}`;
  const crestGradId = `wl-crest-${uid}`;
  const bgId = `wl-bg-${uid}`;
  const glowId = `wl-glow-${uid}`;
  const strokeWidth = size <= 34 ? 7.2 : 6.4;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Wavelord Tech Wave-W Logo"
      style={{ display: "block", flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0C1028" />
          <stop offset="55%" stopColor="#070818" />
          <stop offset="100%" stopColor="#120928" />
        </linearGradient>

        <linearGradient id={gradId} x1="8" y1="46" x2="56" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00F0FF" />
          <stop offset="52%" stopColor="#7B2CFF" />
          <stop offset="100%" stopColor="#D4AF37" />
        </linearGradient>

        <linearGradient id={crestGradId} x1="8" y1="22" x2="56" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A6FAFF" />
          <stop offset="55%" stopColor="#C8A2FF" />
          <stop offset="100%" stopColor="#FFE89E" />
        </linearGradient>

        <filter id={glowId} x="-22%" y="-22%" width="144%" height="144%">
          <feDropShadow dx="0" dy="0" stdDeviation="2.4" floodColor="#00F0FF" floodOpacity="0.65" />
          <feDropShadow dx="0" dy="0" stdDeviation="3.4" floodColor="#7B2CFF" floodOpacity="0.45" />
        </filter>
      </defs>

      {framed && (
        <>
          <rect
            x="2.5"
            y="2.5"
            width="59"
            height="59"
            rx="15"
            fill={`url(#${bgId})`}
            stroke={`url(#${gradId})`}
            strokeWidth="2.2"
          />
          <rect
            x="5.5"
            y="5.5"
            width="53"
            height="53"
            rx="12.5"
            stroke="#00F0FF"
            strokeOpacity="0.18"
            strokeWidth="1"
          />
        </>
      )}

      {/* Subtle ambient cyber wave ripple beneath the W */}
      <path
        d="M9 46.5C17 41 25 51 32 45C39 39 47 48.5 55 41.5"
        stroke={`url(#${gradId})`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.38"
      />

      {/* Primary continuous sculpted Wave-W */}
      <g filter={`url(#${glowId})`}>
        <path
          d="M10.5 23.5C14 19 16.5 27.5 19.8 43.2C20.5 46.4 22.8 46.6 24.1 43.4L30.8 26.2C31.5 24.3 32.5 24.3 33.2 26.2L39.9 43.4C41.2 46.6 43.5 46.4 44.2 43.2C47.1 29 49.6 20.8 55.2 17"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Razor-sharp inner highlight core so the W pops even at 28px */}
        <path
          d="M11 23.2C14.2 19.4 16.6 27.6 19.8 42.8C20.5 45.8 22.8 46 24.1 43L30.8 26C31.5 24.3 32.5 24.3 33.2 26L39.9 43C41.2 46 43.5 45.8 44.2 42.8C47 29.2 49.6 21 54.8 17.3"
          stroke={`url(#${crestGradId})`}
          strokeWidth={size <= 34 ? 2.1 : 1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.92"
        />
      </g>

      {/* Gold crest spark at top-right wave tip */}
      <circle cx="55.2" cy="17" r={size <= 34 ? 2.6 : 2.3} fill="#D4AF37" />
    </svg>
  );
}
