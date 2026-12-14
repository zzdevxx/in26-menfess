export type MessageStatus =
  | "PENDING"
  | "FLAGGED"
  | "APPROVED"
  | "REJECTED"
  | "DRAWN"
  | "READ";

export type AdminRole = "super_admin" | "moderator" | "operator";

export interface ModerationMetadata {
  score: number;
  categories: string[];
  matchedTerms: string[];
  normalizedLength: number;
  checkedAt: string;
}

export interface MessageRecord {
  id: string;
  sender_name: string;
  is_anonymous: boolean;
  recipient_name: string;
  message: string;
  status: MessageStatus;
  moderation_reason: string | null;
  moderation_metadata: ModerationMetadata | null;
  created_at: string;
  updated_at: string;
  drawn_at: string | null;
  read_at: string | null;
  deleted_at: string | null;
}

export interface AdminUserRecord {
  id: string;
  email: string;
  full_name: string | null;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
}

export interface ActivityLogRecord {
  id: string;
  admin_id: string | null;
  action: string;
  target_id: string | null;
  description: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
  admin?: {
    email: string;
    full_name: string | null;
    role: AdminRole;
  } | null;
}

export interface SiteSettings {
  id: number;
  event_name: string;
  menfess_title: string;
  menfess_subtitle: string;
  site_url: string;
  max_message_length: number;
  auto_moderation_enabled: boolean;
  custom_blocked_words: string[];
  export_prefix: string;
  export_counter: number;
  updated_at: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  event_name: "NATAL UKK UNNES 2026",
  menfess_title: "SHARE YOUR MESSAGE",
  menfess_subtitle:
    "Mari berbagi pesan, kasih, dan sukacita dalam perayaan Natal UKK UNNES 2026.",
  site_url:
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://ukkunnes.my.id/menfess",
  max_message_length: 400,
  auto_moderation_enabled: true,
  custom_blocked_words: [],
  export_prefix: "menfess-",
  export_counter: 0,
  updated_at: "2026-01-01T00:00:00.000Z",
};

