import React from "react";

interface CineVaniLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}

export function CineVaniLogo({
  size = "md",
  showTagline = true,
}: CineVaniLogoProps) {
  const iconSize = size === "sm" ? 32 : size === "lg" ? 44 : 40;

  return (
    <div className="flex items-center gap-3">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="16" fill="#13151C" />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="14"
          stroke="#F5C518"
          strokeOpacity="0.38"
          strokeWidth="2"
        />
        {/* Film slate top bar */}
        <rect
          x="13"
          y="16"
          width="38"
          height="32"
          rx="6"
          stroke="#F5C518"
          strokeWidth="2.5"
        />
        <path
          d="M13 24H51"
          stroke="#F5C518"
          strokeOpacity="0.45"
          strokeWidth="2"
        />
        <path
          d="M21 16L25 24M31 16L35 24M41 16L45 24"
          stroke="#F5C518"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Vani (voice/dubbing) soundwave bars */}
        <rect x="24" y="31" width="3.5" height="9" rx="1.75" fill="#F97316" />
        <rect
          x="30.25"
          y="27.5"
          width="3.5"
          height="16"
          rx="1.75"
          fill="#F5C518"
        />
        <rect x="36.5" y="32" width="3.5" height="7" rx="1.75" fill="#F97316" />
      </svg>

      <div className="flex flex-col">
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg font-extrabold tracking-tight text-[#F4F1EA] sm:text-xl">
            Cine<span className="text-[#F5C518]">Vani</span>
          </span>
        </div>
        {showTagline ? (
          <p className="text-[11px] text-[#A6ADBB]">
            Hindi &amp; South Indian OTT Discovery · IMDb Linked
          </p>
        ) : null}
      </div>
    </div>
  );
}
