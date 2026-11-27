"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Bell,
  Building2,
  Check,
  CreditCard,
  Fingerprint,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { usePlatformData } from "@/hooks/usePlatformData";
import { canManageRoles, getRoleLabel, isPartner } from "@/lib/rbac";
import { ClientProjectHub } from "@/components/ClientProjectHub";
import { CommandPalette, type NavKey } from "@/components/CommandPalette";
import { LockScreen } from "@/components/LockScreen";
import { isPasskeySupported, registerPasskey } from "@/lib/passkey";
import type { UserOrg, UserRole } from "@/types/platform";

const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

const TAB_TITLES: Record<NavKey, string> = {
  overview: "Overview",
  projects: "Clients",
  team: "Team",
  profile: "Account",
};

export function WorkspaceShell() {
  const { firebaseUser, profile, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<NavKey>("projects");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [teamFilter, setTeamFilter] = useState<"all" | UserOrg>("all");

  // Browser-side Passkey Lock Screen / Screensaver state
  const [locked, setLocked] = useState(false);
  const [passkeyId, setPasskeyId] = useState<string | null>(null);
  const [lockOnOpen, setLockOnOpen] = useState(false);
  const [passkeyMsg, setPasskeyMsg] = useState<string | null>(null);

  // Add Member (3-Side) Modal
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState<UserRole>("sovo_member");

  const notifRef = useRef<HTMLDivElement>(null);
  const data = usePlatformData(profile);

  const passkeyStorageKey = profile
    ? `sovo_passkey_id_${profile.email.toLowerCase()}`
    : null;
  const autoLockKey = profile
    ? `sovo_lock_on_open_${profile.email.toLowerCase()}`
    : null;

  useEffect(() => {
    if (!passkeyStorageKey || !autoLockKey) return;
    const savedId = localStorage.getItem(passkeyStorageKey);
    const savedAuto = localStorage.getItem(autoLockKey) === "true";
    setPasskeyId(savedId);
    setLockOnOpen(savedAuto);
    if (savedAuto) {
      setLocked(true);
    }
  }, [passkeyStorageKey, autoLockKey]);

  const handleSavePasskey = (credentialId: string) => {
    if (!passkeyStorageKey) return;
    localStorage.setItem(passkeyStorageKey, credentialId);
    setPasskeyId(credentialId);
    setPasskeyMsg("Passkey enabled");
    setTimeout(() => setPasskeyMsg(null), 2200);
  };

  const handleClearPasskey = () => {
    if (!passkeyStorageKey) return;
    localStorage.removeItem(passkeyStorageKey);
    setPasskeyId(null);
    setPasskeyMsg("Passkey removed");
    setTimeout(() => setPasskeyMsg(null), 2000);
  };

  const handleRegisterPasskeyFromAccount = async () => {
    if (!profile) return;
    setPasskeyMsg(null);
    try {
      const id = await registerPasskey(profile.email, profile.displayName);
      handleSavePasskey(id);
    } catch (err) {
      setPasskeyMsg(
        err instanceof Error ? err.message : "Could not register passkey."
      );
    }
  };

  const toggleLockOnOpen = () => {
    if (!autoLockKey) return;
    const next = !lockOnOpen;
    setLockOnOpen(next);
    localStorage.setItem(autoLockKey, String(next));
  };

  useEffect(() => {
    document.title = `${TAB_TITLES[activeTab]} — SOVO × Strucureo`;
  }, [activeTab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        setLocked(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [notifOpen]);

  const uniqueClientCount = useMemo(() => {
    const emails = new Set<string>();
    data.clients.forEach((c) => c.email && emails.add(c.email.toLowerCase()));
    data.projects.forEach(
      (p) => p.clientEmail && emails.add(p.clientEmail.toLowerCase())
    );
    return emails.size;
  }, [data.clients, data.projects]);

  if (!profile) return null;

  const avatarUrl = profile.photoURL || firebaseUser?.photoURL || null;
  const isAdmin = canManageRoles(profile.role);
  const partner = isPartner(profile.role);

  const pendingUsers = data.users.filter(
    (u) => u.approvalStatus === "pending"
  );
  const approvedUsers = data.users.filter(
    (u) => u.approvalStatus !== "pending"
  );
  const openTickets = data.tickets.filter((t) => t.status !== "resolved");
  const pendingInvoices = data.invoices.filter((i) => i.status !== "paid");

  const activeEmails = new Set(data.users.map((u) => u.email.toLowerCase()));
  const pendingInvites = data.invites.filter(
    (inv) => !activeEmails.has(inv.email.toLowerCase())
  );

  const notifCount =
    (isAdmin ? pendingUsers.length : 0) + (partner ? openTickets.length : 0);

  const totalBilled = data.invoices.reduce((acc, i) => acc + i.amount, 0);
  const totalCollected = data.invoices.reduce(
    (acc, i) => acc + (i.status === "paid" ? i.amount : i.paidAmount || 0),
    0
  );
  const operationalCount = data.projects.filter(
    (p) => p.uptimeStatus === "operational"
  ).length;

  const navItems: Array<{
    key: NavKey;
    label: string;
    badge?: number;
    hidden?: boolean;
  }> = [
    { key: "projects", label: partner ? "Clients" : "Projects" },
    { key: "overview", label: "Overview" },
    {
      key: "team",
      label: "Team",
      badge: pendingUsers.length || undefined,
      hidden: !isAdmin,
    },
    { key: "profile", label: "Account" },
  ];

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberEmail.trim()) return;
    await data.inviteMember({
      name: memberName.trim() || memberEmail.split("@")[0],
      email: memberEmail.trim().toLowerCase(),
      role: memberRole,
    });
    setMemberName("");
    setMemberEmail("");
    setAddMemberOpen(false);
  };

  const filteredUsers = approvedUsers.filter(
    (u) => teamFilter === "all" || u.org === teamFilter
  );
  const filteredInvites = pendingInvites.filter(
    (inv) => teamFilter === "all" || inv.org === teamFilter
  );

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#1d1d1f]">
      {/* macOS Sonoma Lock Screen / Random Landscape Screensaver (Passkey) */}
      <LockScreen
        open={locked}
        displayName={profile.displayName}
        email={profile.email}
        avatarUrl={avatarUrl}
        passkeyId={passkeyId}
        onSavePasskey={handleSavePasskey}
        onUnlock={() => setLocked(false)}
        onSignOut={() => {
          setLocked(false);
          logout();
        }}
      />

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onNavigate={(tab) => setActiveTab(tab)}
        projects={data.projects}
        tickets={data.tickets}
        invoices={data.invoices}
        isAdmin={isAdmin}
      />

      {/* Top Sticky Apple Bar */}
      <header className="sticky top-0 z-30 border-b border-[#e5e5ea] bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex h-[52px] max-w-[980px] items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab("projects")}
            className="flex min-w-0 items-center gap-1.5 text-left sm:gap-2"
          >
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
            <span className="ml-1 hidden truncate text-[18px] font-semibold tracking-[-0.02em] text-[#1d1d1f] sm:inline">
              SOVO × Strucureo
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#d2d2d7] px-2.5 text-[12px] text-[#6e6e73] hover:text-[#1d1d1f] sm:px-3"
              title="Search (⌘K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">⌘K</span>
            </button>

            {/* Browser Lock Screen / Screensaver Button */}
            <button
              type="button"
              onClick={() => setLocked(true)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] transition hover:bg-[#f5f5f7]"
              title="Lock Screen (⌘⇧L)"
            >
              <Lock className="h-3.5 w-3.5" />
            </button>

            {/* Notifications Bell */}
            {partner && (
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative flex h-8 w-8 items-center justify-center rounded-full border border-[#d2d2d7] bg-white text-[#1d1d1f] transition hover:bg-[#f5f5f7]"
                  title="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {notifCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0071e3] px-1 text-[10px] font-semibold text-white tabular-nums">
                      {notifCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      className="fixed inset-x-3 top-[58px] z-50 overflow-hidden rounded-[14px] border border-[#d2d2d7] bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-[380px]"
                    >
                      <div className="flex items-center justify-between border-b border-[#e5e5ea] bg-[#fbfbfd] px-4 py-3">
                        <span className="text-[13px] font-semibold text-[#1d1d1f]">
                          Notifications
                        </span>
                        <span className="text-[11px] text-[#6e6e73] tabular-nums">
                          {notifCount} active
                        </span>
                      </div>

                      <div className="max-h-[420px] divide-y divide-[#e5e5ea] overflow-y-auto">
                        {isAdmin && pendingUsers.length > 0 && (
                          <div className="p-3">
                            <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-[#6e6e73]">
                              Access Requests ({pendingUsers.length})
                            </p>
                            <div className="space-y-2">
                              {pendingUsers.map((u) => (
                                <div
                                  key={u.uid}
                                  className="rounded-[10px] border border-[#e5e5ea] bg-[#fbfbfd] p-3"
                                >
                                  <div className="flex items-center gap-2.5">
                                    {u.photoURL ? (
                                      <img
                                        src={u.photoURL}
                                        alt={u.displayName}
                                        referrerPolicy="no-referrer"
                                        className="h-8 w-8 rounded-full border border-[#e5e5ea] object-cover"
                                      />
                                    ) : (
                                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1d1d1f] text-[11px] font-semibold text-white">
                                        {u.displayName.charAt(0).toUpperCase()}
                                      </div>
                                    )}
                                    <div className="min-w-0">
                                      <p className="truncate text-[13px] font-semibold text-[#1d1d1f]">
                                        {u.displayName}
                                      </p>
                                      <p className="truncate text-[11px] text-[#6e6e73]">
                                        {u.email}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        data.approveUser(u, "client")
                                      }
                                      className="inline-flex items-center gap-1 rounded-full bg-[#0071e3] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#0077ed]"
                                    >
                                      <Check className="h-3 w-3" />
                                      Client
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        data.approveUser(u, "sovo_member")
                                      }
                                      className="rounded-full border border-[#d2d2d7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1d1d1f]"
                                    >
                                      SOVO
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        data.approveUser(u, "strucureo_member")
                                      }
                                      className="rounded-full border border-[#d2d2d7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1d1d1f]"
                                    >
                                      Strucureo
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => data.rejectUser(u.uid)}
                                      className="ml-auto rounded-full px-2 py-1 text-[11px] text-red-600 hover:bg-red-50"
                                    >
                                      Decline
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {openTickets.length > 0 && (
                          <div className="p-3">
                            <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-[#6e6e73]">
                              Open Tickets ({openTickets.length})
                            </p>
                            <div className="space-y-1.5">
                              {openTickets.slice(0, 5).map((t) => (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() => {
                                    setActiveTab("projects");
                                    setNotifOpen(false);
                                  }}
                                  className="block w-full rounded-[10px] px-2.5 py-2 text-left transition hover:bg-[#f5f5f7]"
                                >
                                  <p className="truncate text-[13px] font-medium text-[#1d1d1f]">
                                    {t.subject}
                                  </p>
                                  <p className="text-[11px] text-[#6e6e73]">
                                    {t.projectName} · {t.createdByName} ·{" "}
                                    {t.slaHours}h SLA
                                  </p>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {notifCount === 0 && (
                          <div className="p-8 text-center text-[13px] text-[#6e6e73]">
                            No pending requests.
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {isAdmin && data.projects.length === 0 && (
              <button
                type="button"
                disabled={data.seeding}
                onClick={data.seedStarterWorkspace}
                className="hidden items-center gap-1 rounded-full border border-[#d2d2d7] px-3 py-1 text-[12px] font-medium sm:inline-flex"
              >
                <Sparkles className="h-3 w-3 text-[#0071e3]" />
                {data.seeding ? "Seeding..." : "Seed"}
              </button>
            )}

            <button
              type="button"
              onClick={logout}
              title="Sign out"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0071e3] text-white hover:bg-[#0077ed] sm:h-auto sm:w-auto sm:px-3.5 sm:py-1 sm:text-[12px]"
            >
              <LogOut className="h-3.5 w-3.5 sm:hidden" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Centered Two-Column Workspace */}
      <main className="mx-auto flex w-full max-w-[980px] flex-1 flex-col gap-6 px-4 py-6 pb-24 sm:px-6 md:flex-row md:gap-12 md:py-9 md:pb-9">
        <aside className="hidden w-[196px] shrink-0 md:block">
          <div className="sticky top-[84px]">
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className="group mb-7 block text-left"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="h-[68px] w-[68px] rounded-full border border-[#e5e5ea] object-cover"
                />
              ) : (
                <div className="flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#1d1d1f] text-[22px] font-semibold text-white">
                  {profile.displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <p className="mt-3 text-[18px] font-semibold text-[#1d1d1f] group-hover:text-[#0066cc]">
                {profile.displayName}
              </p>
              <p className="truncate text-[12px] text-[#6e6e73]">
                {profile.email}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#0066cc]">
                {getRoleLabel(profile.role)}
              </p>
            </button>

            <nav className="space-y-2.5">
              {navItems
                .filter((i) => !i.hidden)
                .map((item) => {
                  const active = activeTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setActiveTab(item.key)}
                      className={`flex w-full items-center justify-between py-0.5 text-left text-[15px] transition ${
                        active
                          ? "font-semibold text-[#0066cc]"
                          : "text-[#1d1d1f] hover:text-[#0066cc]"
                      }`}
                    >
                      <span>{item.label}</span>
                      {item.badge !== undefined && (
                        <span className="rounded-full bg-[#0071e3] px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
            </nav>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          {data.syncError && (
            <div className="mb-5 rounded-[10px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-[12px] text-amber-900">
              Firestore: {data.syncError}
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
            >
              {/* CLIENTS -> PROJECTS -> TASKS / TICKETS / PAYMENTS / AMC */}
              {activeTab === "projects" && (
                <ClientProjectHub
                  profile={profile}
                  clients={data.clients}
                  projects={data.projects}
                  tasks={data.tasks}
                  tickets={data.tickets}
                  invoices={data.invoices}
                  onCreateClient={data.createClient}
                  onUpdateClient={data.updateClient}
                  onDeleteClient={data.deleteClient}
                  onCreateProject={data.createProject}
                  onUpdateProject={data.updateProject}
                  onDeleteProject={data.deleteProject}
                  onCreateTask={data.createTask}
                  onUpdateTask={data.updateTask}
                  onDeleteTask={data.deleteTask}
                  onCreateTicket={data.createTicket}
                  onUpdateTicket={data.updateTicket}
                  onDeleteTicket={data.deleteTicket}
                  onCreateInvoice={data.createInvoice}
                  onUpdateInvoice={data.updateInvoice}
                  onDeleteInvoice={data.deleteInvoice}
                />
              )}

              {/* LIVE FUNCTIONAL OVERVIEW (100% REAL FIRESTORE DATA) */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
                    Overview
                  </h1>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab("projects")}
                      className="apple-card apple-card-interactive p-5 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-semibold">
                          Projects
                        </span>
                        <Building2 className="h-4 w-4 text-[#0071e3]" />
                      </div>
                      <p className="mt-2 text-[24px] font-semibold tabular-nums">
                        {data.projects.length}
                      </p>
                      <p className="text-[12px] text-[#6e6e73] tabular-nums">
                        {uniqueClientCount}{" "}
                        {uniqueClientCount === 1 ? "client" : "clients"} ·{" "}
                        {data.tasks.length}{" "}
                        {data.tasks.length === 1 ? "task" : "tasks"}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("projects")}
                      className="apple-card apple-card-interactive p-5 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-semibold">
                          Revenue
                        </span>
                        <CreditCard className="h-4 w-4 text-[#0071e3]" />
                      </div>
                      <p className="mt-2 text-[24px] font-semibold tabular-nums">
                        {formatINR(totalCollected)}
                      </p>
                      <p className="text-[12px] text-[#6e6e73] tabular-nums">
                        {formatINR(totalBilled)} issued ·{" "}
                        {pendingInvoices.length} unpaid
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("projects")}
                      className="apple-card apple-card-interactive p-5 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-semibold">
                          Open Tickets
                        </span>
                        <MessageSquare className="h-4 w-4 text-[#0071e3]" />
                      </div>
                      <p className="mt-2 text-[24px] font-semibold tabular-nums">
                        {openTickets.length}
                      </p>
                      <p className="text-[12px] text-[#6e6e73] tabular-nums">
                        {data.tickets.length} total
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("projects")}
                      className="apple-card apple-card-interactive p-5 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-semibold">
                          AMC Health
                        </span>
                        <Activity className="h-4 w-4 text-[#0071e3]" />
                      </div>
                      <p className="mt-2 text-[24px] font-semibold tabular-nums">
                        {operationalCount}/{data.projects.length}
                      </p>
                      <p className="text-[12px] text-[#6e6e73]">Operational</p>
                    </button>
                  </div>

                  {/* Live Active Projects List */}
                  {data.projects.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h2 className="text-[14px] font-semibold text-[#1d1d1f]">
                          Live Projects
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab("projects")}
                          className="text-[12px] font-medium text-[#0066cc] hover:underline"
                        >
                          Manage all
                        </button>
                      </div>
                      <div className="apple-card divide-y divide-[#e5e5ea] overflow-hidden">
                        {data.projects.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setActiveTab("projects")}
                            className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-[#fbfbfd]"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              {p.logoUrl ? (
                                <img
                                  src={p.logoUrl}
                                  alt={p.name}
                                  className="h-9 w-9 shrink-0 rounded-[9px] border border-[#e5e5ea] bg-white object-contain p-1"
                                />
                              ) : (
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#f5f5f7] text-[12px] font-semibold">
                                  {p.name.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-[14px] font-semibold text-[#1d1d1f]">
                                  {p.name}
                                </p>
                                <p className="text-[12px] text-[#6e6e73]">
                                  {p.clientName} · {p.leadOrg.toUpperCase()} · AMC{" "}
                                  {p.amcPlan}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-3">
                              <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-[#f5f5f7] sm:block">
                                <div
                                  className="h-full rounded-full bg-[#0071e3]"
                                  style={{ width: `${p.progress}%` }}
                                />
                              </div>
                              <span className="text-[12px] font-semibold text-[#0066cc] tabular-nums">
                                {p.progress}%
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Live Pending Invoices List */}
                  {pendingInvoices.length > 0 && (
                    <div className="space-y-2.5">
                      <h2 className="text-[14px] font-semibold text-[#1d1d1f]">
                        Pending Invoices
                      </h2>
                      <div className="apple-card divide-y divide-[#e5e5ea] overflow-hidden">
                        {pendingInvoices.map((inv) => (
                          <button
                            key={inv.id}
                            type="button"
                            onClick={() => setActiveTab("projects")}
                            className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-[#fbfbfd]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[14px] font-medium text-[#1d1d1f]">
                                {inv.invoiceNumber} — {inv.title}
                              </p>
                              <p className="text-[12px] text-[#6e6e73]">
                                {inv.clientName} · Due {inv.dueDate}
                              </p>
                            </div>
                            <span className="shrink-0 text-[13px] font-semibold text-[#1d1d1f] tabular-nums">
                              {formatINR(
                                Math.max(0, inv.amount - (inv.paidAmount || 0))
                              )}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TEAM (3 SIDES) */}
              {activeTab === "team" && isAdmin && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
                      Team
                    </h1>
                    <button
                      type="button"
                      onClick={() => setAddMemberOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#0077ed]"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Add Member
                    </button>
                  </div>

                  {pendingUsers.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[13px] font-medium text-[#6e6e73]">
                        Waiting for Approval ({pendingUsers.length})
                      </p>
                      <div className="apple-card divide-y divide-[#e5e5ea] overflow-hidden">
                        {pendingUsers.map((u) => (
                          <div
                            key={u.uid}
                            className="flex flex-wrap items-center justify-between gap-3 bg-amber-50/40 px-4 py-3.5"
                          >
                            <div className="flex items-center gap-3">
                              {u.photoURL ? (
                                <img
                                  src={u.photoURL}
                                  alt={u.displayName}
                                  referrerPolicy="no-referrer"
                                  className="h-9 w-9 rounded-full border border-[#e5e5ea] object-cover"
                                />
                              ) : (
                                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f5f7] text-[13px] font-semibold">
                                  {u.displayName.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <p className="text-[14px] font-semibold">
                                  {u.displayName}
                                </p>
                                <p className="text-[12px] text-[#6e6e73]">
                                  {u.email}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => data.approveUser(u, "client")}
                                className="inline-flex items-center gap-1 rounded-full bg-[#0071e3] px-3 py-1 text-[12px] font-medium text-white"
                              >
                                <Check className="h-3 w-3" />
                                Client
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  data.approveUser(u, "sovo_member")
                                }
                                className="rounded-full border border-[#d2d2d7] bg-white px-3 py-1 text-[12px] font-medium"
                              >
                                SOVO
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  data.approveUser(u, "strucureo_member")
                                }
                                className="rounded-full border border-[#d2d2d7] bg-white px-3 py-1 text-[12px] font-medium"
                              >
                                Strucureo
                              </button>
                              <button
                                type="button"
                                onClick={() => data.rejectUser(u.uid)}
                                className="rounded-full p-1 text-[#6e6e73] hover:text-red-600"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid w-full grid-cols-4 gap-1 rounded-[10px] bg-[#f5f5f7] p-1 sm:inline-flex sm:w-auto">
                    {(
                      [
                        { key: "all", label: "All" },
                        { key: "sovo", label: "SOVO" },
                        { key: "strucureo", label: "Strucureo" },
                        { key: "client", label: "Clients" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setTeamFilter(f.key)}
                        className={`rounded-[8px] px-2 py-1.5 text-[12px] font-medium transition sm:px-3.5 sm:py-1 ${
                          teamFilter === f.key
                            ? "bg-white text-[#1d1d1f] shadow-xs"
                            : "text-[#6e6e73] hover:text-[#1d1d1f]"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="apple-card divide-y divide-[#e5e5ea] overflow-hidden">
                    {filteredUsers.map((u) => {
                      const isRootAdmin = u.email === "aathishpirate@gmail.com";
                      return (
                        <div
                          key={u.uid}
                          className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                        >
                          <div className="flex items-center gap-3">
                            {u.photoURL ? (
                              <img
                                src={u.photoURL}
                                alt={u.displayName}
                                referrerPolicy="no-referrer"
                                className="h-9 w-9 rounded-full border border-[#e5e5ea] object-cover"
                              />
                            ) : (
                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f5f7] text-[13px] font-semibold">
                                {u.displayName.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="flex items-center gap-1.5 text-[14px] font-semibold">
                                {u.displayName}
                                {isRootAdmin && (
                                  <Lock className="h-3.5 w-3.5 text-[#0071e3]" />
                                )}
                              </p>
                              <p className="text-[12px] text-[#6e6e73]">
                                {u.email}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              value={u.role}
                              disabled={isRootAdmin}
                              onChange={(e) =>
                                data.updateUserRole(
                                  u.uid,
                                  e.target.value as UserRole
                                )
                              }
                              className="apple-input h-[32px] !w-auto px-2.5 text-[12px] disabled:opacity-60"
                            >
                              <option value="client">Client</option>
                              <option value="sovo_member">SOVO Team</option>
                              <option value="sovo_admin">SOVO Admin</option>
                              <option value="strucureo_member">
                                Strucureo Tech
                              </option>
                              <option value="strucureo_admin">
                                Strucureo Admin
                              </option>
                            </select>
                            {!isRootAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    window.confirm(`Remove ${u.displayName}?`)
                                  ) {
                                    data.deleteUser(u.uid);
                                  }
                                }}
                                className="rounded-full p-1.5 text-[#86868b] hover:bg-red-50 hover:text-red-600"
                                title="Remove user"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {filteredInvites.map((inv) => (
                      <div
                        key={inv.id}
                        className="flex flex-wrap items-center justify-between gap-3 bg-[#fbfbfd] px-4 py-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-[#d2d2d7] text-[13px] font-semibold text-[#6e6e73]">
                            {inv.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="flex items-center gap-2 text-[14px] font-semibold">
                              {inv.name}
                              <span className="rounded-full bg-[#f5f5f7] px-2 py-0.5 text-[10px] font-medium text-[#6e6e73]">
                                Invited
                              </span>
                            </p>
                            <p className="text-[12px] text-[#6e6e73]">
                              {inv.email}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[12px] font-medium text-[#6e6e73]">
                            {getRoleLabel(inv.role)}
                          </span>
                          <button
                            type="button"
                            onClick={() => data.deleteInvite(inv.id)}
                            className="rounded-full p-1.5 text-[#86868b] hover:bg-red-50 hover:text-red-600"
                            title="Revoke invite"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}

                    {filteredUsers.length === 0 &&
                      filteredInvites.length === 0 && (
                        <div className="p-8 text-center text-[13px] text-[#6e6e73]">
                          No members in this group yet.
                        </div>
                      )}
                  </div>
                </div>
              )}

              {/* ACCOUNT & BROWSER LOCK PASSCODE */}
              {activeTab === "profile" && (
                <div className="space-y-5">
                  <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
                    Account
                  </h1>

                  <div className="apple-card flex flex-wrap items-center justify-between gap-4 p-5">
                    <div className="flex items-center gap-4">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={profile.displayName}
                          referrerPolicy="no-referrer"
                          className="h-14 w-14 rounded-full border border-[#e5e5ea] object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1d1d1f] text-[20px] font-semibold text-white">
                          {profile.displayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="text-[17px] font-semibold">
                          {profile.displayName}
                        </p>
                        <p className="text-[13px] text-[#6e6e73]">
                          {profile.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setLocked(true)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                      >
                        <Lock className="h-3.5 w-3.5 text-[#0071e3]" />
                        Lock Screen
                      </button>
                      <button
                        type="button"
                        onClick={logout}
                        className="rounded-full bg-[#0071e3] px-4 py-1.5 text-[12px] font-medium text-white hover:bg-[#0077ed]"
                      >
                        Sign out
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="apple-card p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-semibold">
                          Sign-In
                        </span>
                        <Mail className="h-4 w-4 text-[#0071e3]" />
                      </div>
                      <p className="mt-2 text-[13px] text-[#6e6e73]">
                        {profile.email}
                      </p>
                    </div>
                    <div className="apple-card p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-semibold">Role</span>
                        <UserCheck className="h-4 w-4 text-[#0071e3]" />
                      </div>
                      <p className="mt-2 text-[13px] text-[#6e6e73]">
                        {getRoleLabel(profile.role)}
                      </p>
                    </div>
                  </div>

                  {/* Passkey Lock Screen & Screensaver Settings */}
                  <div className="apple-card space-y-4 p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Fingerprint className="h-4 w-4 text-[#0071e3]" />
                        <span className="text-[14px] font-semibold">
                          Passkey Lock Screen
                        </span>
                      </div>
                      <span className="text-[12px] text-[#6e6e73]">
                        {passkeyId ? "Passkey active" : "Not set up"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleRegisterPasskeyFromAccount}
                        className="inline-flex h-[36px] items-center gap-1.5 rounded-full bg-[#0071e3] px-4 text-[12px] font-medium text-white hover:bg-[#0077ed]"
                      >
                        <Fingerprint className="h-3.5 w-3.5" />
                        {passkeyId ? "Re-register Passkey" : "Set Up Passkey"}
                      </button>
                      {passkeyId && (
                        <button
                          type="button"
                          onClick={handleClearPasskey}
                          className="h-[36px] rounded-full border border-[#d2d2d7] px-3.5 text-[12px] text-[#6e6e73] hover:text-red-600"
                        >
                          Remove
                        </button>
                      )}
                      {!isPasskeySupported() && (
                        <span className="text-[11px] text-[#6e6e73]">
                          Requires HTTPS (Vercel) or localhost
                        </span>
                      )}
                    </div>

                    {passkeyMsg && (
                      <p className="text-[12px] font-medium text-[#0066cc]">
                        {passkeyMsg}
                      </p>
                    )}

                    <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#1d1d1f]">
                      <input
                        type="checkbox"
                        checked={lockOnOpen}
                        onChange={toggleLockOnOpen}
                        className="h-4 w-4 rounded accent-[#0071e3]"
                      />
                      <span>Show Landscape Lock Screen when opening app</span>
                    </label>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </main>

      {/* Add Member Modal (All 3 Sides) */}
      <AnimatePresence>
        {addMemberOpen && isAdmin && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAddMemberOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleAddMember}
              className="w-full max-w-md space-y-3 rounded-[14px] border border-[#d2d2d7] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[17px] font-semibold">Add Member</h3>
                <button
                  type="button"
                  onClick={() => setAddMemberOpen(false)}
                  className="rounded-full p-1 text-[#6e6e73]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <input
                required
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder="Full Name"
                className="apple-input h-[40px] px-3 text-[13px]"
              />
              <input
                type="email"
                required
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="Gmail / Work Email"
                className="apple-input h-[40px] px-3 text-[13px]"
              />
              <select
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value as UserRole)}
                className="apple-input h-[40px] px-3 text-[13px]"
              >
                <optgroup label="SOVO">
                  <option value="sovo_admin">SOVO Admin</option>
                  <option value="sovo_member">SOVO Team</option>
                </optgroup>
                <optgroup label="Strucureo">
                  <option value="strucureo_admin">Strucureo Admin</option>
                  <option value="strucureo_member">Strucureo Tech</option>
                </optgroup>
                <optgroup label="Client">
                  <option value="client">Client</option>
                </optgroup>
              </select>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAddMemberOpen(false)}
                  className="rounded-full px-4 py-1.5 text-[13px] text-[#6e6e73]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-full bg-[#0071e3] px-5 py-1.5 text-[13px] font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clean Apple Account Footer (Desktop only; mobile uses bottom tab bar) */}
      <footer className="mt-auto hidden border-t border-[#e5e5ea] bg-[#f5f5f7] py-4 text-[12px] text-[#6e6e73] md:block">
        <div className="mx-auto flex max-w-[980px] flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <span>
            Copyright © {new Date().getFullYear()} SOVO × Strucureo. All rights
            reserved.
          </span>
          <div className="flex items-center gap-4">
            <a
              href="https://www.instagram.com/sovo.in/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#1d1d1f] hover:underline"
            >
              SOVO
            </a>
            <a
              href="https://www.strucureo.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#1d1d1f] hover:underline"
            >
              Strucureo
            </a>
            <span>India</span>
          </div>
        </div>
      </footer>

      {/* Native iOS-Style Bottom Tab Bar (Mobile Only) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e5e5ea] bg-white/95 backdrop-blur-lg md:hidden">
        <div
          className="mx-auto grid max-w-md px-2 py-1.5"
          style={{
            gridTemplateColumns: `repeat(${
              navItems.filter((i) => !i.hidden).length
            }, minmax(0, 1fr))`,
            paddingBottom: "max(0.45rem, env(safe-area-inset-bottom))",
          }}
        >
          {navItems
            .filter((i) => !i.hidden)
            .map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-medium transition ${
                    active ? "text-[#0071e3]" : "text-[#6e6e73]"
                  }`}
                >
                  <span className="relative">
                    {item.key === "projects" && (
                      <Building2 className="h-5 w-5" />
                    )}
                    {item.key === "overview" && (
                      <Activity className="h-5 w-5" />
                    )}
                    {item.key === "team" && <UserPlus className="h-5 w-5" />}
                    {item.key === "profile" &&
                      (avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={profile.displayName}
                          referrerPolicy="no-referrer"
                          className={`h-5 w-5 rounded-full object-cover ${
                            active ? "ring-2 ring-[#0071e3]" : ""
                          }`}
                        />
                      ) : (
                        <UserCheck className="h-5 w-5" />
                      ))}
                    {item.badge !== undefined && (
                      <span className="absolute -top-1 -right-2 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[#0071e3] px-1 text-[9px] font-semibold text-white">
                        {item.badge}
                      </span>
                    )}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
        </div>
      </nav>
    </div>
  );
}
