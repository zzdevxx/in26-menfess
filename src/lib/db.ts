import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

type SqlFn = NeonQueryFunction<false, false>;

let cachedSql: SqlFn | null = null;

function databaseUrl(): string | undefined {
  // Prefer the app-specific name: a platform-provided DATABASE_URL (e.g. from
  // another project on the same machine) must never shadow this app's database.
  return process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;
}

export function isDbConfigured(): boolean {
  return Boolean(databaseUrl());
}

export function getSql(): SqlFn {
  if (typeof window !== "undefined") {
    throw new Error("SECURITY VIOLATION: Database client tidak boleh dipanggil di browser.");
  }
  const url = databaseUrl();
  if (!url) {
    throw new Error("NEON_DATABASE_URL belum dikonfigurasi pada environment variables.");
  }
  if (!cachedSql) {
    cachedSql = neon(url);
  }
  return cachedSql;
}

function normalizeValue(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      out[key] = normalizeValue(entry);
    }
    return out;
  }
  return value;
}

export async function dbQuery<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const rows = await getSql().query(text, params);
  return normalizeValue(rows) as T[];
}

export async function dbOne<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await dbQuery<T>(text, params);
  return rows[0] ?? null;
}
