import React from "react";

interface SMGarmentsLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export default function SMGarmentsLogo({ className = "", size = "md" }: SMGarmentsLogoProps) {
  const sizeClasses = {
    sm: "h-[60px] w-[60px]",
    md: "h-20 w-20",
    lg: "h-28 w-28",
  };

  return (
    <div className={`flex flex-col items-center justify-center text-center ${className}`} id="sm-garments-logo-container">
      {/* Golden Crown Monogram SVG */}
      <svg
        className={`${sizeClasses[size]} drop-shadow-sm`}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        id="sm-garments-logo-svg"
      >
        <defs>
          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#DFBA73" />
            <stop offset="50%" stopColor="#C5A059" />
            <stop offset="100%" stopColor="#926E30" />
          </linearGradient>
          <linearGradient id="innerGold" x1="100%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#876426" />
            <stop offset="100%" stopColor="#F5D797" />
          </linearGradient>
        </defs>

        {/* Crown at top */}
        <path
          d="M32 30L41 38L50 25L59 38L68 30L63 46H37L32 30Z"
          fill="url(#goldGrad)"
        />
        
        {/* Crown Base Dots */}
        <circle cx="32" cy="28" r="2" fill="url(#innerGold)" />
        <circle cx="50" cy="23" r="2" fill="url(#innerGold)" />
        <circle cx="68" cy="28" r="2" fill="url(#innerGold)" />

        {/* Monogram Circle / Laurel Leaves style */}
        <circle
          cx="50"
          cy="58"
          r="26"
          stroke="url(#goldGrad)"
          strokeWidth="3.5"
          strokeDasharray="4 2"
          fill="none"
        />

        {/* Outer wreath rings */}
        <path
          d="M20 58C20 41.4315 33.4315 28 50 28M50 88C33.4315 88 20 74.5685 20 58"
          stroke="url(#innerGold)"
          strokeWidth="1.5"
          fill="none"
        />
        <path
          d="M80 58C80 41.4315 66.5685 28 50 28M50 88C66.5685 88 80 74.5685 80 58"
          stroke="url(#innerGold)"
          strokeWidth="1.5"
          fill="none"
        />

        {/* Elegant SM monogram letters in the center */}
        <text
          x="50"
          y="66"
          fontFamily="'Playfair Display', 'Georgia', serif"
          fontSize="22"
          fontWeight="bold"
          fill="url(#goldGrad)"
          textAnchor="middle"
          letterSpacing="-1"
        >
          SM
        </text>
      </svg>

      <span
        className={`font-serif text-[#C5A059] font-semibold uppercase select-none ${
          size === "sm"
            ? "text-xs sm:text-[13px] tracking-[0.2em] mt-1"
            : size === "md"
            ? "text-xs sm:text-sm tracking-[0.25em] mt-1"
            : "text-lg sm:text-xl tracking-[0.25em] mt-2"
        }`}
        style={{ fontFamily: "'Playfair Display', 'Times New Roman', serif" }}
        id="sm-garments-text"
      >
        S M Garments
      </span>
    </div>
  );
}
