"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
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
    <div className="flex min-h-[100dvh] items-center justify-center bg-white px-5 py-8 text-[#1d1d1f]">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-[360px]"
      >
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-4 flex items-center -space-x-2">
            <img
              src="/logos/sovo-logo.jpg"
              alt="SOVO"
              className="h-11 w-11 rounded-full border-2 border-white bg-white object-cover shadow-sm"
            />
            <img
              src="/logos/strucureo-logo.png"
              alt="Strucureo"
              className="h-11 w-11 rounded-full border-2 border-white bg-white object-cover shadow-sm"
            />
          </div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
            SOVO × Strucureo
          </h1>
        </div>

        <button
          type="button"
          onClick={signInWithGoogle}
          className="flex h-[46px] w-full items-center justify-center gap-2.5 rounded-[12px] bg-[#1d1d1f] px-4 text-[14px] font-medium text-white transition hover:bg-black active:scale-[0.99]"
        >
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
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
          <span>Continue with Google</span>
        </button>

        <div className="my-5 flex items-center gap-3 text-[11px] text-[#86868b]">
          <div className="h-px flex-1 bg-[#e5e5ea]" />
          <span>or</span>
          <div className="h-px flex-1 bg-[#e5e5ea]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-2.5">
          {mode === "signup" && (
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="apple-input h-[46px] px-3.5 text-[14px]"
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
            placeholder="Email"
            className="apple-input h-[46px] px-3.5 text-[14px]"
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
            className="apple-input h-[46px] px-3.5 text-[14px]"
          />

          {error && (
            <p className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 flex h-[46px] w-full items-center justify-center rounded-[12px] bg-[#0071e3] text-[14px] font-medium text-white transition hover:bg-[#0077ed] disabled:opacity-60"
          >
            {submitting
              ? "Please wait..."
              : mode === "signin"
              ? "Sign In"
              : "Create Account"}
          </button>
        </form>

        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => {
              clearError();
              setMode(mode === "signin" ? "signup" : "signin");
            }}
            className="text-[13px] font-medium text-[#0066cc] hover:underline"
          >
            {mode === "signin" ? "Create client account" : "Back to sign in"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
