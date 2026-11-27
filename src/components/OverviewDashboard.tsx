"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  GitCommitHorizontal,
  Globe,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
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

function MiniRing({
  value,
  color,
  size = 42,
}: {
  value: number;
  color: string;
  size?: number;
}) {
  const stroke = 3.5;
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
          stroke="#ececf0"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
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

  const metrics = useMemo(() => {
    const clientEmails = new Set<string>();
    clients.forEach((c) => clientEmails.add(c.email.toLowerCase()));
    projects.forEach((p) => {
      if (p.clientEmail) clientEmails.add(p.clientEmail.toLowerCase());
    });

    const totalBilled = invoices.reduce((s, i) => s + i.amount, 0);
    const totalCollected = invoices.reduce(
      (s, i) => s + (i.status === "paid" ? i.amount : i.paidAmount || 0),
      0
    );
    const totalOutstanding = Math.max(0, totalBilled - totalCollected);
    const collectionPct =
      totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 100;

    const strucureoShare = invoices.reduce((s, i) => {
      const paid = i.status === "paid" ? i.amount : i.paidAmount || 0;
      return s + Math.round((paid * (i.strucureoSplitPercent || 0)) / 100);
    }, 0);
    const sovoShare = invoices.reduce((s, i) => {
      const paid = i.status === "paid" ? i.amount : i.paidAmount || 0;
      return s + Math.round((paid * (i.sovoSplitPercent || 0)) / 100);
    }, 0);

    const strucureoPct =
      totalCollected > 0
        ? Math.round((strucureoShare / totalCollected) * 100)
        : 60;
    const sovoPct = totalCollected > 0 ? 100 - strucureoPct : 40;

    const doneTasks = tasks.filter((t) => t.status === "done").length;
    const signedTasks = tasks.filter((t) => t.clientSignOff).length;
    const taskPct =
      tasks.length > 0 ? Math.round((doneTasks / tasks.length) * 100) : 0;
    const signOffPct =
      tasks.length > 0 ? Math.round((signedTasks / tasks.length) * 100) : 0;

    const resolvedTickets = tickets.filter(
      (t) => t.status === "resolved"
    ).length;
    const openTickets = tickets.length - resolvedTickets;
    const ticketPct =
      tickets.length > 0
        ? Math.round((resolvedTickets / tickets.length) * 100)
        : 100;

    const operationalProjects = projects.filter(
      (p) => p.uptimeStatus === "operational"
    ).length;
    const uptimePct =
      projects.length > 0
        ? Math.round((operationalProjects / projects.length) * 100)
        : 100;

    const pendingInvoices = invoices.filter((i) => i.status !== "paid");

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
      signedTasks,
      taskPct,
      signOffPct,
      resolvedTickets,
      openTickets,
      ticketPct,
      operationalProjects,
      uptimePct,
      pendingInvoices,
    };
  }, [clients, projects, tasks, tickets, invoices]);

  // Unified Git-Commit-Style Business Timeline
  const commitFeed = useMemo(() => {
    type CommitEntry = {
      id: string;
      refCode: string;
      kind: "payment" | "task" | "ticket";
      title: string;
      subtitle: string;
      org: string;
      statusLabel: string;
      tone: "emerald" | "blue" | "amber" | "indigo";
      dateLabel: string;
      sortTime: number;
    };

    const items: CommitEntry[] = [];

    invoices.forEach((inv) => {
      const dt = inv.paidAt || inv.createdAt || inv.dueDate;
      items.push({
        id: `inv-${inv.id}`,
        refCode: inv.invoiceNumber,
        kind: "payment",
        title: `${inv.title} · ${formatINR(inv.amount)}`,
        subtitle: `${inv.projectName} · ${inv.clientName}`,
        org: partner
          ? `Strucureo ${inv.strucureoSplitPercent}% · SOVO ${inv.sovoSplitPercent}%`
          : "Concierge Billing",
        statusLabel: inv.status === "paid" ? "Settled" : inv.status,
        tone: inv.status === "paid" ? "emerald" : "amber",
        dateLabel: formatShortDate(dt),
        sortTime: new Date(dt).getTime() || 0,
      });
    });

    tasks.forEach((task) => {
      const dt = task.dueDate || task.createdAt;
      items.push({
        id: `tsk-${task.id}`,
        refCode: task.id.slice(0, 7),
        kind: "task",
        title: task.title,
        subtitle: task.projectName,
        org: task.assigneeOrg.toUpperCase(),
        statusLabel:
          task.status === "done"
            ? task.clientSignOff
              ? "Signed"
              : "Shipped"
            : task.status.replace("_", " "),
        tone: task.status === "done" ? "emerald" : "blue",
        dateLabel: formatShortDate(dt),
        sortTime: new Date(dt).getTime() || 0,
      });
    });

    tickets.forEach((tkt) => {
      items.push({
        id: `tkt-${tkt.id}`,
        refCode: `TKT-${tkt.id.slice(0, 4).toUpperCase()}`,
        kind: "ticket",
        title: tkt.subject,
        subtitle: `${tkt.projectName} · ${tkt.createdByName}`,
        org: `${tkt.slaHours}h SLA`,
        statusLabel: tkt.status === "resolved" ? "Resolved" : "Open",
        tone: tkt.status === "resolved" ? "indigo" : "amber",
        dateLabel: formatShortDate(tkt.createdAt),
        sortTime: new Date(tkt.createdAt).getTime() || 0,
      });
    });

    return items.sort((a, b) => b.sortTime - a.sortTime).slice(0, 10);
  }, [invoices, tasks, tickets, partner]);

  // Donut Chart Geometry (Revenue Split)
  const donutSize = 136;
  const donutStroke = 14;
  const donutR = (donutSize - donutStroke) / 2;
  const donutCirc = 2 * Math.PI * donutR;
  const denom = Math.max(1, metrics.totalBilled || metrics.totalCollected);
  const strucureoArc = (metrics.strucureoShare / denom) * donutCirc;
  const sovoArc = (metrics.sovoShare / denom) * donutCirc;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[#1d1d1f] sm:text-[28px]">
            Overview
          </h1>
          <p className="mt-0.5 text-[13px] text-[#6e6e73]">
            Live business telemetry · {metrics.clientCount}{" "}
            {metrics.clientCount === 1 ? "client" : "clients"} ·{" "}
            {projects.length} {projects.length === 1 ? "project" : "projects"}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenProjects}
          className="inline-flex items-center gap-1 rounded-full bg-[#0071e3] px-3.5 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#0077ed]"
        >
          Open Workspace
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 4 Apple KPI Tiles */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="apple-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#6e6e73]">
              Collected
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0071e3]/10 text-[#0071e3]">
              <CreditCard className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2.5 text-[22px] font-semibold tracking-[-0.02em] text-[#1d1d1f] tabular-nums">
            {formatINR(metrics.totalCollected)}
          </p>
          <p className="mt-1 text-[11px] text-[#6e6e73] tabular-nums">
            {metrics.collectionPct}% of {formatINR(metrics.totalBilled)}
          </p>
        </div>

        <div className="apple-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#6e6e73]">
              {partner ? "Partner Split" : "Outstanding"}
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#5856d6]/10 text-[#5856d6]">
              <Building2 className="h-3.5 w-3.5" />
            </span>
          </div>
          {partner ? (
            <>
              <p className="mt-2.5 text-[22px] font-semibold tracking-[-0.02em] text-[#1d1d1f] tabular-nums">
                {metrics.strucureoPct}/{metrics.sovoPct}
              </p>
              <p className="mt-1 truncate text-[11px] text-[#6e6e73] tabular-nums">
                {formatINR(metrics.strucureoShare)} ·{" "}
                {formatINR(metrics.sovoShare)}
              </p>
            </>
          ) : (
            <>
              <p className="mt-2.5 text-[22px] font-semibold tracking-[-0.02em] text-[#1d1d1f] tabular-nums">
                {formatINR(metrics.totalOutstanding)}
              </p>
              <p className="mt-1 text-[11px] text-[#6e6e73] tabular-nums">
                {metrics.pendingInvoices.length} unpaid
              </p>
            </>
          )}
        </div>

        <div className="apple-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#6e6e73]">
              Shipped Tasks
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
              <CheckCircle2 className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2.5 text-[22px] font-semibold tracking-[-0.02em] text-[#1d1d1f] tabular-nums">
            {metrics.doneTasks}/{tasks.length}
          </p>
          <p className="mt-1 text-[11px] text-[#6e6e73] tabular-nums">
            {metrics.signedTasks} signed off
          </p>
        </div>

        <div className="apple-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[#6e6e73]">
              Support & AMC
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-500/10 text-teal-600">
              <Activity className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2.5 text-[22px] font-semibold tracking-[-0.02em] text-[#1d1d1f] tabular-nums">
            {metrics.openTickets === 0 ? "Clear" : `${metrics.openTickets} open`}
          </p>
          <p className="mt-1 text-[11px] text-[#6e6e73] tabular-nums">
            {metrics.resolvedTickets} resolved · {metrics.operationalProjects}/
            {projects.length} live
          </p>
        </div>
      </div>

      {/* Apple Visualizers Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Visualizer 1: Revenue & Partner Split Donut */}
        <div className="apple-card flex flex-col justify-between p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-semibold text-[#1d1d1f]">
                {partner ? "Revenue & Partner Split" : "Billing Health"}
              </h2>
              <p className="text-[12px] text-[#6e6e73]">
                {invoices.length}{" "}
                {invoices.length === 1 ? "invoice" : "invoices"} tracked
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
              {metrics.collectionPct}% settled
            </span>
          </div>

          <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
            <div
              className="relative flex shrink-0 items-center justify-center"
              style={{ width: donutSize, height: donutSize }}
            >
              <svg
                width={donutSize}
                height={donutSize}
                className="-rotate-90"
              >
                <circle
                  cx={donutSize / 2}
                  cy={donutSize / 2}
                  r={donutR}
                  fill="none"
                  stroke="#f0f0f5"
                  strokeWidth={donutStroke}
                />
                {partner ? (
                  <>
                    <motion.circle
                      cx={donutSize / 2}
                      cy={donutSize / 2}
                      r={donutR}
                      fill="none"
                      stroke="#0071e3"
                      strokeWidth={donutStroke}
                      strokeLinecap="butt"
                      strokeDasharray={`${strucureoArc} ${donutCirc}`}
                      initial={{ strokeDashoffset: donutCirc }}
                      animate={{ strokeDashoffset: 0 }}
                      transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                    />
                    <motion.circle
                      cx={donutSize / 2}
                      cy={donutSize / 2}
                      r={donutR}
                      fill="none"
                      stroke="#5856d6"
                      strokeWidth={donutStroke}
                      strokeLinecap="butt"
                      strokeDasharray={`${sovoArc} ${donutCirc}`}
                      initial={{ strokeDashoffset: donutCirc }}
                      animate={{ strokeDashoffset: -strucureoArc }}
                      transition={{
                        duration: 0.75,
                        delay: 0.1,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                    />
                  </>
                ) : (
                  <motion.circle
                    cx={donutSize / 2}
                    cy={donutSize / 2}
                    r={donutR}
                    fill="none"
                    stroke="#34c759"
                    strokeWidth={donutStroke}
                    strokeLinecap="round"
                    strokeDasharray={donutCirc}
                    initial={{ strokeDashoffset: donutCirc }}
                    animate={{
                      strokeDashoffset:
                        donutCirc - (metrics.collectionPct / 100) * donutCirc,
                    }}
                    transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                  />
                )}
              </svg>
              <div className="absolute flex flex-col items-center text-center">
                <span className="text-[15px] font-semibold text-[#1d1d1f] tabular-nums">
                  {formatINR(metrics.totalCollected)}
                </span>
                <span className="text-[10px] text-[#6e6e73]">Collected</span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-2.5">
              {partner ? (
                <>
                  <div className="flex items-center justify-between rounded-[10px] bg-[#fbfbfd] px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#0071e3]" />
                      <span className="text-[13px] font-medium text-[#1d1d1f]">
                        Strucureo
                      </span>
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="text-[13px] font-semibold text-[#1d1d1f]">
                        {formatINR(metrics.strucureoShare)}
                      </span>
                      <span className="ml-1.5 text-[11px] text-[#6e6e73]">
                        {metrics.strucureoPct}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-[10px] bg-[#fbfbfd] px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#5856d6]" />
                      <span className="text-[13px] font-medium text-[#1d1d1f]">
                        SOVO
                      </span>
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="text-[13px] font-semibold text-[#1d1d1f]">
                        {formatINR(metrics.sovoShare)}
                      </span>
                      <span className="ml-1.5 text-[11px] text-[#6e6e73]">
                        {metrics.sovoPct}%
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between rounded-[10px] bg-[#fbfbfd] px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#34c759]" />
                    <span className="text-[13px] font-medium text-[#1d1d1f]">
                      Paid
                    </span>
                  </div>
                  <span className="text-[13px] font-semibold text-[#1d1d1f] tabular-nums">
                    {formatINR(metrics.totalCollected)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between rounded-[10px] bg-[#fbfbfd] px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#d2d2d7]" />
                  <span className="text-[13px] font-medium text-[#1d1d1f]">
                    Outstanding
                  </span>
                </div>
                <span className="text-[13px] font-semibold text-[#6e6e73] tabular-nums">
                  {formatINR(metrics.totalOutstanding)}
                </span>
              </div>
            </div>
          </div>

          {/* Apple Segmented Bar */}
          {partner && (
            <div className="mt-5">
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#f0f0f5]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${metrics.strucureoPct}%` }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full bg-[#0071e3]"
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${metrics.sovoPct}%` }}
                  transition={{
                    duration: 0.65,
                    delay: 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="h-full bg-[#5856d6]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Visualizer 2: Delivery & Operations Rings */}
        <div className="apple-card flex flex-col justify-between p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-semibold text-[#1d1d1f]">
                Delivery & Operations
              </h2>
              <p className="text-[12px] text-[#6e6e73]">
                Real-time completion & SLA health
              </p>
            </div>
            <ShieldCheck className="h-4 w-4 text-[#0071e3]" />
          </div>

          <div className="mt-4 space-y-3.5">
            {[
              {
                label: "Task Completion",
                detail: `${metrics.doneTasks} of ${tasks.length} shipped`,
                pct: metrics.taskPct,
                color: "#0071e3",
              },
              {
                label: "Client Sign-Off",
                detail: `${metrics.signedTasks} of ${tasks.length} approved`,
                pct: metrics.signOffPct,
                color: "#34c759",
              },
              {
                label: "Ticket Resolution",
                detail: `${metrics.resolvedTickets} of ${tickets.length} resolved`,
                pct: metrics.ticketPct,
                color: "#5856d6",
              },
              {
                label: "AMC Uptime",
                detail: `${metrics.operationalProjects} of ${projects.length} operational`,
                pct: metrics.uptimePct,
                color: "#00c7be",
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[#1d1d1f]">{row.label}</span>
                  <span className="text-[#6e6e73] tabular-nums">
                    {row.detail} ·{" "}
                    <strong className="text-[#1d1d1f]">{row.pct}%</strong>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#f0f0f5]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${row.pct}%` }}
                    transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: row.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Projects (Full-Width Centered-Info Apple Cards) */}
      {projects.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-[#1d1d1f]">
              Active Projects
            </h2>
            <button
              type="button"
              onClick={onOpenProjects}
              className="text-[12px] font-medium text-[#0066cc] hover:underline"
            >
              Manage all
            </button>
          </div>
          <div className="space-y-2.5">
            {projects.map((p) => {
              const pTasks = tasks.filter((t) => t.projectId === p.id);
              const pDone = pTasks.filter((t) => t.status === "done").length;
              const pTickets = tickets.filter((t) => t.projectId === p.id);
              const pResolved = pTickets.filter(
                (t) => t.status === "resolved"
              ).length;
              const pPaid = invoices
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
                  className="group relative flex w-full flex-col gap-3 overflow-hidden rounded-[16px] border border-[#d6e6ff] bg-gradient-to-r from-[#f0f7ff] via-[#f8fbff] to-white p-4 text-left shadow-[0_2px_10px_rgba(0,113,227,0.05)] transition hover:border-[#0071e3]/40 hover:shadow-[0_6px_20px_rgba(0,113,227,0.1)] sm:flex-row sm:items-center sm:justify-between"
                >
                  {/* Left: Logo + Identity */}
                  <div className="flex min-w-0 items-center gap-3 sm:w-[240px] sm:shrink-0">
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
                        {p.clientName} · {p.leadOrg.toUpperCase()}
                      </p>
                    </div>
                  </div>

                  {/* Center: Business Info Strip */}
                  <div className="flex flex-1 flex-wrap items-center justify-start gap-2 text-[11px] sm:justify-center">
                    {domain && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#d6e6ff] bg-white px-2.5 py-1 font-medium text-[#0066cc]">
                        <Globe className="h-3 w-3" />
                        {domain}
                      </span>
                    )}
                    <span className="rounded-full bg-white/90 px-2.5 py-1 font-medium text-[#1d1d1f] ring-1 ring-[#e5e5ea] tabular-nums">
                      {pDone}/{pTasks.length} tasks
                    </span>
                    <span className="rounded-full bg-white/90 px-2.5 py-1 font-medium text-[#1d1d1f] ring-1 ring-[#e5e5ea] tabular-nums">
                      {pResolved}/{pTickets.length} tickets
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 tabular-nums">
                      {formatINR(pPaid)}
                    </span>
                  </div>

                  {/* Right: Progress Ring */}
                  <div className="flex shrink-0 items-center justify-end gap-2">
                    <MiniRing value={p.progress} color="#0071e3" size={40} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Git-Commit-Style Business Activity Feed */}
      {commitFeed.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#1d1d1f]">
              <GitCommitHorizontal className="h-4 w-4 text-[#0071e3]" />
              Activity Log
            </span>
            <span className="text-[11px] text-[#6e6e73] tabular-nums">
              {commitFeed.length} latest events
            </span>
          </div>

          <div className="apple-card overflow-hidden p-4">
            <div className="relative space-y-0">
              {commitFeed.map((item, idx) => {
                const isLast = idx === commitFeed.length - 1;
                const dotColor =
                  item.tone === "emerald"
                    ? "bg-emerald-500 ring-emerald-100"
                    : item.tone === "amber"
                    ? "bg-amber-500 ring-amber-100"
                    : item.tone === "indigo"
                    ? "bg-[#5856d6] ring-indigo-100"
                    : "bg-[#0071e3] ring-blue-100";

                const pillColor =
                  item.tone === "emerald"
                    ? "bg-emerald-50 text-emerald-700"
                    : item.tone === "amber"
                    ? "bg-amber-50 text-amber-700"
                    : item.tone === "indigo"
                    ? "bg-indigo-50 text-[#5856d6]"
                    : "bg-[#f0f7ff] text-[#0066cc]";

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={onOpenProjects}
                    className="group relative flex w-full items-start gap-3 py-2.5 text-left transition hover:bg-[#fbfbfd] sm:items-center sm:rounded-[10px] sm:px-2"
                  >
                    {/* Commit Graph Rail */}
                    <div className="relative flex w-5 shrink-0 flex-col items-center self-stretch">
                      {!isLast && (
                        <span className="absolute top-4 bottom-[-14px] left-1/2 w-[1.5px] -translate-x-1/2 bg-[#e5e5ea]" />
                      )}
                      <span
                        className={`relative z-10 mt-1.5 h-2.5 w-2.5 rounded-full ring-4 sm:mt-0 ${dotColor}`}
                      />
                    </div>

                    {/* Center Commit Title & Meta */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] font-semibold text-[#0066cc] bg-[#f0f7ff] px-1.5 py-0.5 rounded">
                          {item.refCode}
                        </span>
                        <p className="truncate text-[13px] font-medium text-[#1d1d1f] group-hover:text-[#0066cc]">
                          {item.title}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#6e6e73]">
                        {item.subtitle} · {item.org}
                      </p>
                    </div>

                    {/* Right Status & Date */}
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${pillColor}`}
                      >
                        {item.statusLabel}
                      </span>
                      <span className="hidden w-14 text-right text-[11px] text-[#86868b] tabular-nums sm:inline">
                        {item.dateLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
