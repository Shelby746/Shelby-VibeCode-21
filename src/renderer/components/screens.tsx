import { useEffect, useMemo, useState } from 'react';
import { useShelby } from '../store';
import { Mark } from './Mark';
import { ScreenHeader } from './ScreenHeader';
import { relativeTime, shortPath, formatTokens } from '../lib/format';

export function Boot() {
  const init = useShelby((s) => s.init);
  const setView = useShelby((s) => s.setView);
  const engine = useShelby((s) => s.engine);

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    if (engine.status === 'ready' || engine.status === 'error') {
      const id = window.setTimeout(() => setView('garage'), 620);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [engine.status, setView]);

  const label =
    engine.status === 'starting'
      ? 'Ignition'
      : engine.status === 'ready'
        ? 'Ready'
        : engine.status === 'error'
          ? 'Fault'
          : 'Standby';

  return (
    <div className="boot">
      <div className="boot-stripe" />
      <div className="boot-inner">
        <Mark size={96} color="var(--blue-bright)" />
        <div className="boot-name">SHELBY VIBECODER 02</div>
        <div className="boot-build">SHELBY VIBE02 OFF</div>
        <div className="boot-bar">
          <span />
        </div>
        <div className="boot-build" style={{ letterSpacing: '0.34em' }}>
          {label}
        </div>
      </div>
    </div>
  );
}

type SortKey = 'recent' | 'created' | 'tokens' | 'title';
type Density = 'comfortable' | 'compact';

const SORTS: { id: SortKey; label: string }[] = [
  { id: 'recent', label: 'Recent' },
  { id: 'created', label: 'Oldest' },
  { id: 'tokens', label: 'Tokens' },
  { id: 'title', label: 'Title' },
];

