"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, GitCommitHorizontal, Globe } from "lucide-react";
import { isPartner } from "@/lib/rbac";
import type {
  ClientRecord,
  Invoice,
  Project,
  TaskItem,
  Ticket,
  UserProfile,
} from "@/types/platform";

interface OverviewDashboardProps {
  profile: UserProfile;
  clients: ClientRecord[];
  projects: Project[];
  tasks: TaskItem[];
  tickets: Ticket[];
  invoices: Invoice[];
  onOpenProjects: () => void;
}

const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

function formatShortDate(raw?: string) {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function cleanDomain(url?: string) {
  if (!url) return "";
  return url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
}

function MiniRing({ value, size = 38 }: { value: number; size?: number }) {
  const stroke = 3;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, value));
  const offset = circ - (pct / 100) * circ;
  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#e5e5ea"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#0071e3"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <span className="absolute text-[10px] font-semibold text-[#1d1d1f] tabular-nums">
        {pct}%
      </span>
    </div>
  );
}

export function OverviewDashboard({
  profile,
  clients,
  projects,
  tasks,
  tickets,
  invoices,
  onOpenProjects,
}: OverviewDashboardProps) {
  const partner = isPartner(profile.role);

  // Only include tasks/tickets/invoices tied to active projects so deleted demo items never pollute stats
  const activeProjectIds = useMemo(
    () => new Set(projects.map((p) => p.id)),
    [projects]
  );

  const liveTasks = useMemo(
    () => tasks.filter((t) => activeProjectIds.has(t.projectId)),
    [tasks, activeProjectIds]
  );
  const liveTickets = useMemo(
    () => tickets.filter((t) => activeProjectIds.has(t.projectId)),
    [tickets, activeProjectIds]
  );
  const liveInvoices = useMemo(
    () => invoices.filter((i) => activeProjectIds.has(i.projectId)),
    [invoices, activeProjectIds]
  );

  const metrics = useMemo(() => {
    const clientEmails = new Set<string>();
    clients.forEach((c) => clientEmails.add(c.email.toLowerCase()));
    projects.forEach((p) => {
      if (p.clientEmail) clientEmails.add(p.clientEmail.toLowerCase());
    });

    const totalBilled = liveInvoices.reduce((s, i) => s + i.amount, 0);
    const totalCollected = liveInvoices.reduce(
      (s, i) => s + (i.status === "paid" ? i.amount : i.paidAmount || 0),
      0
    );
    const totalOutstanding = Math.max(0, totalBilled - totalCollected);
    const collectionPct =
      totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 100;

    const strucureoShare = liveInvoices.reduce((s, i) => {
      const paid = i.status === "paid" ? i.amount : i.paidAmount || 0;
      return s + Math.round((paid * (i.strucureoSplitPercent || 0)) / 100);
    }, 0);
    const sovoShare = liveInvoices.reduce((s, i) => {
      const paid = i.status === "paid" ? i.amount : i.paidAmount || 0;
      return s + Math.round((paid * (i.sovoSplitPercent || 0)) / 100);
    }, 0);

    const strucureoPct =
      totalCollected > 0
        ? Math.round((strucureoShare / totalCollected) * 100)
        : 60;
    const sovoPct = totalCollected > 0 ? 100 - strucureoPct : 40;

    const doneTasks = liveTasks.filter((t) => t.status === "done").length;
    const taskPct =
      liveTasks.length > 0
        ? Math.round((doneTasks / liveTasks.length) * 100)
        : 100;

    const resolvedTickets = liveTickets.filter(
      (t) => t.status === "resolved"
    ).length;
    const openTickets = liveTickets.length - resolvedTickets;
    const ticketPct =
      liveTickets.length > 0
        ? Math.round((resolvedTickets / liveTickets.length) * 100)
        : 100;

    return {
      clientCount: clientEmails.size,
      totalBilled,
      totalCollected,
      totalOutstanding,
      collectionPct,
      strucureoShare,
      sovoShare,
      strucureoPct,
      sovoPct,
      doneTasks,
      taskPct,
      resolvedTickets,
      openTickets,
      ticketPct,
    };
  }, [clients, projects, liveTasks, liveTickets, liveInvoices]);

  const recentCommits = useMemo(() => {
    type CommitEntry = {
      id: string;
      title: string;
      meta: string;
      status: string;
      tone: "emerald" | "blue" | "amber";
      dateLabel: string;
      sortTime: number;
    };

    const items: CommitEntry[] = [];

    liveInvoices.forEach((inv) => {
      const dt = inv.paidAt || inv.createdAt || inv.dueDate;
      items.push({
        id: `inv-${inv.id}`,
        title: `${inv.invoiceNumber} · ${formatINR(inv.amount)}`,
        meta: inv.projectName,
        status: inv.status === "paid" ? "Settled" : inv.status,
        tone: inv.status === "paid" ? "emerald" : "amber",
        dateLabel: formatShortDate(dt),
        sortTime: new Date(dt).getTime() || 0,
      });
    });

    liveTasks.forEach((task) => {
      const dt = task.dueDate || task.createdAt;
      items.push({
        id: `tsk-${task.id}`,
        title: task.title,
        meta: `${task.projectName} · ${task.assigneeOrg.toUpperCase()}`,
        status:
          task.status === "done"
            ? task.clientSignOff
              ? "Signed"
              : "Done"
            : task.status.replace("_", " "),
        tone: task.status === "done" ? "emerald" : "blue",
        dateLabel: formatShortDate(dt),
        sortTime: new Date(dt).getTime() || 0,
      });
    });

    liveTickets.forEach((tkt) => {
      items.push({
        id: `tkt-${tkt.id}`,
        title: tkt.subject,
        meta: `${tkt.projectName} · Support`,
        status: tkt.status === "resolved" ? "Resolved" : "Open",
        tone: tkt.status === "resolved" ? "emerald" : "amber",
        dateLabel: formatShortDate(tkt.createdAt),
        sortTime: new Date(tkt.createdAt).getTime() || 0,
      });
    });

    return items.sort((a, b) => b.sortTime - a.sortTime).slice(0, 6);
  }, [liveInvoices, liveTasks, liveTickets]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[#1d1d1f] sm:text-[28px]">
            Overview
          </h1>
          <p className="text-[13px] text-[#6e6e73]">
            {metrics.clientCount}{" "}
            {metrics.clientCount === 1 ? "client" : "clients"} ·{" "}
            {projects.length} {projects.length === 1 ? "project" : "projects"}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenProjects}
          className="inline-flex items-center gap-1 rounded-full bg-[#0071e3] px-3.5 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#0077ed]"
        >
          Clients
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 3 Minimal Apple KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="apple-card p-5">
          <p className="text-[12px] font-medium text-[#6e6e73]">Revenue</p>
          <p className="mt-1.5 text-[26px] font-semibold tracking-[-0.03em] text-[#1d1d1f] tabular-nums">
            {formatINR(metrics.totalCollected)}
          </p>
          <p className="mt-1 text-[12px] text-[#6e6e73] tabular-nums">
            {metrics.totalOutstanding === 0
              ? "100% settled"
              : `${formatINR(metrics.totalOutstanding)} due`}
          </p>
        </div>

        <div className="apple-card p-5">
          <p className="text-[12px] font-medium text-[#6e6e73]">Delivery</p>
          <p className="mt-1.5 text-[26px] font-semibold tracking-[-0.03em] text-[#1d1d1f] tabular-nums">
            {metrics.doneTasks}/{liveTasks.length}
          </p>
          <p className="mt-1 text-[12px] text-[#6e6e73] tabular-nums">
            {metrics.taskPct}% tasks shipped
          </p>
        </div>

        <div className="apple-card p-5">
          <p className="text-[12px] font-medium text-[#6e6e73]">Support</p>
          <p className="mt-1.5 text-[26px] font-semibold tracking-[-0.03em] text-[#1d1d1f] tabular-nums">
            {metrics.openTickets === 0 ? "Clear" : `${metrics.openTickets} open`}
          </p>
          <p className="mt-1 text-[12px] text-[#6e6e73] tabular-nums">
            {metrics.resolvedTickets} resolved
          </p>
        </div>
      </div>

      {/* Single Clean Apple Business Visualizer Card (Zero Overflow) */}
      <div className="apple-card grid gap-6 p-5 sm:grid-cols-2 sm:divide-x sm:divide-[#e5e5ea]">
        {/* Left: Revenue Split Bar */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[#1d1d1f]">
              {partner ? "Partner Split" : "Billing"}
            </span>
            <span className="text-[12px] font-medium text-emerald-700 tabular-nums">
              {metrics.collectionPct}% settled
            </span>
          </div>

          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#f0f0f5]">
            {partner ? (
              <>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${metrics.strucureoPct}%` }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full bg-[#0071e3]"
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${metrics.sovoPct}%` }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full bg-[#5856d6]"
                />
              </>
            ) : (
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${metrics.collectionPct}%` }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="h-full bg-emerald-500"
              />
            )}
          </div>

          {partner ? (
            <div className="flex items-center justify-between text-[12px] tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-[#1d1d1f]">
                <span className="h-2 w-2 rounded-full bg-[#0071e3]" />
                Strucureo{" "}
                <strong>{formatINR(metrics.strucureoShare)}</strong>
                <span className="text-[#6e6e73]">({metrics.strucureoPct}%)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#1d1d1f]">
                <span className="h-2 w-2 rounded-full bg-[#5856d6]" />
                SOVO <strong>{formatINR(metrics.sovoShare)}</strong>
                <span className="text-[#6e6e73]">({metrics.sovoPct}%)</span>
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between text-[12px] text-[#6e6e73] tabular-nums">
              <span>Paid: {formatINR(metrics.totalCollected)}</span>
              <span>Due: {formatINR(metrics.totalOutstanding)}</span>
            </div>
          )}
        </div>

        {/* Right: Delivery & Support Health */}
        <div className="space-y-3 sm:pl-6">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[#1d1d1f]">
              Operations
            </span>
            <span className="text-[12px] text-[#6e6e73] tabular-nums">
              {projects.length} live
            </span>
          </div>

          <div className="space-y-2.5">
            <div className="space-y-1">
              <div className="flex justify-between text-[12px] tabular-nums">
                <span className="text-[#6e6e73]">Tasks</span>
                <span className="font-medium text-[#1d1d1f]">
                  {metrics.taskPct}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f0f0f5]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${metrics.taskPct}%` }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full bg-[#0071e3]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[12px] tabular-nums">
                <span className="text-[#6e6e73]">Tickets Resolved</span>
                <span className="font-medium text-[#1d1d1f]">
                  {metrics.ticketPct}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f0f0f5]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${metrics.ticketPct}%` }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full bg-emerald-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Projects (Clean Single-Line Centered Info) */}
      {projects.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-[13px] font-semibold text-[#1d1d1f]">Projects</h2>
          <div className="space-y-2">
            {projects.map((p) => {
              const pTasks = liveTasks.filter((t) => t.projectId === p.id);
              const pDone = pTasks.filter((t) => t.status === "done").length;
              const pPaid = liveInvoices
                .filter((i) => i.projectId === p.id)
                .reduce(
                  (s, i) =>
                    s + (i.status === "paid" ? i.amount : i.paidAmount || 0),
                  0
                );
              const domain = cleanDomain(p.stagingUrl);

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={onOpenProjects}
                  className="flex w-full flex-col gap-3 rounded-[16px] border border-[#d6e6ff] bg-gradient-to-r from-[#f0f7ff] via-[#f8fbff] to-white px-4 py-3.5 text-left transition hover:border-[#0071e3]/40 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {p.logoUrl ? (
                      <img
                        src={p.logoUrl}
                        alt={p.name}
                        className="h-10 w-10 shrink-0 rounded-[10px] border border-[#d6e6ff] bg-white object-contain p-1"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#0071e3] text-[13px] font-semibold text-white">
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-[#1d1d1f]">
                        {p.name}
                      </p>
                      <p className="truncate text-[11px] text-[#6e6e73]">
                        {p.clientName}
                      </p>
                    </div>
                  </div>

                  {/* Centered Clean Info */}
                  <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#6e6e73] tabular-nums sm:justify-center">
                    {domain && (
                      <span className="inline-flex items-center gap-1 font-medium text-[#0066cc]">
                        <Globe className="h-3.5 w-3.5" />
                        {domain}
                      </span>
                    )}
                    <span>
                      {pDone}/{pTasks.length} tasks
                    </span>
                    <span className="font-semibold text-emerald-700">
                      {formatINR(pPaid)}
                    </span>
                  </div>

                  <MiniRing value={p.progress} size={38} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Clean Minimal Git-Commit Timeline */}
      {recentCommits.length > 0 && (
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1d1d1f]">
            <GitCommitHorizontal className="h-4 w-4 text-[#0071e3]" />
            Recent Commits
          </span>

          <div className="apple-card px-4 py-2">
            {recentCommits.map((item, idx) => {
              const isLast = idx === recentCommits.length - 1;
              const dotCls =
                item.tone === "emerald"
                  ? "bg-emerald-500"
                  : item.tone === "amber"
                  ? "bg-amber-500"
                  : "bg-[#0071e3]";

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={onOpenProjects}
                  className="flex w-full items-center gap-3 py-2.5 text-left transition hover:opacity-80"
                >
                  <div className="relative flex w-4 shrink-0 flex-col items-center self-stretch">
                    {!isLast && (
                      <span className="absolute top-3.5 bottom-[-12px] left-1/2 w-px -translate-x-1/2 bg-[#e5e5ea]" />
                    )}
                    <span
                      className={`relative z-10 mt-1.5 h-2 w-2 rounded-full ${dotCls}`}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-[#1d1d1f]">
                      {item.title}
                    </p>
                    <p className="truncate text-[11px] text-[#6e6e73]">
                      {item.meta}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3 text-[11px] tabular-nums">
                    <span className="font-medium text-[#6e6e73] capitalize">
                      {item.status}
                    </span>
                    <span className="hidden w-12 text-right text-[#86868b] sm:inline">
                      {item.dateLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
