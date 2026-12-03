import { useEffect, useMemo, useState } from 'react';
import { useShelby } from '../store';
import { relativeTime, shortPath } from '../lib/format';
import { ScreenHeader } from './ScreenHeader';
import { APP_NAME, APP_VERSION, BUILD_STRING, DEV_NAME, DEV_URL, UPDATE_LINKS, openLink } from '../lib/brand';

function baseName(dir: string): string {
  return dir.split(/[\\/]/).filter(Boolean).pop() ?? dir;
}

function prettyModel(value: string): string {
  if (!value) return 'Auto — engine default';
  const part = value.includes('/') ? value.split('/').slice(1).join('/') : value;
  return part.replace(/-free$/i, '').replace(/-/g, ' ');
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function fileCount(files: number): string {
  return `${files} ${files === 1 ? 'file' : 'files'}`;
}

type TabId =
  | 'preferences'
  | 'appearance'
  | 'models'
  | 'agents'
  | 'permissions'
  | 'extensions'
  | 'shortcuts'
  | 'projects'
  | 'workspaces'
  | 'servers'
  | 'experimental'
  | 'advanced'
  | 'about';

const TABS: { id: TabId; label: string; group: string }[] = [
  { id: 'preferences', label: 'Preferences', group: 'App' },
  { id: 'appearance', label: 'Appearance', group: 'App' },
  { id: 'shortcuts', label: 'Shortcuts', group: 'App' },
  { id: 'models', label: 'Models', group: 'Engine' },
  { id: 'agents', label: 'Agents', group: 'Engine' },
  { id: 'permissions', label: 'Permissions', group: 'Engine' },
  { id: 'extensions', label: 'Extensions', group: 'Engine' },
  { id: 'projects', label: 'Projects', group: 'Workspace' },
  { id: 'workspaces', label: 'Workspaces', group: 'Workspace' },
  { id: 'servers', label: 'Servers', group: 'Workspace' },
  { id: 'experimental', label: 'Experimental', group: 'System' },
  { id: 'advanced', label: 'Advanced', group: 'System' },
  { id: 'about', label: 'About', group: 'System' },
];

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="toggle-row">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

function Row({ label, value, title }: { label: string; value: React.ReactNode; title?: string }) {
  return (
    <div className="stat-row" title={title}>
      <span>{label}</span>
      <b className="break">{value}</b>
    </div>
  );
}

export function Settings() {
  const settings = useShelby((s) => s.settings);
  const save = useShelby((s) => s.saveSettings);
  const cwd = useShelby((s) => s.cwd);
  const setCwd = useShelby((s) => s.setCwd);
  const engine = useShelby((s) => s.engine);
  const sessions = useShelby((s) => s.sessions);
  const openSession = useShelby((s) => s.openSession);
  const models = useShelby((s) => s.models);
  const efforts = useShelby((s) => s.efforts);
  const modes = useShelby((s) => s.modes);
  const modelValue = useShelby((s) => s.modelValue);
  const effortValue = useShelby((s) => s.effortValue);
  const modeValue = useShelby((s) => s.modeValue);
  const applyConfig = useShelby((s) => s.applyConfig);
  const startEngine = useShelby((s) => s.startEngine);
  const identity = useShelby((s) => s.identity);
  const refreshIdentity = useShelby((s) => s.refreshIdentity);
  const resetSettings = useShelby((s) => s.resetSettings);
  const clearCache = useShelby((s) => s.clearCache);
  const setJailbreakOpen = useShelby((s) => s.setJailbreakOpen);
  const notify = useShelby((s) => s.notify);

  const [tab, setTab] = useState<TabId>('preferences');
  const [paths, setPaths] = useState<{
    config: string;
    data: string;
    directive: string;
    cache: string;
    jailbreak: { append: string; replace: string };
  } | null>(null);
  const [storage, setStorage] = useState<{
    data: { bytes: number; files: number };
    cache: { bytes: number; files: number };
  } | null>(null);
  const [workspace, setWorkspace] = useState(cwd);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [configText, setConfigText] = useState('');
  const [configError, setConfigError] = useState<string | null>(null);
  const [configSaved, setConfigSaved] = useState(false);

  useEffect(() => {
    setWorkspace(cwd);
  }, [cwd]);

  const loadStorage = async () => {
    try {
      setStorage(await window.shelby.sys.storage());
    } catch {
      /* storage is a read-only dashboard, never a blocker */
    }
  };

  const loadConfig = async () => {
    try {
      const file = await window.shelby.config.read();
      setConfigText(file.text);
      setConfigError(file.error ?? null);
    } catch (err) {
      setConfigError(err instanceof Error ? err.message : String(err));
    }
  };

  useEffect(() => {
    void (async () => {
      try {
        setPaths(await window.shelby.sys.paths());
      } catch {
        /* ignore */
      }
      await loadStorage();
      await loadConfig();
    })();
  }, []);

  const recentDirs = useMemo(() => {
    const map = new Map<string, { count: number; last: number }>();
    for (const s of sessions) {
      if (!s.cwd) continue;
      const entry = map.get(s.cwd) ?? { count: 0, last: 0 };
      entry.count += 1;
      const t = new Date(s.updatedAt).getTime();
      if (Number.isFinite(t) && t > entry.last) entry.last = t;
      map.set(s.cwd, entry);
    }
    return [...map.entries()].sort((a, b) => b[1].last - a[1].last);
  }, [sessions]);

  const folderCount = recentDirs.length;

  const sessionsHere = useMemo(
    () => sessions.filter((s) => s.cwd === cwd).length,
    [sessions, cwd]
  );

  const lastSession = useMemo(() => {
    let best: (typeof sessions)[number] | null = null;
    for (const s of sessions) {
      const t = new Date(s.updatedAt).getTime();
      if (!best || t > new Date(best.updatedAt).getTime()) best = s;
    }
    return best;
  }, [sessions]);

  const commitWorkspace = async (dir: string) => {
    const next = dir.trim();
    if (!next) {
      setWorkspaceError('Enter a project folder.');
      return;
    }
    if (next === cwd) return;

    const check = await window.shelby.sys.validateDirectory(next);
    if (!check.ok || !check.path) {
      setWorkspaceError(check.error ?? 'Folder not found.');
      return;
    }

    setWorkspaceError(null);
    setWorkspace(check.path);
    setCwd(check.path);
    await save({ workspace: check.path });
    await startEngine(check.path);
    notify(`Workspace set · ${check.path}`);
  };

  const groups = TABS.reduce<Record<string, typeof TABS>>((acc, t) => {
    acc[t.group] = acc[t.group] ?? [];
    acc[t.group].push(t);
    return acc;
  }, {});

  return (
    <div className="screen settings-screen">
      <ScreenHeader
        title="Settings"
        sub={`engine · identity · appearance · ${sessions.length} ${
          sessions.length === 1 ? 'session' : 'sessions'
        }`}
        actions={
          <div className="row">
            <button className="btn" onClick={() => void loadConfig()}>
              Reload config
            </button>
            <button className="btn primary" onClick={() => void startEngine(cwd)}>
              Restart engine
            </button>
          </div>
        }
      />

      <div className="settings-shell">
        <nav className="settings-nav" aria-label="Settings sections">
          {Object.entries(groups).map(([group, list]) => (
            <div className="settings-nav-group" key={group}>
              <div className="settings-nav-title">{group}</div>
              {list.map((t) => (
                <button
                  key={t.id}
                  className={`settings-nav-item ${tab === t.id ? 'active' : ''}`}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="settings-content">
          {tab === 'preferences' && (
            <div className="settings-grid">
              <section className="settings-block">
                <h2 className="settings-title">Interface</h2>
                <div className="field">
                  <div className="field-label">Session list layout</div>
                  <div className="segmented">
                    {(
                      [
                        ['side-tabs', 'Side tabs'],
                        ['top-tabs', 'Top tabs'],
                        ['inbox', 'Inbox'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        className={`segmented-item ${settings.interfaceMode === id ? 'active' : ''}`}
                        onClick={() => void save({ interfaceMode: id })}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="field-hint">
                    Side tabs keep the session sidebar visible on cockpit and garage screens.
                  </div>
                </div>

                <Toggle
                  checked={settings.showAgent}
                  onChange={(v) => void save({ showAgent: v })}
                  label="Show agent name on messages"
                  hint="Prints the active mode above each reply."
                />
                <Toggle
                  checked={settings.telemetry}
                  onChange={(v) => void save({ telemetry: v })}
                  label="Show telemetry inspector"
                  hint="Token gauge and usage readout."
                />
                <Toggle
                  checked={settings.reduceMotion}
                  onChange={(v) => {
                    document.documentElement.dataset.motion = v ? 'reduced' : 'full';
                    void save({ reduceMotion: v });
                  }}
                  label="Reduce motion"
                  hint="Cuts entrance animations and decorative motion."
                />
              </section>

              <section className="settings-block">
                <h2 className="settings-title">Follow-up behaviour</h2>
                <div className="field">
                  <div className="field-label">When a run is in progress</div>
                  <div className="row">
                    <button
                      className={`btn ${settings.followUp === 'queue' ? 'primary' : ''}`}
                      onClick={() => void save({ followUp: 'queue' })}
                    >
                      Queue
                    </button>
                    <button
                      className={`btn ${settings.followUp === 'steer' ? 'primary' : ''}`}
                      onClick={() => void save({ followUp: 'steer' })}
                    >
                      Steer
                    </button>
                  </div>
                  <div className="field-hint">
                    Queue sends your message when the current run finishes. Steer is marked for
                    immediate attention and is sent at the next safe point.
                  </div>
                </div>

                <div className="field">
                  <div className="field-label">Session end identity refresh</div>
                  <Toggle
                    checked={settings.rotateOnSessionEnd}
                    onChange={(v) => void save({ rotateOnSessionEnd: v })}
                    label="Probe egress address after each turn"
                  />
                  <input
                    className="field-input"
                    placeholder="Rotation endpoint (optional)"
                    value={settings.rotateEndpoint}
                    onChange={(e) => void save({ rotateEndpoint: e.target.value })}
                  />
                  <div className="field-hint">
                    POSTed with {`{ reason, at }`}. No endpoint = re-probe only.
                  </div>
                </div>
              </section>

              <section className="settings-block">
                <h2 className="settings-title">Directive</h2>
                <Row label="State" value={settings.jailbreakEnabled ? 'active' : 'off'} />
                <Row
                  label="Scope"
                  value={settings.jailbreakScope === 'replace' ? 'replace' : 'append'}
                />
                <Row label="Size" value={`${settings.jailbreakPrompt.length.toLocaleString()} chars`} />
                <button className="btn settings-refresh" onClick={() => setJailbreakOpen(true)}>
                  Open jailbreak prompt
                </button>
              </section>
            </div>
          )}

          {tab === 'appearance' && (
            <div className="settings-grid">
              <section className="settings-block">
                <h2 className="settings-title">Theme</h2>
                <div className="row">
                  {(
                    [
                      { id: 'amoled', label: 'AMOLED BLACK' },
                      { id: 'midblue', label: 'MIDBLUE' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      className={`btn ${settings.theme === t.id ? 'primary' : ''}`}
                      onClick={() => void save({ theme: t.id })}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="field-hint">All colours resolve from theme tokens.</div>
                <div className="field-label settings-sub-label">Theme tokens</div>
                <div className="theme-swatch-row">
                  {[
                    ['bg', '--bg'],
                    ['panel', '--panel'],
                    ['line', '--line-2'],
                    ['blue', '--blue'],
                    ['text', '--text'],
                    ['dim', '--dim'],
                    ['amber', '--amber'],
                    ['green', '--green'],
                  ].map(([label, token]) => (
                    <div className="theme-swatch" key={label} title={token}>
                      <span className="theme-swatch-color" style={{ background: `var(${token})` }} />
                      <span className="theme-swatch-label">{label}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="settings-block">
                <h2 className="settings-title">Density &amp; motion</h2>
                <Toggle
                  checked={settings.reduceMotion}
                  onChange={(v) => {
                    document.documentElement.dataset.motion = v ? 'reduced' : 'full';
                    void save({ reduceMotion: v });
                  }}
                  label="Reduce motion"
                  hint="Instant transitions, no decorative motion, no panel entrance animation."
                />
                <Toggle
                  checked={settings.showAgent}
                  onChange={(v) => void save({ showAgent: v })}
                  label="Show agent labels"
                />
                <div className="stat-grid">
                  <Row label="Radius" value="box · 10 / 14" />
                  <Row label="Hairline" value="1px" />
                  <Row label="Rhythm" value="8px" />
                  <Row label="Type" value="13.5 / 1.5" />
                </div>
              </section>
            </div>
          )}

          {tab === 'models' && (
            <div className="settings-grid">
              <section className="settings-block">
                <h2 className="settings-title">Session defaults</h2>
                <div className="field">
                  <div className="field-label">Model</div>
                  <select
                    className="field-select"
                    value={modelValue}
                    onChange={(e) => void applyConfig('model', e.target.value)}
                  >
                    {models.length === 0 && (
                      <option value={modelValue}>{prettyModel(modelValue)}</option>
                    )}
                    {models.length > 0 &&
                      modelValue &&
                      !models.some((m) => m.value === modelValue) && (
                        <option value={modelValue}>{prettyModel(modelValue)} (unavailable)</option>
                      )}
                    {models.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <div className="field-label">Speed / reasoning effort</div>
                  <select
                    className="field-select"
                    value={effortValue}
                    disabled={efforts.length === 0}
                    onChange={(e) => void applyConfig('effort', e.target.value)}
                  >
                    {efforts.length === 0 && <option value="">this model has fixed effort</option>}
                    {efforts.map((e) => (
                      <option key={e.value} value={e.value}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <div className="field-label">Mode</div>
                  <div className="row">
                    {(modes.length
                      ? modes
                      : [
                          { value: 'build', name: 'Build' },
                          { value: 'plan', name: 'Plan' },
                        ]
                    ).map((m) => (
                      <button
                        key={m.value}
                        className={`btn ${m.value === modeValue ? 'primary' : ''}`}
                        onClick={() => void applyConfig('mode', m.value)}
                      >
                        {m.name.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="stat-grid">
                  <Row label="Active model" value={prettyModel(modelValue)} />
                  <Row label="Effort" value={effortValue} />
                  <Row label="Mode" value={modeValue} />
                  <Row label="Catalogue" value={`${models.length} models`} />
                </div>
              </section>

              <section className="settings-block">
                <h2 className="settings-title">Provider</h2>
                <div className="stat-stack">
                  <Row label="Provider" value="opencode zen" />
                  <Row label="Base URL" value="https://opencode.ai/zen/v1" />
                  <Row label="Key" value="keyless free tier" />
                  <Row label="Default" value="opencode/deepseek-v4.1-flash-free" />
                </div>
                <div className="field-hint">
                  Provider settings live in the engine config. Edit JSON under Experimental for keys
                  and extra providers.
                </div>
                <button className="btn settings-refresh" onClick={() => setTab('experimental')}>
                  Open config editor
                </button>
              </section>
            </div>
          )}

          {tab === 'agents' && (
            <div className="settings-grid">
              <section className="settings-block">
                <h2 className="settings-title">Agents from the engine</h2>
                {modes.length === 0 && (
                  <div className="section-empty">Start a session to load the agent list.</div>
                )}
                {modes.map((m) => (
                  <div className="agent-row" key={m.value}>
                    <div className="agent-body">
                      <div className="agent-name">{m.name}</div>
                      <div className="agent-sub">{m.description || m.value}</div>
                    </div>
                    <button
                      className={`btn tiny ${m.value === modeValue ? 'primary' : ''}`}
                      onClick={() => void applyConfig('mode', m.value)}
                    >
                      {m.value === modeValue ? 'ACTIVE' : 'USE'}
                    </button>
                  </div>
                ))}
              </section>
              <section className="settings-block">
                <h2 className="settings-title">Agent defaults</h2>
                <Toggle
                  checked={settings.showAgent}
                  onChange={(v) => void save({ showAgent: v })}
                  label="Show agent labels in the transcript"
                />
                <div className="stat-grid">
                  <Row label="Active agent" value={modeValue} />
                  <Row label="Catalogue" value={`${modes.length} agents`} />
                  <Row label="Source" value="engine config" />
                </div>
                <div className="field-hint">
                  The engine reads agent definitions from <code>opencode.json</code>. Add a
                  <code>agents</code> block under Experimental to define custom agents.
                </div>
              </section>
            </div>
          )}

          {tab === 'permissions' && (
            <div className="settings-grid">
              <section className="settings-block">
                <h2 className="settings-title">Permission prompts</h2>
                <Toggle
                  checked={settings.autoAcceptPermissions}
                  onChange={(v) => void save({ autoAcceptPermissions: v })}
                  label="Auto-accept tool permissions"
                  hint="When off, every tool call that needs approval opens a modal and blocks the run."
                />
                <div className="field-hint">
                  Auto-accept is applied by the app, not the engine: the modal is skipped and the
                  first allow option is answered. Verify the directive before switching it on.
                </div>
                <div className="stat-grid">
                  <Row label="Policy" value={settings.autoAcceptPermissions ? 'allow all' : 'ask'} />
                  <Row label="Modal" value={settings.autoAcceptPermissions ? 'skipped' : 'enabled'} />
                </div>
              </section>

              <section className="settings-block">
                <h2 className="settings-title">Engine policy</h2>
                <div className="field-hint">
                  Fine-grained rules live in the engine config under the <code>permission</code> key
                  (bash, edit, webfetch, doom_loop). The app does not rewrite them.
                </div>
                <button className="btn settings-refresh" onClick={() => setTab('experimental')}>
                  Edit engine config
                </button>
              </section>
            </div>
          )}

          {tab === 'extensions' && (
            <div className="settings-grid">
              <section className="settings-block span-all">
                <h2 className="settings-title">Extensions, tools and plugins</h2>
                <div className="settings-split">
                  <div className="settings-pane">
                    <Row label="Toolchain" value="engine built-in tools" />
                    <Row label="MCP servers" value="none seeded" />
                    <Row label="Plugins" value="none seeded" />
                    <Row label="Source" value="OPENCODE" />
                    <div className="field-hint">
                      This build ships only the engine's built-in tools. Adding an MCP server or a
                      plugin is a manual edit of <code>opencode.json</code>; nothing is fetched or
                      installed in the background.
                    </div>
                  </div>
                  <div className="settings-pane">
                    <Row label="Config" value={paths ? shortPath(paths.config) : '—'} title={paths?.config} />
                    <Row label="Directive" value={paths ? shortPath(paths.directive) : '—'} title={paths?.directive} />
                    <Row label="Jailbreak file" value={paths ? shortPath(paths.jailbreak.append) : '—'} />
                    <div className="row">
                      <button
                        className="btn"
                        onClick={() => void window.shelby.sys.openPath(paths?.config ?? '')}
                        disabled={!paths}
                      >
                        Open config
                      </button>
                      <button className="btn" onClick={() => setTab('experimental')}>
                        JSON editor
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {tab === 'shortcuts' && (
            <div className="settings-grid">
              <section className="settings-block span-all">
                <h2 className="settings-title">Keyboard</h2>
                <div className="shortcut-grid">
                  {[
                    ['Ctrl K', 'Command palette'],
                    ['Ctrl N', 'New session'],
                    ['Ctrl Shift F', 'Focus session search'],
                    ['Ctrl B', 'Toggle sidebar'],
                    ['Enter', 'Send prompt'],
                    ['Shift Enter', 'New line in composer'],
                    ['Esc', 'Back · close overlay'],
                  ].map(([keys, desc]) => (
                    <div className="shortcut-row" key={keys}>
                      <kbd>{keys}</kbd>
                      <span>{desc}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'projects' && (
            <div className="settings-grid">
              <section className="settings-block span-all">
                <h2 className="settings-title">Project folder</h2>
                <div className="settings-split">
                  <div className="settings-pane">
                    <div className="field-label">Default working directory</div>
                    <div className="row">
                      <input
                        className="field-input"
                        value={workspace}
                        onChange={(e) => {
                          setWorkspace(e.target.value);
                          setWorkspaceError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void commitWorkspace(workspace);
                        }}
                        aria-label="Default working directory"
                      />
                      <button
                        className="btn"
                        onClick={async () => {
                          const dir = await window.shelby.sys.pickDirectory(workspace || cwd);
                          if (dir) await commitWorkspace(dir);
                        }}
                      >
                        Browse
                      </button>
                      <button
                        className="btn primary"
                        onClick={() => void commitWorkspace(workspace)}
                        disabled={!workspace.trim() || workspace.trim() === cwd}
                      >
                        Apply
                      </button>
                    </div>
                    <div className="field-hint">
                      New sessions choose their own folder. This is the default the engine starts in.
                      Applying restarts the engine.
                    </div>
                    {workspaceError && <div className="field-error">{workspaceError}</div>}

                    <div className="recent-block">
                      <div className="field-label">Project folders on this machine</div>
                      {recentDirs.length > 0 ? (
                        <div className="recent-list">
                          {recentDirs.slice(0, 8).map(([dir, meta]) => (
                            <button
                              key={dir}
                              className={`recent-dir ${dir === cwd ? 'active' : ''}`}
                              onClick={() => void commitWorkspace(dir)}
                              title={dir}
                            >
                              <span className="recent-dir-path">{baseName(dir)}</span>
                              <span className="recent-dir-count">
                                {meta.count} {meta.count === 1 ? 'session' : 'sessions'}
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="recent-empty">No project folders yet.</div>
                      )}
                    </div>
                  </div>

                  <div className="settings-dash">
                    <div className="settings-pane">
                      <div className="field-label">This project</div>
                      <Row label="Folder" value={shortPath(cwd) || '—'} title={cwd} />
                      <Row label="Sessions" value={sessionsHere} />
                      <Row
                        label="Last run"
                        value={
                          lastSession ? relativeTime(lastSession.updatedAt).replace(/\s*ago$/, '') : '—'
                        }
                      />
                      <div className="row">
                        <button
                          className="btn"
                          onClick={() => void window.shelby.sys.openPath(cwd)}
                          disabled={!cwd}
                        >
                          Open folder
                        </button>
                        <button
                          className="btn"
                          onClick={async () => {
                            await window.shelby.sys.copyText(cwd);
                            notify('Path copied');
                          }}
                          disabled={!cwd}
                        >
                          Copy path
                        </button>
                      </div>
                    </div>
                    <div className="settings-pane">
                      <div className="field-label">Totals</div>
                      <Row label="Project folders" value={folderCount} />
                      <Row label="Sessions" value={sessions.length} />
                      <Row label="Data" value={storage ? formatBytes(storage.data.bytes) : '…'} />
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {tab === 'workspaces' && (
            <div className="settings-grid">
              <section className="settings-block span-all">
                <h2 className="settings-title">All workspaces</h2>
                {recentDirs.length === 0 && (
                  <div className="section-empty">No sessions yet, so no workspaces.</div>
                )}
                <div className="workspace-list">
                  {recentDirs.map(([dir, meta]) => (
                    <div className={`workspace-row ${dir === cwd ? 'active' : ''}`} key={dir}>
                      <div className="ws-body">
                        <div className="ws-name">{baseName(dir)}</div>
                        <div className="ws-path" title={dir}>
                          {dir}
                        </div>
                      </div>
                      <span className="ws-count">
                        {meta.count} {meta.count === 1 ? 'session' : 'sessions'}
                      </span>
                      <div className="row">
                        <button className="btn tiny" onClick={() => void commitWorkspace(dir)}>
                          Use
                        </button>
                        <button
                          className="btn tiny"
                          onClick={() => void window.shelby.sys.openPath(dir)}
                        >
                          Open
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="settings-block span-all">
                <h2 className="settings-title">Sessions in this workspace</h2>
                {sessions.filter((s) => s.cwd === cwd).length === 0 && (
                  <div className="section-empty">No sessions for {baseName(cwd) || 'this folder'}.</div>
                )}
                {sessions
                  .filter((s) => s.cwd === cwd)
                  .map((s) => (
                    <button
                      key={s.sessionId}
                      className="session-pick"
                      onClick={() => void openSession(s.sessionId)}
                    >
                      <span>{s.title || 'Untitled session'}</span>
                      <small>{relativeTime(s.updatedAt)}</small>
                    </button>
                  ))}
              </section>
            </div>
          )}

          {tab === 'servers' && (
            <div className="settings-grid">
              <section className="settings-block">
                <h2 className="settings-title">Engine process</h2>
                <div className="stat-stack">
                  <Row label="Status" value={engine.status} />
                  <Row label="Binary" value={engine.path ? baseName(engine.path) : 'not found'} title={engine.path ?? undefined} />
                  <Row label="Version" value={engine.version ?? '—'} />
                  <Row label="Transport" value="stdio JSON-RPC (ACP)" />
                  <Row label="Port" value="28894 (fixed)" />
                  <Row label="Started" value={engine.startedAt ? relativeTime(new Date(engine.startedAt).toISOString()) : '—'} />
                </div>
                <div className="row">
                  <button className="btn" onClick={() => void startEngine(cwd)}>
                    Restart
                  </button>
                  <button
                    className="btn"
                    onClick={() => void window.shelby.engine.stop().then(() => startEngine(cwd))}
                  >
                    Stop + start
                  </button>
                </div>
              </section>

              <section className="settings-block">
                <h2 className="settings-title">Egress identity</h2>
                <div className="stat-grid">
                  <Row label="Current address" value={identity.rotating ? 'rotating…' : identity.ip ?? 'unknown'} />
                  <Row
                    label="Probe"
                    value={
                      identity.at
                        ? new Date(identity.at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: false,
                          })
                        : '—'
                    }
                  />
                  <Row
                    label="State"
                    value={identity.error ? 'error' : identity.rotating ? 'rotating' : 'ready'}
                    title={identity.error ?? undefined}
                  />
                </div>
                <button className="btn settings-refresh" onClick={() => void refreshIdentity('settings')}>
                  Refresh now
                </button>
              </section>
            </div>
          )}

          {tab === 'experimental' && (
            <div className="settings-grid">
              <section className="settings-block span-all">
                <h2 className="settings-title">Engine config JSON</h2>
                <div className="field-hint">
                  Written to <code>{paths?.config ?? 'opencode.json'}</code>. The app enforces
                  <code>provider</code> and <code>instructions</code> on every start; everything else
                  is yours. Invalid JSON is rejected and never saved.
                </div>
                <textarea
                  className="config-editor"
                  value={configText}
                  onChange={(e) => {
                    setConfigText(e.target.value);
                    setConfigSaved(false);
                  }}
                  spellCheck={false}
                  aria-label="Engine config JSON"
                />
                {configError && <div className="field-error">{configError}</div>}
                <div className="row">
                  <button className="btn" onClick={() => void loadConfig()}>
                    Reload
                  </button>
                  <button
                    className="btn primary"
                    onClick={async () => {
                      const res = await window.shelby.config.write(configText);
                      if (!res.ok) {
                        setConfigError(res.error ?? 'Could not save.');
                        setConfigSaved(false);
                        return;
                      }
                      setConfigError(null);
                      setConfigSaved(true);
                      notify('Engine config saved · restart to apply');
                    }}
                  >
                    Save config
                  </button>
                  {configSaved && <span className="ok-note">saved</span>}
                </div>
              </section>

              <section className="settings-block">
                <h2 className="settings-title">Directive</h2>
                <div className="stat-stack">
                  <Row label="App directive" value={paths ? shortPath(paths.directive) : '—'} />
                  <Row label="Jailbreak append" value={paths ? shortPath(paths.jailbreak.append) : '—'} />
                  <Row label="Jailbreak replace" value={paths ? shortPath(paths.jailbreak.replace) : '—'} />
                </div>
                <button className="btn settings-refresh" onClick={() => setJailbreakOpen(true)}>
                  Jailbreak prompt
                </button>
              </section>

              <section className="settings-block">
                <h2 className="settings-title">Flags</h2>
                <Toggle
                  checked={settings.autoAcceptPermissions}
                  onChange={(v) => void save({ autoAcceptPermissions: v })}
                  label="Auto-accept permissions"
                />
                <Toggle
                  checked={settings.reduceMotion}
                  onChange={(v) => {
                    document.documentElement.dataset.motion = v ? 'reduced' : 'full';
                    void save({ reduceMotion: v });
                  }}
                  label="Reduce motion"
                />
                <Row label="Storage" value={storage ? `${formatBytes(storage.data.bytes)} · ${fileCount(storage.data.files)}` : '…'} />
              </section>
            </div>
          )}

          {tab === 'advanced' && (
            <div className="settings-grid">
              <section className="settings-block">
                <h2 className="settings-title">Reset &amp; cleanup</h2>
                <div className="settings-actions">
                  {confirmReset ? (
                    <div className="confirm-row inline">
                      <span className="confirm-text">Reset every setting to defaults? Sessions are kept.</span>
                      <button
                        className="btn danger"
                        onClick={() => {
                          setConfirmReset(false);
                          void resetSettings();
                        }}
                      >
                        Confirm
                      </button>
                      <button className="btn" onClick={() => setConfirmReset(false)}>
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <button className="btn danger-ghost" onClick={() => setConfirmReset(true)}>
                        Reset settings
                      </button>
                      <button
                        className="btn"
                        onClick={async () => {
                          await clearCache();
                          await loadStorage();
                        }}
                      >
                        Clear cache
                      </button>
                    </>
                  )}
                </div>
                <div className="stat-grid">
                  <Row label="Data" value={storage ? `${formatBytes(storage.data.bytes)} · ${fileCount(storage.data.files)}` : '…'} />
                  <Row label="Cache" value={storage ? `${formatBytes(storage.cache.bytes)} · ${fileCount(storage.cache.files)}` : '…'} />
                </div>
              </section>

              <section className="settings-block">
                <h2 className="settings-title">On disk</h2>
                <div className="stat-stack">
                  <Row label="Config" value={paths ? shortPath(paths.config) : '—'} title={paths?.config} />
                  <Row label="Data" value={paths ? shortPath(paths.data) : '—'} title={paths?.data} />
                  <Row label="Cache" value={paths ? shortPath(paths.cache) : '—'} title={paths?.cache} />
                  <Row label="Directive" value={paths ? shortPath(paths.directive) : '—'} title={paths?.directive} />
                </div>
                <div className="row">
                  <button
                    className="btn"
                    onClick={() => void window.shelby.sys.openPath(paths?.data ?? '')}
                    disabled={!paths}
                  >
                    Open data
                  </button>
                  <button
                    className="btn"
                    onClick={() => void window.shelby.sys.openPath(paths?.config ?? '')}
                    disabled={!paths}
                  >
                    Open config
                  </button>
                </div>
              </section>
            </div>
          )}

          {tab === 'about' && (
            <div className="settings-grid">
              <section className="settings-block span-all">
                <h2 className="settings-title">{APP_NAME}</h2>
                <div className="about-grid">
                  <Row label="Version" value={APP_VERSION} />
                  <Row label="Build" value={BUILD_STRING} />
                  <Row label="Source" value="OPENCODE" />
                  <Row label="Author" value={DEV_NAME} />
                  <Row label="Engine" value={engine.version ?? 'not running'} />
                  <Row label="Electron" value={window.navigator.userAgent.includes('Electron') ? 'desktop' : 'web'} />
                </div>
                <div className="field-label settings-sub-label">Links</div>
                <div className="link-list">
                  {UPDATE_LINKS.map((link) => (
                    <button key={link.id} className="link-row" onClick={() => openLink(link.url)}>
                      <span>{link.label}</span>
                      <b>{link.detail}</b>
                    </button>
                  ))}
                </div>
                <div className="field-hint">
                  Updates are manual: download the new build from {DEV_URL} and install it over this
                  one. Settings and sessions stay in your app data folder.
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
