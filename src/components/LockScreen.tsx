"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Fingerprint, RefreshCw, Sparkles, Unlock } from "lucide-react";
import {
  isPasskeySupported,
  registerPasskey,
  verifyPasskey,
} from "@/lib/passkey";

interface LockScreenProps {
  open: boolean;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  passkeyId: string | null;
  onSavePasskey: (credentialId: string) => void;
  onUnlock: () => void;
  onSignOut: () => void;
}

const LANDSCAPES = [
  {
    name: "Yosemite Valley",
    base: "https://images.unsplash.com/photo-1426604966848-d7adac402bff",
  },
  {
    name: "Dolomites Sunrise",
    base: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4",
  },
  {
    name: "Big Sur Coast",
    base: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05",
  },
  {
    name: "Swiss Alps",
    base: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b",
  },
  {
    name: "Banff Emerald Lake",
    base: "https://images.unsplash.com/photo-1439853949127-fa647821eba0",
  },
  {
    name: "Patagonia Peaks",
    base: "https://images.unsplash.com/photo-1519681393784-d120267933ba",
  },
  {
    name: "Iceland Aurora",
    base: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7",
  },
  {
    name: "Monterey Cliffs",
    base: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e",
  },
  {
    name: "Nordic Fjord",
    base: "https://images.unsplash.com/photo-1472214103451-9374bd1c798e",
  },
  {
    name: "Alpine Lake Dawn",
    base: "https://images.unsplash.com/photo-1501785888041-af3ef285b470",
  },
  {
    name: "Sonoma Golden Hills",
    base: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429",
  },
  {
    name: "Mountain Twilight",
    base: "https://images.unsplash.com/photo-1454496522488-7a8e488e8606",
  },
];

function buildWallpaperUrl(base: string, width = 3840) {
  return `${base}?auto=format&fit=crop&w=${width}&q=95`;
}

function buildWallpaperSrcSet(base: string) {
  return [
    `${buildWallpaperUrl(base, 1920)} 1920w`,
    `${buildWallpaperUrl(base, 2560)} 2560w`,
    `${buildWallpaperUrl(base, 3840)} 3840w`,
  ].join(", ");
}

