const HOUR_MS = 60 * 60 * 1000;

export class RateLimiter {
  private readonly timestamps = new Map<number, number[]>();

  constructor(private readonly limit: number) {}

  check(userId: number): { allowed: boolean; retryAfterMs?: number } {
    const now = Date.now();
    const windowStart = now - HOUR_MS;
    const list = (this.timestamps.get(userId) ?? []).filter((t) => t > windowStart);

    if (list.length >= this.limit) {
      const oldest = list[0]!;
      return { allowed: false, retryAfterMs: oldest + HOUR_MS - now };
    }
    return { allowed: true };
  }

  record(userId: number): void {
    const now = Date.now();
    const windowStart = now - HOUR_MS;
    const list = (this.timestamps.get(userId) ?? []).filter((t) => t > windowStart);
    list.push(now);
    this.timestamps.set(userId, list);
  }

  formatRetryAfter(ms: number): string {
    const minutes = Math.ceil(ms / 60_000);
    if (minutes < 60) {
      return `${minutes} мин.`;
    }
    const hours = Math.ceil(minutes / 60);
    return `${hours} ч.`;
  }
}
