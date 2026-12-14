import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";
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

  const supabase = createServiceRoleClient();
  let query = supabase
    .from("messages")
    .select("*")
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  if (["APPROVED", "DRAWN", "READ"].includes(statusFilter)) {
    query = query.eq("status", statusFilter);
  }
  if (dateFrom) {
    query = query.gte("created_at", `${dateFrom}T00:00:00.000Z`);
  }
  if (dateTo) {
    query = query.lte("created_at", `${dateTo}T23:59:59.999Z`);
  }

  const [{ data, error }, settings] = await Promise.all([
    query.limit(5000),
    getSiteSettings(),
  ]);

  if (error) {
    return NextResponse.json(
      { error: "Gagal mengambil data laporan." },
      { status: 500 }
    );
  }

  const messages = (data ?? []) as MessageRecord[];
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

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="laporan-menfess-${statusFilter.toLowerCase()}-${dateStamp}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
