"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Lock, RefreshCw, Sparkles } from "lucide-react";

interface LockScreenProps {
  open: boolean;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  passcode: string | null;
  onSetPasscode: (pin: string) => void;
  onUnlock: () => void;
  onSignOut: () => void;
}

const LANDSCAPE_SEEDS = [
  "sonoma-valley-hills",
  "yosemite-el-capitan-dawn",
  "big-sur-coast-aerial",
  "iceland-aurora-mountains",
  "dolomites-alps-sunrise",
  "patagonia-glacier-lake",
  "swiss-alps-snow-peak",
  "nordic-fjord-twilight",
  "monterey-ocean-cliffs",
  "kyoto-misty-mountains",
  "sahara-dunes-golden",
  "banff-emerald-lake",
];

function buildWallpaperUrl(seed: string) {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/1920/1080`;
}

export function LockScreen({
  open,
  displayName,
  avatarUrl,
  passcode,
  onSetPasscode,
  onUnlock,
  onSignOut,
}: LockScreenProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [seedIndex, setSeedIndex] = useState<number>(() =>
    Math.floor(Math.random() * LANDSCAPE_SEEDS.length)
  );
  const [customSeed, setCustomSeed] = useState<string | null>(null);
  const [inputPin, setInputPin] = useState("");
  const [errorShake, setErrorShake] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [blurActive, setBlurActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [open]);

  // Pick a fresh random landscape each time the lock screen opens
  useEffect(() => {
    if (open) {
      setCustomSeed(`landscape-${Date.now()}-${Math.floor(Math.random() * 999)}`);
      setInputPin("");
      setErrorText(null);
    }
  }, [open]);

  const wallpaperUrl = buildWallpaperUrl(
    customSeed || LANDSCAPE_SEEDS[seedIndex]
  );

  const cycleWallpaper = () => {
    setSeedIndex((i) => (i + 1) % LANDSCAPE_SEEDS.length);
    setCustomSeed(`scenic-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputPin.trim();

    if (!passcode) {
      // First-time browser passcode setup or instant unlock if left blank
      if (cleaned.length > 0 && cleaned.length < 4) {
        setErrorText("Use at least 4 characters or leave blank to unlock.");
        setErrorShake(true);
        setTimeout(() => setErrorShake(false), 450);
        return;
      }
      if (cleaned.length >= 4) {
        onSetPasscode(cleaned);
      }
      onUnlock();
      return;
    }

    if (cleaned === passcode) {
      setErrorText(null);
      setInputPin("");
      onUnlock();
    } else {
      setErrorText("Incorrect passcode");
      setInputPin("");
      setErrorShake(true);
      setTimeout(() => setErrorShake(false), 450);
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
          {/* Random Scenic Landscape Wallpaper */}
          <motion.img
            key={wallpaperUrl}
            src={wallpaperUrl}
            alt="Landscape screensaver"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />

          {/* Apple Frosted Glass Blur & Atmospheric Vignette */}
          <div
            className={`pointer-events-none absolute inset-0 transition-all duration-500 ${
              blurActive
                ? "bg-black/28 backdrop-blur-[10px]"
                : "bg-black/15 backdrop-blur-[2px]"
            }`}
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/55" />

          {/* Top Controls (macOS Menu Bar Style) */}
          <div className="relative z-10 flex w-full items-center justify-between px-6 py-4 text-[12px] text-white/85">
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
              <span className="font-medium tracking-wide">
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
                {blurActive ? "Clear View" : "Blur Glass"}
              </button>
              <button
                type="button"
                onClick={cycleWallpaper}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium backdrop-blur-md transition hover:bg-white/20"
              >
                <RefreshCw className="h-3 w-3" />
                New Landscape
              </button>
            </div>
          </div>

          {/* Center-Top macOS Sonoma Giant Clock */}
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

          {/* Bottom macOS User Unlock Capsule */}
          <motion.div
            animate={errorShake ? { x: [-8, 8, -6, 6, 0] } : { x: 0 }}
            transition={{ duration: 0.35 }}
            className="relative z-10 mb-14 flex w-full max-w-[300px] flex-col items-center px-4 text-center"
          >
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

            <form onSubmit={handleSubmit} className="mt-3.5 w-full">
              <div className="flex items-center rounded-full border border-white/25 bg-white/18 p-1 pl-4 shadow-lg backdrop-blur-xl">
                <Lock className="mr-2 h-3.5 w-3.5 shrink-0 text-white/70" />
                <input
                  type="password"
                  autoFocus
                  value={inputPin}
                  onChange={(e) => {
                    setErrorText(null);
                    setInputPin(e.target.value);
                  }}
                  placeholder={
                    passcode ? "Enter Passcode" : "Set PIN or press Enter"
                  }
                  className="w-full bg-transparent text-[13px] text-white placeholder-white/65 outline-none"
                />
                <button
                  type="submit"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/25 text-white transition hover:bg-white/35"
                  title="Unlock"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>

            {errorText ? (
              <p className="mt-2 text-[11px] font-medium text-red-200">
                {errorText}
              </p>
            ) : (
              <p className="mt-2.5 text-[11px] text-white/70">
                {passcode
                  ? "Enter browser passcode to unlock"
                  : "Enter a 4+ digit PIN to save, or press Enter to unlock"}
              </p>
            )}

            <button
              type="button"
              onClick={onSignOut}
              className="mt-4 text-[11px] text-white/65 underline-offset-2 hover:text-white hover:underline"
            >
              Switch account or Sign out
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
