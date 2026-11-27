"use client";

import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { Clock, ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function PendingApprovalGate() {
  const { firebaseUser, profile, logout } = useAuth();

  useEffect(() => {
    document.title = "Pending Approval — SOVO × Strucureo";
  }, []);

  if (!profile) return null;

  const avatarUrl = profile.photoURL || firebaseUser?.photoURL || null;
  const rejected = profile.approvalStatus === "rejected";

  return (
    <div className="flex min-h-screen flex-col justify-between bg-white text-[#1d1d1f]">
      <header className="sticky top-0 z-20 border-b border-[#e5e5ea] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-[54px] max-w-[980px] items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/logos/sovo-logo.jpg"
              alt="SOVO"
              className="h-6 w-6 rounded-full border border-[#e5e5ea] object-cover"
            />
            <img
              src="/logos/strucureo-logo.png"
              alt="Strucureo"
              className="h-6 w-6 rounded-full border border-[#e5e5ea] object-cover"
            />
            <span className="ml-0.5 text-[19px] font-semibold tracking-[-0.02em]">
              SOVO × Strucureo
            </span>
          </div>

          <button
            type="button"
            onClick={logout}
            className="rounded-full bg-[#0071e3] px-3.5 py-1 text-[12px] font-normal text-white hover:bg-[#0077ed]"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="flex w-full flex-col items-center"
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="h-20 w-20 rounded-full border border-[#e5e5ea] object-cover shadow-xs"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#1d1d1f] text-2xl font-semibold text-white">
              {profile.displayName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#e5e5ea] bg-[#fbfbfd] px-3 py-1 text-[12px] font-medium text-[#6e6e73]">
            {rejected ? (
              <>
                <ShieldAlert className="h-3.5 w-3.5 text-red-500" />
                <span>Access Declined</span>
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5 text-[#0071e3]" />
                <span>Waiting for Approval</span>
              </>
            )}
          </div>

          <h1 className="mt-4 text-[28px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
            {rejected
              ? "Your access request wasn't approved"
              : `Hi ${profile.displayName.split(" ")[0]}, you're in the queue.`}
          </h1>

          <p className="mt-2 text-[14px] leading-relaxed text-[#6e6e73]">
            {rejected
              ? "Please contact your SOVO or Strucureo project lead if you believe this is a mistake."
              : "Your account is registered and waiting for SOVO or Strucureo to approve and link your client workspace. This page will unlock automatically the moment you're approved."}
          </p>

          <div className="apple-card mt-7 w-full p-4 text-left">
            <p className="text-[11px] font-medium text-[#86868b]">
              Signed in as
            </p>
            <p className="mt-0.5 text-[14px] font-semibold text-[#1d1d1f]">
              {profile.displayName}
            </p>
            <p className="text-[13px] text-[#6e6e73]">{profile.email}</p>
          </div>
        </motion.div>
      </main>

      <footer className="border-t border-[#e5e5ea] bg-[#f5f5f7] py-4 text-[12px] text-[#6e6e73]">
        <div className="mx-auto flex max-w-[980px] items-center justify-between px-6">
          <span>Copyright © {new Date().getFullYear()} SOVO × Strucureo.</span>
          <span>sovo.in · strucureo.com</span>
        </div>
      </footer>
    </div>
  );
}
