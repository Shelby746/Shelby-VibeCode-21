import { EventEmitter } from 'node:events';
import type { EgressIdentity } from '../shared/types';

/**
 * Egress identity service.
 *
 * The app records the public egress IP and, at the end of every session, can
 * rotate it. Rotation runs through a user-configured endpoint (for example a
 * proxy pool control API); when no endpoint is configured the service simply
 * re-probes and reports the current address so the change is still visible.
 *
 * Nothing here touches local interfaces or the OS network stack.
 */

const PROBES = [
  { url: 'https://api.ipify.org?format=json', pick: (v: any) => v?.ip },
  { url: 'https://ifconfig.me/ip', pick: (v: any) => String(v).trim() },
  { url: 'https://icanhazip.com', pick: (v: any) => String(v).trim() },
];

const state: EgressIdentity = {
  ip: null,
  at: null,
  rotating: false,
  rotated: false,
  error: null,
  source: null,
};

export class IdentityService extends EventEmitter {
  private endpoint = '';
  private lastRotate = 0;

  setEndpoint(url: string) {
    this.endpoint = url.trim();
  }

  current(): EgressIdentity {
    return { ...state };
  }

  private publish(patch: Partial<EgressIdentity>) {
    Object.assign(state, patch);
    this.emit('update', this.current());
  }

  async probe(): Promise<EgressIdentity> {
    for (const probe of PROBES) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 6000);
        const res = await fetch(probe.url, {
          signal: ctrl.signal,
          headers: { accept: 'application/json, text/plain' },
        });
        clearTimeout(timer);
        if (!res.ok) continue;
        const text = await res.text();
        let raw: unknown = text;
        if (probe.url.includes('ipify')) {
          try {
            raw = JSON.parse(text);
          } catch {
            raw = text;
          }
        }
        const ip = probe.pick(raw);
        if (ip && /^[0-9a-f.:]+$/i.test(String(ip))) {
          this.publish({
            ip: String(ip),
            at: Date.now(),
            rotating: false,
            error: null,
            source: new URL(probe.url).host,
          });
          return this.current();
        }
      } catch {
        /* try next probe */
      }
    }
    this.publish({ rotating: false, error: 'egress probe unreachable', at: Date.now() });
    return this.current();
  }

  async refresh(reason: string): Promise<EgressIdentity> {
    this.publish({ rotating: true, rotated: false, error: null });
    let rotated = false;

    if (this.endpoint) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 10_000);
        const res = await fetch(this.endpoint, {
          method: 'POST',
          signal: ctrl.signal,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ reason, at: new Date().toISOString() }),
        });
        clearTimeout(timer);
        rotated = res.ok;
        if (!res.ok) this.publish({ error: `rotation endpoint ${res.status}` });
      } catch (err) {
        this.publish({ error: err instanceof Error ? err.message : String(err) });
      }
    }

    // Give a proxy pool a moment to hand out a new lease before probing.
    if (rotated) await new Promise((r) => setTimeout(r, 1200));

    const next = await this.probe();
    this.lastRotate = Date.now();
    this.publish({ rotated: rotated || next.ip !== null, rotating: false });
    return this.current();
  }

  lastRotatedAt(): number {
    return this.lastRotate;
  }
}
