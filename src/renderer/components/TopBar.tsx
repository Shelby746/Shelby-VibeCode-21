import { useShelby } from '../store';
import { Mark } from './Mark';
import { TitleControls } from './TitleControls';

export function TopBar() {
  const engine = useShelby((s) => s.engine);
  const setView = useShelby((s) => s.setView);
  const setPalette = useShelby((s) => s.setPalette);

  const engineClass =
    engine.status === 'ready'
      ? 'ok'
      : engine.status === 'error'
        ? 'err'
        : engine.status === 'starting'
          ? 'warn live'
          : '';

  return (
    <header className="topbar">
      <button className="brand" onClick={() => setView('garage')} title="Garage">
        <Mark size={24} className="brand-mark" color="var(--blue-bright)" />
        <span className="brand-text">
          <span className="brand-name">Shelby Vibecoder <span className="brand-ver">02</span></span>
          <span className="brand-sub">OpenCode engine</span>
        </span>
      </button>

      <TitleControls />

      <div className="topbar-spacer" />

      <button
        className={`pill ${engineClass}`}
        onClick={() => setView('settings')}
        title={engine.path ?? 'engine'}
      >
        <span className="dot" />
        {engine.status}
      </button>

      <button className="pill kbd" onClick={() => setPalette(true)} title="Command palette">
        Ctrl K
      </button>

      <div className="win-controls">
        <button className="win-btn" onClick={() => window.shelby.window.minimize()} aria-label="Minimize">
          <svg width="10" height="10" viewBox="0 0 10 10">
            <rect x="2" y="4.5" width="6" height="1" fill="currentColor" />
          </svg>
        </button>
        <button className="win-btn" onClick={() => window.shelby.window.maximize()} aria-label="Maximize">
          <svg width="10" height="10" viewBox="0 0 10 10">
            <rect x="2" y="2" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="1" />
          </svg>
        </button>
        <button className="win-btn close" onClick={() => window.shelby.window.close()} aria-label="Close">
          <svg width="10" height="10" viewBox="0 0 10 10">
            <path d="M2 2 L8 8 M8 2 L2 8" stroke="currentColor" strokeWidth="1" />
          </svg>
        </button>
      </div>
    </header>
  );
}
