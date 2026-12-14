"use client";

import { useId } from "react";

export type VeylumiMarkVariant = "jewel" | "porcelain" | "mono";
export type VeylumiLogoSize = "sm" | "md" | "lg";

const LOGO_DIMENSIONS: Record<VeylumiLogoSize, { mark: number; wordmark: number }> = {
  sm: { mark: 28, wordmark: 14 },
  md: { mark: 34, wordmark: 17 },
  lg: { mark: 42, wordmark: 19 },
};

export function VeylumiMark({
  size = 34,
  variant = "jewel",
  className = "",
}: {
  size?: number;
  variant?: VeylumiMarkVariant;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const bgId = `vl-bg-${uid}`;
  const pearlId = `vl-pearl-${uid}`;
  const iceId = `vl-ice-${uid}`;
  const rimId = `vl-rim-${uid}`;
  const veilId = `vl-veil-${uid}`;
  const clipId = `vl-clip-${uid}`;

  if (variant === "mono") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={className ? `vl-mark ${className}` : "vl-mark"}
      >
        <path
          d="M 11.5 18.5 Q 16.5 17.0 21.5 18.5 C 25.0 30.0 29.0 41.5 32 52 C 23.8 42.0 16.8 31.0 11.5 18.5 Z"
          fill="currentColor"
        />
        <path
          d="M 30.6 49.4 C 36.2 41.0 41.4 30.5 45.8 18.5 Q 48.8 17.4 52.0 18.5 C 47.4 31.0 40.4 42.0 32 52 Z"
          fill="currentColor"
          fillOpacity="0.68"
        />
        <path
          d="M 33.5 9.8 Q 34.2 16.9 40.0 17.8 Q 34.2 18.7 33.5 25.8 Q 32.8 18.7 27.0 17.8 Q 32.8 16.9 33.5 9.8 Z"
          fill="currentColor"
        />
      </svg>
    );
  }

  const isPorcelain = variant === "porcelain";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className ? `vl-mark ${className}` : "vl-mark"}
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          {isPorcelain ? (
            <>
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#F5E9F0" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#F2B4C8" />
              <stop offset="50%" stopColor="#D67393" />
              <stop offset="100%" stopColor="#8D3E5E" />
            </>
          )}
        </linearGradient>
        <radialGradient id={pearlId} cx="16" cy="12" r="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={isPorcelain ? "0.8" : "0.38"} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={iceId} cx="52" cy="14" r="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DCEEFF" stopOpacity={isPorcelain ? "0.42" : "0.24"} />
          <stop offset="100%" stopColor="#DCEEFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={rimId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isPorcelain ? "#E7C2D1" : "#FFFFFF"} stopOpacity={isPorcelain ? "0.95" : "0.55"} />
          <stop offset="100%" stopColor={isPorcelain ? "#D9A8BC" : "#FFFFFF"} stopOpacity={isPorcelain ? "0.5" : "0.12"} />
        </linearGradient>
        <linearGradient id={veilId} x1="32" y1="20" x2="49" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isPorcelain ? "#E59AB2" : "#FFFFFF"} stopOpacity="0.92" />
          <stop offset="100%" stopColor={isPorcelain ? "#C96F8E" : "#FDEAF2"} stopOpacity="0.68" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="2" y="2" width="60" height="60" rx="16" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
        <circle cx="16" cy="12" r="28" fill={`url(#${pearlId})`} />
        <circle cx="52" cy="14" r="22" fill={`url(#${iceId})`} />
      </g>
      <rect x="2.625" y="2.625" width="58.75" height="58.75" rx="15" stroke={`url(#${rimId})`} strokeWidth="1.25" />
      <path
        d="M 14.5 20.5 Q 18.6 19.2 22.8 20.5 C 25.8 30.5 29.4 40.8 32 50 C 24.8 41.2 18.8 31.5 14.5 20.5 Z"
        fill={isPorcelain ? "#C96A8B" : "#FFFFFF"}
      />
      <path
        d="M 30.8 47.6 C 35.8 40.2 40.4 31.0 44.2 20.5 Q 46.8 19.5 49.5 20.5 C 45.4 31.4 39.4 41.2 32 50 Z"
        fill={`url(#${veilId})`}
      />
      <path
        d="M 33.2 12.8 Q 33.8 19.1 39.0 20.0 Q 33.8 20.9 33.2 27.2 Q 32.6 20.9 27.4 20.0 Q 32.6 19.1 33.2 12.8 Z"
        fill={isPorcelain ? "#D67393" : "#FFF9FB"}
      />
    </svg>
  );
}