export function LockScreen({
  open,
  displayName,
  email,
  avatarUrl,
  passkeyId,
  onSavePasskey,
  onUnlock,
  onSignOut,
}: LockScreenProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [landscapeIndex, setLandscapeIndex] = useState<number>(() =>
    Math.floor(Math.random() * LANDSCAPES.length)
  );
  const [verifying, setVerifying] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [blurActive, setBlurActive] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    setSupported(isPasskeySupported());
  }, []);

  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [open]);

  useEffect(() => {
    if (open) {
      setLandscapeIndex(Math.floor(Math.random() * LANDSCAPES.length));
      setErrorText(null);
      setVerifying(false);
    }
  }, [open]);

  const currentLandscape = LANDSCAPES[landscapeIndex];
  const wallpaperUrl = buildWallpaperUrl(currentLandscape.base, 3840);
  const wallpaperSrcSet = buildWallpaperSrcSet(currentLandscape.base);

  // Preload next 4K landscape for instant switching
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const next = LANDSCAPES[(landscapeIndex + 1) % LANDSCAPES.length];
    const preload = new window.Image();
    preload.src = buildWallpaperUrl(next.base, 2560);
  }, [open, landscapeIndex]);

  const cycleWallpaper = () => {
    setLandscapeIndex((i) => (i + 1) % LANDSCAPES.length);
  };

  const handlePasskeyAction = async () => {
    if (!supported) {
      onUnlock();
      return;
    }

    setVerifying(true);
    setErrorText(null);
    try {
      if (passkeyId) {
        const ok = await verifyPasskey(passkeyId);
        if (ok) onUnlock();
      } else {
        const newId = await registerPasskey(email, displayName);
        onSavePasskey(newId);
        onUnlock();
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Passkey verification failed.";
      setErrorText(msg);
    } finally {
      setVerifying(false);
    }
  };

  const timeStr = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const dateStr = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] flex h-[100dvh] flex-col items-center justify-between overflow-hidden bg-[#0a0a0d] text-white select-none"
        >
          {/* 4K Scenic Landscape Wallpaper */}
          <motion.img
            key={wallpaperUrl}
            src={wallpaperUrl}
            srcSet={wallpaperSrcSet}
            sizes="100vw"
            fetchPriority="high"
            decoding="async"
            alt={currentLandscape.name}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />

          {/* Optional Apple Frosted Glass Blur & Subtle Vignette */}
          <div
            className={`pointer-events-none absolute inset-0 transition-all duration-500 ${
              blurActive ? "bg-black/25 backdrop-blur-[10px]" : "bg-black/10"
            }`}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/45" />

          {/* Top Bar */}
          <div className="relative z-10 flex w-full items-center justify-between px-4 py-4 text-[12px] text-white/85 sm:px-6">
            <div className="flex items-center gap-2">
              <img
                src="/logos/sovo-logo.jpg"
                alt="SOVO"
                className="h-5 w-5 rounded-full border border-white/30 object-cover"
              />
              <img
                src="/logos/strucureo-logo.png"
                alt="Strucureo"
                className="h-5 w-5 rounded-full border border-white/30 object-cover"
              />
              <span className="hidden font-medium tracking-wide sm:inline">
                SOVO × Strucureo
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBlurActive((b) => !b)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium backdrop-blur-md transition hover:bg-white/20"
              >
                <Sparkles className="h-3 w-3" />
                {blurActive ? "Clear" : "Blur"}
              </button>
              <button
                type="button"
                onClick={cycleWallpaper}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium backdrop-blur-md transition hover:bg-white/20"
              >
                <RefreshCw className="h-3 w-3" />
                Landscape
              </button>
            </div>
          </div>

          {/* Giant macOS Clock */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.45 }}
            className="relative z-10 mt-2 flex flex-col items-center text-center"
          >
            <p className="text-[17px] font-medium tracking-tight text-white/90 drop-shadow-sm sm:text-[22px]">
              {dateStr}
            </p>
            <h1 className="mt-1 text-[64px] font-bold leading-none tracking-[-0.04em] text-white/95 drop-shadow-md tabular-nums sm:text-[104px]">
              {timeStr}
            </h1>
          </motion.div>

          {/* Bottom Apple Passkey Unlock Capsule */}
          <div className="relative z-10 mb-14 flex w-full max-w-[300px] flex-col items-center px-4 text-center">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-full border-2 border-white/50 object-cover shadow-lg"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/40 bg-white/20 text-xl font-semibold text-white backdrop-blur-md">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}

            <p className="mt-3 text-[16px] font-semibold tracking-tight text-white drop-shadow-sm">
              {displayName}
            </p>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={verifying}
              onClick={handlePasskeyAction}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/20 px-6 py-2.5 text-[13px] font-medium text-white shadow-lg backdrop-blur-xl transition hover:bg-white/30 disabled:opacity-60"
            >
              {supported ? (
                <>
                  <Fingerprint className="h-4 w-4" />
                  <span>
                    {verifying
                      ? "Verifying..."
                      : passkeyId
                      ? "Unlock with Passkey"
                      : "Set Up Passkey"}
                  </span>
                </>
              ) : (
                <>
                  <Unlock className="h-4 w-4" />
                  <span>Tap to Unlock</span>
                </>
              )}
            </motion.button>

            {errorText ? (
              <p className="mt-2.5 text-[11px] font-medium text-red-200">
                {errorText}
              </p>
            ) : (
              <p className="mt-2.5 text-[11px] text-white/70">
                {supported
                  ? passkeyId
                    ? "Touch ID, Face ID, or device passkey"
                    : "Register Touch ID / Face ID for this device"
                  : "Passkey requires HTTPS (Vercel) or localhost"}
              </p>
            )}

            <button
              type="button"
              onClick={onSignOut}
              className="mt-4 text-[11px] text-white/65 underline-offset-2 hover:text-white hover:underline"
            >
              Sign out
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
