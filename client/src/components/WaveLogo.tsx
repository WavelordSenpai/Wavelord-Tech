export const OFFICIAL_W_LOGO_PNG = "/assets/logo/wavelord-W-logo.png";
export const OFFICIAL_W_LOGO_SVG = "/assets/logo/wavelord-W-logo.svg";

interface WaveLogoProps {
  size?: number;
  /** Kept for API compatibility — logo now always renders truly transparent with drop-shadow glow only. */
  framed?: boolean;
  round?: boolean;
  className?: string;
}

/**
 * Single official Wavelord Tech logo across the entire app:
 * Renders the true-alpha transparent PNG from /assets/logo/wavelord-W-logo.png
 * with zero background box, zero border square, opacity 1, and neon drop-shadow glow only.
 */
export default function WaveLogo({
  size = 28,
  className,
}: WaveLogoProps) {
  return (
    <img
      src={OFFICIAL_W_LOGO_PNG}
      alt="Wavelord Tech W Logo"
      width={size}
      height={size}
      draggable={false}
      className={className}
      style={{
        width: size,
        height: size,
        minWidth: size,
        minHeight: size,
        flexShrink: 0,
        objectFit: "contain",
        display: "block",
        background: "transparent",
        backgroundColor: "transparent",
        border: "none",
        opacity: 1,
        filter:
          size >= 64
            ? "drop-shadow(0 0 18px rgba(0, 229, 255, 0.55)) drop-shadow(0 0 22px rgba(255, 20, 147, 0.38))"
            : "drop-shadow(0 0 8px rgba(0, 229, 255, 0.45)) drop-shadow(0 0 10px rgba(255, 20, 147, 0.28))",
        userSelect: "none",
        pointerEvents: "none",
      }}
    />
  );
}
