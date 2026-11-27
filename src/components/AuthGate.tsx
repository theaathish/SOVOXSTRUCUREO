"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function AuthGate() {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, error, clearError } =
    useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "signin") {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(name, email, password);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col justify-between bg-white text-[#1d1d1f]">
      {/* Exact account.apple.com Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#e5e5ea] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-[980px] items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <img
              src="/logos/sovo-logo.jpg"
              alt="SOVO"
              className="h-6 w-6 shrink-0 rounded-full border border-[#e5e5ea] object-cover"
            />
            <img
              src="/logos/strucureo-logo.png"
              alt="Strucureo"
              className="h-6 w-6 shrink-0 rounded-full border border-[#e5e5ea] object-cover"
            />
            <span className="ml-0.5 truncate text-[16px] font-semibold tracking-[-0.02em] text-[#1d1d1f] sm:text-[19px]">
              SOVO × Strucureo
            </span>
          </div>

          <div className="flex items-center gap-5 text-[12px]">
            <button
              type="button"
              onClick={() => {
                clearError();
                setMode("signin");
              }}
              className={
                mode === "signin"
                  ? "text-[#86868b]"
                  : "text-[#1d1d1f] hover:text-[#0066cc]"
              }
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                clearError();
                setMode("signup");
              }}
              className={
                mode === "signup"
                  ? "text-[#86868b]"
                  : "text-[#1d1d1f] hover:text-[#0066cc]"
              }
            >
              Create Account
            </button>
          </div>
        </div>
      </header>

      {/* Centered Apple Account Sign-In Canvas */}
      <main className="mx-auto flex w-full max-w-[460px] flex-1 flex-col items-center justify-center px-6 py-14">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex w-full flex-col items-center text-center"
        >
          {/* Apple-inspired Minimal Brand Halo */}
          <div className="relative mb-6 flex h-[112px] w-[112px] items-center justify-center rounded-full border border-[#e5e5ea] bg-[#fbfbfd]">
            <div className="flex items-center -space-x-2.5">
              <img
                src="/logos/sovo-logo.jpg"
                alt="SOVO"
                className="h-12 w-12 rounded-full border-2 border-white bg-white object-cover shadow-sm"
              />
              <img
                src="/logos/strucureo-logo.png"
                alt="Strucureo"
                className="h-12 w-12 rounded-full border-2 border-white bg-white object-cover shadow-sm"
              />
            </div>
          </div>

          <h1 className="text-[32px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
            {mode === "signin" ? "SOVO × Strucureo" : "Create Client Account"}
          </h1>
          <p className="mt-1.5 text-[15px] text-[#6e6e73]">
            {mode === "signin"
              ? "Manage your mutual projects, tickets, billing, and AMC"
              : "New accounts open directly in Client Portal access"}
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-8 w-full space-y-3 text-left"
          >
            {mode === "signup" && (
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="apple-input h-[52px] px-4 text-[15px] placeholder-[#86868b]"
              />
            )}

            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                clearError();
                setEmail(e.target.value);
              }}
              placeholder="Email Address"
              className="apple-input h-[52px] px-4 text-[15px] placeholder-[#86868b]"
            />

            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => {
                clearError();
                setPassword(e.target.value);
              }}
              placeholder="Password"
              className="apple-input h-[52px] px-4 text-[15px] placeholder-[#86868b]"
            />

            {error && (
              <p className="rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-600">
                {error}
              </p>
            )}

            <p className="pt-2 text-[11px] leading-[1.45] text-[#6e6e73]">
              Your account information is used to sign you in securely and sync
              projects, support responses, and concierge invoices across SOVO
              and Strucureo.
            </p>

            <div className="grid grid-cols-1 gap-2.5 pt-3 sm:grid-cols-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex h-[44px] items-center justify-center gap-1.5 rounded-[10px] bg-[#0071e3] px-4 text-[14px] font-medium text-white transition hover:bg-[#0077ed] disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? "Signing in..."
                    : mode === "signin"
                    ? "Continue"
                    : "Create Account"}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={signInWithGoogle}
                className="flex h-[44px] items-center justify-center gap-2 rounded-[10px] bg-[#1d1d1f] px-4 text-[14px] font-medium text-white transition hover:bg-black"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                <span>Sign in with Google</span>
              </button>
            </div>
          </form>
        </motion.div>
      </main>

      {/* Subtle Apple Footer */}
      <footer className="border-t border-[#e5e5ea] bg-[#f5f5f7] py-4 text-[12px] text-[#6e6e73]">
        <div className="mx-auto flex max-w-[980px] flex-wrap items-center justify-between gap-2 px-6">
          <span>
            Copyright © {new Date().getFullYear()} SOVO × Strucureo. All rights
            reserved.
          </span>
          <span>sovo.in · strucureo.com · India</span>
        </div>
      </footer>
    </div>
  );
}
