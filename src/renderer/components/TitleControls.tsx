import { useEffect, useMemo, useRef, useState } from 'react';
import { useShelby } from '../store';
import {
  APP_NAME,
  APP_VERSION,
  BUILD_STRING,
  DEV_NAME,
  DEV_URL,
  UPDATE_LINKS,
  openLink,
} from '../lib/brand';
import type { ConfigSelectOption } from '../../shared/types';
import { modelLabel } from '../lib/format';

interface PopoverProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  width?: number;
}

function Popover({ open, onClose, children, width = 320 }: PopoverProps) {
  if (!open) return null;
  return (
    <>
      <div className="popover-scrim" onClick={onClose} />
      <div className="popover" style={{ width }}>
        {children}
      </div>
    </>
  );
}

function ModelPicker() {
  const models = useShelby((s) => s.models);
  const current = useShelby((s) => s.modelValue);
  const apply = useShelby((s) => s.applyConfig);
  const view = useShelby((s) => s.view);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');

  useEffect(() => {
    setOpen(false);
  }, [view]);

  const groups = useMemo(() => {
    const map = new Map<string, ConfigSelectOption[]>();
    for (const m of models) {
      const provider = m.value.includes('/') ? m.value.split('/')[0] : 'other';
      if (!map.has(provider)) map.set(provider, []);
      map.get(provider)!.push(m);
    }
    const needle = q.trim().toLowerCase();
    const out: [string, ConfigSelectOption[]][] = [];
    for (const [provider, list] of map) {
      const filtered = needle
        ? list.filter(
            (m) =>
              m.name.toLowerCase().includes(needle) || m.value.toLowerCase().includes(needle)
          )
        : list;
      if (filtered.length) out.push([provider, filtered]);
    }
    return out;
  }, [models, q]);

  return (
    <div className="ctl">
      <button className="ctl-btn wide" onClick={() => setOpen((v) => !v)} title="Select model">
        <span className="ctl-key">Model</span>
        <span className="ctl-val">{modelLabel(current, models.find((m) => m.value === current)?.name)}</span>
        <Chevron />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} width={360}>
        <input
          className="popover-search"
          autoFocus
          placeholder="Search models…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="popover-list">
          {groups.map(([provider, list]) => (
            <div key={provider}>
              <div className="popover-group">{provider}</div>
              {list.map((m) => (
                <button
                  key={m.value}
                  className={`popover-item ${m.value === current ? 'active' : ''}`}
                  onClick={() => {
                    void apply('model', m.value);
                    setOpen(false);
                  }}
                >
                  <span>{modelLabel(m.value, m.name)}</span>
                  {m.value === current && <span className="popover-check">●</span>}
                </button>
              ))}
            </div>
          ))}
          {groups.length === 0 && (
            <div className="popover-empty">
              {current ? 'Model list loads when a session starts.' : 'No models yet.'}
            </div>
          )}
        </div>
      </Popover>
    </div>
  );
}

function SpeedPicker() {
  const efforts = useShelby((s) => s.efforts);
  const current = useShelby((s) => s.effortValue);
  const apply = useShelby((s) => s.applyConfig);
  const view = useShelby((s) => s.view);
  const [open, setOpen] = useState(false);
  const disabled = efforts.length === 0;

  useEffect(() => {
    setOpen(false);
  }, [view]);

  const label = useMemo(() => {
    const found = efforts.find((e) => e.value === current);
    return found?.name ?? current ?? 'Default';
  }, [efforts, current]);

  return (
    <div className="ctl">
      <button
        className={`ctl-btn ${disabled ? 'off' : ''}`}
        onClick={() => !disabled && setOpen((v) => !v)}
        title={disabled ? 'This model has no effort levels' : 'Reasoning effort'}
      >
        <span className="ctl-key">Speed</span>
        <span className="ctl-val">{disabled ? 'Fixed' : label}</span>
        <Chevron />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} width={240}>
        <div className="popover-list">
          {efforts.map((e) => (
            <button
              key={e.value}
              className={`popover-item ${e.value === current ? 'active' : ''}`}
              onClick={() => {
                void apply('effort', e.value);
                setOpen(false);
              }}
            >
              <span>{e.name}</span>
              {e.value === current && <span className="popover-check">●</span>}
            </button>
          ))}
        </div>
      </Popover>
    </div>
  );
}

function ModeSwitch() {
  const modes = useShelby((s) => s.modes);
  const current = useShelby((s) => s.modeValue);
  const apply = useShelby((s) => s.applyConfig);

  const list = modes.length
    ? modes
    : [
        { value: 'build', name: 'Build' },
        { value: 'plan', name: 'Plan' },
      ];

  return (
    <div className="mode-switch" role="tablist" aria-label="Session mode">
      {list.map((m) => (
        <button
          key={m.value}
          role="tab"
          aria-selected={m.value === current}
          className={`mode-btn ${m.value === current ? 'active' : ''} ${m.value}`}
          onClick={() => void apply('mode', m.value)}
          title={m.description ?? m.name}
        >
          {m.name}
        </button>
      ))}
    </div>
  );
}

