import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { MessageRecord } from "@/types/database";
import { sanitizeCsvCell } from "@/lib/validation";

export interface ReportStats {
  total: number;
  pending: number;
  flagged: number;
  approved: number;
  rejected: number;
  drawn: number;
  read: number;
}

export function computeReportStats(messages: MessageRecord[]): ReportStats {
  const stats: ReportStats = {
    total: messages.length,
    pending: 0,
    flagged: 0,
    approved: 0,
    rejected: 0,
    drawn: 0,
    read: 0,
  };
  for (const m of messages) {
    switch (m.status) {
      case "PENDING":
        stats.pending++;
        break;
      case "FLAGGED":
        stats.flagged++;
        break;
      case "APPROVED":
        stats.approved++;
        break;
      case "REJECTED":
        stats.rejected++;
        break;
      case "DRAWN":
        stats.drawn++;
        break;
      case "READ":
        stats.read++;
        break;
    }
  }
  return stats;
}

export function generateMessagesCsv(
  messages: MessageRecord[],
  anonymousLabel = "Anonymous"
): string {
  const headers = [
    "ID",
    "Sender (Internal)",
    "Is Anonymous",
    "Sender (Display)",
    "Recipient",
    "Message",
    "Status",
    "Moderation Reason",
    "Created At",
    "Drawn At",
    "Read Status",
    "Read At",
  ];

  const rows = messages.map((m) => [
    sanitizeCsvCell(m.id),
    sanitizeCsvCell(m.sender_name),
    sanitizeCsvCell(m.is_anonymous ? "YES" : "NO"),
    sanitizeCsvCell(m.is_anonymous ? anonymousLabel : m.sender_name),
    sanitizeCsvCell(m.recipient_name),
    sanitizeCsvCell(m.message),
    sanitizeCsvCell(m.status),
    sanitizeCsvCell(m.moderation_reason ?? ""),
    sanitizeCsvCell(m.created_at),
    sanitizeCsvCell(m.drawn_at ?? ""),
    sanitizeCsvCell(m.read_at ? "Sudah Dibacakan" : "Belum Dibacakan"),
    sanitizeCsvCell(m.read_at ?? ""),
  ]);

  // UTF-8 BOM for clean Excel compatibility
  return "\uFEFF" + [headers.map(sanitizeCsvCell).join(","), ...rows.map((r) => r.join(","))].join("\r\n");
}

export function generateMessagesPdfBuffer(params: {
  eventName: string;
  filterLabel: string;
  messages: MessageRecord[];
  anonymousLabel?: string;
}): Uint8Array<ArrayBuffer> {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const stats = computeReportStats(params.messages);

  // Page 1: Starry Night Cover Page
  doc.setFillColor(18, 25, 54); // #121936
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  // Gold border frame
  doc.setDrawColor(216, 206, 115);
  doc.setLineWidth(2);
  doc.roundedRect(28, 28, pageWidth - 56, pageHeight - 56, 16, 16, "S");

  // Subtle decorative stars on cover
  doc.setFillColor(245, 241, 173);
  const starCoords = [
    [90, 90, 3],
    [180, 140, 2],
    [pageWidth - 110, 95, 3],
    [pageWidth - 190, 155, 2],
    [130, pageHeight - 100, 2.5],
    [pageWidth - 130, pageHeight - 95, 3],
  ];
  for (const [x, y, r] of starCoords) {
    doc.circle(x, y, r, "F");
  }

  doc.setTextColor(216, 206, 115);
  doc.setFont("times", "bold");
  doc.setFontSize(16);
  doc.text(params.eventName, pageWidth / 2, 130, { align: "center" });

  doc.setTextColor(245, 241, 173);
  doc.setFontSize(34);
  doc.text("LAPORAN PESAN MENFESS", pageWidth / 2, 185, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setTextColor(214, 229, 229);
  doc.setFontSize(13);
  doc.text(
    `Tema Starry Night • Kategori Ekspor: ${params.filterLabel}`,
    pageWidth / 2,
    220,
    { align: "center" }
  );
  doc.text(
    `Dicetak pada: ${new Date().toLocaleString("id-ID", {
      dateStyle: "long",
      timeStyle: "short",
    })}`,
    pageWidth / 2,
    242,
    { align: "center" }
  );

  // Moderation stats summary box on cover
  autoTable(doc, {
    startY: 285,
    margin: { left: 110, right: 110 },
    head: [
      [
        "Total Pesan",
        "Pending",
        "Flagged",
        "Approved",
        "Rejected",
        "Drawn",
        "Read",
      ],
    ],
    body: [
      [
        String(stats.total),
        String(stats.pending),
        String(stats.flagged),
        String(stats.approved),
        String(stats.rejected),
        String(stats.drawn),
        String(stats.read),
      ],
    ],
    theme: "grid",
    headStyles: {
      fillColor: [36, 48, 93],
      textColor: [245, 241, 173],
      fontStyle: "bold",
      halign: "center",
    },
    bodyStyles: {
      fillColor: [24, 34, 70],
      textColor: [214, 229, 229],
      fontSize: 13,
      fontStyle: "bold",
      halign: "center",
    },
  });

  // Page 2+: Full Messages Table
  doc.addPage();
  doc.setFillColor(36, 48, 93);
  doc.rect(0, 0, pageWidth, 56, "F");
  doc.setTextColor(245, 241, 173);
  doc.setFont("times", "bold");
  doc.setFontSize(15);
  doc.text(`DAFTAR PESAN MENFESS — ${params.eventName}`, 40, 34);

  const tableRows = params.messages.map((m, index) => [
    String(index + 1),
    m.is_anonymous
      ? `${params.anonymousLabel || "Anonymous"} (${m.sender_name})`
      : m.sender_name,
    m.recipient_name,
    m.message,
    m.status,
    new Date(m.created_at).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }),
    m.read_at ? "Sudah Dibacakan" : "Belum",
  ]);

  autoTable(doc, {
    startY: 72,
    margin: { left: 32, right: 32 },
    head: [
      [
        "No",
        "Pengirim",
        "Penerima",
        "Isi Pesan",
        "Status",
        "Waktu Kirim",
        "Pembacaan",
      ],
    ],
    body: tableRows,
    theme: "striped",
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      overflow: "linebreak",
      valign: "top",
    },
    headStyles: {
      fillColor: [36, 48, 93],
      textColor: [245, 241, 173],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [242, 245, 252],
    },
    columnStyles: {
      0: { cellWidth: 28, halign: "center" },
      1: { cellWidth: 92 },
      2: { cellWidth: 86 },
      3: { cellWidth: "auto" },
      4: { cellWidth: 64, halign: "center" },
      5: { cellWidth: 80 },
      6: { cellWidth: 72, halign: "center" },
    },
  });

  const arrayBuffer = doc.output("arraybuffer");
  return new Uint8Array(arrayBuffer);
}
