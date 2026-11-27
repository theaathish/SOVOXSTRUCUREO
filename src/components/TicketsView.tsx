"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Clock,
  EyeOff,
  Globe,
  Pencil,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useTicketMessages } from "@/hooks/usePlatformData";
import { canWriteInternalNote, getRoleLabel, isPartner } from "@/lib/rbac";
import type { Project, Ticket, UserProfile } from "@/types/platform";

interface TicketsViewProps {
  profile: UserProfile;
  tickets: Ticket[];
  projects: Project[];
  embedded?: boolean;
  onCreateTicket: (
    input: Omit<Ticket, "id" | "createdAt">,
    initialBody: string
  ) => Promise<void>;
  onUpdateTicket: (
    ticketId: string,
    patch: Partial<Pick<Ticket, "subject" | "status" | "priority" | "slaHours">>
  ) => Promise<void>;
  onDeleteTicket: (ticketId: string) => Promise<void>;
}

export function TicketsView({
  profile,
  tickets,
  projects,
  embedded = false,
  onCreateTicket,
  onUpdateTicket,
  onDeleteTicket,
}: TicketsViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [subject, setSubject] = useState("");
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [priority, setPriority] = useState<Ticket["priority"]>("high");
  const [initialMessage, setInitialMessage] = useState("");

  const [replyBody, setReplyBody] = useState("");
  const [replyVisibility, setReplyVisibility] = useState<"public" | "internal">(
    "public"
  );

  const canInternal = canWriteInternalNote(profile.role);
  const partner = isPartner(profile.role);

  const activeTicket =
    tickets.find((t) => t.id === selectedId) || tickets[0] || null;
  const { messages, sendMessage } = useTicketMessages(
    activeTicket?.id || null,
    canInternal
  );

  const openCreate = () => {
    setEditingId(null);
    setSubject("");
    setProjectId(projects[0]?.id || "");
    setPriority("high");
    setInitialMessage("");
    setModalOpen(true);
  };

  const openEdit = (t: Ticket) => {
    setEditingId(t.id);
    setSubject(t.subject);
    setPriority(t.priority);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const sla = priority === "urgent" ? 2 : priority === "high" ? 4 : 12;
    if (editingId) {
      await onUpdateTicket(editingId, {
        subject: subject.trim(),
        priority,
        slaHours: sla,
      });
    } else {
      const proj = projects.find((p) => p.id === projectId) || projects[0];
      await onCreateTicket(
        {
          projectId: proj?.id || "general",
          projectName: proj?.name || "Support",
          clientEmail: proj?.clientEmail || profile.email,
          subject: subject.trim(),
          status: "open",
          priority,
          slaHours: sla,
          createdByEmail: profile.email,
          createdByName: profile.displayName,
          createdByRole: profile.role,
        },
        initialMessage
      );
    }
    setModalOpen(false);
  };

  const handleDelete = async (t: Ticket) => {
    if (!window.confirm(`Delete ticket "${t.subject}"?`)) return;
    await onDeleteTicket(t.id);
    if (selectedId === t.id) setSelectedId(null);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyBody.trim()) return;
    await sendMessage(
      activeTicket.id,
      profile,
      replyBody,
      canInternal ? replyVisibility : "public"
    );
    setReplyBody("");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        {!embedded ? (
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
            Tickets
          </h1>
        ) : (
          <span className="text-[13px] font-medium text-[#6e6e73]">
            {tickets.length} ticket{tickets.length === 1 ? "" : "s"}
          </span>
        )}
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#0077ed]"
        >
          <Plus className="h-3.5 w-3.5" />
          New Ticket
        </button>
      </div>

      {tickets.length === 0 ? (
        <div className="apple-card p-8 text-center text-[13px] text-[#6e6e73]">
          No tickets yet.
        </div>
      ) : (
        <div className="apple-card grid min-h-[420px] overflow-hidden lg:grid-cols-12">
          <div className="max-h-[190px] divide-y divide-[#e5e5ea] overflow-y-auto border-b border-[#e5e5ea] lg:col-span-4 lg:max-h-none lg:border-r lg:border-b-0">
            {tickets.map((t) => {
              const selected = activeTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full p-3.5 text-left transition ${
                    selected ? "bg-[#0071e3]/[0.06]" : "hover:bg-[#fbfbfd]"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-[#6e6e73]">
                    <span className="truncate">{t.projectName}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
                      <Clock className="h-3 w-3" />
                      {t.slaHours}h
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] font-semibold text-[#1d1d1f]">
                    {t.subject}
                  </p>
                  <p className="mt-0.5 text-[11px] capitalize text-[#6e6e73]">
                    {t.status.replace("_", " ")} · {t.priority}
                  </p>
                </button>
              );
            })}
          </div>

          {activeTicket && (
            <div className="flex flex-col justify-between lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e5ea] bg-[#fbfbfd] px-4 py-3">
                <div className="min-w-0">
                  <h3 className="truncate text-[15px] font-semibold text-[#1d1d1f]">
                    {activeTicket.subject}
                  </h3>
                  <p className="text-[11px] text-[#6e6e73]">
                    {activeTicket.createdByName} · {activeTicket.slaHours}h SLA
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {partner && (
                    <>
                      <select
                        value={activeTicket.status}
                        onChange={(e) =>
                          onUpdateTicket(activeTicket.id, {
                            status: e.target.value as Ticket["status"],
                          })
                        }
                        className="apple-input h-[30px] !w-auto px-2.5 text-[11px]"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="waiting_client">Waiting</option>
                        <option value="resolved">Resolved</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => openEdit(activeTicket)}
                        className="rounded-full border border-[#d2d2d7] bg-white p-1.5 text-[#6e6e73] hover:text-[#1d1d1f]"
                        title="Edit Ticket"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(activeTicket)}
                        className="rounded-full border border-[#d2d2d7] bg-white p-1.5 text-[#6e6e73] hover:border-red-200 hover:text-red-600"
                        title="Delete Ticket"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                {messages.map((m) => {
                  const isInternal = m.visibility === "internal";
                  const isMe = m.senderEmail === profile.email;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${
                        isMe ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-[12px] px-3.5 py-2 text-[13px] ${
                          isInternal
                            ? "border border-amber-200 bg-amber-50 text-amber-950"
                            : isMe
                            ? "bg-[#0071e3] text-white"
                            : "bg-[#f5f5f7] text-[#1d1d1f]"
                        }`}
                      >
                        <div className="mb-0.5 flex items-center gap-2 text-[10px] opacity-80">
                          <span className="font-semibold">{m.senderName}</span>
                          <span>{getRoleLabel(m.senderRole)}</span>
                          {isInternal && (
                            <span className="inline-flex items-center gap-0.5">
                              <EyeOff className="h-2.5 w-2.5" />
                              Internal
                            </span>
                          )}
                        </div>
                        <p>{m.body}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSend}
                className="border-t border-[#e5e5ea] bg-[#fbfbfd] p-3"
              >
                {canInternal && (
                  <div className="mb-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReplyVisibility("public")}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        replyVisibility === "public"
                          ? "bg-[#0071e3] text-white"
                          : "text-[#6e6e73]"
                      }`}
                    >
                      <Globe className="h-3 w-3" />
                      Public
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyVisibility("internal")}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        replyVisibility === "internal"
                          ? "bg-amber-500 text-white"
                          : "text-[#6e6e73]"
                      }`}
                    >
                      <EyeOff className="h-3 w-3" />
                      Internal
                    </button>
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder={
                      replyVisibility === "internal" && canInternal
                        ? "Internal note..."
                        : "Reply..."
                    }
                    className="apple-input h-[36px] flex-1 px-3 text-[13px]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-[10px] bg-[#0071e3] px-3.5 text-[12px] font-medium text-white hover:bg-[#0077ed]"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Ticket Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSave}
              className="w-full max-w-md space-y-3 rounded-[14px] border border-[#d2d2d7] bg-white p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[17px] font-semibold text-[#1d1d1f]">
                  {editingId ? "Edit Ticket" : "New Ticket"}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full p-1 text-[#6e6e73]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                className="apple-input h-[40px] px-3 text-[13px]"
              />

              <div className="grid gap-2.5 sm:grid-cols-2">
                {!editingId && projects.length > 0 && (
                  <select
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                    className="apple-input h-[40px] px-3 text-[13px]"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  value={priority}
                  onChange={(e) =>
                    setPriority(e.target.value as Ticket["priority"])
                  }
                  className="apple-input h-[40px] px-3 text-[13px]"
                >
                  <option value="low">Low (12h)</option>
                  <option value="medium">Medium (12h)</option>
                  <option value="high">High (4h)</option>
                  <option value="urgent">Urgent (2h)</option>
                </select>
              </div>

              {!editingId && (
                <textarea
                  rows={3}
                  required
                  value={initialMessage}
                  onChange={(e) => setInitialMessage(e.target.value)}
                  placeholder="Details..."
                  className="apple-input p-3 text-[13px]"
                />
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full px-4 py-1.5 text-[13px] text-[#6e6e73]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#0071e3] px-5 py-1.5 text-[13px] font-medium text-white"
                >
                  {editingId ? "Save" : "Submit"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
