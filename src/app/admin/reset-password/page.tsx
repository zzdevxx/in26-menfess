"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { KeyRound, Loader2 } from "lucide-react";
import { StarryBackground } from "@/components/starry/StarryBackground";
import { BrandCrest } from "@/components/starry/BrandCrest";
import {
  createBrowserSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { useToast } from "@/components/ui/ToastProvider";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 8) {
      setErrorMsg("Password baru minimal 8 karakter.");
      return;
    }

    if (password !== confirm) {
      setErrorMsg("Konfirmasi password tidak cocok.");
      return;
    }

    if (!isSupabaseConfigured()) {
      setErrorMsg("Supabase belum dikonfigurasi.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      showToast("Password berhasil diperbarui. Silakan login.", "success");
      router.push("/admin/login");
    } catch {
      setErrorMsg("Gagal memperbarui password.");
      setLoading(false);
    }
  }

  return (
    <StarryBackground subtle>
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-md animate-reveal">
          <div className="mb-6 text-center">
            <BrandCrest size="md" eventName="NATAL UKK UNNES 2026" />
            <h1 className="mt-4 font-display text-2xl font-bold text-[#F5F1AD]">
              ATUR PASSWORD BARU
            </h1>
          </div>

          <div className="glass-card rounded-3xl p-6 sm:p-8">
            {errorMsg && (
              <div className="mb-4 rounded-xl border border-rose-400/45 bg-rose-950/50 px-4 py-3 text-xs text-rose-100">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#F5F1AD]">
                  Password Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-4 py-3 text-sm text-[#D6E5E5] focus:border-[#D8CE73] focus:outline-none"
                  placeholder="Minimal 8 karakter"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#F5F1AD]">
                  Konfirmasi Password Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-4 py-3 text-sm text-[#D6E5E5] focus:border-[#D8CE73] focus:outline-none"
                  placeholder="Ulangi password baru"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="gold-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold uppercase tracking-wider"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="h-4 w-4" />
                    <span>Simpan Password Baru</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 text-center">
              <Link
                href="/admin/login"
                className="text-xs text-[#D6E5E5]/70 hover:text-[#F5F1AD]"
              >
                Kembali ke Login
              </Link>
            </div>
          </div>
        </div>
      </main>
    </StarryBackground>
  );
}
