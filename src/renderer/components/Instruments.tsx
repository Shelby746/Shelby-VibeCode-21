import { useShelby } from '../store';
import { formatDuration, formatTokens, modelLabel, shortPath } from '../lib/format';

function Gauge({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const angle = -90 + pct * 180;
  const cx = 100;
  const cy = 74;
  const rx = 86;
  const ry = 54;
  const ticks = [0, 1, 2, 3, 4].map((i) => {
    const t = Math.PI - (i / 4) * Math.PI;
    const cos = Math.cos(t);
    const sin = Math.sin(t);
    return {
      x1: cx + (rx - 9) * cos,
      y1: cy - (ry - 8) * sin,
      x2: cx + (rx - 2) * cos,
      y2: cy - (ry - 2) * sin,
    };
  });

  return (
    <svg className="gauge" viewBox="0 0 200 92" aria-hidden>
      <defs>
        <linearGradient id="gauge-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3d6bf5" />
          <stop offset="100%" stopColor="#8aa6ff" />
        </linearGradient>
      </defs>
      <path className="gauge-track" d="M 14 74 A 86 54 0 0 1 186 74" pathLength={100} />
      <path
        className="gauge-fill"
        d="M 14 74 A 86 54 0 0 1 186 74"
        pathLength={100}
        strokeDasharray={100}
        strokeDashoffset={100 * (1 - pct)}
        stroke="url(#gauge-grad)"
      />
      {ticks.map((t, i) => (
        <line className="gauge-tick" key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} />
      ))}
      <g transform={`rotate(${angle} ${cx} ${cy})`}>
        <line className="gauge-needle" x1={cx} y1={cy - 4} x2={cx} y2={cy - 36} />
        <path className="gauge-arrow" d="M 100 22 L 106.5 37 L 100 33.5 L 93.5 37 Z" />
      </g>
      <circle className="gauge-hub" cx={cx} cy={cy} r="3.4" />
    </svg>
  );
}

export function Instruments() {
  const usage = useShelby((s) => s.usage);
  const latency = useShelby((s) => s.latencyMs);
  const turns = useShelby((s) => s.turns);
  const model = useShelby((s) => s.modelValue);
  const mode = useShelby((s) => s.modeValue);
  const effort = useShelby((s) => s.effortValue);
  const identity = useShelby((s) => s.identity);
  const cwd = useShelby((s) => s.cwd);
  const pct = usage.size > 0 ? Math.min(100, Math.round((usage.used / usage.size) * 100)) : 0;

  return (
    <aside className="instruments">
      <div className="inst">
        <div className="inst-head">
          <div className="inst-label">Tokens</div>
          <span className="inst-pct">{pct}%</span>
        </div>
        <div className="inst-value">
          {formatTokens(usage.used)}
          <span className="unit">/ {formatTokens(usage.size)}</span>
        </div>
        <Gauge value={usage.used} max={usage.size} />
      </div>

      <div className="inst">
        <div className="inst-label">Cost</div>
        <div className="inst-value">${usage.cost.toFixed(4)}</div>
      </div>

      <div className="inst">
        <div className="inst-label">Last lap</div>
        <div className="inst-value">{latency != null ? formatDuration(latency) : '—'}</div>
      </div>

      <div className="inst">
        <div className="inst-label">Laps</div>
        <div className="inst-value">{turns.length}</div>
      </div>

      <div className="inst">
        <div className="inst-label">Model</div>
        <div className="inst-meta ellipsis" title={model || undefined}>
          {model ? modelLabel(model) : '—'}
        </div>
      </div>

      <div className="inst">
        <div className="inst-label">Mode / speed</div>
        <div className="inst-meta">
          {mode} · {effort}
        </div>
      </div>

      <div className="inst">
        <div className="inst-label">Egress</div>
        <div className="inst-meta ellipsis" title={identity.ip || undefined}>
          {identity.rotating ? 'Rotating' : identity.ip || '—'}
        </div>
      </div>

      <div className="inst">
        <div className="inst-label">Working dir</div>
        <div className="inst-meta ellipsis" title={cwd || undefined}>
          {cwd ? shortPath(cwd) : '—'}
        </div>
      </div>

      <div className="inst">
        <div className="inst-label">Toolchain</div>
        <div className="inst-meta ok">built-in</div>
      </div>
    </aside>
  );
}
