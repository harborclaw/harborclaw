import robotsParser from 'robots-parser';
import { USER_AGENT } from './sources';

type Robots = ReturnType<typeof robotsParser>;

export interface RobotsVerdict { allowed: boolean; robotsUrl: string; reason: string }

export class RobotsGate {
  private cache = new Map<string, Promise<Robots | null>>();
  constructor(private doFetch: typeof fetch = fetch, private ua = USER_AGENT) {}

  private load(origin: string): Promise<Robots | null> {
    let p = this.cache.get(origin);
    if (!p) {
      p = (async () => {
        const url = `${origin}/robots.txt`;
        const res = await this.doFetch(url, { headers: { 'User-Agent': this.ua }, redirect: 'follow', signal: AbortSignal.timeout(20_000) });
        if (res.status >= 500) throw new Error(`robots.txt ${res.status}`); // unreachable: do not guess
        if (res.status >= 400) return null; // RFC 9309: no robots file means allowed
        return robotsParser(url, await res.text());
      })();
      this.cache.set(origin, p);
    }
    return p;
  }

  /** Checked before EVERY fetch. A robots.txt we cannot read (5xx / network) means we do not fetch. */
  async check(target: string): Promise<RobotsVerdict> {
    const origin = new URL(target).origin;
    const robotsUrl = `${origin}/robots.txt`;
    try {
      const r = await this.load(origin);
      if (!r) return { allowed: true, robotsUrl, reason: 'no robots.txt (4xx)' };
      const ok = r.isAllowed(target, this.ua);
      return { allowed: ok !== false, robotsUrl, reason: ok === false ? 'disallowed by robots.txt' : 'allowed by robots.txt' };
    } catch (e) {
      this.cache.delete(origin);
      return { allowed: false, robotsUrl, reason: `robots.txt unreadable: ${(e as Error).message}` };
    }
  }
}
