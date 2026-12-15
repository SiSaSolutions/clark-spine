// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { alert, resetAlertsForTests } from "./ops-alert";

beforeEach(() => resetAlertsForTests());
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("alert", () => {
  it("writes one greppable [alert] line per event per minute", () => {
    vi.useFakeTimers();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    alert("global_limit_reached", "(request r1)");
    alert("global_limit_reached", "(request r2)");
    alert("rate_limiter_unavailable");
    expect(error.mock.calls.map((c) => c[0])).toEqual([
      "[alert] global_limit_reached (request r1)",
      "[alert] rate_limiter_unavailable",
    ]);
    vi.advanceTimersByTime(60_000);
    alert("global_limit_reached", "(request r3)");
    expect(error).toHaveBeenCalledTimes(3);
  });
});
