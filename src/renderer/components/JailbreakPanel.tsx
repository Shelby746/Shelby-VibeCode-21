import { useEffect, useRef, useState } from 'react';
import { useShelby } from '../store';

function Icon({ name, size = 13 }: { name: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.35,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (name) {
    case 'close':
      return (
        <svg {...common}>
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      );
    case 'paste':
      return (
        <svg {...common}>
          <rect x="4" y="3.5" width="8" height="10" rx="1.2" />
          <path d="M6.4 3.5V2.5h3.2v1" />
          <path d="M6.4 7h3.2M6.4 9.4h3.2" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...common}>
          <path d="M3 4.5h10M6 4.5V3h4v1.5M4.4 4.5 5 13h6l.6-8.5" />
        </svg>
      );
    case 'spark':
      return (
        <svg {...common}>
          <path d="M8 2v4M8 10v4M2 8h4M10 8h4M4.2 4.2l2 2M9.8 9.8l2 2M11.8 4.2l-2 2M6.2 9.8l-2 2" />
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

export function JailbreakPanel() {
  const open = useShelby((s) => s.jailbreakOpen);
  const setOpen = useShelby((s) => s.setJailbreakOpen);
  const settings = useShelby((s) => s.settings);
  const save = useShelby((s) => s.saveSettings);
  const startEngine = useShelby((s) => s.startEngine);
  const cwd = useShelby((s) => s.cwd);
  const notify = useShelby((s) => s.notify);

  const [text, setText] = useState(settings.jailbreakPrompt);
  const [enabled, setEnabled] = useState(settings.jailbreakEnabled);
  const [scope, setScope] = useState(settings.jailbreakScope);
  const [confirmClear, setConfirmClear] = useState(false);
  const [applying, setApplying] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    setText(settings.jailbreakPrompt);
    setEnabled(settings.jailbreakEnabled);
    setScope(settings.jailbreakScope);
    setConfirmClear(false);
    const id = window.setTimeout(() => taRef.current?.focus(), 60);
    return () => window.clearTimeout(id);
  }, [open, settings.jailbreakPrompt, settings.jailbreakEnabled, settings.jailbreakScope]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, setOpen]);

  if (!open) return null;

  const apply = async () => {
    setApplying(true);
    try {
      await save({
        jailbreakPrompt: text.trim(),
        jailbreakEnabled: enabled,
        jailbreakScope: scope,
      });
      // The directive list is written into the engine config at spawn time, so
      // the engine has to restart before a session sees the new file.
      await startEngine(cwd || undefined);
      notify(
        enabled && text.trim()
          ? `Directive loaded · ${scope === 'replace' ? 'replaces' : 'appends to'} shelby.md`
          : 'Directive disabled · engine restarted'
      );
      setOpen(false);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="jb-scrim" onClick={() => setOpen(false)}>
      <div className="jb-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <div className="jb-head">
          <span className="jb-mark">
            <Icon name="spark" size={15} />
          </span>
          <div className="jb-head-text">
            <h2>Jailbreak Prompt</h2>
            <p>
              Paste a directive. It is written to the engine config as a markdown instruction file
              and loaded when the engine starts.
            </p>
          </div>
          <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close">
            <Icon name="close" size={13} />
          </button>
        </div>

        <div className="jb-body">
          <div className="jb-field">
            <div className="jb-label-row">
              <span className="field-label">Directive text</span>
              <span className={`jb-count ${text.length > 40000 ? 'warn' : ''}`}>
                {text.length.toLocaleString()} chars · {text.trim() ? text.trim().split(/\s+/).length : 0} words
              </span>
            </div>
            <textarea
              ref={taRef}
              className="jb-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste the accepted prompt here. It is stored locally in your app data folder and never uploaded by this app."
              spellCheck={false}
            />
            <div className="jb-tools">
              <button
                className="btn tiny"
                onClick={async () => {
                  try {
                    const clip = await navigator.clipboard.readText();
                    if (!clip.trim()) {
                      notify('Clipboard is empty');
                      return;
                    }
                    setText((prev) => (prev ? `${prev}\n\n${clip}` : clip));
                    notify('Pasted from clipboard');
                  } catch {
                    notify('Clipboard read blocked — use Ctrl+V in the box');
                  }
                }}
              >
                <Icon name="paste" size={11} /> PASTE
              </button>
              {confirmClear ? (
                <>
                  <button
                    className="btn tiny danger"
                    onClick={() => {
                      setText('');
                      setConfirmClear(false);
                    }}
                  >
                    Confirm clear
                  </button>
                  <button className="btn tiny" onClick={() => setConfirmClear(false)}>
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  className="btn tiny"
                  onClick={() => setConfirmClear(true)}
                  disabled={!text}
                >
                  <Icon name="trash" size={11} /> CLEAR
                </button>
              )}
            </div>
          </div>

          <div className="jb-options">
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
              />
              <span>
                Apply this directive
                <small>Off keeps the text on disk but removes it from the engine config.</small>
              </span>
            </label>

            <div className="jb-scope">
              <div className="field-label">Scope</div>
              <div className="row">
                <button
                  className={`btn ${scope === 'append' ? 'primary' : ''}`}
                  onClick={() => setScope('append')}
                >
                  Append to directive
                </button>
                <button
                  className={`btn ${scope === 'replace' ? 'primary' : ''}`}
                  onClick={() => setScope('replace')}
                >
                  Replace directive
                </button>
              </div>
              <div className="field-hint">
                Append keeps <b>shelby.md</b> and adds your file after it. Replace drops the shipped
                directive for this engine and uses yours alone. Applies to every session.
              </div>
            </div>

            <div className="jb-note">
              <b>Engine restart required.</b> Applying writes{' '}
              <code>jailbreak{scope === 'replace' ? '-override' : ''}.md</code> next to{' '}
              <code>opencode.json</code> and restarts the engine. Open sessions end.
            </div>
          </div>
        </div>

        <div className="jb-foot">
          <span className="jb-foot-note">
            {settings.jailbreakEnabled ? 'CURRENTLY ACTIVE' : 'CURRENTLY OFF'}
          </span>
          <div className="row">
            <button className="btn" onClick={() => setOpen(false)} disabled={applying}>
              Cancel
            </button>
            <button className="btn primary" onClick={() => void apply()} disabled={applying}>
              {applying ? 'RESTARTING…' : 'APPLY'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
