"use client";

import React from "react";

interface BrandLockupProps {
  variant?: "sidebar" | "hero" | "invoice";
}

export function BrandLockup({ variant = "sidebar" }: BrandLockupProps) {
  if (variant === "invoice") {
    return (
      <div className="flex items-center gap-2.5">
        <div className="flex items-center -space-x-1.5">
          <img
            src="/logos/sovo-logo.jpg"
            alt="SOVO — Society Of Visual Originators"
            className="h-7 w-7 rounded-full border border-white/25 bg-white object-cover shadow-xs"
          />
          <img
            src="/logos/strucureo-logo.png"
            alt="Strucureo Engineering Studio"
            className="h-7 w-7 rounded-full border border-white/25 bg-white object-cover shadow-xs"
          />
        </div>
        <span className="text-[10px] font-semibold tracking-[0.18em] text-white/65 uppercase">
          SOVO × STRUCUREO
        </span>
      </div>
    );
  }

  if (variant === "hero") {
    return (
      <div className="flex items-center gap-3.5">
        <div className="flex items-center gap-2">
          <img
            src="/logos/sovo-logo.jpg"
            alt="SOVO — Society Of Visual Originators"
            className="h-10 w-10 rounded-2xl border border-black/10 bg-white object-cover shadow-xs"
          />
          <span className="text-xs font-medium text-[#86868b]">×</span>
          <img
            src="/logos/strucureo-logo.png"
            alt="Strucureo Engineering Studio"
            className="h-10 w-10 rounded-2xl border border-black/10 bg-white object-cover shadow-xs"
          />
        </div>
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-[#1d1d1f]">
            SOVO × STRUCUREO
          </p>
          <p className="text-[11px] text-[#6e6e73]">
            Society Of Visual Originators &amp; Engineering Studio
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex shrink-0 items-center -space-x-2">
        <img
          src="/logos/sovo-logo.jpg"
          alt="SOVO"
          className="h-8 w-8 rounded-full border-2 border-white bg-white object-cover shadow-xs dark:border-[#111114]"
        />
        <img
          src="/logos/strucureo-logo.png"
          alt="Strucureo"
          className="h-8 w-8 rounded-full border-2 border-white bg-white object-cover shadow-xs dark:border-[#111114]"
        />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-semibold tracking-[0.13em]">
          SOVO × STRUCUREO
        </p>
        <p className="truncate text-[10px] text-[#6e6e73] dark:text-[#86868b]">
          Joint Enterprise OS
        </p>
      </div>
    </div>
  );
}
