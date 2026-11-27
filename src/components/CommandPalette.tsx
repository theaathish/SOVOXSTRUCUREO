"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Building2,
  LayoutGrid,
  Search,
  UserCircle2,
  Users,
} from "lucide-react";
import type { Invoice, Project, Ticket } from "@/types/platform";

export type NavKey = "overview" | "projects" | "team" | "profile";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: NavKey) => void;
  projects: Project[];
  tickets: Ticket[];
  invoices: Invoice[];
  isAdmin: boolean;
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  projects,
  tickets,
  invoices,
  isAdmin,
}: CommandPaletteProps) {
  const [q, setQ] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const queryLower = q.trim().toLowerCase();

  const allNav: Array<{
    key: NavKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: "projects", label: "Clients & Projects", icon: Building2 },
    { key: "overview", label: "Overview", icon: LayoutGrid },
    ...(isAdmin
      ? [{ key: "team" as NavKey, label: "Team & Approvals", icon: Users }]
      : []),
    { key: "profile", label: "Account", icon: UserCircle2 },
  ];

  const quickNav = allNav.filter(
    (n) => !queryLower || n.label.toLowerCase().includes(queryLower)
  );

  const matchedProjects = projects
    .filter(
      (p) =>
        !queryLower ||
        p.name.toLowerCase().includes(queryLower) ||
        p.clientName.toLowerCase().includes(queryLower)
    )
    .slice(0, 4);

  const matchedTickets = tickets
    .filter(
      (t) =>
        !queryLower ||
        t.subject.toLowerCase().includes(queryLower) ||
        t.projectName.toLowerCase().includes(queryLower)
    )
    .slice(0, 3);

  const matchedInvoices = invoices
    .filter(
      (i) =>
        !queryLower ||
        i.title.toLowerCase().includes(queryLower) ||
        i.invoiceNumber.toLowerCase().includes(queryLower)
    )
    .slice(0, 3);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/35 px-4 pt-[14vh] backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -6 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-[14px] border border-[#d2d2d7] bg-white shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[#e5e5ea] px-4 py-3">
              <Search className="h-4 w-4 text-[#86868b]" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search..."
                className="flex-1 bg-transparent text-[14px] outline-none placeholder-[#86868b]"
              />
              <kbd className="rounded border border-[#d2d2d7] px-1.5 py-0.5 text-[10px] text-[#6e6e73]">
                ESC
              </kbd>
            </div>

            <div className="max-h-[340px] space-y-3 overflow-y-auto p-3">
              {quickNav.length > 0 && (
                <div>
                  {quickNav.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          onNavigate(item.key);
                          onClose();
                        }}
                        className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-left text-[13px] hover:bg-[#f5f5f7]"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-[#0071e3]" />
                          {item.label}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#86868b]" />
                      </button>
                    );
                  })}
                </div>
              )}

              {matchedProjects.length > 0 && (
                <div>
                  <p className="px-2 pb-1 text-[11px] font-medium text-[#86868b]">
                    Projects
                  </p>
                  {matchedProjects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onNavigate("projects");
                        onClose();
                      }}
                      className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-left text-[13px] hover:bg-[#f5f5f7]"
                    >
                      <span className="font-medium">{p.name}</span>
                      <span className="text-[12px] text-[#6e6e73]">
                        {p.clientName}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {matchedTickets.length > 0 && (
                <div>
                  <p className="px-2 pb-1 text-[11px] font-medium text-[#86868b]">
                    Tickets
                  </p>
                  {matchedTickets.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        onNavigate("projects");
                        onClose();
                      }}
                      className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-left text-[13px] hover:bg-[#f5f5f7]"
                    >
                      <span className="truncate pr-3">{t.subject}</span>
                      <span className="text-[12px] text-[#6e6e73]">
                        {t.slaHours}h
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {matchedInvoices.length > 0 && (
                <div>
                  <p className="px-2 pb-1 text-[11px] font-medium text-[#86868b]">
                    Invoices
                  </p>
                  {matchedInvoices.map((inv) => (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => {
                        onNavigate("projects");
                        onClose();
                      }}
                      className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-left text-[13px] hover:bg-[#f5f5f7]"
                    >
                      <span className="truncate pr-3">
                        {inv.invoiceNumber} — {inv.title}
                      </span>
                      <span className="capitalize text-[12px] text-[#6e6e73]">
                        {inv.status}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
