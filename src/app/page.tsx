"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import { AuthGate } from "@/components/AuthGate";
import { PendingApprovalGate } from "@/components/PendingApprovalGate";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export default function HomePage() {
  const { firebaseUser, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#0071e3] border-t-transparent" />
          <p className="text-[13px] text-[#6e6e73]">Loading SOVO × Strucureo…</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !profile) {
    return <AuthGate />;
  }

  if (profile.approvalStatus !== "approved") {
    return <PendingApprovalGate />;
  }

  return <WorkspaceShell />;
}
