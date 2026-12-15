import type { NextRequest } from "next/server";

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip") || "unknown";
}

/**
 * Stable per-device id from the browser. Keeps the rate limit fair when the
 * venue Wi-Fi puts hundreds of phones behind one public IP address.
 */
export function getDeviceId(body: unknown): string {
  const raw = (body as Record<string, unknown> | null)?.deviceId;
  return typeof raw === "string"
    ? raw.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 64)
    : "";
}
