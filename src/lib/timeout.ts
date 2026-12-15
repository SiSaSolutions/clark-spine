/** Raised by {@link withTimeout} when the deadline passes first. */
export class TimeoutError extends Error {
  constructor() {
    super("timeout");
    this.name = "TimeoutError";
  }
}

/**
 * Settle with `promise`, or reject with {@link TimeoutError} after `ms`. The
 * underlying work is not cancelled (pass an AbortSignal for that); callers
 * must treat a timeout as an UNKNOWN outcome, not as failure of the work.
 */
export async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new TimeoutError()), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
