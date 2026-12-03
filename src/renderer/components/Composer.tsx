import { useEffect, useRef, useState } from 'react';
import { useShelby } from '../store';
import type { Attachment, QueuedPrompt } from '../../shared/types';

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
    case 'plus':
      return (
        <svg {...common}>
          <path d="M8 3v10M3 8h10" />
        </svg>
      );
    case 'image':
      return (
        <svg {...common}>
          <rect x="2" y="3" width="12" height="10" rx="1.4" />
          <circle cx="5.6" cy="6.2" r="1.1" />
          <path d="M2.6 11.4 6.4 8l2.4 2 2-1.6 2.6 3" />
        </svg>
      );
    case 'file':
      return (
        <svg {...common}>
          <path d="M9 2H4v12h8V5z" />
          <path d="M9 2v3h3" />
        </svg>
      );
    case 'folder':
      return (
        <svg {...common}>
          <path d="M2 4.2h4l1.2 1.6H14v6H2z" />
        </svg>
      );
    case 'send':
      return (
        <svg {...common}>
          <path d="M2.5 8 13.5 3 9.8 13 8 8.6z" />
        </svg>
      );
    case 'stop':
      return (
        <svg {...common}>
          <rect x="4.5" y="4.5" width="7" height="7" rx="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      );
    case 'paperclip':
      return (
        <svg {...common}>
          <path d="M11.5 7.2 7.4 11.3a2.4 2.4 0 0 1-3.4-3.4l4.6-4.6a1.7 1.7 0 0 1 2.4 2.4L6.6 10a.9.9 0 0 1-1.2-1.2l3.9-3.9" />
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

function AttachmentChip({
  att,
  onRemove,
}: {
  att: Attachment;
  onRemove: () => void;
}) {
  return (
    <div className={`att-chip ${att.kind}`} title={att.path}>
      {att.kind === 'image' && att.preview ? (
        <img src={att.preview} alt="" className="att-thumb" />
      ) : (
        <span className="att-icon">
          <Icon name={att.kind === 'folder' ? 'folder' : 'file'} size={12} />
        </span>
      )}
      <span className="att-meta">
        <span className="att-name">{att.name}</span>
        <span className="att-sub">
          {att.kind === 'folder'
            ? `${att.files ?? 0} files${att.truncated ? ' · cut' : ''}`
            : att.mode === 'image'
              ? 'image'
              : att.mode === 'embedded'
                ? 'text'
                : 'linked'}
        </span>
      </span>
      <button className="att-remove" onClick={onRemove} aria-label={`Remove ${att.name}`}>
        <Icon name="close" size={9} />
      </button>
    </div>
  );
}

const EMPTY_QUEUE: QueuedPrompt[] = [];

export function Composer() {
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [reading, setReading] = useState(false);

  const running = useShelby((s) => s.running);
  const sendPrompt = useShelby((s) => s.sendPrompt);
  const enqueue = useShelby((s) => s.enqueue);
  const sessionId = useShelby((s) => s.sessionId);
  const cwd = useShelby((s) => s.cwd);
  const requestNewSession = useShelby((s) => s.requestNewSession);
  const notify = useShelby((s) => s.notify);
  const settings = useShelby((s) => s.settings);
  const drafts = useShelby((s) => s.drafts);
  const saveDraft = useShelby((s) => s.saveDraft);
  const queueFor = useShelby((s) => s.queues);
  const queue = queueFor[sessionId ?? 'new'] ?? EMPTY_QUEUE;
  const taRef = useRef<HTMLTextAreaElement>(null);
  const lastSession = useRef<string | null>(null);

  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text]);

  // Draft per session: restore on switch, save on edit.
  useEffect(() => {
    if (lastSession.current === sessionId) return;
    lastSession.current = sessionId;
    setAttachments([]);
    setText(sessionId ? drafts[sessionId] ?? '' : '');
  }, [sessionId, drafts]);

  useEffect(() => {
    if (!sessionId) return;
    saveDraft(sessionId, text);
  }, [text, sessionId, saveDraft]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [menuOpen]);

  const addPaths = async (paths: string[]) => {
    if (!paths.length) return;
    setReading(true);
    try {
      const next: Attachment[] = [];
      for (const p of paths) {
        try {
          next.push(await window.shelby.sys.readAttachment(p));
        } catch (err) {
          notify(`Could not attach ${p}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      setAttachments((prev) => {
        const seen = new Set(prev.map((a) => a.path));
        return [...prev, ...next.filter((a) => !seen.has(a.path))].slice(0, 10);
      });
      if (next.length) notify(`Attached ${next.length} item${next.length === 1 ? '' : 's'}`);
    } finally {
      setReading(false);
    }
  };

  const pick = async (mode: 'images' | 'files' | 'folder') => {
    setMenuOpen(false);
    if (mode === 'folder') {
      const dir = await window.shelby.sys.pickDirectory(cwd);
      if (dir) {
        try {
          const summary = await window.shelby.sys.folderSummary(dir);
          setAttachments((prev) => [...prev, summary].slice(0, 10));
          notify(`Attached folder · ${summary.files ?? 0} files`);
        } catch (err) {
          notify(`Could not read folder: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      return;
    }
    const paths = await window.shelby.sys.pickFiles(mode, cwd);
    await addPaths(paths);
  };

  const submit = async () => {
    const value = text.trim();
    if (!value && attachments.length === 0) return;
    if (!sessionId) {
      requestNewSession();
      return;
    }
    const files = attachments;
    setText('');
    setAttachments([]);
    if (running) {
      enqueue(value, files);
      return;
    }
    await sendPrompt(value, files);
  };

  const stop = () => {
    const sid = useShelby.getState().sessionId;
    if (!sid) return;
    void window.shelby.acp.request('session/cancel', { sessionId: sid }).catch(() => {
      /* cancel is best effort */
    });
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    const paths = files
      .map((f) => {
        try {
          return window.shelby.sys.pathForFile(f);
        } catch {
          return '';
        }
      })
      .filter(Boolean);
    if (paths.length) await addPaths(paths);
  };

  return (
    <div
      className={`composer ${dragOver ? 'drag-over' : ''} ${running ? 'busy' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
    >
      {settings.jailbreakEnabled && settings.jailbreakPrompt.trim() && (
        <div className="composer-jailbreak" title="Directive file is loaded by the engine">
          <Icon name="file" size={11} />
          Jailbreak directive active
          <span className="cj-scope">
            {settings.jailbreakScope === 'replace' ? 'Replace' : 'Append'}
          </span>
        </div>
      )}

      {attachments.length > 0 && (
        <div className="att-strip">
          {attachments.map((att) => (
            <AttachmentChip
              key={att.id}
              att={att}
              onRemove={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
            />
          ))}
        </div>
      )}

      {queue.length > 0 && (
        <div className="composer-queue-note">
          {queue.length} message{queue.length === 1 ? '' : 's'} queued · sent when this run finishes
        </div>
      )}

      <div className="composer-row">
        <div className="attach-wrap">
          <button
            className={`attach-btn ${menuOpen ? 'open' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
            }}
            title="Attach"
            aria-label="Attach"
            aria-expanded={menuOpen}
            disabled={reading}
          >
            <Icon name={reading ? 'paperclip' : 'plus'} size={14} />
          </button>
          {menuOpen && (
            <div className="attach-menu" onClick={(e) => e.stopPropagation()} role="menu">
              <button className="attach-item" role="menuitem" onClick={() => void pick('images')}>
                <Icon name="image" size={13} />
                <span>
                  Photos
                  <small>png, jpg, webp, gif</small>
                </span>
              </button>
              <button className="attach-item" role="menuitem" onClick={() => void pick('files')}>
                <Icon name="file" size={13} />
                <span>
                  Files
                  <small>text is embedded, binaries linked</small>
                </span>
              </button>
              <button className="attach-item" role="menuitem" onClick={() => void pick('folder')}>
                <Icon name="folder" size={13} />
                <span>
                  Folder
                  <small>bounded tree of the project folder</small>
                </span>
              </button>
              <div className="attach-hint">Drop files or paste an image anywhere here.</div>
            </div>
          )}
        </div>

        <textarea
          ref={taRef}
          className="composer-input"
          placeholder={
            sessionId
              ? running
                ? 'Engine is working — Enter queues the next message'
                : 'Describe the change…'
              : 'Start a session to send a prompt'
          }
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void submit();
            }
          }}
          onPaste={(e) => {
            const files = Array.from(e.clipboardData?.files ?? []);
            if (!files.length) return;
            e.preventDefault();
            const paths = files
              .map((f) => {
                try {
                  return window.shelby.sys.pathForFile(f);
                } catch {
                  return '';
                }
              })
              .filter(Boolean);
            void addPaths(paths);
          }}
          rows={1}
          aria-label="Prompt"
        />

        {running ? (
          <div className="composer-actions">
            <button className="send-btn stop" onClick={stop} title="Stop the run">
              <Icon name="stop" size={14} />
            </button>
            <button
              className="send-btn queue"
              onClick={() => void submit()}
              title={`Queue follow-up (${settings.followUp})`}
              disabled={!text.trim() && attachments.length === 0}
            >
              <Icon name="send" size={14} />
            </button>
          </div>
        ) : (
          <button
            className="send-btn"
            onClick={() => void submit()}
            title="Send (Enter)"
            disabled={!text.trim() && attachments.length === 0}
          >
            <Icon name="send" size={14} />
          </button>
        )}
      </div>

      <div className="composer-foot">
        <span>Enter to send · Shift+Enter for a newline · Ctrl K for commands</span>
        <span className="composer-foot-right">
          {settings.jailbreakEnabled && <b className="cf-jb">Jailbreak</b>}
          {settings.followUp === 'steer' ? 'Steer' : 'Queue'} mode
        </span>
      </div>
    </div>
  );
}
