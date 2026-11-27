"use client";

import React, { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  Copy,
  Download,
  Eye,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { downloadInvoicePdf, generateInvoicePdf } from "@/lib/invoicePdf";
import {
  canUpdatePaymentStatus,
  canViewPartnerSplits,
  isPartner,
} from "@/lib/rbac";
import type { Invoice, Project, UserProfile } from "@/types/platform";

interface BillingViewProps {
  profile: UserProfile;
  invoices: Invoice[];
  projects: Project[];
  embedded?: boolean;
  onCreateInvoice: (input: Omit<Invoice, "id" | "createdAt">) => Promise<void>;
  onUpdateInvoice: (
    invoiceId: string,
    patch: Partial<Omit<Invoice, "id" | "createdAt">>
  ) => Promise<void>;
  onDeleteInvoice: (invoiceId: string) => Promise<void>;
}

const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

export function BillingView({
  profile,
  invoices,
  projects,
  embedded = false,
  onCreateInvoice,
  onUpdateInvoice,
  onDeleteInvoice,
}: BillingViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [busyPdf, setBusyPdf] = useState(false);
  const [previewPdf, setPreviewPdf] = useState<{
    url: string;
    filename: string;
  } | null>(null);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("150000");
  const [dueDate, setDueDate] = useState("2026-12-15");
  const [accountName, setAccountName] = useState("SOVO Collective LLP");
  const [accountNumber, setAccountNumber] = useState("50200084910234");
  const [ifsc, setIfsc] = useState("HDFC0001289");
  const [bankName, setBankName] = useState("HDFC Bank, Chennai");
  const [upiId, setUpiId] = useState("sovo.studio@hdfcbank");
  const [sovoSplit, setSovoSplit] = useState("45");

  const [partialAmt, setPartialAmt] = useState("");

  const activeInvoice =
    invoices.find((inv) => inv.id === selectedId) || invoices[0] || null;

  const canReconcile = canUpdatePaymentStatus(profile.role);
  const showSplits = canViewPartnerSplits(profile.role);
  const partner = isPartner(profile.role);

  const openCreateModal = () => {
    setEditingId(null);
    setProjectId(projects[0]?.id || "");
    setTitle("");
    setAmount("150000");
    setDueDate("2026-12-15");
    setSovoSplit("45");
    setModalOpen(true);
  };

  const openEditModal = (inv: Invoice) => {
    setEditingId(inv.id);
    setProjectId(inv.projectId);
    setTitle(inv.title);
    setAmount(String(inv.amount));
    setDueDate(inv.dueDate);
    setAccountName(inv.bankDetails.accountName);
    setAccountNumber(inv.bankDetails.accountNumber);
    setIfsc(inv.bankDetails.ifsc);
    setBankName(inv.bankDetails.bankName);
    setUpiId(inv.bankDetails.upiId);
    setSovoSplit(String(inv.sovoSplitPercent));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const proj = projects.find((p) => p.id === projectId) || projects[0];
    const numAmount = Math.max(0, Number(amount) || 0);
    const sovoPct = Math.min(100, Math.max(0, Number(sovoSplit) || 50));

    if (editingId) {
      await onUpdateInvoice(editingId, {
        title: title.trim() || "Milestone Invoice",
        amount: numAmount,
        dueDate,
        bankDetails: {
          accountName,
          accountNumber,
          ifsc,
          bankName,
          upiId,
        },
        sovoSplitPercent: sovoPct,
        strucureoSplitPercent: 100 - sovoPct,
      });
    } else {
      await onCreateInvoice({
        invoiceNumber: `SS-${new Date().getFullYear()}-${String(
          invoices.length + 1
        ).padStart(3, "0")}`,
        projectId: proj?.id || "general",
        projectName: proj?.name || "Project",
        clientName: proj?.clientName || "Client",
        clientEmail: proj?.clientEmail || "",
        title: title.trim() || "Milestone Invoice",
        amount: numAmount,
        paidAmount: 0,
        currency: "INR",
        status: "issued",
        dueDate,
        bankDetails: {
          accountName,
          accountNumber,
          ifsc,
          bankName,
          upiId,
        },
        sovoSplitPercent: sovoPct,
        strucureoSplitPercent: 100 - sovoPct,
        partnerSettlementStatus: "pending",
      });
    }
    setModalOpen(false);
  };

  const handleDelete = async (inv: Invoice) => {
    if (!window.confirm(`Delete invoice ${inv.invoiceNumber}?`)) return;
    await onDeleteInvoice(inv.id);
    if (selectedId === inv.id) setSelectedId(null);
  };

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1400);
  };

  const upiUri = activeInvoice
    ? `upi://pay?pa=${encodeURIComponent(
        activeInvoice.bankDetails.upiId
      )}&pn=${encodeURIComponent(
        activeInvoice.bankDetails.accountName
      )}&am=${Math.max(
        0,
        activeInvoice.amount - (activeInvoice.paidAmount || 0)
      )}&cu=INR&tn=${encodeURIComponent(activeInvoice.invoiceNumber)}`
    : "";

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-3">
        {!embedded ? (
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[#1d1d1f]">
            Billing
          </h1>
        ) : (
          <span className="text-[13px] font-medium text-[#6e6e73]">
            {invoices.length} invoice{invoices.length === 1 ? "" : "s"}
          </span>
        )}
        {partner && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#0077ed]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Invoice
          </button>
        )}
      </div>

      {/* Invoice List Strip (only when >1 invoice) */}
      {invoices.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {invoices.map((inv) => {
            const selected = activeInvoice?.id === inv.id;
            return (
              <button
                key={inv.id}
                type="button"
                onClick={() => setSelectedId(inv.id)}
                className={`shrink-0 rounded-[10px] border px-3.5 py-2 text-left text-[12px] transition ${
                  selected
                    ? "border-[#0071e3] bg-[#0071e3]/[0.05] text-[#1d1d1f]"
                    : "border-[#e5e5ea] bg-white text-[#6e6e73] hover:border-[#d2d2d7]"
                }`}
              >
                <p className="font-semibold text-[#1d1d1f]">
                  {inv.invoiceNumber} · {formatINR(inv.amount)}
                </p>
                <p className="truncate max-w-[180px] text-[11px]">{inv.title}</p>
              </button>
            );
          })}
        </div>
      )}

      {invoices.length === 0 ? (
        <div className="apple-card p-8 text-center text-[13px] text-[#6e6e73]">
          No invoices yet.
        </div>
      ) : (
        activeInvoice && (
          <div className="space-y-4">
            {/* Clean Invoice Detail Card */}
            <div className="apple-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e5e5ea] bg-[#fbfbfd] px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-medium text-[#6e6e73]">
                      {activeInvoice.invoiceNumber}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        activeInvoice.status === "paid"
                          ? "bg-emerald-50 text-emerald-700"
                          : activeInvoice.status === "partial"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-blue-50 text-[#0066cc]"
                      }`}
                    >
                      {activeInvoice.status === "paid"
                        ? "Paid"
                        : activeInvoice.status === "partial"
                        ? "Partial"
                        : "Issued"}
                    </span>
                  </div>
                  <h3 className="mt-1 text-[17px] font-semibold text-[#1d1d1f]">
                    {activeInvoice.title}
                  </h3>
                  <p className="text-[12px] text-[#6e6e73]">
                    {activeInvoice.clientName} · Due {activeInvoice.dueDate}
                  </p>
                </div>

                <div className="flex w-full flex-col items-start gap-2 sm:w-auto sm:items-end">
                  <p className="text-[22px] font-semibold tracking-[-0.02em] text-[#1d1d1f] tabular-nums sm:text-[24px]">
                    {formatINR(activeInvoice.amount)}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyPdf}
                      onClick={async () => {
                        setBusyPdf(true);
                        try {
                          const { blobUrl, filename } =
                            await generateInvoicePdf(activeInvoice);
                          setPreviewPdf({ url: blobUrl, filename });
                        } finally {
                          setBusyPdf(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#d2d2d7] bg-white px-3 py-1 text-[12px] font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#0071e3]" />
                      Preview
                    </button>
                    <button
                      type="button"
                      disabled={busyPdf}
                      onClick={async () => {
                        setBusyPdf(true);
                        try {
                          await downloadInvoicePdf(activeInvoice);
                        } finally {
                          setBusyPdf(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#0071e3] px-3 py-1 text-[12px] font-medium text-white hover:bg-[#0077ed]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      PDF
                    </button>
                    {partner && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(activeInvoice)}
                          className="rounded-full border border-[#d2d2d7] bg-white p-1.5 text-[#6e6e73] hover:text-[#1d1d1f]"
                          title="Edit Invoice"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(activeInvoice)}
                          className="rounded-full border border-[#d2d2d7] bg-white p-1.5 text-[#6e6e73] hover:border-red-200 hover:text-red-600"
                          title="Delete Invoice"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Bank Transfer + UPI QR */}
              <div className="grid gap-5 p-5 sm:grid-cols-12">
                <div className="grid gap-2 sm:col-span-8 sm:grid-cols-2">
                  {[
                    {
                      k: "accName",
                      label: "Beneficiary",
                      val: activeInvoice.bankDetails.accountName,
                    },
                    {
                      k: "accNum",
                      label: "Account No.",
                      val: activeInvoice.bankDetails.accountNumber,
                    },
                    {
                      k: "ifsc",
                      label: "IFSC",
                      val: activeInvoice.bankDetails.ifsc,
                    },
                    {
                      k: "upi",
                      label: "UPI ID",
                      val: activeInvoice.bankDetails.upiId,
                    },
                  ].map((row) => (
                    <div
                      key={row.k}
                      className="flex items-center justify-between rounded-[10px] border border-[#e5e5ea] bg-[#fbfbfd] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] text-[#86868b]">
                          {row.label}
                        </p>
                        <p className="truncate text-[12px] font-medium text-[#1d1d1f] tabular-nums">
                          {row.val}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(row.k, row.val)}
                        className="ml-2 shrink-0 text-[#0066cc]"
                      >
                        {copiedKey === row.k ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col items-center justify-center rounded-[10px] border border-[#e5e5ea] bg-[#fbfbfd] p-3 sm:col-span-4">
                  <div className="rounded-[8px] bg-white p-2">
                    <QRCodeSVG value={upiUri} size={108} level="M" />
                  </div>
                  <span className="mt-1.5 text-[10px] font-medium text-[#6e6e73]">
                    Scan UPI
                  </span>
                </div>
              </div>

              {/* Compact Partner Controls Bar */}
              {(canReconcile || showSplits) && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e5ea] bg-[#fbfbfd] px-5 py-3 text-[12px]">
                  {canReconcile && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateInvoice(activeInvoice.id, {
                            status: "paid",
                            paidAmount: activeInvoice.amount,
                            paidAt: new Date().toISOString(),
                            updatedByEmail: profile.email,
                          })
                        }
                        className="rounded-full bg-[#0071e3] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#0077ed]"
                      >
                        Mark Paid
                      </button>
                      <input
                        type="number"
                        value={partialAmt}
                        onChange={(e) => setPartialAmt(e.target.value)}
                        placeholder="Partial ₹"
                        className="apple-input h-[26px] !w-24 px-2 text-[11px] tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateInvoice(activeInvoice.id, {
                            status: "partial",
                            paidAmount:
                              Number(partialAmt) ||
                              Math.round(activeInvoice.amount / 2),
                            updatedByEmail: profile.email,
                          })
                        }
                        className="rounded-full border border-[#d2d2d7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1d1d1f]"
                      >
                        Partial
                      </button>
                    </div>
                  )}

                  {showSplits && (
                    <div className="flex items-center gap-3 text-[12px] text-[#6e6e73] tabular-nums">
                      <span>
                        SOVO {activeInvoice.sovoSplitPercent}%:{" "}
                        <strong className="text-[#1d1d1f]">
                          {formatINR(
                            Math.round(
                              (activeInvoice.amount *
                                activeInvoice.sovoSplitPercent) /
                                100
                            )
                          )}
                        </strong>
                      </span>
                      <span>
                        Strucureo {activeInvoice.strucureoSplitPercent}%:{" "}
                        <strong className="text-[#1d1d1f]">
                          {formatINR(
                            Math.round(
                              (activeInvoice.amount *
                                activeInvoice.strucureoSplitPercent) /
                                100
                            )
                          )}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateInvoice(activeInvoice.id, {
                            partnerSettlementStatus:
                              activeInvoice.partnerSettlementStatus ===
                              "settled"
                                ? "pending"
                                : "settled",
                          })
                        }
                        className="font-medium text-[#0066cc] hover:underline"
                      >
                        {activeInvoice.partnerSettlementStatus === "settled"
                          ? "Settled ✓"
                          : "Settle Split"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* Create / Edit Invoice Modal */}
      <AnimatePresence>
        {modalOpen && partner && (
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
              className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-[14px] border border-[#d2d2d7] bg-white p-5 shadow-2xl sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[17px] font-semibold text-[#1d1d1f]">
                  {editingId ? "Edit Invoice" : "New Invoice"}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full p-1 text-[#6e6e73] hover:bg-[#f5f5f7]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {!editingId && (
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
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title"
                  className="apple-input h-[40px] px-3 text-[13px]"
                />
                <input
                  type="number"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Amount (INR)"
                  className="apple-input h-[40px] px-3 text-[13px] tabular-nums"
                />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="apple-input h-[40px] px-3 text-[13px]"
                />
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="UPI ID"
                  className="apple-input h-[40px] px-3 text-[13px]"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={sovoSplit}
                  onChange={(e) => setSovoSplit(e.target.value)}
                  placeholder="SOVO Split %"
                  className="apple-input h-[40px] px-3 text-[13px] tabular-nums"
                />
                <input
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Beneficiary"
                  className="apple-input h-[40px] px-3 text-[13px]"
                />
                <input
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Account No."
                  className="apple-input h-[40px] px-3 text-[13px] tabular-nums"
                />
                <input
                  value={ifsc}
                  onChange={(e) => setIfsc(e.target.value)}
                  placeholder="IFSC"
                  className="apple-input h-[40px] px-3 text-[13px]"
                />
                <input
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Bank"
                  className="apple-input h-[40px] px-3 text-[13px]"
                />
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full px-4 py-1.5 text-[13px] text-[#6e6e73]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#0071e3] px-5 py-1.5 text-[13px] font-medium text-white hover:bg-[#0077ed]"
                >
                  {editingId ? "Save Changes" : "Create"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PDF Preview Modal */}
      <AnimatePresence>
        {previewPdf && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              URL.revokeObjectURL(previewPdf.url);
              setPreviewPdf(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-[14px] border border-[#d2d2d7] bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#e5e5ea] bg-[#fbfbfd] px-5 py-3">
                <span className="text-[14px] font-semibold text-[#1d1d1f]">
                  {previewPdf.filename}
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={previewPdf.url}
                    download={previewPdf.filename}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-3.5 py-1.5 text-[12px] font-medium text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(previewPdf.url);
                      setPreviewPdf(null);
                    }}
                    className="rounded-full p-1.5 text-[#6e6e73] hover:bg-[#f5f5f7]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <iframe
                src={previewPdf.url}
                title={previewPdf.filename}
                className="h-full w-full flex-1 bg-[#f5f5f7]"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
