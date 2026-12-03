export function formatDuration(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return '';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function formatTokens(n: number): string {
  if (!n) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const diff = Date.now() - then;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export function modelLabel(value: string, name?: string): string {
  if (!value && !name) return 'Auto';
  const source = name || value;
  const part = source.includes('/') ? source.split('/').slice(1).join('/') : source;
  const cleaned = part.replace(/\s*free$/i, '').replace(/[-_]/g, ' ').trim();
  if (!cleaned) return 'Auto';
  return cleaned
    .replace(/\bdeepseek\b/gi, 'DeepSeek')
    .replace(/\bv(\d+(?:\.\d+)*)\b/gi, (_m, v: string) => `V${v}`)
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

export function shortPath(p: string): string {
  if (!p) return '';
  const parts = p.split(/[\\/]/).filter(Boolean);
  if (parts.length <= 2) return p;
  return `…\\${parts.slice(-2).join('\\')}`;
}
