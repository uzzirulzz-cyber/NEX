import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  size?: number;
  showWordmark?: boolean;
}

/**
 * NEXTRADEPRO 3D hexagonal logo.
 * Teal → blue gradient, faceted 3D hexagon with layered inner geometry.
 */
export function Logo({ className, size = 40, showWordmark = true }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="NEXTRADEPRO logo"
      >
        <defs>
          <linearGradient id="nx-grad-main" x1="6" y1="4" x2="42" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2dd4bf" />
            <stop offset="0.5" stopColor="#06b6d4" />
            <stop offset="1" stopColor="#3b82f6" />
          </linearGradient>
          <linearGradient id="nx-grad-face" x1="14" y1="8" x2="34" y2="40" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0e1a30" />
            <stop offset="1" stopColor="#04070d" />
          </linearGradient>
          <linearGradient id="nx-grad-edge" x1="10" y1="6" x2="38" y2="42" gradientUnits="userSpaceOnUse">
            <stop stopColor="#5eead4" />
            <stop offset="1" stopColor="#60a5fa" />
          </linearGradient>
          <filter id="nx-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* outer hexagon — teal→blue gradient stroke */}
        <path
          d="M24 3 L41 12.5 L41 35.5 L24 45 L7 35.5 L7 12.5 Z"
          stroke="url(#nx-grad-main)"
          strokeWidth="2.2"
          strokeLinejoin="round"
          fill="url(#nx-grad-face)"
          filter="url(#nx-glow)"
        />
        {/* inner facet lines giving a 3D look */}
        <path
          d="M24 3 L24 45 M7 12.5 L41 35.5 M41 12.5 L7 35.5"
          stroke="url(#nx-grad-edge)"
          strokeWidth="0.9"
          strokeOpacity="0.55"
        />
        {/* inner hexagon */}
        <path
          d="M24 13 L33 18.2 L33 29.8 L24 35 L15 29.8 L15 18.2 Z"
          stroke="url(#nx-grad-main)"
          strokeWidth="1.6"
          strokeLinejoin="round"
          fill="none"
        />
        {/* center N monogram */}
        <path
          d="M19 30 L19 18 L29 30 L29 18"
          stroke="url(#nx-grad-main)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className="text-[15px] font-extrabold tracking-tight text-white">
            NEXTRADE<span className="nx-text-gradient">PRO</span>
          </span>
          <span className="text-[8px] font-semibold tracking-[0.25em] text-muted-foreground uppercase">
            Cryptocurrency Trading
          </span>
        </div>
      )}
    </div>
  );
}
