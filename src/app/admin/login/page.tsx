"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  Mail,
  LogIn,
  KeyRound,
  ArrowLeft,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { StarryBackground } from "@/components/starry/StarryBackground";
import { BrandCrest } from "@/components/starry/BrandCrest";
import {
  createBrowserSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { useToast } from "@/components/ui/ToastProvider";

function AdminLoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [mode, setMode] = useState<"login" | "recovery">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recoverySent, setRecoverySent] = useState(false);

  const configured = isSupabaseConfigured();
  const setupWarning = searchParams.get("setup") === "1" || !configured;
  const nextPath = searchParams.get("next") || "/admin/dashboard";

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!configured) {
      setErrorMsg(
        "Supabase belum dikonfigurasi pada environment variables (.env.local / Vercel)."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg("Email atau password salah, atau akun tidak aktif.");
        setLoading(false);
        return;
      }

      // Verify user exists in admin_users and is active
      const verifyRes = await fetch("/api/admin/me");
      if (!verifyRes.ok) {
        await supabase.auth.signOut();
        const errData = await verifyRes.json().catch(() => ({}));
        setErrorMsg(
          errData.error ||
            "Akun ini belum terdaftar sebagai Tim Multimedia aktif."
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

    if (!configured) {
      setErrorMsg("Supabase belum dikonfigurasi.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const redirectTo = `${window.location.origin}/admin/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo }
      );

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      setRecoverySent(true);
      showToast(
        "Jika email terdaftar, tautan pemulihan password telah dikirim.",
        "info"
      );
      setLoading(false);
    } catch {
      setErrorMsg("Gagal mengirim tautan pemulihan password.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md animate-reveal">
      <div className="mb-6 text-center">
        <BrandCrest size="md" eventName="NATAL UKK UNNES 2026" />
        <h1 className="mt-4 font-display text-2xl font-bold tracking-[0.12em] text-[#F5F1AD]">
          MULTIMEDIA PORTAL
        </h1>
        <p className="mt-1.5 text-xs text-[#D6E5E5]/75">
          Akses terbatas untuk Tim Multimedia, Moderator, dan Operator Draw
        </p>
      </div>

      <div className="glass-card rounded-3xl p-6 sm:p-8">
        {setupWarning && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#D8CE73]/40 bg-[#2b2718]/75 p-3.5 text-xs text-[#F5F1AD]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Environment Supabase belum dikonfigurasi. Lengkapi{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>,
              dan <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code>.
            </span>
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
                htmlFor="admin-email"
                className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#F5F1AD]"
              >
                <Mail className="h-3.5 w-3.5 text-[#D8CE73]" />
                <span>Email</span>
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                placeholder="multimedia@ukk-unnes.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-4 py-3 text-sm text-[#D6E5E5] placeholder:text-[#D6E5E5]/40 focus:border-[#D8CE73] focus:outline-none focus:ring-2 focus:ring-[#D8CE73]/25"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#F5F1AD]"
              >
                <Lock className="h-3.5 w-3.5 text-[#D8CE73]" />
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
                className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-4 py-3 text-sm text-[#D6E5E5] placeholder:text-[#D6E5E5]/40 focus:border-[#D8CE73] focus:outline-none focus:ring-2 focus:ring-[#D8CE73]/25"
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
                className="text-xs font-medium text-[#D8CE73] hover:text-[#F5F1AD] transition"
              >
                Lupa password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="gold-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold tracking-wider uppercase"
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
                htmlFor="recovery-email"
                className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#F5F1AD]"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#D8CE73]" />
                <span>Email Akun Admin</span>
              </label>
              <input
                id="recovery-email"
                type="email"
                required
                placeholder="multimedia@ukk-unnes.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-4 py-3 text-sm text-[#D6E5E5] placeholder:text-[#D6E5E5]/40 focus:border-[#D8CE73] focus:outline-none focus:ring-2 focus:ring-[#D8CE73]/25"
              />
            </div>

            {recoverySent && (
              <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/40 p-3 text-xs text-emerald-100">
                Permintaan pemulihan telah dikirim. Periksa kotak masuk atau
                folder spam email Anda.
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="gold-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold tracking-wider uppercase"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Mengirim...</span>
                </>
              ) : (
                <span>Kirim Tautan Reset</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
              }}
              className="w-full text-center text-xs text-[#D6E5E5]/75 hover:text-[#F5F1AD]"
            >
              Kembali ke halaman login
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-[#7084D9]/20 pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#D6E5E5]/70 hover:text-[#F5F1AD]"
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
    <StarryBackground subtle>
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <Suspense fallback={null}>
          <AdminLoginFormInner />
        </Suspense>
      </main>
    </StarryBackground>
  );
}
