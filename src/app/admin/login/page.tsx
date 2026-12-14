"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, AlertTriangle, Stars } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/ToastProvider";

const inputClass =
  "w-full rounded-lg border border-[#7084D9]/40 bg-[#0F1730] px-4 py-3.5 text-sm text-[#D6E5E5] placeholder:text-[#D6E5E5]/60 focus:border-[#D8CE73] focus:outline-none focus:ring-2 focus:ring-[#D8CE73]/25";

function AdminLoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [mode, setMode] = useState<"login" | "recovery">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!loginRes.ok) {
        const errData = await loginRes.json().catch(() => ({}));
        setErrorMsg(
          errData.error ||
            "Email atau password salah, atau akun tidak aktif."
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

  return (
    <div className="w-full">
      <h1 className="text-2xl font-semibold text-[#F5F1AD]">
        Masuk ke portal
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[#D6E5E5]/75">
        Akses terbatas untuk Tim Multimedia, Moderator, dan Operator Draw.
      </p>

      <div className="glass-card mt-8 p-6 sm:p-8">
        {setupWarning && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-[#D8CE73]/40 bg-[#2b2718]/75 p-3.5 text-xs text-[#F5F1AD]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>Sesi Anda telah berakhir. Silakan masuk kembali.</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-rose-400/45 bg-rose-950/50 px-4 py-3 text-xs text-rose-100 sm:text-sm"
          >
            {errorMsg}
          </div>
        )}

        {mode === "login" ? (
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <label
                htmlFor="admin-email"
                className="block text-sm font-semibold text-[#F5F1AD]"
              >
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                placeholder="multimedia@ukk-unnes.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-password"
                  className="block text-sm font-semibold text-[#F5F1AD]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode("recovery");
                    setErrorMsg(null);
                  }}
                  className="text-xs font-medium text-[#D8CE73] underline-offset-4 transition hover:text-[#F5F1AD] hover:underline"
                >
                  Lupa password?
                </button>
              </div>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="gold-glow-btn inline-flex min-h-12 w-full items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <span>Masuk ke dashboard</span>
              )}
            </button>
          </form>
        ) : (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-semibold text-[#F5F1AD]">
                Lupa password
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#D6E5E5]/80">
                Reset password dilakukan Super Admin melalui menu Settings
                &amp; Admin Access. Hubungi Super Admin Multimedia untuk
                mendapatkan password baru, lalu ganti kembali lewat halaman
                reset setelah masuk.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
              }}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-[#7084D9]/45 px-4 py-2.5 text-sm font-semibold text-[#D6E5E5] transition hover:border-[#D8CE73] hover:text-[#F5F1AD]"
            >
              Kembali ke halaman login
            </button>
          </div>
        )}

        <div className="mt-6 border-t border-white/10 pt-4 text-center">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center text-xs font-medium text-[#D6E5E5]/75 underline-offset-4 transition hover:text-[#F5F1AD] hover:underline"
          >
            Kembali ke halaman publik
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="grid min-h-screen bg-[#101736] lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 bg-[#0C1229] p-8 lg:flex lg:p-12">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D8CE73]/40 bg-[#24305D] text-[#F5F1AD]">
            <Stars className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="font-display text-sm font-semibold tracking-[0.18em] text-[#F5F1AD]">
            NATAL UKK UNNES 2026
          </p>
        </div>

        <div>
          <div className="flex items-center gap-4">
            <span aria-hidden="true" className="h-px w-10 bg-[#D8CE73]" />
            <p className="text-xs font-semibold tracking-[0.22em] text-[#D8CE73] uppercase">
              Portal operator acara
            </p>
          </div>
          <p className="mt-8 font-display text-6xl leading-[1.05] font-bold text-[#F5F1AD]">
            Menfess
          </p>
          <p className="mt-6 max-w-md text-base leading-relaxed text-[#D6E5E5]/85">
            &ldquo;A little message can bring a lot of joy.&rdquo;
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#D6E5E5]/70">
            Moderasi pesan, undian langsung, dan kendali layar videotron
            dalam satu konsol untuk malam perayaan.
          </p>
        </div>

        <p className="text-xs text-[#D6E5E5]/60">
          Tim Multimedia, UKK Universitas Negeri Semarang
        </p>
      </aside>

      <main className="flex items-center justify-center p-4 py-10 sm:p-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D8CE73]/40 bg-[#24305D] text-[#F5F1AD]">
              <Stars className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="font-display text-xs font-semibold tracking-[0.18em] text-[#F5F1AD]">
              NATAL UKK UNNES 2026
            </p>
          </div>
          <Suspense fallback={null}>
            <AdminLoginFormInner />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
