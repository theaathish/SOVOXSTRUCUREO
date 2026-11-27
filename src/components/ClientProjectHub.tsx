"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  ExternalLink,
  FolderKanban,
  MessageSquare,
  Pencil,
  Plus,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import {
  canManageMaintenance,
  canManageProjects,
  isPartner,
} from "@/lib/rbac";
import { BillingView } from "@/components/BillingView";
import { TicketsView } from "@/components/TicketsView";
import type {
  ClientRecord,
  Invoice,
  Project,
  TaskItem,
  Ticket,
  UserProfile,
} from "@/types/platform";

interface ClientProjectHubProps {
  profile: UserProfile;
  clients: ClientRecord[];
  projects: Project[];
  tasks: TaskItem[];
  tickets: Ticket[];
  invoices: Invoice[];
  onCreateClient: (
    input: Omit<ClientRecord, "id" | "createdAt" | "updatedAt">
  ) => Promise<void>;
  onUpdateClient: (
    clientId: string,
    patch: Partial<
      Pick<
        ClientRecord,
        "quickNote" | "email" | "name" | "company" | "phone" | "logoUrl" | "leadOrg"
      >
    >
  ) => Promise<void>;
  onDeleteClient: (clientId: string) => Promise<void>;
  onCreateProject: (input: Omit<Project, "id" | "createdAt">) => Promise<void>;
  onUpdateProject: (
    projectId: string,
    patch: Partial<Omit<Project, "id" | "createdAt">>
  ) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
  onCreateTask: (input: Omit<TaskItem, "id" | "createdAt">) => Promise<void>;
  onUpdateTask: (taskId: string, patch: Partial<TaskItem>) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onCreateTicket: (
    input: Omit<Ticket, "id" | "createdAt">,
    initialBody: string
  ) => Promise<void>;
  onUpdateTicket: (
    ticketId: string,
    patch: Partial<Pick<Ticket, "subject" | "status" | "priority" | "slaHours">>
  ) => Promise<void>;
  onDeleteTicket: (ticketId: string) => Promise<void>;
  onCreateInvoice: (input: Omit<Invoice, "id" | "createdAt">) => Promise<void>;
  onUpdateInvoice: (
    invoiceId: string,
    patch: Partial<Omit<Invoice, "id" | "createdAt">>
  ) => Promise<void>;
  onDeleteInvoice: (invoiceId: string) => Promise<void>;
}

type ProjectSegment = "tasks" | "tickets" | "payments" | "maintenance";

const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

function ProgressRing({ value, size = 44 }: { value: number; size?: number }) {
  const stroke = 3;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, Math.max(0, value)) / 100) * circ;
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
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <span className="absolute text-[10px] font-semibold text-[#1d1d1f] tabular-nums">
        {value}%
      </span>
    </div>
  );
}

