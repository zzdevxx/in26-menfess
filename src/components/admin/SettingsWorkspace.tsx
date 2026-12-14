"use client";

import React, { useState } from "react";
import { Save, UserPlus, Shield, Loader2 } from "lucide-react";
import type {
  AdminRole,
  AdminUserRecord,
  SiteSettings,
} from "@/types/database";
import { getRoleLabel } from "@/lib/permissions";
import { useToast } from "@/components/ui/ToastProvider";
import { apiFetch } from "@/lib/api";

export function SettingsWorkspace({
  initialSettings,
  initialUsers,
  currentAdminId,
}: {
  initialSettings: SiteSettings;
  initialUsers: AdminUserRecord[];
  currentAdminId: string;
}) {
  const { showToast } = useToast();

  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [blockedWordsInput, setBlockedWordsInput] = useState(
    initialSettings.custom_blocked_words.join(", ")
  );
  const [savingSettings, setSavingSettings] = useState(false);

  const [users, setUsers] = useState<AdminUserRecord[]>(initialUsers);
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<AdminRole>("moderator");
  const [creatingUser, setCreatingUser] = useState(false);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const customBlockedWords = blockedWordsInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await apiFetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...settings,
          custom_blocked_words: customBlockedWords,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal menyimpan pengaturan.", "error");
        return;
      }

      setSettings(data.settings);
      showToast("Pengaturan sistem berhasil disimpan!", "success");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setCreatingUser(true);
    try {
      const res = await apiFetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newEmail.trim(),
          fullName: newName.trim(),
          password: newPassword,
          role: newRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal menambahkan akun admin.", "error");
        return;
      }

      setUsers((prev) => [...prev, data.user]);
      setNewEmail("");
      setNewName("");
      setNewPassword("");
      showToast("Akun admin baru berhasil ditambahkan!", "success");
    } finally {
      setCreatingUser(false);
    }
  }

  async function handleToggleActive(user: AdminUserRecord) {
    const res = await apiFetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id, is_active: !user.is_active }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Gagal memperbarui akun.", "error");
      return;
    }

    setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
    showToast("Status akun diperbarui.", "info");
  }

  return (
    <div className="space-y-8">
      {/* Website & Moderation Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="glass-card rounded-3xl p-6 space-y-5"
      >
        <div className="border-b border-[#D8CE73]/15 pb-3">
          <h2 className="font-display text-base font-bold uppercase tracking-wider text-[#F5F1AD]">
            Pengaturan Website &amp; Moderasi
          </h2>
          <p className="text-xs text-[#D6E5E5]/70">
            Hanya dapat diubah oleh Super Admin
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#D8CE73]">
              Nama Acara
            </label>
            <input
              type="text"
              value={settings.event_name}
              onChange={(e) =>
                setSettings({ ...settings, event_name: e.target.value })
              }
              className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-4 py-2.5 text-sm text-[#D6E5E5]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#D8CE73]">
              Domain Production (untuk QR Code)
            </label>
            <input
              type="url"
              value={settings.site_url}
              onChange={(e) =>
                setSettings({ ...settings, site_url: e.target.value })
              }
              className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-4 py-2.5 text-sm text-[#D6E5E5]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#D8CE73]">
              Batas Maksimum Karakter Pesan
            </label>
            <input
              type="number"
              min={50}
              max={1000}
              value={settings.max_message_length}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  max_message_length: Number(e.target.value) || 400,
                })
              }
              className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-4 py-2.5 text-sm text-[#D6E5E5]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-[#D8CE73]">
              Prefix Nama File JPG
            </label>
            <input
              type="text"
              value={settings.export_prefix}
              onChange={(e) =>
                setSettings({ ...settings, export_prefix: e.target.value })
              }
              className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-4 py-2.5 text-sm text-[#D6E5E5]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase text-[#D8CE73]">
            Kata Tambahan yang Diblokir Filter Otomatis (pisahkan dengan koma)
          </label>
          <textarea
            rows={2}
            value={blockedWordsInput}
            onChange={(e) => setBlockedWordsInput(e.target.value)}
            placeholder="contoh: spamkata1, spamkata2"
            className="w-full rounded-xl border border-[#7084D9]/35 bg-[#131a36]/85 px-4 py-2.5 text-sm text-[#D6E5E5]"
          />
        </div>

        <div className="flex flex-wrap gap-6 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={settings.allow_anonymous}
              onChange={(e) =>
                setSettings({ ...settings, allow_anonymous: e.target.checked })
              }
              className="h-4 w-4 rounded border-[#7084D9] bg-[#131a36]"
            />
            <span>Izinkan jemaat mengirim secara Anonymous</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={settings.auto_moderation_enabled}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  auto_moderation_enabled: e.target.checked,
                })
              }
              className="h-4 w-4 rounded border-[#7084D9] bg-[#131a36]"
            />
            <span>Aktifkan Filter Otomatis (Lapis Pertama)</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={settings.presentation_show_draw_number}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  presentation_show_draw_number: e.target.checked,
                })
              }
              className="h-4 w-4 rounded border-[#7084D9] bg-[#131a36]"
            />
            <span>Tampilkan Nomor Draw di Videotron</span>
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="gold-glow-btn inline-flex min-h-11 items-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-wider"
          >
            {savingSettings ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Simpan Pengaturan</span>
          </button>
        </div>
      </form>

      {/* Admin Accounts Management */}
      <section className="glass-card rounded-3xl p-6 space-y-6">
        <div className="flex items-center gap-2.5 border-b border-[#D8CE73]/15 pb-3">
          <Shield className="h-5 w-5 text-[#F5F1AD]" />
          <div>
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-[#F5F1AD]">
              Manajemen Akun Tim Multimedia
            </h2>
            <p className="text-xs text-[#D6E5E5]/70">
              Tidak ada registrasi publik. Hanya Super Admin yang dapat membuat
              akun baru.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleCreateAdmin}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-[#7084D9]/25 bg-[#131a36]/65 p-4 md:grid-cols-12"
        >
          <input
            type="text"
            placeholder="Nama Lengkap"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="rounded-xl border border-[#7084D9]/35 bg-[#131a36] px-3 py-2 text-xs text-[#D6E5E5] md:col-span-3"
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="rounded-xl border border-[#7084D9]/35 bg-[#131a36] px-3 py-2 text-xs text-[#D6E5E5] md:col-span-3"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Password (min 8)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="rounded-xl border border-[#7084D9]/35 bg-[#131a36] px-3 py-2 text-xs text-[#D6E5E5] md:col-span-2"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as AdminRole)}
            className="rounded-xl border border-[#7084D9]/35 bg-[#131a36] px-3 py-2 text-xs text-[#D6E5E5] md:col-span-2"
          >
            <option value="moderator">Moderator</option>
            <option value="operator">Operator</option>
            <option value="super_admin">Super Admin</option>
          </select>
          <button
            type="submit"
            disabled={creatingUser}
            className="gold-glow-btn inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold uppercase md:col-span-2"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>{creatingUser ? "..." : "Tambah"}</span>
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-[#7084D9]/20 text-[11px] uppercase text-[#D8CE73]">
              <tr>
                <th className="px-3 py-2.5">Nama</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Role</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7084D9]/15">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-3 py-3 font-medium text-[#F5F1AD]">
                    {u.full_name || "-"}
                  </td>
                  <td className="px-3 py-3 text-[#D6E5E5]/85">{u.email}</td>
                  <td className="px-3 py-3">
                    <span className="rounded-full border border-[#7084D9]/40 bg-[#24305D] px-2.5 py-0.5 text-[11px] text-[#F5F1AD]">
                      {getRoleLabel(u.role)}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`text-xs font-semibold ${
                        u.is_active ? "text-emerald-300" : "text-rose-300"
                      }`}
                    >
                      {u.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    {u.id !== currentAdminId && (
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u)}
                        className="rounded-lg border border-[#7084D9]/40 px-3 py-1 text-xs hover:border-[#D8CE73]"
                      >
                        {u.is_active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
