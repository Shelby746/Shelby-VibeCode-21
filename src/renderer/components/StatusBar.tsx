import { useShelby } from '../store';
import { shortPath } from '../lib/format';

export function StatusBar() {
  const sessionId = useShelby((s) => s.sessionId);
  const cwd = useShelby((s) => s.cwd);
  const engine = useShelby((s) => s.engine);
  const identity = useShelby((s) => s.identity);
  const mode = useShelby((s) => s.modeValue);
  const effort = useShelby((s) => s.effortValue);

  return (
    <footer className="statusbar">
      <span className="status-item">
        Mode <b>{mode}</b>
      </span>
      <span className="status-item">
        Effort <b>{effort}</b>
      </span>
      <span className="status-item">
        Session <b>{sessionId ? sessionId.slice(-8) : '—'}</b>
      </span>
      <span className="status-item status-project" title={cwd || 'no project folder'}>
        Project <b>{shortPath(cwd) || '—'}</b>
      </span>
      <span className="status-item">
        IP <b>{identity.rotating ? '···' : identity.ip ?? '—'}</b>
      </span>
      <span className="status-item">
        Engine <b>{engine.status}</b>
      </span>
      <span className="status-build">SHELBY VIBE02 OFF</span>
    </footer>
  );
}
