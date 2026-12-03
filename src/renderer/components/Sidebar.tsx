import { useEffect, useMemo, useRef, useState } from 'react';
import { useShelby } from '../store';
import { relativeTime } from '../lib/format';

function baseName(dir: string): string {
  const parts = dir.split(/[\\/]/).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : dir;
}

function Icon({ name, size = 14 }: { name: string; size?: number }) {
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
    case 'plus':
      return (
        <svg {...common}>
          <path d="M8 3v10M3 8h10" />
        </svg>
      );
    case 'search':
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="4" />
          <path d="M10.2 10.2 14 14" />
        </svg>
      );
    case 'queue':
      return (
        <svg {...common}>
          <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h7" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="5.5" />
          <path d="M8 4.8V8l2.2 1.4" />
        </svg>
      );
    case 'folder':
      return (
        <svg {...common}>
          <path d="M2 4.2h4l1.2 1.6H14v6H2z" />
        </svg>
      );
    case 'chat':
      return (
        <svg {...common}>
          <path d="M2.4 3h11.2v7.4H7l-3 2.4v-2.4H2.4z" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...common}>
          <path d="M3 4.5h10M6 4.5V3h4v1.5M4.4 4.5 5 13h6l.6-8.5" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      );
    case 'send':
      return (
        <svg {...common}>
          <path d="M2.5 8 13.5 3 9.8 13 8 8.6z" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...common}>
          <path d="M9 2 4 9h3l-1 5 6-7H9z" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="2.2" />
          <path d="M8 1.6v1.8M8 12.6v1.8M1.6 8h1.8M12.6 8h1.8M3.5 3.5l1.3 1.3M11.2 11.2l1.3 1.3M12.5 3.5l-1.3 1.3M4.8 11.2l-1.3 1.3" />
        </svg>
      );
    case 'spark':
      return (
        <svg {...common}>
          <path d="M8 2v4M8 10v4M2 8h4M10 8h4M4.2 4.2l2 2M9.8 9.8l2 2M11.8 4.2l-2 2M6.2 9.8l-2 2" />
        </svg>
      );
    case 'chevron':
      return (
        <svg {...common}>
          <path d="M5 6l3 3 3-3" />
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

export function Sidebar() {
  const sessions = useShelby((s) => s.sessions);
  const sessionId = useShelby((s) => s.sessionId);
  const openSession = useShelby((s) => s.openSession);
  const deleteSession = useShelby((s) => s.deleteSession);
  const requestNewSession = useShelby((s) => s.requestNewSession);
  const filter = useShelby((s) => s.filter);
  const setFilter = useShelby((s) => s.setFilter);
  const query = useShelby((s) => s.sessionQuery);
  const setQuery = useShelby((s) => s.setSessionQuery);
  const queues = useShelby((s) => s.queues);
  const removeQueued = useShelby((s) => s.removeQueued);
  const clearQueue = useShelby((s) => s.clearQueue);
  const sendQueuedNow = useShelby((s) => s.sendQueuedNow);
  const recentClosed = useShelby((s) => s.recentClosed);
  const reopenRecent = useShelby((s) => s.reopenRecent);
  const clearRecent = useShelby((s) => s.clearRecent);
  const drafts = useShelby((s) => s.drafts);
  const setView = useShelby((s) => s.setView);
  const view = useShelby((s) => s.view);
  const setJailbreakOpen = useShelby((s) => s.setJailbreakOpen);
  const sidebarWidth = useShelby((s) => s.sidebarWidth);
  const running = useShelby((s) => s.running);

  const [queueOpen, setQueueOpen] = useState(true);
  const [recentOpen, setRecentOpen] = useState(true);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const searchRef = useRef<HTMLInputElement>(null);
  const searchFocus = useShelby((s) => s.searchFocus);

  useEffect(() => {
    if (searchFocus > 0) searchRef.current?.focus();
  }, [searchFocus]);

  const queue = queues[sessionId ?? 'new'] ?? [];
  const needle = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    let list = sessions;
    if (filter === 'drafts') list = list.filter((s) => (drafts[s.sessionId] ?? '').trim().length > 0);
    if (needle) {
      list = list.filter(
        (s) =>
          (s.title ?? '').toLowerCase().includes(needle) ||
          (s.cwd ?? '').toLowerCase().includes(needle)
      );
    }
    return list;
  }, [sessions, filter, drafts, needle]);

  const groups = useMemo(() => {
    const map = new Map<string, typeof sessions>();
    for (const s of filtered) {
      const key = (s.cwd || '').trim() || 'no folder';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return [...map.entries()].sort((a, b) => {
      const at = a[1][0]?.updatedAt ?? '';
      const bt = b[1][0]?.updatedAt ?? '';
      return bt.localeCompare(at);
    });
  }, [filtered]);

  const draftCount = useMemo(
    () => sessions.filter((s) => (drafts[s.sessionId] ?? '').trim().length > 0).length,
    [sessions, drafts]
  );

  return (
    <aside className="sidebar" style={{ width: sidebarWidth }} aria-label="Sessions sidebar">
      <div className="sidebar-top">
        <button className="new-session-btn" onClick={requestNewSession} title="New session (Ctrl+N)">
          <span className="ns-icon">
            <Icon name="plus" size={14} />
          </span>
          <span>New session</span>
          <kbd>Ctrl N</kbd>
        </button>

        <label className="sidebar-search">
          <Icon name="search" size={13} />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sessions"
            aria-label="Search sessions"
          />
          {query && (
            <button className="search-clear" onClick={() => setQuery('')} aria-label="Clear search">
              <Icon name="close" size={10} />
            </button>
          )}
        </label>

        <div className="sidebar-tabs" role="tablist" aria-label="Session filter">
          {(
            [
              ['all', 'All'],
              ['sessions', 'Sessions'],
              ['drafts', 'Drafts'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={filter === id}
              className={`sidebar-tab ${filter === id ? 'active' : ''}`}
              onClick={() => setFilter(id)}
            >
              {label}
              {id === 'drafts' && draftCount > 0 && <span className="tab-badge">{draftCount}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar-scroll">
        <div className="sidebar-section">
          <button
            className={`sidebar-section-head ${queueOpen ? 'open' : ''}`}
            onClick={() => setQueueOpen((v) => !v)}
          >
            <Icon name="queue" size={12} />
            <span>Queue</span>
            {queue.length > 0 && <span className="section-badge live">{queue.length}</span>}
            {running && <span className="queue-live-dot" title="Engine is working" />}
            <span className="section-chev">
              <Icon name="chevron" size={11} />
            </span>
          </button>
          {queueOpen && (
            <div className="queue-list">
              {queue.length === 0 && (
                <div className="section-empty">
                  Nothing queued. Send while the engine runs and the message waits here.
                </div>
              )}
              {queue.map((q) => (
                <div className="queue-item" key={q.id}>
                  <div className="queue-text" title={q.text}>
                    {q.text || 'Attachments only'}
                  </div>
                  <div className="queue-meta">
                    <span>{q.behavior === 'steer' ? 'Steer' : 'Queue'}</span>
                    <div className="queue-actions">
                      <button
                        className="icon-btn"
                        title="Send now"
                        onClick={() => void sendQueuedNow(q.id)}
                        disabled={running}
                      >
                        <Icon name="send" size={11} />
                      </button>
                      <button
                        className="icon-btn"
                        title="Remove"
                        onClick={() => removeQueued(q.id)}
                      >
                        <Icon name="close" size={10} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {queue.length > 0 && (
                <button className="queue-clear" onClick={clearQueue}>
                  Clear queue
                </button>
              )}
            </div>
          )}
        </div>

        <div className="sidebar-section">
          <button
            className={`sidebar-section-head ${recentOpen ? 'open' : ''}`}
            onClick={() => setRecentOpen((v) => !v)}
          >
            <Icon name="clock" size={12} />
            <span>Recent</span>
            {recentClosed.length > 0 && <span className="section-badge">{recentClosed.length}</span>}
            <span className="section-chev">
              <Icon name="chevron" size={11} />
            </span>
          </button>
          {recentOpen && (
            <div className="recent-sessions">
              {recentClosed.length === 0 && (
                <div className="section-empty">Sessions you close land here.</div>
              )}
              {recentClosed.map((r) => (
                <div className="recent-row" key={r.sessionId}>
                  <button className="recent-open" onClick={() => void reopenRecent(r.sessionId)} title={r.cwd}>
                    <span className="recent-title">{r.title}</span>
                    <span className="recent-sub">
                      {baseName(r.cwd)} · {relativeTime(new Date(r.closedAt).toISOString())}
                    </span>
                  </button>
                </div>
              ))}
              {recentClosed.length > 0 && (
                <button className="queue-clear" onClick={clearRecent}>
                  Clear recent
                </button>
              )}
            </div>
          )}
        </div>

        <div className="sidebar-section grow">
          <div className="sidebar-section-head static">
            <Icon name="folder" size={12} />
            <span>Projects</span>
            <span className="section-badge">{groups.length}</span>
          </div>

          {groups.length === 0 && (
            <div className="section-empty">
              {needle ? 'No session matches that search.' : 'No sessions yet. Start one above.'}
            </div>
          )}

          {groups.map(([dir, list]) => {
            const isCollapsed = collapsed[dir];
            return (
              <div className="project-group" key={dir}>
                <button
                  className={`project-group-head ${isCollapsed ? '' : 'open'}`}
                  onClick={() => setCollapsed((c) => ({ ...c, [dir]: !c[dir] }))}
                  title={dir}
                >
                  <span className="pg-chev">
                    <Icon name="chevron" size={10} />
                  </span>
                  <span className="pg-name">{dir === 'no folder' ? 'No folder' : baseName(dir)}</span>
                  <span className="pg-count">{list.length}</span>
                </button>
                {!isCollapsed &&
                  list.map((s) => {
                    const draft = (drafts[s.sessionId] ?? '').trim();
                    return (
                      <div
                        className={`session-row ${s.sessionId === sessionId ? 'active' : ''}`}
                        key={s.sessionId}
                      >
                        <button
                          className="session-open"
                          onClick={() => void openSession(s.sessionId)}
                          title={s.cwd}
                        >
                          <span className="session-icon">
                            <Icon name="chat" size={12} />
                          </span>
                          <span className="session-body">
                            <span className="session-title">
                              {s.title || 'Untitled session'}
                              {draft && <span className="draft-dot" title="Draft saved" />}
                            </span>
                            <span className="session-sub">
                              {relativeTime(s.updatedAt)}
                              {draft && ' · draft'}
                            </span>
                          </span>
                        </button>
                        <button
                          className="row-del"
                          title="Delete session"
                          onClick={() => void deleteSession(s.sessionId)}
                          aria-label="Delete session"
                        >
                          <Icon name="trash" size={11} />
                        </button>
                      </div>
                    );
                  })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="sidebar-foot">
        <button
          className="side-foot-btn"
          onClick={() => setView(view === 'garage' ? 'cockpit' : 'garage')}
          title="Toggle garage"
        >
          <Icon name="folder" size={13} />
          <span>Garage</span>
        </button>
        <button
          className="side-foot-btn jailbreak"
          onClick={() => setJailbreakOpen(true)}
          title="Jailbreak prompt"
        >
          <Icon name="spark" size={13} />
          <span>Jailbreak prompt</span>
        </button>
        <button className="side-foot-btn" onClick={() => setView('settings')} title="Settings">
          <Icon name="settings" size={13} />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}
