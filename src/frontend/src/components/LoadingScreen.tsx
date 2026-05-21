import { useEffect, useRef } from "react";
import { RushLogoIcon } from "./RushLogo";

interface LoadingScreenProps {
  subtitle?: string;
  isVisible: boolean;
}

export default function LoadingScreen({
  subtitle = "Loading...",
  isVisible,
}: LoadingScreenProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (isVisible) {
      el.style.animation = "rush-fade-in 0.3s ease forwards";
    } else {
      el.style.animation = "rush-fade-out 0.3s ease forwards";
    }
  }, [isVisible]);

  if (!isVisible && containerRef.current) {
    // Allow fade-out animation before unmounting — handled by parent
  }

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
      style={{
        background: "oklch(0.08 0 0)",
        animation: "rush-fade-in 0.3s ease forwards",
      }}
      data-ocid="loading_screen"
      aria-live="polite"
      aria-label="Loading RUSH"
    >
      {/* Radial ambient glow behind icon */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 40% 30% at 50% 50%, oklch(0.72 0.3 45 / 0.12) 0%, transparent 70%)",
        }}
      />

      {/* Pulsing icon */}
      <div className="relative mb-6 animate-neon-pulse">
        <RushLogoIcon className="w-20 h-20" />
      </div>

      {/* RUSH wordmark with gradient */}
      <div className="mb-3 select-none">
        <span
          className="text-4xl font-black tracking-[0.25em] neon-glow-text"
          style={{
            background: "linear-gradient(90deg, #FF6500 0%, #FFE500 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          RUSH
        </span>
      </div>

      {/* Subtitle */}
      <p
        className="text-sm tracking-widest uppercase"
        style={{ color: "oklch(0.55 0 0)" }}
      >
        {subtitle}
      </p>

      {/* Animated neon progress bar */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[3px] overflow-hidden"
        style={{ background: "oklch(0.15 0 0)" }}
        aria-hidden="true"
      >
        <div
          className="h-full w-1/4 animate-neon-progress-sweep"
          style={{
            background:
              "linear-gradient(90deg, transparent, #FF6500 30%, #FFE500 70%, transparent)",
          }}
        />
      </div>
    </div>
  );
}
