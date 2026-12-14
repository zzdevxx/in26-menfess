import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { hasPermission } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdminApi("view_messages");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get("page") || "1"));
  const pageSize = Math.min(50, Math.max(5, Number(sp.get("pageSize") || "15")));
  const status = sp.get("status") || "ALL";
  const search = (sp.get("search") || "").trim();
  const dateFrom = sp.get("dateFrom") || "";
  const dateTo = sp.get("dateTo") || "";
  const showDeleted =
    sp.get("deleted") === "true" && auth.admin.role === "super_admin";

  const supabase = createServiceRoleClient();
  let query = supabase
    .from("messages")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (showDeleted) {
    query = query.not("deleted_at", "is", null);
  } else {
    query = query.is("deleted_at", null);
  }

  if (status && status !== "ALL") {
    query = query.eq("status", status);
  }

  if (dateFrom) {
    query = query.gte("created_at", `${dateFrom}T00:00:00.000Z`);
  }
  if (dateTo) {
    query = query.lte("created_at", `${dateTo}T23:59:59.999Z`);
  }

  if (search) {
    const safeSearch = search.replace(/[,%()]/g, " ").trim();
    if (safeSearch) {
      query = query.or(
        `sender_name.ilike.%${safeSearch}%,recipient_name.ilike.%${safeSearch}%,message.ilike.%${safeSearch}%`
      );
    }
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error, count } = await query.range(from, to);

  if (error) {
    return NextResponse.json(
      { error: "Gagal mengambil data pesan." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    messages: data ?? [],
    total: count ?? 0,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminApi("moderate_messages");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.ids) || body.ids.length === 0) {
    return NextResponse.json(
      { error: "Pilih minimal satu pesan untuk aksi massal." },
      { status: 400 }
    );
  }

  const ids = body.ids.filter((id: unknown): id is string => typeof id === "string").slice(0, 100);
  const action = String(body.action || "");
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 300) : null;

  const supabase = createServiceRoleClient();

  if (action === "approve" || action === "reject") {
    const nextStatus = action === "approve" ? "APPROVED" : "REJECTED";
    // Only allow moderating messages that have not yet been DRAWN or READ
    const { data: updated, error } = await supabase
      .from("messages")
      .update({
        status: nextStatus,
        ...(action === "reject" && reason ? { moderation_reason: reason } : {}),
      })
      .in("id", ids)
      .in("status", ["PENDING", "FLAGGED", "APPROVED", "REJECTED"])
      .is("deleted_at", null)
      .select("id");

    if (error) {
      return NextResponse.json(
        { error: "Gagal memperbarui status pesan secara massal." },
        { status: 500 }
      );
    }

    await logAdminActivity({
      adminId: auth.admin.id,
      action: action === "approve" ? "BULK_APPROVE" : "BULK_REJECT",
      description: `${action === "approve" ? "Menyetujui" : "Menolak"} ${updated?.length ?? 0} pesan secara massal`,
      metadata: { ids: updated?.map((r) => r.id) ?? [], reason },
    });

    return NextResponse.json({ updatedCount: updated?.length ?? 0 });
  }

  if (action === "soft_delete") {
    if (!hasPermission(auth.admin.role, "soft_delete_messages")) {
      return NextResponse.json({ error: "Tidak memiliki izin hapus." }, { status: 403 });
    }

    // Protect READ messages unless Super Admin
    let deleteQuery = supabase
      .from("messages")
      .update({ deleted_at: new Date().toISOString() })
      .in("id", ids)
      .is("deleted_at", null);

    if (auth.admin.role !== "super_admin") {
      deleteQuery = deleteQuery.neq("status", "READ").neq("status", "DRAWN");
    }

    const { data: deleted, error } = await deleteQuery.select("id");
    if (error) {
      return NextResponse.json(
        { error: "Gagal menghapus pesan." },
        { status: 500 }
      );
    }

    await logAdminActivity({
      adminId: auth.admin.id,
      action: "BULK_SOFT_DELETE",
      description: `Menghapus sementara (soft delete) ${deleted?.length ?? 0} pesan`,
      metadata: { ids: deleted?.map((r) => r.id) ?? [] },
    });

    return NextResponse.json({ updatedCount: deleted?.length ?? 0 });
  }

  if (action === "restore") {
    if (!hasPermission(auth.admin.role, "restore_messages")) {
      return NextResponse.json(
        { error: "Hanya Super Admin yang dapat memulihkan pesan terhapus." },
        { status: 403 }
      );
    }

    const { data: restored, error } = await supabase
      .from("messages")
      .update({ deleted_at: null })
      .in("id", ids)
      .not("deleted_at", "is", null)
      .select("id");

    if (error) {
      return NextResponse.json(
        { error: "Gagal memulihkan pesan." },
        { status: 500 }
      );
    }

    await logAdminActivity({
      adminId: auth.admin.id,
      action: "BULK_RESTORE",
      description: `Memulihkan ${restored?.length ?? 0} pesan yang terhapus`,
      metadata: { ids: restored?.map((r) => r.id) ?? [] },
    });

    return NextResponse.json({ updatedCount: restored?.length ?? 0 });
  }

  return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
}