export function Garage() {
  const sessions = useShelby((s) => s.sessions);
  const sessionTokens = useShelby((s) => s.sessionTokens);
  const currentId = useShelby((s) => s.sessionId);
  const newSession = useShelby((s) => s.newSession);
  const openSession = useShelby((s) => s.openSession);
  const deleteSession = useShelby((s) => s.deleteSession);
  const clearAll = useShelby((s) => s.clearAllSessions);
  const refresh = useShelby((s) => s.refreshSessions);
  const cwd = useShelby((s) => s.cwd);
  const engine = useShelby((s) => s.engine);
  const setView = useShelby((s) => s.setView);
  const pendingNewSession = useShelby((s) => s.pendingNewSession);
  const consumeNewSessionRequest = useShelby((s) => s.consumeNewSessionRequest);

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('recent');
  const [density, setDensity] = useState<Density>('comfortable');
  const [confirmClear, setConfirmClear] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [projectDir, setProjectDir] = useState(cwd);
  const [dirError, setDirError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (engine.status === 'ready') void refresh();
  }, [refresh, engine.status]);

  useEffect(() => {
    if (!creating) setProjectDir(cwd);
  }, [cwd, creating]);

  // The setup panel owns Escape while it is open. Capture phase stops the
  // global Garage -> previous-view handler from firing behind it.
  useEffect(() => {
    if (!creating) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setCreating(false);
      setDirError(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [creating]);

  const tokensOf = (id: string) => sessionTokens[id] ?? 0;
  const totalTokens = useMemo(
    () => sessions.reduce((sum, s) => sum + (sessionTokens[s.sessionId] ?? 0), 0),
    [sessions, sessionTokens]
  );

  const lastActivity = useMemo(() => {
    if (!sessions.length) return 'none';
    const latest = sessions.reduce((max, s) => {
      const t = new Date(s.updatedAt).getTime();
      return Number.isFinite(t) && t > max ? t : max;
    }, 0);
    return latest ? relativeTime(new Date(latest).toISOString()) : 'none';
  }, [sessions]);

  const recentDirs = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const s of sessions) {
      const dir = (s.cwd || '').trim();
      if (!dir || seen.has(dir)) continue;
      seen.add(dir);
      list.push(dir);
      if (list.length >= 5) break;
    }
    const current = (cwd || '').trim();
    if (current && !seen.has(current)) list.unshift(current);
    return list.slice(0, 6);
  }, [sessions, cwd]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? sessions.filter(
          (s) =>
            (s.title ?? '').toLowerCase().includes(q) ||
            s.sessionId.toLowerCase().includes(q) ||
            (s.cwd ?? '').toLowerCase().includes(q)
        )
      : sessions;

    const sorted = [...filtered];
    const stamp = (s: (typeof sessions)[number]) => {
      const t = new Date(s.updatedAt).getTime();
      return Number.isFinite(t) ? t : 0;
    };

    switch (sort) {
      case 'created':
        sorted.sort((a, b) => stamp(a) - stamp(b));
        break;
      case 'tokens':
        sorted.sort((a, b) => tokensOf(b.sessionId) - tokensOf(a.sessionId));
        break;
      case 'title':
        sorted.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
        break;
      case 'recent':
      default:
        sorted.sort((a, b) => stamp(b) - stamp(a));
        break;
    }
    return sorted;
  }, [sessions, query, sort, sessionTokens]);

  const beginNewSession = () => {
    setProjectDir(cwd);
    setDirError(null);
    setCreating(true);
  };

  // The command palette and an empty cockpit route here so every session
  // starts with an explicit project-folder choice.
  useEffect(() => {
    if (!pendingNewSession) return;
    consumeNewSessionRequest();
    setProjectDir(cwd);
    setDirError(null);
    setCreating(true);
  }, [pendingNewSession, consumeNewSessionRequest, cwd]);

  const browseProject = async () => {
    try {
      const dir = await window.shelby.sys.pickDirectory(projectDir || cwd);
      if (dir) {
        setProjectDir(dir);
        setDirError(null);
      }
    } catch (err) {
      setDirError(err instanceof Error ? err.message : String(err));
    }
  };

  const startProjectSession = async () => {
    if (starting) return;
    const candidate = projectDir.trim();
    let check: { ok: boolean; path?: string; error?: string };
    try {
      check = await window.shelby.sys.validateDirectory(candidate);
    } catch (err) {
      setDirError(err instanceof Error ? err.message : String(err));
      return;
    }
    if (!check.ok || !check.path) {
      setDirError(check.error ?? 'Choose a valid project folder.');
      return;
    }
    setStarting(true);
    const ok = await newSession(check.path);
    setStarting(false);
    if (ok) {
      setCreating(false);
      setProjectDir(check.path);
    } else {
      setDirError('The engine could not start that session. Check the error toast.');
    }
  };

  const runClearAll = async () => {
    setConfirmClear(false);
    setPendingDelete(null);
    await clearAll();
  };

  return (
    <div className="screen garage">
      <ScreenHeader
        title="Garage"
        sub={`${sessions.length} session${sessions.length === 1 ? '' : 's'} · ${formatTokens(
          totalTokens
        )} tokens · last ${lastActivity}`}
        actions={
          <>
            <button
              className="btn danger-ghost"
              onClick={() => setConfirmClear(true)}
              disabled={!sessions.length}
              title="Delete every session"
            >
              Clear all
            </button>
            <button
              className="btn primary"
              onClick={beginNewSession}
              disabled={engine.status !== 'ready'}
            >
              + New session
            </button>
          </>
        }
      />

      {creating && (
        <section className="session-setup" aria-label="New session project folder">
          <div className="session-setup-head">
            <div>
              <div className="session-setup-title">New session</div>
              <div className="session-setup-copy">
                Pick the project folder. The agent runs its tools and file operations from here.
              </div>
            </div>
            <span className="session-setup-badge">Project</span>
          </div>

          <div className="session-setup-row">
            <input
              className="field-input session-setup-path"
              value={projectDir}
              onChange={(e) => {
                setProjectDir(e.target.value);
                setDirError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void startProjectSession();
                }
              }}
              placeholder={'C:\\path\\to\\project'}
              aria-label="Project folder"
              spellCheck={false}
            />
            <button className="btn" onClick={() => void browseProject()}>
              Browse
            </button>
            <button
              className="btn primary"
              onClick={() => void startProjectSession()}
              disabled={starting || engine.status !== 'ready'}
            >
              {starting ? 'Starting…' : 'Start session'}
            </button>
            <button
              className="btn"
              onClick={() => {
                setCreating(false);
                setDirError(null);
              }}
              disabled={starting}
            >
              Cancel
            </button>
          </div>

          {recentDirs.length > 0 && (
            <div className="session-setup-recents">
              <span className="field-label">Recent</span>
              {recentDirs.map((dir) => (
                <button
                  key={dir}
                  className={`session-setup-chip ${dir === projectDir ? 'active' : ''}`}
                  onClick={() => {
                    setProjectDir(dir);
                    setDirError(null);
                  }}
                  title={dir}
                >
                  {shortPath(dir)}
                </button>
              ))}
            </div>
          )}

          {dirError && (
            <div className="session-setup-error" role="alert">
              {dirError}
            </div>
          )}
        </section>
      )}

      <div className="garage-toolbar">
        <input
          className="field-input garage-search"
          placeholder="Search title, id or path…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search sessions"
        />
        <select
          className="field-select garage-sort"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          aria-label="Sort sessions"
        >
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <button
          className="btn"
          onClick={() => setDensity((d) => (d === 'comfortable' ? 'compact' : 'comfortable'))}
          title="Toggle card density"
        >
          {density === 'comfortable' ? 'Comfort' : 'Compact'}
        </button>
        <div className="garage-toolbar-gap" />
        <button className="btn" onClick={() => void refresh()}>
          Refresh
        </button>
      </div>

      {confirmClear && (
        <div className="confirm-row" role="alertdialog" aria-label="Confirm clear all sessions">
          <span className="confirm-text">
            Delete all {sessions.length} session{sessions.length === 1 ? '' : 's'}? This cannot be undone.
          </span>
          <button className="btn danger" onClick={() => void runClearAll()}>
            Confirm
          </button>
          <button className="btn" onClick={() => setConfirmClear(false)}>
            Cancel
          </button>
        </div>
      )}

      {engine.status === 'error' && (
        <div className="empty" style={{ color: 'var(--red)' }}>
          engine error — {engine.message}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="garage-empty">
          <div className="garage-empty-mark">
            <Mark size={40} color="var(--faint)" />
          </div>
          <div className="garage-empty-title">
            {sessions.length ? 'No matches' : 'Garage is empty'}
          </div>
          <div className="garage-empty-copy">
            {sessions.length
              ? 'No session matches that search. Clear the field to see all of them.'
              : 'No sessions yet. Start one to open the cockpit and put a lap on the board.'}
          </div>
          {sessions.length ? (
            <button className="btn" onClick={() => setQuery('')}>
              Clear search
            </button>
          ) : (
            <button
              className="btn primary"
              onClick={beginNewSession}
              disabled={engine.status !== 'ready'}
            >
              + New session
            </button>
          )}
        </div>
      ) : (
        <div className={`garage-grid ${density}`}>
          {visible.map((s, i) => {
            const active = s.sessionId === currentId;
            const tokens = tokensOf(s.sessionId);
            const deleting = pendingDelete === s.sessionId;
            return (
              <div
                key={s.sessionId}
                className={`car-card ${active ? 'active' : ''}`}
                style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
                role="button"
                tabIndex={0}
                onClick={() => void openSession(s.sessionId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    void openSession(s.sessionId);
                  }
                }}
              >
                <span className="car-stripe" />
                <div className="car-top">
                  <span className={`car-light ${active ? 'live' : ''}`} />
                  <span className="car-title">{s.title || 'Untitled'}</span>
                  <button
                    className="car-action"
                    title="Delete this session"
                    aria-label={`Delete ${s.title || s.sessionId}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingDelete(deleting ? null : s.sessionId);
                    }}
                  >
                    ×
                  </button>
                </div>
                <div className="car-meta">{shortPath(s.cwd) || shortPath(cwd) || 'no workspace'}</div>
                <div className="car-foot">
                  <span className="car-meta">#{s.sessionId.slice(-8)}</span>
                  <span className="car-meta">{relativeTime(s.updatedAt)}</span>
                  <span className="car-meta">{tokens ? `${formatTokens(tokens)} tok` : '— tok'}</span>
                </div>
                {deleting && (
                  <div className="car-confirm" onClick={(e) => e.stopPropagation()}>
                    <span className="car-confirm-text">Delete?</span>
                    <button
                      className="btn danger tiny"
                      onClick={() => {
                        setPendingDelete(null);
                        void deleteSession(s.sessionId);
                      }}
                    >
                      Confirm
                    </button>
                    <button className="btn tiny" onClick={() => setPendingDelete(null)}>
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
