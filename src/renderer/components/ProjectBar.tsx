import { useMemo, useState } from 'react';
import { useShelby } from '../store';

function baseName(dir: string): string {
  const parts = dir.split(/[\\/]/).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : dir || 'No project';
}

function Icon({ name, size = 13 }: { name: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.3,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (name) {
    case 'copy':
      return (
        <svg {...common}>
          <rect x="5.5" y="5.5" width="7" height="7" rx="1" />
          <path d="M10.5 5.5V3.5h-7v7h2" />
        </svg>
      );
    case 'folder':
      return (
        <svg {...common}>
          <path d="M2 4.2h4l1.2 1.6H14v6H2z" />
        </svg>
      );
    case 'swap':
      return (
        <svg {...common}>
          <path d="M3 6h9l-2.2-2.2M13 10H4l2.2 2.2" />
        </svg>
      );
    case 'sidebar':
      return (
        <svg {...common}>
          <rect x="2" y="3" width="12" height="10" rx="1.2" />
          <path d="M6 3v10" />
        </svg>
      );
    case 'panel':
      return (
        <svg {...common}>
          <rect x="2" y="3" width="12" height="10" rx="1.2" />
          <path d="M10 3v10" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...common}>
          <path d="M8 3.5v9M3.5 8h9" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="5" />
        </svg>
      );
  }
}

export function ProjectBar() {
  const cwd = useShelby((s) => s.cwd);
  const setCwd = useShelby((s) => s.setCwd);
  const sessionId = useShelby((s) => s.sessionId);
  const sessions = useShelby((s) => s.sessions);
  const saveSettings = useShelby((s) => s.saveSettings);
  const startEngine = useShelby((s) => s.startEngine);
  const notify = useShelby((s) => s.notify);
  const requestNewSession = useShelby((s) => s.requestNewSession);
  const sidebarOpen = useShelby((s) => s.sidebarOpen);
  const setSidebar = useShelby((s) => s.setSidebar);
  const inspectorOpen = useShelby((s) => s.inspectorOpen);
  const setInspector = useShelby((s) => s.setInspector);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const active = useMemo(
    () => sessions.find((s) => s.sessionId === sessionId),
    [sessions, sessionId]
  );
  const dir = active?.cwd || cwd;
  const name = baseName(dir);
  const title = active?.title || 'New session';

  const commit = async (value: string) => {
    const next = value.trim();
    if (!next) {
      setError('Enter a folder path.');
      return;
    }
    const check = await window.shelby.sys.validateDirectory(next);
    if (!check.ok || !check.path) {
      setError(check.error ?? 'Folder not found.');
      return;
    }
    setError(null);
    setEditing(false);
    setCwd(check.path);
    await saveSettings({ workspace: check.path });
    await startEngine(check.path);
    notify(`Project set · ${check.path}`);
  };

  return (
    <div className="project-bar">
      <button
        className="pb-side-toggle"
        onClick={() => setSidebar(!sidebarOpen)}
        title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
        aria-label="Toggle sidebar"
      >
        <Icon name="sidebar" size={14} />
      </button>

      <div className="pb-titles">
        <div className="pb-title-row">
          <span className="pb-name" title={title}>
            {title}
          </span>
          <span className="pb-sep">/</span>
          <span className="pb-project">{name}</span>
          {active && <span className="pb-badge">Live</span>}
        </div>

        {editing ? (
          <div className="pb-edit">
            <input
              className="pb-input"
              autoFocus
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void commit(draft);
                if (e.key === 'Escape') {
                  setEditing(false);
                  setError(null);
                }
              }}
              aria-label="Project folder path"
            />
            <button className="btn tiny primary" onClick={() => void commit(draft)}>
              Set
            </button>
            <button className="btn tiny" onClick={() => setEditing(false)}>
              Esc
            </button>
            {error && <span className="pb-error">{error}</span>}
          </div>
        ) : (
          <div className="pb-path-row">
            <span className="pb-path" title={dir}>
              {dir || 'no project folder'}
            </span>
            <button
              className="pb-action"
              title="Copy path"
              onClick={async () => {
                await window.shelby.sys.copyText(dir);
                notify('Path copied');
              }}
              disabled={!dir}
            >
              <Icon name="copy" size={12} />
            </button>
            <button
              className="pb-action"
              title="Open folder"
              onClick={() => void window.shelby.sys.openPath(dir)}
              disabled={!dir}
            >
              <Icon name="folder" size={12} />
            </button>
            <button
              className="pb-action"
              title="Change project folder"
              onClick={async () => {
                const picked = await window.shelby.sys.pickDirectory(dir || cwd);
                if (picked) await commit(picked);
              }}
            >
              <Icon name="swap" size={12} />
            </button>
            <button
              className="pb-action"
              title="Type a folder path"
              onClick={() => {
                setDraft(dir);
                setEditing(true);
              }}
            >
              Edit
            </button>
          </div>
        )}
      </div>

      <div className="pb-actions">
        <button className="btn tiny" onClick={requestNewSession} title="New session">
          <Icon name="plus" size={11} /> New
        </button>
        <button
          className={`pb-action ${inspectorOpen ? 'on' : ''}`}
          onClick={() => setInspector(!inspectorOpen)}
          title="Toggle inspector"
        >
          <Icon name="panel" size={13} />
        </button>
      </div>
    </div>
  );
}
