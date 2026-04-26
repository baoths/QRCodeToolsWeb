import { describe, expect, it } from "vitest";
import { HISTORY_RETENTION_MS, pruneHistoryEntries } from "../services/storage";
import type { HistoryEntry } from "../types";

const makeEntry = (id: string, timestamp: number): HistoryEntry => ({
  id,
  action: "generate",
  payloadType: "text",
  preview: id,
  timestamp
});

describe("pruneHistoryEntries", () => {
  it("drops entries older than 48 hours", () => {
    const now = Date.now();

    const recent = makeEntry("recent", now - 1000);
    const expired = makeEntry("expired", now - HISTORY_RETENTION_MS - 10);

    expect(pruneHistoryEntries([recent, expired], now)).toEqual([recent]);
  });

  it("sorts newest first and caps at 30 items", () => {
    const now = Date.now();
    const entries = Array.from({ length: 36 }, (_, index) =>
      makeEntry(`item-${index}`, now - index * 1000)
    );

    const result = pruneHistoryEntries(entries, now);

    expect(result).toHaveLength(30);
    expect(result[0]?.id).toBe("item-0");
    expect(result[29]?.id).toBe("item-29");
  });
});