function Chevron() {
  return (
    <svg width="8" height="5" viewBox="0 0 8 5" aria-hidden>
      <path d="M1 1 L4 4 L7 1" stroke="currentColor" strokeWidth="1.2" fill="none" />
    </svg>
  );
}

export function TitleControls() {
  const setView = useShelby((s) => s.setView);
  const view = useShelby((s) => s.view);
  const identity = useShelby((s) => s.identity);
  const refreshIdentity = useShelby((s) => s.refreshIdentity);
  const [ipOpen, setIpOpen] = useState(false);
  const [updateOpen, setUpdateOpen] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setIpOpen(false);
    setUpdateOpen(false);
  }, [view]);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const ipLabel = identity.rotating ? 'Rotating' : identity.ip ?? 'No IP';

  return (
    <div className="title-controls">
      <ModeSwitch />
      <ModelPicker />
      <SpeedPicker />

      <div className="ctl">
        <button
          className={`ctl-btn ${identity.rotating ? 'live' : ''}`}
          onClick={() => setIpOpen((v) => !v)}
          title="Egress identity"
        >
          <span className="ctl-key">IP</span>
          <span className="ctl-val mono">{ipLabel}</span>
        </button>
        <Popover open={ipOpen} onClose={() => setIpOpen(false)} width={300}>
          <div className="popover-body">
            <div className="popover-row">
              <span>Address</span>
              <b>{identity.ip ?? 'unknown'}</b>
            </div>
            <div className="popover-row">
              <span>Checked</span>
              <b>{identity.at ? new Date(identity.at).toLocaleTimeString() : '—'}</b>
            </div>
            <div className="popover-row">
              <span>Source</span>
              <b>{identity.source ?? '—'}</b>
            </div>
            <div className="popover-row">
              <span>Auto-rotate</span>
              <b>{useShelby.getState().settings.rotateOnSessionEnd ? 'on' : 'off'}</b>
            </div>
            {identity.error && <div className="popover-error">{identity.error}</div>}
            <button
              className="btn primary"
              style={{ width: '100%', justifyContent: 'center', marginTop: 10 }}
              onClick={() => void refreshIdentity('manual')}
            >
              Refresh now
            </button>
          </div>
        </Popover>
      </div>

      <div className="ctl update-ctl">
        <button
          className={`icon-btn ${updateOpen ? 'active' : ''}`}
          onClick={() => setUpdateOpen((v) => !v)}
          title="Update"
          aria-label="Update"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path
              d="M8 2.2v7.1m0 0L5.2 6.5M8 9.3l2.8-2.8M3 11.6v1.1c0 .6.4 1 1 1h8c.6 0 1-.4 1-1v-1.1"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <Popover open={updateOpen} onClose={() => setUpdateOpen(false)} width={348}>
          <div className="update-panel">
            <div className="update-head">
              <div>
                <div className="update-kicker">Current build</div>
                <div className="update-version">v{APP_VERSION}</div>
              </div>
              <span className="update-badge">Manual</span>
            </div>
            <p className="update-copy">
              Automatic update is not enabled in this build. Download the next build manually and
              install it over this copy.
            </p>
            <button
              className="update-github"
              onClick={() => openLink(DEV_URL)}
              title={DEV_URL}
            >
              <span className="update-link-label">GitHub</span>
              <b>
                {DEV_NAME} <span className="update-arrow">↗</span>
              </b>
            </button>
            <div className="update-divider">
              <span>Telegram</span>
            </div>
            <div className="update-links">
              {UPDATE_LINKS.slice(1).map((link) => (
                <button
                  key={link.id}
                  className="update-link"
                  onClick={() => openLink(link.url)}
                  title={link.url}
                >
                  <span className="update-link-label">{link.label}</span>
                  <b>
                    {link.detail} <span className="update-arrow">↗</span>
                  </b>
                </button>
              ))}
            </div>
            <div className="update-foot">
              {BUILD_STRING} <span>·</span> {APP_NAME}
            </div>
          </div>
        </Popover>
      </div>

      <button
        className={`icon-btn ${view === 'settings' ? 'active' : ''}`}
        onClick={() => setView('settings')}
        title="Settings"
        aria-label="Settings"
      >
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
          <path d="M2 4.5h12M2 8h12M2 11.5h12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="5.5" cy="4.5" r="1.9" fill="var(--panel)" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="10.5" cy="8" r="1.9" fill="var(--panel)" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="6.5" cy="11.5" r="1.9" fill="var(--panel)" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>

      <button
        className={`icon-btn ${view === 'about' ? 'active' : ''}`}
        onClick={() => setView('about')}
        title="About"
        aria-label="About"
      >
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6.4" stroke="currentColor" strokeWidth="1.2" />
          <path d="M8 7.2v4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="8" cy="5" r="0.85" fill="currentColor" />
        </svg>
      </button>
    </div>
  );
}
