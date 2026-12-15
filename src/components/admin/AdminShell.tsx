"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Mail,
  QrCode,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { withBasePath } from "@/lib/site";
import type { AdminUserRecord } from "@/types/database";
import {
  getRoleLabel,
  hasPermission,
  type AdminPermission,
} from "@/lib/permissions";
import { apiFetch } from "@/lib/api";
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
    label: "Messages",
    href: "/admin/messages",
    icon: Mail,
    permission: "view_messages",
  },
  {
    label: "Design",
    href: "/admin/design",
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
      await apiFetch("/api/admin/auth/logout", { method: "POST" });
      showToast("Berhasil logout.", "info");
      router.push("/admin/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen admin-surface text-[#E7E7E9] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#E7E7E9]/15 bg-[#17181A] transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#C9CACF]/15 px-5 py-4">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#E7E7E9] p-1 ring-1 ring-[#C9CACF]/40">
              <img
                src={withBasePath("/ukk-logo-128.webp")}
                alt=""
                width={128}
                height={128}
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <p className="font-display text-xs font-bold tracking-[0.16em] text-[#F5F5F6]">
                UKK UNNES
              </p>
              <p className="text-[11px] text-[#E7E7E9]/65">
                Menfess Natal 2026
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-lg p-2 text-[#E7E7E9]/70 hover:bg-[#26272B] lg:hidden"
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
                aria-current={active ? "page" : undefined}
                onClick={() => setSidebarOpen(false)}
                className={`flex min-h-12 items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] font-medium transition ${
                  active
                    ? "bg-[#26272B] font-semibold text-[#F5F5F6]"
                    : "text-[#E7E7E9]/75 hover:bg-[#26272B]/60 hover:text-[#F5F5F6]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-[#F5F5F6]" : "text-[#85878E]"
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#C9CACF]/15 p-3">
          <div className="mb-2.5 rounded-xl border border-[#E7E7E9]/15 bg-[#1E1F22] px-3 py-2.5">
            <p className="truncate text-xs font-semibold text-[#F5F5F6]">
              {admin.full_name || admin.email}
            </p>
            <p className="truncate text-[11px] text-[#E7E7E9]/65">
              {getRoleLabel(admin.role)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-rose-400/30 bg-rose-950/35 px-3 py-3 text-sm font-semibold text-rose-200 transition hover:bg-rose-900/50 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
            <span>{loggingOut ? "Keluar..." : "Logout"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#E7E7E9]/15 bg-[#17181A] no-print">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl border border-[#85878E]/35 bg-[#26272B]/70 p-2.5 text-[#E7E7E9] lg:hidden"
                aria-label="Buka menu"
                aria-expanded={sidebarOpen}
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="font-display text-lg font-bold tracking-wider text-[#F5F5F6] sm:text-xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-[#E7E7E9]/70">{subtitle}</p>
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
