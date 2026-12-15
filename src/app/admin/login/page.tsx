"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  User,
  LogIn,
  KeyRound,
  ArrowLeft,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { BrandCrest } from "@/components/starry/BrandCrest";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";

function AdminLoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [mode, setMode] = useState<"login" | "recovery">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recoverySent, setRecoverySent] = useState(false);

  const setupWarning = searchParams.get("setup") === "1";
  const nextPath = searchParams.get("next") || "/admin/dashboard";

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    setLoading(true);
    try {
      const loginRes = await apiFetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: username.trim(), password }),
      });

      if (!loginRes.ok) {
        const errData = await loginRes.json().catch(() => ({}));
        setErrorMsg(
          errData.error ||
            "Username atau password salah, atau akun tidak aktif."
        );
        setLoading(false);
        return;
      }

      showToast("Berhasil masuk ke Dashboard Multimedia.", "success");
      const safeNext = nextPath.startsWith("/admin")
        ? nextPath
        : "/admin/dashboard";
      router.push(safeNext);
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan saat mencoba login.");
      setLoading(false);
    }
  }

  async function handleRecovery(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    // Password reset is handled by a Super Admin from Settings (no email service).
    setErrorMsg(
      "Reset password dilakukan Super Admin melalui menu Settings & Admin Access. Hubungi Super Admin Multimedia untuk mendapatkan password baru."
    );
    setLoading(false);
  }

  return (
    <div className="mx-auto w-full max-w-md animate-reveal">
      <div className="mb-6 text-center">
        <BrandCrest
          size="md"
          eventName="NATAL UKK UNNES 2026"
          tone="admin"
        />
        <h1 className="mt-4 font-display text-2xl font-bold text-[#F5F5F6]">
          Portal Multimedia
        </h1>
        <p className="mt-1.5 text-xs text-[#E7E7E9]/75">
          Akses terbatas untuk Tim Multimedia dan Moderator
        </p>
      </div>

      <div className="glass-card rounded-3xl p-6 sm:p-8">
        {setupWarning && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#C9CACF]/40 bg-[#2A2A22]/75 p-3.5 text-xs text-[#F5F5F6]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Sesi Anda telah berakhir. Silakan masuk kembali.</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-400/45 bg-rose-950/50 px-4 py-3 text-xs text-rose-100 sm:text-sm"
          >
            {errorMsg}
          </div>
        )}

        {mode === "login" ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-username"
                className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#F5F5F6]"
              >
                <User className="h-3.5 w-3.5 text-[#C9CACF]" />
                <span>Username</span>
              </label>
              <input
                id="admin-username"
                type="text"
                required
                autoComplete="username"
                placeholder="admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-[#85878E]/35 bg-[#101113]/85 min-h-14 px-4 py-4 text-base text-[#E7E7E9] placeholder:text-[#E7E7E9]/60 focus:border-[#C9CACF] focus:outline-none focus:ring-2 focus:ring-[#C9CACF]/25"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#F5F5F6]"
              >
                <Lock className="h-3.5 w-3.5 text-[#C9CACF]" />
                <span>Password</span>
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#85878E]/35 bg-[#101113]/85 min-h-14 px-4 py-4 text-base text-[#E7E7E9] placeholder:text-[#E7E7E9]/60 focus:border-[#C9CACF] focus:outline-none focus:ring-2 focus:ring-[#C9CACF]/25"
              />
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  setMode("recovery");
                  setErrorMsg(null);
                  setRecoverySent(false);
                }}
                className="text-xs font-medium text-[#C9CACF] hover:text-[#F5F5F6] transition"
              >
                Lupa password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="gold-glow-btn inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl px-6 py-4 text-base font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Masuk Dashboard</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRecovery} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="recovery-username"
                className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#F5F5F6]"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#C9CACF]" />
                <span>Username Akun Admin</span>
              </label>
              <input
                id="recovery-username"
                type="text"
                required
                placeholder="admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-[#85878E]/35 bg-[#101113]/85 min-h-14 px-4 py-4 text-base text-[#E7E7E9] placeholder:text-[#E7E7E9]/60 focus:border-[#C9CACF] focus:outline-none focus:ring-2 focus:ring-[#C9CACF]/25"
              />
            </div>

            {recoverySent && (
              <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/40 p-3 text-xs text-emerald-100">
                Super Admin dapat mengatur ulang password akun Anda dari menu
                Settings &amp; Admin Access.
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="gold-glow-btn inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl px-6 py-4 text-base font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Mengirim...</span>
                </>
              ) : (
                <span>Minta Reset ke Super Admin</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
              }}
              className="w-full text-center text-xs text-[#E7E7E9]/75 hover:text-[#F5F5F6]"
            >
              Kembali ke halaman login
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-[#85878E]/20 pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#E7E7E9]/70 hover:text-[#F5F5F6]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Halaman Publik</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="admin-surface min-h-screen">
      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
        <Suspense fallback={null}>
          <AdminLoginFormInner />
        </Suspense>
      </main>
    </div>
  );
}
