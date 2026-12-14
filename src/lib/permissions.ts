import type { AdminRole } from "@/types/database";

export type AdminPermission =
  | "view_dashboard"
  | "view_messages"
  | "moderate_messages"
  | "soft_delete_messages"
  | "restore_messages"
  | "permanent_delete_messages"
  | "run_draw"
  | "view_draw_history"
  | "manage_presentation"
  | "export_jpg"
  | "export_pdf"
  | "export_csv"
  | "view_qr"
  | "manage_settings"
  | "manage_admins";

const ROLE_PERMISSIONS: Record<AdminRole, Set<AdminPermission>> = {
  super_admin: new Set<AdminPermission>([
    "view_dashboard",
    "view_messages",
    "moderate_messages",
    "soft_delete_messages",
    "restore_messages",
    "permanent_delete_messages",
    "run_draw",
    "view_draw_history",
    "manage_presentation",
    "export_jpg",
    "export_pdf",
    "export_csv",
    "view_qr",
    "manage_settings",
    "manage_admins",
  ]),
  moderator: new Set<AdminPermission>([
    "view_dashboard",
    "view_messages",
    "moderate_messages",
    "soft_delete_messages",
    "export_jpg",
    "view_qr",
  ]),
  operator: new Set<AdminPermission>([
    "view_dashboard",
    "run_draw",
    "view_draw_history",
    "manage_presentation",
    "export_jpg",
    "view_qr",
  ]),
};

export function hasPermission(
  role: AdminRole | null | undefined,
  permission: AdminPermission
): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function getRoleLabel(role: AdminRole): string {
  switch (role) {
    case "super_admin":
      return "Super Admin";
    case "moderator":
      return "Moderator";
    case "operator":
      return "Operator";
  }
}
