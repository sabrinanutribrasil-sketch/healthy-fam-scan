import { describe, it, expect, vi } from "vitest";
import { withTimeout } from "@/lib/native-purchases";

describe("withTimeout", () => {
  it("rejects with the message when the store never answers", async () => {
    vi.useFakeTimers();
    const p = withTimeout(new Promise(() => {}), 1000, "sem resposta");
    vi.advanceTimersByTime(1000);
    await expect(p).rejects.toThrow("sem resposta");
    vi.useRealTimers();
  });
  it("resolves when the store answers in time", async () => {
    await expect(withTimeout(Promise.resolve(5), 1000, "x")).resolves.toBe(5);
  });
});
