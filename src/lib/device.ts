"use client";

const DEVICE_KEY = "ukk-device-id";

/**
 * Stable per-device id so the rate limit stays fair when hundreds of phones
 * share the venue Wi-Fi and therefore one public IP address.
 */
export function getDeviceId(): string {
  try {
    const existing = window.localStorage.getItem(DEVICE_KEY);
    if (existing) return existing;
    const next =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(DEVICE_KEY, next);
    return next;
  } catch {
    return "";
  }
}
