import { useEffect, useMemo, useState } from 'react';
import { useShelby } from '../store';

interface Command {
  id: string;
  label: string;
  hint?: string;
  run: () => void;
}

export function CommandPalette() {
  const open = useShelby((s) => s.paletteOpen);
  const setPalette = useShelby((s) => s.setPalette);
  const setView = useShelby((s) => s.setView);
  const requestNewSession = useShelby((s) => s.requestNewSession);
  const closeSession = useShelby((s) => s.closeSession);
  const clearTranscript = useShelby((s) => s.clearTranscript);
  const sessions = useShelby((s) => s.sessions);
  const openSession = useShelby((s) => s.openSession);
  const refreshSessions = useShelby((s) => s.refreshSessions);
  const refreshIdentity = useShelby((s) => s.refreshIdentity);
  const models = useShelby((s) => s.models);
  const efforts = useShelby((s) => s.efforts);
  const modes = useShelby((s) => s.modes);
  const applyConfig = useShelby((s) => s.applyConfig);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setIndex(0);
    }
  }, [open]);

  const commands = useMemo<Command[]>(() => {
    const base: Command[] = [
      { id: 'new', label: 'New session', hint: 'N', run: () => requestNewSession() },
      { id: 'end', label: 'End session + refresh IP', hint: 'E', run: () => void closeSession() },
      { id: 'clear', label: 'Clear transcript', hint: 'CLR', run: () => clearTranscript() },
      { id: 'garage', label: 'Go to Garage', hint: 'G', run: () => setView('garage') },
      { id: 'cockpit', label: 'Go to Cockpit', hint: 'C', run: () => setView('cockpit') },
      { id: 'settings', label: 'Open Settings', hint: 'S', run: () => setView('settings') },
      { id: 'about', label: 'About Shelby Vibecode 02', hint: 'A', run: () => setView('about') },
      { id: 'refresh', label: 'Refresh sessions', hint: 'R', run: () => void refreshSessions() },
      { id: 'ip', label: 'Refresh egress IP now', hint: 'I', run: () => void refreshIdentity('palette') },
    ];

    const modeCmds = (modes.length ? modes : [{ value: 'build', name: 'Build' }, { value: 'plan', name: 'Plan' }]).map<Command>(
      (m) => ({
        id: `mode_${m.value}`,
        label: `Mode: ${m.name}`,
        hint: 'MODE',
        run: () => void applyConfig('mode', m.value),
      })
    );

    const effortCmds = efforts.map<Command>((e) => ({
      id: `effort_${e.value}`,
      label: `Speed: ${e.name}`,
      hint: 'EFFORT',
      run: () => void applyConfig('effort', e.value),
    }));

    const modelCmds = models.map<Command>((m) => ({
      id: `model_${m.value}`,
      label: `Model: ${m.name}`,
      hint: 'MODEL',
      run: () => void applyConfig('model', m.value),
    }));

    const sessionCmds = sessions.map<Command>((s) => ({
      id: `ses_${s.sessionId}`,
      label: s.title || s.sessionId,
      hint: s.sessionId.slice(-6),
      run: () => void openSession(s.sessionId),
    }));

    return [...base, ...modeCmds, ...effortCmds, ...modelCmds, ...sessionCmds];
  }, [
    sessions,
    models,
    efforts,
    modes,
    requestNewSession,
    closeSession,
    clearTranscript,
    setView,
    refreshSessions,
    refreshIdentity,
    openSession,
    applyConfig,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || (c.hint ?? '').toLowerCase().includes(q)
    );
  }, [commands, query]);

  if (!open) return null;

  const close = () => setPalette(false);

  return (
    <div className="palette-scrim" onClick={close}>
      <div className="palette" onClick={(e) => e.stopPropagation()}>
        <input
          className="palette-input"
          autoFocus
          placeholder="Search commands, models, modes and sessions…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') close();
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setIndex((i) => Math.min(filtered.length - 1, i + 1));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setIndex((i) => Math.max(0, i - 1));
            }
            if (e.key === 'Enter') {
              const cmd = filtered[index];
              if (cmd) {
                cmd.run();
                close();
              }
            }
          }}
        />
        <div className="palette-list">
          {filtered.map((c, i) => (
            <button
              key={c.id}
              className={`palette-item ${i === index ? 'active' : ''}`}
              onMouseEnter={() => setIndex(i)}
              onClick={() => {
                c.run();
                close();
              }}
            >
              <span>{c.label}</span>
              {c.hint && <span className="palette-key">{c.hint}</span>}
            </button>
          ))}
          {filtered.length === 0 && <div className="empty">no matches</div>}
        </div>
      </div>
    </div>
  );
}

export function PermissionModal() {
  const permissions = useShelby((s) => s.permissions);
  const answer = useShelby((s) => s.answerPermission);
  if (permissions.length === 0) return null;
  const req = permissions[0];

  return (
    <div className="palette-scrim">
      <div className="perm-card">
        <div className="perm-title">{req.toolCall?.title || 'Tool permission'}</div>
        <div className="perm-sub">Engine requests approval</div>
        {req.toolCall?.rawInput != null && (
          <div className="perm-args">{JSON.stringify(req.toolCall.rawInput, null, 2)}</div>
        )}
        <div className="perm-actions">
          <button className="btn" onClick={() => answer(req.requestId, null)}>
            Deny
          </button>
          {req.options.map((o) => (
            <button
              key={o.optionId}
              className="btn primary"
              onClick={() => answer(req.requestId, o.optionId)}
            >
              {o.name.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
