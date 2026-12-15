import { describe, expect, it } from "vitest";
import { applyMessageUpdate, isSameVersion } from "@/lib/message-state";
import type { MessageRecord } from "@/types/database";

function message(
  id: string,
  overrides: Partial<MessageRecord> = {}
): MessageRecord {
  return {
    id,
    sender_name: "Maria",
    is_anonymous: false,
    recipient_name: "Panitia Natal",
    message: "Selamat Natal",
    status: "APPROVED",
    moderation_reason: null,
    moderation_metadata: null,
    created_at: "2026-12-15T09:00:00.000Z",
    updated_at: "2026-12-15T09:00:00.000Z",
    drawn_at: null,
    read_at: null,
    deleted_at: null,
    curated_at: null,
    curated_by: null,
    report_count: 0,
    last_reported_at: null,
    ...overrides,
  };
}

describe("applyMessageUpdate", () => {
  it("replaces the matching row in place and keeps the order", () => {
    const list = [message("a"), message("b"), message("c")];
    const updated = message("b", {
      curated_at: "2026-12-15T10:00:00.000Z",
      updated_at: "2026-12-15T10:00:00.000Z",
    });

    const next = applyMessageUpdate(list, updated);

    expect(next.map((m) => m.id)).toEqual(["a", "b", "c"]);
    expect(next[1].curated_at).toBe("2026-12-15T10:00:00.000Z");
    expect(list[1].curated_at).toBeNull();
  });

  it("removes a row that no longer passes the active filter", () => {
    const list = [message("a"), message("b"), message("c")];
    const uncurated = message("b", { curated_at: null });

    const next = applyMessageUpdate(
      list,
      uncurated,
      (m) => m.curated_at !== null
    );

    expect(next.map((m) => m.id)).toEqual(["a", "c"]);
  });

  it("ignores ids that are not on the current page", () => {
    const list = [message("a"), message("b")];

    const next = applyMessageUpdate(list, message("z"));

    expect(next).toBe(list);
  });
});

describe("isSameVersion", () => {
  it("treats the same instant with different offsets as equal", () => {
    expect(
      isSameVersion(
        "2026-12-15T10:00:00.000Z",
        "2026-12-15T17:00:00+07:00"
      )
    ).toBe(true);
  });

  it("rejects a different instant or a missing version", () => {
    expect(
      isSameVersion(
        "2026-12-15T10:00:00.000Z",
        "2026-12-15T10:00:01.000Z"
      )
    ).toBe(false);
    expect(isSameVersion(null, "2026-12-15T10:00:00.000Z")).toBe(false);
  });
});
