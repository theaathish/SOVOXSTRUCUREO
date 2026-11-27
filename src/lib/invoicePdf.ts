import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import type { Invoice } from "@/types/platform";

/**
 * Draws any image URL (including progressive JPEGs) onto an offscreen canvas
 * and exports a baseline PNG data URL so jsPDF never throws on progressive JPEGs.
 */
async function loadImageAsPngDataUrl(src: string): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = "anonymous";
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Failed to load ${src}`));
      el.src = src;
    });
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Circular clip for clean Apple-style round brand mark
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

function formatAmount(n: number): string {
  return `INR ${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(n)))}`;
}

function formatDate(iso?: string): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export async function generateInvoicePdf(
  invoice: Invoice
): Promise<{ blob: Blob; blobUrl: string; filename: string }> {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentW = pageW - margin * 2;

  const isPaid = invoice.status === "paid";
  const isPartial = invoice.status === "partial";
  const remaining = isPaid
    ? 0
    : Math.max(0, invoice.amount - (invoice.paidAmount || 0));

  const [sovoLogo, strucureoLogo] = await Promise.all([
    loadImageAsPngDataUrl("/logos/sovo-logo.jpg"),
    loadImageAsPngDataUrl("/logos/strucureo-logo.png"),
  ]);

  const upiUri = `upi://pay?pa=${encodeURIComponent(
    invoice.bankDetails.upiId
  )}&pn=${encodeURIComponent(
    invoice.bankDetails.accountName
  )}&am=${remaining > 0 ? remaining : invoice.amount}&cu=INR&tn=${encodeURIComponent(
    invoice.invoiceNumber
  )}`;

  let qrDataUrl: string | null = null;
  try {
    qrDataUrl = await QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 1,
      color: { dark: "#1d1d1f", light: "#ffffff" },
    });
  } catch {
    qrDataUrl = null;
  }

  // Pure White Canvas
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageW, pageH, "F");

  // Header Brand Lockup
  let y = 52;
  if (sovoLogo) {
    try {
      doc.addImage(sovoLogo, "PNG", margin, y - 4, 28, 28);
    } catch {
      // Skip logo on unexpected canvas error
    }
  }
  if (strucureoLogo) {
    try {
      doc.addImage(strucureoLogo, "PNG", margin + 34, y - 4, 28, 28);
    } catch {
      // Skip logo on unexpected canvas error
    }
  }

  const brandX = sovoLogo || strucureoLogo ? margin + 72 : margin;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(29, 29, 31);
  doc.text("SOVO x Strucureo", brandX, y + 8);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 115);
  doc.text(
    "Society Of Visual Originators & Engineering Studio",
    brandX,
    y + 21
  );

  // Top Right Document Title & Status Pill
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(29, 29, 31);
  doc.text(isPaid ? "RECEIPT" : "INVOICE", pageW - margin, y + 8, {
    align: "right",
  });

  const statusText = isPaid
    ? "PAID"
    : isPartial
    ? "PARTIALLY PAID"
    : "ISSUED";
  const pillW = isPartial ? 96 : 62;
  const pillX = pageW - margin - pillW;
  const pillY = y + 15;

  if (isPaid) {
    doc.setFillColor(236, 253, 245);
    doc.setTextColor(4, 120, 87);
  } else if (isPartial) {
    doc.setFillColor(255, 251, 235);
    doc.setTextColor(180, 83, 9);
  } else {
    doc.setFillColor(239, 246, 255);
    doc.setTextColor(0, 102, 204);
  }
  doc.roundedRect(pillX, pillY, pillW, 18, 9, 9, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text(statusText, pillX + pillW / 2, pillY + 11.5, { align: "center" });

  // Hairline Divider
  y += 50;
  doc.setDrawColor(229, 229, 234);
  doc.setLineWidth(0.8);
  doc.line(margin, y, pageW - margin, y);

  // Metadata Grid
  y += 26;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(134, 134, 139);
  doc.text("BILLED TO", margin, y);
  doc.text("INVOICE DETAILS", pageW / 2 + 20, y);

  y += 16;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(29, 29, 31);
  doc.text(invoice.clientName || "Client", margin, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(110, 110, 115);
  doc.text(invoice.clientEmail || "-", margin, y + 16);
  doc.text(`Project: ${invoice.projectName}`, margin, y + 32);

  const metaX = pageW / 2 + 20;
  const metaValX = pageW - margin;
  const metaRows: Array<[string, string]> = [
    ["Invoice Number", invoice.invoiceNumber],
    ["Issue Date", formatDate(invoice.createdAt)],
    ["Due Date", formatDate(invoice.dueDate)],
    ...(isPaid && invoice.paidAt
      ? ([["Settled On", formatDate(invoice.paidAt)]] as Array<
          [string, string]
        >)
      : []),
  ];

  metaRows.forEach(([label, val], idx) => {
    const rowY = y + idx * 16;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(110, 110, 115);
    doc.text(label, metaX, rowY);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(29, 29, 31);
    doc.text(val, metaValX, rowY, { align: "right" });
  });

  // Line Item Table
  y += 72;
  doc.setFillColor(245, 245, 247);
  doc.roundedRect(margin, y, contentW, 28, 6, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(110, 110, 115);
  doc.text("DESCRIPTION", margin + 14, y + 17);
  doc.text("QTY", pageW - margin - 130, y + 17, { align: "right" });
  doc.text("AMOUNT", pageW - margin - 14, y + 17, { align: "right" });

  y += 46;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(29, 29, 31);
  const titleLines = doc.splitTextToSize(invoice.title, contentW - 180);
  doc.text(titleLines, margin + 14, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(110, 110, 115);
  doc.text(
    `Mutual delivery - ${invoice.projectName}`,
    margin + 14,
    y + titleLines.length * 14 + 4
  );

  doc.setTextColor(29, 29, 31);
  doc.setFontSize(10.5);
  doc.text("1", pageW - margin - 130, y, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.text(formatAmount(invoice.amount), pageW - margin - 14, y, {
    align: "right",
  });

  y += titleLines.length * 14 + 28;
  doc.setDrawColor(229, 229, 234);
  doc.line(margin, y, pageW - margin, y);

  // Totals Block
  y += 22;
  const totLabelX = pageW - margin - 180;
  const totValX = pageW - margin - 14;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(110, 110, 115);
  doc.text("Subtotal", totLabelX, y);
  doc.setTextColor(29, 29, 31);
  doc.text(formatAmount(invoice.amount), totValX, y, { align: "right" });

  if (invoice.paidAmount > 0 || isPaid) {
    y += 18;
    doc.setTextColor(110, 110, 115);
    doc.text("Amount Received", totLabelX, y);
    doc.setTextColor(4, 120, 87);
    doc.text(
      formatAmount(isPaid ? invoice.amount : invoice.paidAmount),
      totValX,
      y,
      { align: "right" }
    );
  }

  y += 22;
  doc.setDrawColor(229, 229, 234);
  doc.line(totLabelX, y - 10, pageW - margin, y - 10);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(29, 29, 31);
  doc.text(isPaid ? "Total Paid" : "Balance Due", totLabelX, y + 6);
  doc.text(
    formatAmount(isPaid ? invoice.amount : remaining),
    totValX,
    y + 6,
    { align: "right" }
  );

  // Concierge Bank & UPI Transfer Box
  y += 42;
  const boxH = 172;
  doc.setFillColor(251, 251, 253);
  doc.setDrawColor(229, 229, 234);
  doc.roundedRect(margin, y, contentW, boxH, 10, 10, "FD");

  const innerX = margin + 18;
  let innerY = y + 24;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 113, 227);
  doc.text("DIRECT BANK TRANSFER & UPI DETAILS", innerX, innerY);

  const bankRows: Array<[string, string]> = [
    ["Beneficiary", invoice.bankDetails.accountName],
    ["Account No.", invoice.bankDetails.accountNumber],
    ["IFSC Code", invoice.bankDetails.ifsc],
    ["Bank", invoice.bankDetails.bankName],
    ["UPI ID", invoice.bankDetails.upiId],
  ];

  innerY += 20;
  bankRows.forEach(([lbl, val], idx) => {
    const ry = innerY + idx * 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(110, 110, 115);
    doc.text(lbl, innerX, ry);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(29, 29, 31);
    doc.text(val || "-", innerX + 86, ry);
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(110, 110, 115);
  doc.text(
    "No screenshot upload required. SOVO updates settlement status upon bank confirmation.",
    innerX,
    y + boxH - 16
  );

  if (qrDataUrl && !isPaid) {
    const qrSize = 104;
    const qrX = pageW - margin - qrSize - 20;
    const qrY = y + 24;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(229, 229, 234);
    doc.roundedRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 24, 8, 8, "FD");
    doc.addImage(qrDataUrl, "PNG", qrX, qrY, qrSize, qrSize);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(110, 110, 115);
    doc.text("SCAN TO PAY UPI", qrX + qrSize / 2, qrY + qrSize + 11, {
      align: "center",
    });
  } else if (isPaid) {
    const stampX = pageW - margin - 110;
    const stampY = y + 66;
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(1.5);
    doc.roundedRect(stampX, stampY, 88, 34, 8, 8, "S");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(4, 120, 87);
    doc.text("SETTLED", stampX + 44, stampY + 21, { align: "center" });
  }

  // Footer
  doc.setDrawColor(229, 229, 234);
  doc.setLineWidth(0.6);
  doc.line(margin, pageH - 54, pageW - margin, pageH - 54);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(134, 134, 139);
  doc.text(
    "SOVO x Strucureo  |  sovo.in  |  strucureo.com",
    margin,
    pageH - 36
  );
  doc.text("Thank you for partnering with us.", pageW - margin, pageH - 36, {
    align: "right",
  });

  const suffix = isPaid ? "Receipt" : "Invoice";
  const filename = `${invoice.invoiceNumber}-${suffix}.pdf`;
  const blob = doc.output("blob");
  const blobUrl = URL.createObjectURL(blob);
  return { blob, blobUrl, filename };
}

export async function downloadInvoicePdf(invoice: Invoice): Promise<void> {
  const { blobUrl, filename } = await generateInvoicePdf(invoice);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}
