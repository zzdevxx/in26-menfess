import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { getSiteSettings } from "@/lib/settings";
import {
  generateMessagesCsv,
  generateMessagesPdfBuffer,
} from "@/lib/export-report";
import type { MessageRecord } from "@/types/database";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const format = (sp.get("format") || "pdf").toLowerCase();
  const statusFilter = (sp.get("status") || "ALL").toUpperCase();
  const dateFrom = sp.get("dateFrom") || "";
  const dateTo = sp.get("dateTo") || "";

  const requiredPerm = format === "csv" ? "export_csv" : "export_pdf";
  const auth = await requireAdminApi(requiredPerm);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const conditions: string[] = ["deleted_at IS NULL"];
  const params: unknown[] = [];

  if (["APPROVED", "DRAWN", "READ"].includes(statusFilter)) {
    params.push(statusFilter);
    conditions.push(`status = $${params.length}`);
  }
  if (dateFrom) {
    params.push(`${dateFrom}T00:00:00.000Z`);
    conditions.push(`created_at >= $${params.length}`);
  }
  if (dateTo) {
    params.push(`${dateTo}T23:59:59.999Z`);
    conditions.push(`created_at <= $${params.length}`);
  }

  const [messages, settings] = await Promise.all([
    dbQuery<MessageRecord>(
      `SELECT * FROM public.messages
       WHERE ${conditions.join(" AND ")}
       ORDER BY created_at ASC
       LIMIT 5000`,
      params
    ),
    getSiteSettings(),
  ]);

  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === "csv") {
    const csv = generateMessagesCsv(messages, settings.anonymous_label);
    await logAdminActivity({
      adminId: auth.admin.id,
      action: "EXPORT_CSV",
      description: `Mengekspor backup CSV (${messages.length} pesan, filter ${statusFilter})`,
    });

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="menfess-backup-${statusFilter.toLowerCase()}-${dateStamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const pdfBuffer = generateMessagesPdfBuffer({
    eventName: settings.event_name,
    filterLabel: statusFilter === "ALL" ? "Semua Pesan" : statusFilter,
    messages,
    anonymousLabel: settings.anonymous_label,
  });

  await logAdminActivity({
    adminId: auth.admin.id,
    action: "EXPORT_PDF",
    description: `Mengekspor laporan PDF (${messages.length} pesan, filter ${statusFilter})`,
  });

  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="laporan-menfess-${statusFilter.toLowerCase()}-${dateStamp}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
