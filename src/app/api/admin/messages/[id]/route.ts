import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi, logAdminActivity } from "@/lib/auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { hasPermission } from "@/lib/permissions";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("moderate_messages");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const action = String(body?.action || "");
  const reason =
    typeof body?.reason === "string" ? body.reason.trim().slice(0, 300) : null;

  const supabase = createServiceRoleClient();
  const { data: existing, error: fetchError } = await supabase
    .from("messages")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !existing) {
    return NextResponse.json(
      { error: "Pesan tidak ditemukan." },
      { status: 404 }
    );
  }

  if (action === "restore") {
    if (!hasPermission(auth.admin.role, "restore_messages")) {
      return NextResponse.json(
        { error: "Hanya Super Admin yang dapat memulihkan pesan." },
        { status: 403 }
      );
    }

    const { data: updated, error } = await supabase
      .from("messages")
      .update({ deleted_at: null })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Gagal memulihkan pesan." },
        { status: 500 }
      );
    }

    await logAdminActivity({
      adminId: auth.admin.id,
      action: "MESSAGE_RESTORED",
      targetId: id,
      description: `Memulihkan pesan untuk ${existing.recipient_name}`,
    });

    return NextResponse.json({ message: updated });
  }

  if (existing.deleted_at) {
    return NextResponse.json(
      { error: "Pesan sudah dihapus. Pulihkan terlebih dahulu." },
      { status: 400 }
    );
  }

  if (existing.status === "DRAWN" || existing.status === "READ") {
    return NextResponse.json(
      {
        error:
          "Pesan yang sudah diundi atau dibacakan tidak dapat diubah status moderasinya.",
      },
      { status: 400 }
    );
  }

  if (action === "approve" || action === "reject") {
    const nextStatus = action === "approve" ? "APPROVED" : "REJECTED";
    const { data: updated, error } = await supabase
      .from("messages")
      .update({
        status: nextStatus,
        ...(action === "reject" && reason ? { moderation_reason: reason } : {}),
      })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Gagal memperbarui status pesan." },
        { status: 500 }
      );
    }

    await logAdminActivity({
      adminId: auth.admin.id,
      action: action === "approve" ? "MESSAGE_APPROVED" : "MESSAGE_REJECTED",
      targetId: id,
      description: `${
        action === "approve" ? "Menyetujui" : "Menolak"
      } pesan untuk ${existing.recipient_name}`,
      metadata: reason ? { reason } : {},
    });

    return NextResponse.json({ message: updated });
  }

  return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("soft_delete_messages");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const permanent = req.nextUrl.searchParams.get("permanent") === "true";

  const supabase = createServiceRoleClient();
  const { data: existing, error: fetchError } = await supabase
    .from("messages")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !existing) {
    return NextResponse.json(
      { error: "Pesan tidak ditemukan." },
      { status: 404 }
    );
  }

  if (
    (existing.status === "READ" || existing.status === "DRAWN") &&
    auth.admin.role !== "super_admin"
  ) {
    return NextResponse.json(
      {
        error:
          "Pesan yang sudah diundi atau dibacakan hanya dapat dihapus oleh Super Admin.",
      },
      { status: 403 }
    );
  }

  if (permanent) {
    if (!hasPermission(auth.admin.role, "permanent_delete_messages")) {
      return NextResponse.json(
        { error: "Hanya Super Admin yang dapat menghapus permanen." },
        { status: 403 }
      );
    }

    if (existing.status === "READ" || existing.status === "DRAWN") {
      return NextResponse.json(
        {
          error:
            "Pesan yang memiliki riwayat Draw/Read tidak dapat dihapus permanen demi menjaga integritas riwayat pengundian.",
        },
        { status: 400 }
      );
    }

    const { error } = await supabase.from("messages").delete().eq("id", id);
    if (error) {
      return NextResponse.json(
        { error: "Gagal menghapus pesan secara permanen." },
        { status: 500 }
      );
    }

    await logAdminActivity({
      adminId: auth.admin.id,
      action: "MESSAGE_PERMANENT_DELETED",
      targetId: id,
      description: `Menghapus permanen pesan untuk ${existing.recipient_name}`,
    });

    return NextResponse.json({ deleted: true, permanent: true });
  }

  const { error } = await supabase
    .from("messages")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: "Gagal menghapus pesan." },
      { status: 500 }
    );
  }

  await logAdminActivity({
    adminId: auth.admin.id,
    action: "MESSAGE_SOFT_DELETED",
    targetId: id,
    description: `Menghapus sementara (soft delete) pesan untuk ${existing.recipient_name}`,
  });

  return NextResponse.json({ deleted: true, permanent: false });
}