export function ClientProjectHub({
  profile,
  clients,
  projects,
  tasks,
  tickets,
  invoices,
  onCreateClient,
  onUpdateClient,
  onDeleteClient,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onCreateTicket,
  onUpdateTicket,
  onDeleteTicket,
  onCreateInvoice,
  onUpdateInvoice,
  onDeleteInvoice,
}: ClientProjectHubProps) {
  const partner = isPartner(profile.role);
  const canEditProjects = canManageProjects(profile.role);
  const canEditAmc = canManageMaintenance(profile.role);

  const [selectedClientEmail, setSelectedClientEmail] = useState<string | null>(
    partner ? null : profile.email.toLowerCase()
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null
  );
  const [projectSegment, setProjectSegment] = useState<ProjectSegment>("tasks");

  // Client Create/Edit Modal
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [cName, setCName] = useState("");
  const [cCompany, setCCompany] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cLogoUrl, setCLogoUrl] = useState("");
  const [cNote, setCNote] = useState("");
  const [cLead, setCLead] = useState<"sovo" | "strucureo">("sovo");

  // Project Create/Edit Modal
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [pName, setPName] = useState("");
  const [pClientName, setPClientName] = useState("");
  const [pClientEmail, setPClientEmail] = useState("");
  const [pLogoUrl, setPLogoUrl] = useState("");
  const [pLead, setPLead] = useState<"sovo" | "strucureo">("sovo");
  const [pAmc, setPAmc] = useState<Project["amcPlan"]>("Concierge");
  const [pRenewal, setPRenewal] = useState("2027-06-01");
  const [pStaging, setPStaging] = useState("");
  const [pProgress, setPProgress] = useState("20");

  // Quick Note
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [noteSaved, setNoteSaved] = useState(false);

  // Task Create & Inline Edit
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskOrg, setNewTaskOrg] = useState<"sovo" | "strucureo">(
    "strucureo"
  );
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState("");

  const unifiedClients = useMemo(() => {
    const map = new Map<
      string,
      {
        record: ClientRecord | null;
        email: string;
        company: string;
        name: string;
        phone: string;
        logoUrl: string;
        quickNote: string;
        leadOrg: "sovo" | "strucureo";
        projectList: Project[];
      }
    >();

    for (const c of clients) {
      const key = c.email.toLowerCase();
      map.set(key, {
        record: c,
        email: key,
        company: c.company || c.name,
        name: c.name,
        phone: c.phone || "",
        logoUrl: c.logoUrl || "",
        quickNote: c.quickNote || "",
        leadOrg: c.leadOrg,
        projectList: [],
      });
    }

    for (const p of projects) {
      const key = (p.clientEmail || "unassigned@client").toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          record: null,
          email: key,
          company: p.clientName || "Client",
          name: p.clientName || "Client",
          phone: "",
          logoUrl: p.logoUrl || "",
          quickNote: "",
          leadOrg: p.leadOrg,
          projectList: [],
        });
      } else if (!map.get(key)!.logoUrl && p.logoUrl) {
        map.get(key)!.logoUrl = p.logoUrl;
      }
      map.get(key)!.projectList.push(p);
    }

    return Array.from(map.values());
  }, [clients, projects]);

  const activeClient = useMemo(() => {
    if (!partner) {
      const own = unifiedClients.find(
        (c) => c.email === profile.email.toLowerCase()
      );
      return (
        own || {
          record: null,
          email: profile.email.toLowerCase(),
          company: profile.displayName,
          name: profile.displayName,
          phone: "",
          logoUrl: "",
          quickNote: "",
          leadOrg: "sovo" as const,
          projectList: projects,
        }
      );
    }
    if (!selectedClientEmail) return null;
    return (
      unifiedClients.find((c) => c.email === selectedClientEmail) || null
    );
  }, [partner, unifiedClients, selectedClientEmail, profile, projects]);

  const activeProject = useMemo(() => {
    if (!selectedProjectId) return null;
    return projects.find((p) => p.id === selectedProjectId) || null;
  }, [projects, selectedProjectId]);

  const projectTasks = useMemo(
    () =>
      activeProject
        ? tasks.filter((t) => t.projectId === activeProject.id)
        : [],
    [tasks, activeProject]
  );

  const projectTickets = useMemo(
    () =>
      activeProject
        ? tickets.filter((t) => t.projectId === activeProject.id)
        : [],
    [tickets, activeProject]
  );

  const projectInvoices = useMemo(
    () =>
      activeProject
        ? invoices.filter((i) => i.projectId === activeProject.id)
        : [],
    [invoices, activeProject]
  );

  // Client Modal Helpers
  const openCreateClient = () => {
    setEditingClientId(null);
    setCName("");
    setCCompany("");
    setCEmail("");
    setCPhone("");
    setCLogoUrl("");
    setCNote("");
    setCLead("sovo");
    setClientModalOpen(true);
  };

  const openEditClient = (c: NonNullable<typeof activeClient>) => {
    setEditingClientId(c.record?.id || null);
    setCName(c.name);
    setCCompany(c.company);
    setCEmail(c.email);
    setCPhone(c.phone);
    setCLogoUrl(c.logoUrl || "");
    setCNote(c.quickNote);
    setCLead(c.leadOrg);
    setClientModalOpen(true);
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cEmail.trim()) return;
    if (editingClientId) {
      await onUpdateClient(editingClientId, {
        name: cName.trim() || cCompany.trim(),
        company: cCompany.trim() || cName.trim(),
        email: cEmail.trim().toLowerCase(),
        phone: cPhone.trim(),
        logoUrl: cLogoUrl.trim(),
        quickNote: cNote.trim(),
        leadOrg: cLead,
      });
      setSelectedClientEmail(cEmail.trim().toLowerCase());
    } else {
      await onCreateClient({
        name: cName.trim() || cCompany.trim(),
        company: cCompany.trim() || cName.trim(),
        email: cEmail.trim().toLowerCase(),
        phone: cPhone.trim(),
        logoUrl: cLogoUrl.trim(),
        quickNote: cNote.trim(),
        leadOrg: cLead,
        createdByEmail: profile.email,
      });
    }
    setClientModalOpen(false);
  };

  const handleDeleteClient = async (c: NonNullable<typeof activeClient>) => {
    if (!c.record) return;
    if (!window.confirm(`Delete client "${c.company}"?`)) return;
    await onDeleteClient(c.record.id);
    setSelectedProjectId(null);
    setSelectedClientEmail(null);
  };

  // Project Modal Helpers
  const openCreateProject = () => {
    setEditingProjectId(null);
    setPName("");
    setPClientName(activeClient?.company || "");
    setPClientEmail(activeClient?.email || "");
    setPLogoUrl(activeClient?.logoUrl || "");
    setPLead(activeClient?.leadOrg || "sovo");
    setPAmc("Concierge");
    setPRenewal("2027-06-01");
    setPStaging("");
    setPProgress("20");
    setProjectModalOpen(true);
  };

  const openEditProject = (p: Project) => {
    setEditingProjectId(p.id);
    setPName(p.name);
    setPClientName(p.clientName);
    setPClientEmail(p.clientEmail);
    setPLogoUrl(p.logoUrl || activeClient?.logoUrl || "");
    setPLead(p.leadOrg);
    setPAmc(p.amcPlan);
    setPRenewal(p.amcRenewalDate || "2027-06-01");
    setPStaging(p.stagingUrl || "");
    setPProgress(String(p.progress));
    setProjectModalOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    const progressNum = Math.min(100, Math.max(0, Number(pProgress) || 0));
    if (editingProjectId) {
      await onUpdateProject(editingProjectId, {
        name: pName.trim(),
        clientName: pClientName.trim(),
        clientEmail: pClientEmail.trim().toLowerCase(),
        logoUrl: pLogoUrl.trim(),
        leadOrg: pLead,
        amcPlan: pAmc,
        amcRenewalDate: pRenewal,
        stagingUrl: pStaging.trim() || "",
        progress: progressNum,
      });
    } else {
      await onCreateProject({
        clientId: activeClient?.record?.id,
        name: pName.trim(),
        clientName: pClientName.trim() || activeClient?.company || "Client",
        clientEmail: (
          pClientEmail.trim() ||
          activeClient?.email ||
          ""
        ).toLowerCase(),
        logoUrl: pLogoUrl.trim(),
        leadOrg: pLead,
        status: "active",
        progress: progressNum,
        stagingUrl: pStaging.trim() || "",
        amcPlan: pAmc,
        amcRenewalDate: pRenewal,
        uptimeStatus: "operational",
        sslDaysLeft: 90,
      });
    }
    setProjectModalOpen(false);
  };

  const handleDeleteProject = async (p: Project) => {
    if (!window.confirm(`Delete project "${p.name}"?`)) return;
    await onDeleteProject(p.id);
    if (selectedProjectId === p.id) setSelectedProjectId(null);
  };

  const handleSaveQuickNote = async () => {
    if (!activeClient || noteDraft === null) return;
    if (activeClient.record) {
      await onUpdateClient(activeClient.record.id, { quickNote: noteDraft });
    } else {
      await onCreateClient({
        name: activeClient.name,
        company: activeClient.company,
        email: activeClient.email,
        phone: "",
        quickNote: noteDraft,
        leadOrg: activeClient.leadOrg,
        createdByEmail: profile.email,
      });
    }
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 1500);
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newTaskTitle.trim()) return;
    await onCreateTask({
      projectId: activeProject.id,
      projectName: activeProject.name,
      title: newTaskTitle.trim(),
      status: "backlog",
      assigneeOrg: newTaskOrg,
      priority: "medium",
      dueDate: "2026-12-15",
      clientSignOff: false,
    });
    setNewTaskTitle("");
  };

  return (
    <div className="space-y-5">
      {/* Compact Breadcrumb */}
      {(activeClient || activeProject) && (
        <div className="flex flex-wrap items-center gap-1.5 text-[13px] text-[#6e6e73]">
          {partner && (
            <button
              type="button"
              onClick={() => {
                setSelectedProjectId(null);
                setSelectedClientEmail(null);
                setNoteDraft(null);
              }}
              className="text-[#0066cc] hover:underline"
            >
              Clients
            </button>
          )}
          {activeClient && (
            <>
              {partner && (
                <ChevronRight className="h-3.5 w-3.5 text-[#86868b]" />
              )}
              <button
                type="button"
                onClick={() => setSelectedProjectId(null)}
                className={
                  activeProject
                    ? "text-[#0066cc] hover:underline"
                    : "font-semibold text-[#1d1d1f]"
                }
              >
                {activeClient.company}
              </button>
            </>
          )}
          {activeProject && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[#86868b]" />
              <span className="font-semibold text-[#1d1d1f]">
                {activeProject.name}
              </span>
            </>
          )}
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* LEVEL 1: CLIENTS */}
        {partner && !activeClient && (
          <motion.div
            key="clients-list"
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
                Clients
              </h1>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={openCreateClient}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#0077ed]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Client
                </button>
                <button
                  type="button"
                  onClick={openCreateProject}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#d2d2d7] bg-white px-4 py-1.5 text-[13px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                >
                  <Plus className="h-3.5 w-3.5 text-[#0071e3]" />
                  New Project
                </button>
              </div>
            </div>

            {unifiedClients.length === 0 ? (
              <div className="apple-card p-10 text-center text-[13px] text-[#6e6e73]">
                No clients yet. Click <strong>New Client</strong> to start.
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                {unifiedClients.map((c) => {
                  const due = invoices
                    .filter((i) => i.clientEmail.toLowerCase() === c.email)
                    .reduce(
                      (s, i) =>
                        s +
                        (i.status === "paid"
                          ? 0
                          : Math.max(0, i.amount - (i.paidAmount || 0))),
                      0
                    );
                  return (
                    <motion.div
                      key={c.email}
                      whileHover={{ y: -3 }}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                      className="group relative overflow-hidden rounded-[22px] border border-[#e5e5ea] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_14px_38px_rgba(0,0,0,0.09)]"
                    >
                      {/* Top-right Frosted Glass CRUD Controls */}
                      <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1 rounded-full border border-black/[0.06] bg-white/80 p-1 backdrop-blur-md">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditClient(c);
                          }}
                          className="rounded-full p-1.5 text-[#6e6e73] transition hover:bg-black/[0.06] hover:text-[#1d1d1f]"
                          title="Edit Client"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {c.record && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteClient(c);
                            }}
                            className="rounded-full p-1.5 text-[#6e6e73] transition hover:bg-red-50 hover:text-red-600"
                            title="Delete Client"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedClientEmail(c.email);
                          setNoteDraft(c.quickNote);
                        }}
                        className="block w-full text-left"
                      >
                        {/* Apple Showcase Visual Header with Client Logo as Background */}
                        <div className="relative flex h-[138px] items-center justify-center overflow-hidden bg-[#f5f5f7]">
                          {c.logoUrl ? (
                            <>
                              {/* Ambient diffused logo color backdrop */}
                              <img
                                src={c.logoUrl}
                                alt=""
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 h-full w-full scale-150 object-cover opacity-25 blur-[28px] saturate-150 transition-transform duration-500 group-hover:scale-[1.65]"
                              />
                              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/30 via-white/10 to-white/60" />
                              {/* Crisp floating client brand mark */}
                              <img
                                src={c.logoUrl}
                                alt={c.company}
                                className="relative z-10 h-20 max-w-[160px] object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-105"
                              />
                            </>
                          ) : (
                            <div className="flex h-16 w-16 items-center justify-center rounded-[18px] bg-white text-[26px] font-semibold tracking-tight text-[#1d1d1f] shadow-sm">
                              {c.company.charAt(0).toUpperCase()}
                            </div>
                          )}

                          {/* Lead Org Pill */}
                          <span className="absolute top-3.5 left-3.5 z-10 rounded-full border border-black/[0.06] bg-white/80 px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase text-[#1d1d1f] backdrop-blur-md">
                            {c.leadOrg}
                          </span>
                        </div>

                        {/* Clean Apple Frosted Content Sheet */}
                        <div className="border-t border-[#f0f0f5] bg-white p-5">
                          <h3 className="text-[17px] font-semibold leading-snug tracking-[-0.015em] text-[#1d1d1f]">
                            {c.company}
                          </h3>
                          <p className="mt-0.5 truncate text-[13px] text-[#6e6e73]">
                            {c.email}
                          </p>

                          <div className="mt-4 flex items-center justify-between border-t border-[#f0f0f5] pt-3.5 text-[12px]">
                            <span className="font-medium text-[#6e6e73] tabular-nums">
                              {c.projectList.length}{" "}
                              {c.projectList.length === 1
                                ? "Project"
                                : "Projects"}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                                due > 0
                                  ? "bg-blue-50 text-[#0066cc]"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {due > 0 ? `${formatINR(due)} due` : "Settled"}
                            </span>
                          </div>
                        </div>
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* LEVEL 2: CLIENT ROOM (QUICK NOTE + PROJECTS) */}
        {activeClient && !activeProject && (
          <motion.div
            key={`client-${activeClient.email}`}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {activeClient.logoUrl ? (
                  <img
                    src={activeClient.logoUrl}
                    alt={activeClient.company}
                    className="h-11 w-11 shrink-0 rounded-[10px] border border-[#e5e5ea] bg-white object-contain p-1"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[#f5f5f7] text-[16px] font-semibold text-[#1d1d1f]">
                    {activeClient.company.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[#1d1d1f] sm:text-[26px]">
                    {activeClient.company}
                  </h1>
                  <p className="text-[13px] text-[#6e6e73]">
                    {activeClient.email}
                  </p>
                </div>
              </div>
              {canEditProjects && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditClient(activeClient)}
                    className="rounded-full border border-[#d2d2d7] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                  >
                    Edit Client
                  </button>
                  <button
                    type="button"
                    onClick={openCreateProject}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#0077ed]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    New Project
                  </button>
                </div>
              )}
            </div>

            {partner && (
              <div className="apple-card p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1d1d1f]">
                    <StickyNote className="h-3.5 w-3.5 text-[#0071e3]" />
                    Quick Note
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveQuickNote}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0066cc]"
                  >
                    {noteSaved ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Saved</span>
                      </>
                    ) : (
                      "Save"
                    )}
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={
                    noteDraft !== null ? noteDraft : activeClient.quickNote
                  }
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Internal note..."
                  className="apple-input p-2.5 text-[13px]"
                />
              </div>
            )}

            {activeClient.projectList.length === 0 ? (
              <div className="apple-card p-8 text-center text-[13px] text-[#6e6e73]">
                No projects yet.
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                {activeClient.projectList.map((proj) => {
                  const logo = proj.logoUrl || activeClient.logoUrl;
                  return (
                    <motion.div
                      key={proj.id}
                      whileHover={{ y: -3 }}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                      className="group relative overflow-hidden rounded-[22px] border border-[#e5e5ea] bg-white shadow-[0_4px_20px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_14px_38px_rgba(0,0,0,0.09)]"
                    >
                      {canEditProjects && (
                        <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1 rounded-full border border-black/[0.06] bg-white/80 p-1 backdrop-blur-md">
                          <button
                            type="button"
                            onClick={() => openEditProject(proj)}
                            className="rounded-full p-1.5 text-[#6e6e73] transition hover:bg-black/[0.06] hover:text-[#1d1d1f]"
                            title="Edit Project"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(proj)}
                            className="rounded-full p-1.5 text-[#6e6e73] transition hover:bg-red-50 hover:text-red-600"
                            title="Delete Project"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProjectId(proj.id);
                          setProjectSegment("tasks");
                        }}
                        className="block w-full text-left"
                      >
                        <div className="relative flex h-[120px] items-center justify-center overflow-hidden bg-[#f5f5f7]">
                          {logo ? (
                            <>
                              <img
                                src={logo}
                                alt=""
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 h-full w-full scale-150 object-cover opacity-25 blur-[28px] saturate-150 transition-transform duration-500 group-hover:scale-[1.65]"
                              />
                              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/30 via-white/10 to-white/60" />
                              <img
                                src={logo}
                                alt={proj.name}
                                className="relative z-10 h-16 max-w-[140px] object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-105"
                              />
                            </>
                          ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-white text-[22px] font-semibold text-[#1d1d1f] shadow-sm">
                              {proj.name.charAt(0).toUpperCase()}
                            </div>
                          )}

                          <span className="absolute top-3.5 left-3.5 z-10 rounded-full border border-black/[0.06] bg-white/80 px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase text-[#1d1d1f] backdrop-blur-md">
                            AMC {proj.amcPlan}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3 border-t border-[#f0f0f5] bg-white p-5">
                          <div className="min-w-0">
                            <h3 className="text-[16px] font-semibold leading-snug tracking-[-0.015em] text-[#1d1d1f]">
                              {proj.name}
                            </h3>
                            <p className="mt-0.5 text-[12px] text-[#6e6e73]">
                              {proj.leadOrg.toUpperCase()} ·{" "}
                              <span
                                className={
                                  proj.uptimeStatus === "operational"
                                    ? "text-emerald-700"
                                    : "text-amber-700"
                                }
                              >
                                ● {proj.uptimeStatus}
                              </span>
                            </p>
                          </div>
                          <ProgressRing value={proj.progress} />
                        </div>
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* LEVEL 3: PROJECT ROOM */}
        {activeClient && activeProject && (
          <motion.div
            key={`project-${activeProject.id}`}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            {/* Compact Project Header */}
            <div className="apple-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex items-center gap-3.5">
                {activeProject.logoUrl || activeClient.logoUrl ? (
                  <img
                    src={activeProject.logoUrl || activeClient.logoUrl}
                    alt={activeProject.name}
                    className="h-12 w-12 shrink-0 rounded-[12px] border border-[#e5e5ea] bg-white object-contain p-1.5"
                  />
                ) : null}
                <div>
                  <div className="flex items-center gap-2 text-[12px] text-[#6e6e73]">
                    <span className="rounded-full bg-[#f5f5f7] px-2 py-0.5 font-medium uppercase text-[#1d1d1f]">
                      {activeProject.leadOrg}
                    </span>
                    <span>AMC {activeProject.amcPlan}</span>
                    <span>·</span>
                    <span
                      className={
                        activeProject.uptimeStatus === "operational"
                          ? "text-emerald-700"
                          : "text-amber-700"
                      }
                    >
                      ● {activeProject.uptimeStatus}
                    </span>
                  </div>
                  <h1 className="mt-1 text-[22px] font-semibold tracking-[-0.025em] text-[#1d1d1f] sm:text-[24px]">
                    {activeProject.name}
                  </h1>
                  {activeProject.stagingUrl && (
                    <a
                      href={activeProject.stagingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-[#0066cc] hover:underline"
                    >
                      {activeProject.stagingUrl}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <ProgressRing value={activeProject.progress} size={50} />
                {canEditProjects && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditProject(activeProject)}
                      className="rounded-full border border-[#d2d2d7] bg-white p-2 text-[#6e6e73] hover:text-[#1d1d1f]"
                      title="Edit Project"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(activeProject)}
                      className="rounded-full border border-[#d2d2d7] bg-white p-2 text-[#6e6e73] hover:border-red-200 hover:text-red-600"
                      title="Delete Project"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Apple Spring Segmented Bar (4-column single row on mobile) */}
            <div className="grid w-full grid-cols-4 gap-1 rounded-[12px] bg-[#f5f5f7] p-1 sm:inline-flex sm:w-auto">
              {(
                [
                  {
                    key: "tasks" as ProjectSegment,
                    label: "Tasks",
                    count: projectTasks.length,
                    icon: FolderKanban,
                  },
                  {
                    key: "tickets" as ProjectSegment,
                    label: "Tickets",
                    count: projectTickets.length,
                    icon: MessageSquare,
                  },
                  {
                    key: "payments" as ProjectSegment,
                    label: "Payments",
                    count: projectInvoices.length,
                    icon: CreditCard,
                  },
                  {
                    key: "maintenance" as ProjectSegment,
                    label: "AMC",
                    icon: Activity,
                  },
                ] as const
              ).map((seg) => {
                const Icon = seg.icon;
                const active = projectSegment === seg.key;
                return (
                  <button
                    key={seg.key}
                    type="button"
                    onClick={() => setProjectSegment(seg.key)}
                    className={`relative flex items-center justify-center gap-1 rounded-[9px] px-1.5 py-2 text-[11px] font-medium transition sm:justify-start sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-[13px] ${
                      active ? "text-[#1d1d1f]" : "text-[#6e6e73]"
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="appleProjectSegment"
                        transition={{
                          type: "spring",
                          stiffness: 460,
                          damping: 34,
                        }}
                        className="absolute inset-0 rounded-[9px] bg-white shadow-xs"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1 sm:gap-1.5">
                      <Icon className="hidden h-3.5 w-3.5 text-[#0071e3] sm:block" />
                      <span>{seg.label}</span>
                      {"count" in seg && seg.count !== undefined && (
                        <span className="text-[10px] text-[#86868b] tabular-nums sm:text-[11px]">
                          {seg.count}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {/* TASKS CRUD */}
              {projectSegment === "tasks" && (
                <motion.div
                  key="seg-tasks"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-3"
                >
                  {canEditProjects && (
                    <form
                      onSubmit={handleAddTask}
                      className="apple-card flex flex-wrap items-center gap-2 p-2.5"
                    >
                      <input
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        placeholder="New task..."
                        className="apple-input h-[36px] min-w-[180px] flex-1 px-3 text-[13px]"
                      />
                      <select
                        value={newTaskOrg}
                        onChange={(e) =>
                          setNewTaskOrg(e.target.value as "sovo" | "strucureo")
                        }
                        className="apple-input h-[36px] !w-auto px-2.5 text-[12px]"
                      >
                        <option value="strucureo">Strucureo</option>
                        <option value="sovo">SOVO</option>
                      </select>
                      <button
                        type="submit"
                        className="h-[36px] rounded-full bg-[#0071e3] px-4 text-[12px] font-medium text-white"
                      >
                        Add
                      </button>
                    </form>
                  )}

                  {projectTasks.length === 0 ? (
                    <div className="apple-card p-8 text-center text-[13px] text-[#6e6e73]">
                      No tasks yet.
                    </div>
                  ) : (
                    <div className="apple-card divide-y divide-[#e5e5ea] overflow-hidden">
                      {projectTasks.map((task) => {
                        const isEditing = editingTaskId === task.id;
                        return (
                          <div
                            key={task.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                          >
                            <div className="min-w-0 flex-1">
                              {isEditing ? (
                                <div className="flex items-center gap-2">
                                  <input
                                    autoFocus
                                    value={editingTaskTitle}
                                    onChange={(e) =>
                                      setEditingTaskTitle(e.target.value)
                                    }
                                    className="apple-input h-[32px] max-w-md px-2.5 text-[13px]"
                                  />
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (editingTaskTitle.trim()) {
                                        await onUpdateTask(task.id, {
                                          title: editingTaskTitle.trim(),
                                        });
                                      }
                                      setEditingTaskId(null);
                                    }}
                                    className="rounded-full bg-[#0071e3] px-3 py-1 text-[11px] font-medium text-white"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingTaskId(null)}
                                    className="text-[11px] text-[#6e6e73]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <p className="text-[14px] font-medium text-[#1d1d1f]">
                                    {task.title}
                                  </p>
                                  <p className="text-[11px] text-[#6e6e73]">
                                    {task.assigneeOrg.toUpperCase()} ·{" "}
                                    {task.dueDate}
                                  </p>
                                </>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {canEditProjects && (
                                <select
                                  value={task.status}
                                  onChange={(e) =>
                                    onUpdateTask(task.id, {
                                      status: e.target
                                        .value as TaskItem["status"],
                                    })
                                  }
                                  className="apple-input h-[30px] !w-auto px-2 text-[11px]"
                                >
                                  <option value="backlog">Backlog</option>
                                  <option value="in_progress">In Progress</option>
                                  <option value="review">Review</option>
                                  <option value="done">Done</option>
                                </select>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateTask(task.id, {
                                    clientSignOff: !task.clientSignOff,
                                  })
                                }
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                                  task.clientSignOff
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "border border-[#d2d2d7] text-[#1d1d1f]"
                                }`}
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                {task.clientSignOff ? "Signed" : "Sign Off"}
                              </button>

                              {canEditProjects && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingTaskId(task.id);
                                      setEditingTaskTitle(task.title);
                                    }}
                                    className="rounded-full p-1 text-[#86868b] hover:text-[#1d1d1f]"
                                    title="Edit Task"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteTask(task.id)}
                                    className="rounded-full p-1 text-[#86868b] hover:text-red-600"
                                    title="Delete Task"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

              {/* TICKETS CRUD (EMBEDDED, NO DUPLICATE HEADER) */}
              {projectSegment === "tickets" && (
                <motion.div
                  key="seg-tickets"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  <TicketsView
                    embedded
                    profile={profile}
                    tickets={projectTickets}
                    projects={[activeProject]}
                    onCreateTicket={onCreateTicket}
                    onUpdateTicket={onUpdateTicket}
                    onDeleteTicket={onDeleteTicket}
                  />
                </motion.div>
              )}

              {/* PAYMENTS CRUD (EMBEDDED, NO DUPLICATE HEADER) */}
              {projectSegment === "payments" && (
                <motion.div
                  key="seg-payments"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  <BillingView
                    embedded
                    profile={profile}
                    invoices={projectInvoices}
                    projects={[activeProject]}
                    onCreateInvoice={onCreateInvoice}
                    onUpdateInvoice={onUpdateInvoice}
                    onDeleteInvoice={onDeleteInvoice}
                  />
                </motion.div>
              )}

              {/* AMC */}
              {projectSegment === "maintenance" && (
                <motion.div
                  key="seg-amc"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="apple-card flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <div className="space-y-1 text-[13px]">
                    <p className="font-semibold text-[#1d1d1f]">
                      AMC Plan: {activeProject.amcPlan}
                    </p>
                    <p className="text-[#6e6e73] tabular-nums">
                      Renewal: {activeProject.amcRenewalDate || "TBD"} · SSL:{" "}
                      {activeProject.sslDaysLeft} days left
                    </p>
                  </div>
                  {canEditAmc && (
                    <div className="flex gap-1.5">
                      {(
                        ["operational", "maintenance", "degraded"] as const
                      ).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            onUpdateProject(activeProject.id, {
                              uptimeStatus: st,
                            })
                          }
                          className={`rounded-full px-3 py-1 text-[11px] font-medium capitalize ${
                            activeProject.uptimeStatus === st
                              ? "bg-[#0071e3] text-white"
                              : "border border-[#d2d2d7] text-[#6e6e73]"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Client Create / Edit Modal */}
      <AnimatePresence>
        {clientModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setClientModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveClient}
              className="w-full max-w-md space-y-3 rounded-[14px] border border-[#d2d2d7] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[17px] font-semibold">
                  {editingClientId ? "Edit Client" : "New Client"}
                </h3>
                <button
                  type="button"
                  onClick={() => setClientModalOpen(false)}
                  className="rounded-full p-1 text-[#6e6e73]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <input
                required
                value={cCompany}
                onChange={(e) => setCCompany(e.target.value)}
                placeholder="Company / Brand"
                className="apple-input h-[40px] px-3 text-[13px]"
              />
              <input
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Contact Name"
                className="apple-input h-[40px] px-3 text-[13px]"
              />
              <input
                type="email"
                required
                value={cEmail}
                onChange={(e) => setCEmail(e.target.value)}
                placeholder="Client Gmail / Email"
                className="apple-input h-[40px] px-3 text-[13px]"
              />
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                  placeholder="Phone (optional)"
                  className="apple-input h-[40px] px-3 text-[13px]"
                />
                <select
                  value={cLead}
                  onChange={(e) =>
                    setCLead(e.target.value as "sovo" | "strucureo")
                  }
                  className="apple-input h-[40px] px-3 text-[13px]"
                >
                  <option value="sovo">Lead: SOVO</option>
                  <option value="strucureo">Lead: Strucureo</option>
                </select>
              </div>
              <input
                value={cLogoUrl}
                onChange={(e) => setCLogoUrl(e.target.value)}
                placeholder="Logo URL (optional)"
                className="apple-input h-[40px] px-3 text-[13px]"
              />
              <textarea
                rows={2}
                value={cNote}
                onChange={(e) => setCNote(e.target.value)}
                placeholder="Quick Note (optional)"
                className="apple-input p-3 text-[13px]"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setClientModalOpen(false)}
                  className="rounded-full px-4 py-1.5 text-[13px] text-[#6e6e73]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#0071e3] px-5 py-1.5 text-[13px] font-medium text-white"
                >
                  {editingClientId ? "Save" : "Create"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Project Create / Edit Modal */}
      <AnimatePresence>
        {projectModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setProjectModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveProject}
              className="w-full max-w-md space-y-3 rounded-[14px] border border-[#d2d2d7] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[17px] font-semibold">
                  {editingProjectId ? "Edit Project" : "New Project"}
                </h3>
                <button
                  type="button"
                  onClick={() => setProjectModalOpen(false)}
                  className="rounded-full p-1 text-[#6e6e73]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <input
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Project Name"
                className="apple-input h-[40px] px-3 text-[13px]"
              />
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  required
                  value={pClientName}
                  onChange={(e) => setPClientName(e.target.value)}
                  placeholder="Client Brand"
                  className="apple-input h-[40px] px-3 text-[13px]"
                />
                <input
                  type="email"
                  required
                  value={pClientEmail}
                  onChange={(e) => setPClientEmail(e.target.value)}
                  placeholder="Client Gmail"
                  className="apple-input h-[40px] px-3 text-[13px]"
                />
              </div>
              <input
                value={pStaging}
                onChange={(e) => setPStaging(e.target.value)}
                placeholder="Live / Staging URL (https://...)"
                className="apple-input h-[40px] px-3 text-[13px]"
              />
              <input
                value={pLogoUrl}
                onChange={(e) => setPLogoUrl(e.target.value)}
                placeholder="Logo URL (optional)"
                className="apple-input h-[40px] px-3 text-[13px]"
              />
              <div className="grid gap-2.5 sm:grid-cols-3">
                <select
                  value={pLead}
                  onChange={(e) =>
                    setPLead(e.target.value as "sovo" | "strucureo")
                  }
                  className="apple-input h-[40px] px-2.5 text-[12px]"
                >
                  <option value="sovo">SOVO</option>
                  <option value="strucureo">Strucureo</option>
                </select>
                <select
                  value={pAmc}
                  onChange={(e) =>
                    setPAmc(e.target.value as Project["amcPlan"])
                  }
                  className="apple-input h-[40px] px-2.5 text-[12px]"
                >
                  <option value="Concierge">Concierge</option>
                  <option value="Essential">Essential</option>
                  <option value="Enterprise">Enterprise</option>
                  <option value="None">No AMC</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={pProgress}
                  onChange={(e) => setPProgress(e.target.value)}
                  placeholder="Progress %"
                  className="apple-input h-[40px] px-2.5 text-[12px] tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setProjectModalOpen(false)}
                  className="rounded-full px-4 py-1.5 text-[13px] text-[#6e6e73]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#0071e3] px-5 py-1.5 text-[13px] font-medium text-white"
                >
                  {editingProjectId ? "Save" : "Create"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