export function VeylumiWordmark({
  height = 17,
  showGlint = true,
  className = "",
}: {
  height?: number;
  showGlint?: boolean;
  className?: string;
}) {
  const width = Number(((122 / 22) * height).toFixed(2));
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 122 22"
      fill="none"
      aria-hidden="true"
      className={className ? `vl-wordmark ${className}` : "vl-wordmark"}
    >
      {/* V */}
      <path d="M 1.0 3 H 3.2 L 8.42 16.03 L 13.65 3 H 14.8 L 8.2 19.2 H 7.6 Z" fill="currentColor" />
      {/* E */}
      <path
        d="M 19.8 3 H 30.3 V 4.1 H 21.8 V 10.4 H 28.8 V 11.45 H 21.8 V 17.9 H 30.5 V 19 H 19.8 Z"
        fill="currentColor"
      />
      {/* Y */}
      <path d="M 34.8 3 H 37.1 L 41.6 10.4 L 46.7 3 H 48.0 L 42.4 11.6 V 19 H 40.4 V 11.6 Z" fill="currentColor" />
      {/* L */}
      <path d="M 53.0 3 H 55.0 V 17.9 H 63.0 V 19 H 53.0 Z" fill="currentColor" />
      {/* U */}
      <path
        d="M 67.2 3 H 69.2 V 12.8 A 4.9 5.1 0 0 0 79.0 12.8 V 3 H 80.2 V 12.8 A 6.5 6.4 0 0 1 67.2 12.8 Z"
        fill="currentColor"
      />
      {/* M */}
      <path
        d="M 86.2 19 V 3 H 88.4 L 94.9 16.4 L 101.3 3 H 103.4 V 19 H 101.3 V 5.7 L 94.6 19 H 94.0 L 87.35 5.5 V 19 Z"
        fill="currentColor"
      />
      {/* I */}
      <path d="M 109.6 3 H 111.6 V 19 H 109.6 Z" fill="currentColor" />
      {showGlint ? (
        <path
          d="M 116.8 1.8 Q 117.15 4.8 120.0 5.2 Q 117.15 5.6 116.8 8.6 Q 116.45 5.6 113.6 5.2 Q 116.45 4.8 116.8 1.8 Z"
          fill="#D97C98"
        />
      ) : null}
    </svg>
  );
}

export function VeylumiLogo({
  size = "md",
  variant = "jewel",
  subtitle,
  showGlint = true,
  className = "",
}: {
  size?: VeylumiLogoSize;
  variant?: VeylumiMarkVariant;
  subtitle?: string;
  showGlint?: boolean;
  className?: string;
}) {
  const dims = LOGO_DIMENSIONS[size];

  return (
    <span className={className ? `vl-logo vl-logo--${size} ${className}` : `vl-logo vl-logo--${size}`} data-veylumi-logo>
      <VeylumiMark size={dims.mark} variant={variant} />
      <span className="vl-logo-stack">
        <VeylumiWordmark height={dims.wordmark} showGlint={showGlint} />
        {subtitle ? <span className="vl-subtitle">{subtitle}</span> : null}
      </span>
      <span className="v2-sr-only">Veylumi</span>
    </span>
  );
}
