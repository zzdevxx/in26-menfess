"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Mail,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  History,
  MonitorPlay,
  Download,
  QrCode,
  Settings,
  LogOut,
  Menu,
  X,
  Stars,
} from "lucide-react";
import type { AdminUserRecord } from "@/types/database";
import {
  getRoleLabel,
  hasPermission,
  type AdminPermission,
} from "@/lib/permissions";
import { createBrowserSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/ToastProvider";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: AdminPermission;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
    permission: "view_dashboard",
  },
  {
    label: "All Messages",
    href: "/admin/messages",
    icon: Mail,
    permission: "view_messages",
  },
  {
    label: "Pending",
    href: "/admin/pending",
    icon: Clock,
    permission: "view_messages",
  },
  {
    label: "Approved",
    href: "/admin/approved",
    icon: CheckCircle2,
    permission: "view_messages",
  },
  {
    label: "Flagged",
    href: "/admin/flagged",
    icon: AlertTriangle,
    permission: "view_messages",
  },
  {
    label: "Rejected",
    href: "/admin/rejected",
    icon: XCircle,
    permission: "view_messages",
  },
  {
    label: "Random Draw",
    href: "/admin/draw",
    icon: Sparkles,
    permission: "run_draw",
  },
  {
    label: "Draw History",
    href: "/admin/history",
    icon: History,
    permission: "view_draw_history",
  },
  {
    label: "Presentation",
    href: "/admin/presentation",
    icon: MonitorPlay,
    permission: "manage_presentation",
  },
  {
    label: "Export",
    href: "/admin/export",
    icon: Download,
    permission: "export_jpg",
  },
  {
    label: "QR Code",
    href: "/admin/qr",
    icon: QrCode,
    permission: "view_qr",
  },
  {
    label: "Settings",
    href: "/admin/settings",
    icon: Settings,
    permission: "manage_settings",
  },
];

export function AdminShell({
  admin,
  title,
  subtitle,
  actions,
  children,
}: {
  admin: AdminUserRecord;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) =>
    hasPermission(admin.role, item.permission)
  );

  async function handleLogout() {
    setLoggingOut(true);
    try {
      if (isSupabaseConfigured()) {
        const supabase = createBrowserSupabaseClient();
        await supabase.auth.signOut();
      }
      await fetch("/api/admin/auth/logout", { method: "POST" });
      showToast("Berhasil logout.", "info");
      router.push("/admin/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen starry-surface text-[#D6E5E5] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#D8CE73]/18 bg-[#121936]/95 backdrop-blur-xl transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#D8CE73]/15 px-5 py-4">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D8CE73]/40 bg-[#24305D] text-[#F5F1AD] shadow-[0_0_15px_rgba(245,241,173,0.18)]">
              <Stars className="h-4 w-4" />
            </span>
            <div>
              <p className="font-display text-xs font-bold tracking-[0.16em] text-[#F5F1AD]">
                MENFESS 2026
              </p>
              <p className="text-[11px] text-[#D6E5E5]/65">
                Natal UKK UNNES
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-[#D6E5E5]/70 hover:bg-[#24305D] lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/admin/dashboard" &&
                pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "border border-[#D8CE73]/40 bg-[#24305D] text-[#F5F1AD] shadow-[0_0_16px_rgba(216,206,115,0.15)]"
                    : "text-[#D6E5E5]/80 hover:bg-[#24305D]/55 hover:text-[#F5F1AD]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-[#F5F1AD]" : "text-[#7084D9]"
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#D8CE73]/15 p-3">
          <div className="mb-2.5 rounded-xl border border-[#7084D9]/25 bg-[#1b244b]/75 px-3 py-2.5">
            <p className="truncate text-xs font-semibold text-[#F5F1AD]">
              {admin.full_name || admin.email}
            </p>
            <p className="truncate text-[11px] text-[#D6E5E5]/65">
              {getRoleLabel(admin.role)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-950/35 px-3 py-2.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-900/50 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
            <span>{loggingOut ? "Keluar..." : "Logout"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#D8CE73]/15 bg-[#121936]/80 backdrop-blur-md no-print">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-[#7084D9]/35 bg-[#24305D]/70 p-2 text-[#D6E5E5] lg:hidden"
                aria-label="Buka menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="font-display text-lg font-bold tracking-wider text-[#F5F1AD] sm:text-xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-[#D6E5E5]/70">{subtitle}</p>
                )}
              </div>
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
