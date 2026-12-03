import { useEffect, useMemo, useRef, useState } from 'react';
import { useShelby, type Message } from '../store';

type Block =
  | { kind: 'p'; lines: string[] }
  | { kind: 'h'; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'code'; lang: string; code: string };

function parseBlocks(text: string): Block[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const out: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (/^\s*```/.test(line)) {
      const lang = line.replace(/^\s*```/, '').trim();
      const code: string[] = [];
      i += 1;
      while (i < lines.length && !/^\s*```/.test(lines[i])) {
        code.push(lines[i]);
        i += 1;
      }
      i += 1;
      out.push({ kind: 'code', lang, code: code.join('\n') });
      continue;
    }

    if (/^\s*#{1,4}\s+/.test(line)) {
      out.push({ kind: 'h', text: line.replace(/^\s*#{1,4}\s+/, '') });
      i += 1;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i += 1;
      }
      out.push({ kind: 'ul', items });
      continue;
    }

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^\s*(```|#{1,4}\s|[-*]\s)/.test(lines[i])
    ) {
      para.push(lines[i]);
      i += 1;
    }
    out.push({ kind: 'p', lines: para });
  }

  return out;
}

function inline(text: string, key: string) {
  const parts = text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g).filter(Boolean);
  return parts.map((part, idx) => {
    const k = `${key}-${idx}`;
    if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) {
      return (
        <code className="inline-code" key={k}>
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) {
      return <strong key={k}>{part.slice(2, -2)}</strong>;
    }
    return <span key={k}>{part}</span>;
  });
}

function RichText({ text }: { text: string }) {
  const blocks = useMemo(() => parseBlocks(text), [text]);
  return (
    <div className="rich">
      {blocks.map((b, i) => {
        if (b.kind === 'code') {
          return (
            <div className="code-box" key={i}>
              <div className="code-head">
                <span className="code-dots" aria-hidden>
                  <i />
                  <i />
                  <i />
                </span>
                <span className="code-lang">{b.lang || 'text'}</span>
              </div>
              <pre>
                <code>{b.code}</code>
              </pre>
            </div>
          );
        }
        if (b.kind === 'h') {
          return (
            <h3 className="rich-h" key={i}>
              {inline(b.text, `h${i}`)}
            </h3>
          );
        }
        if (b.kind === 'ul') {
          return (
            <ul className="rich-list" key={i}>
              {b.items.map((item, j) => (
                <li key={j}>{inline(item, `l${i}-${j}`)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p className="rich-p" key={i}>
            {inline(b.lines.join('\n'), `p${i}`)}
          </p>
        );
      })}
    </div>
  );
}

function ToolCard({ msg }: { msg: Message }) {
  const [open, setOpen] = useState(false);
  const status = msg.toolStatus ?? 'pending';
  const running = status !== 'completed' && status !== 'failed';

  const detail =
    msg.toolOutput != null
      ? JSON.stringify(msg.toolOutput, null, 2)
      : msg.toolInput != null
        ? JSON.stringify(msg.toolInput, null, 2)
        : '';

  return (
    <div className={`tool-card ${running ? 'running' : status === 'failed' ? 'failed' : 'completed'}`}>
      <button className="tool-head" onClick={() => setOpen((v) => !v)} style={{ width: '100%' }}>
        <span className="tool-status" />
        <span className="tool-title">{msg.toolTitle || msg.toolKind || 'tool'}</span>
      </button>
      <div className="tool-bar" />
      {open && detail && <div className="tool-detail">{detail}</div>}
    </div>
  );
}

function Thought({ msg }: { msg: Message }) {
  const open = useShelby((s) => !!s.thoughtOpen[msg.id]);
  const toggle = useShelby((s) => s.toggleThought);
  return (
    <div className="msg thought">
      <span className="msg-marker" />
      <button className="thought-toggle" onClick={() => toggle(msg.id)}>
        {open ? '▾' : '▸'} thinking
      </button>
      {open && (
        <div className="msg-body">
          <RichText text={msg.text} />
        </div>
      )}
    </div>
  );
}

export function Track() {
  const messages = useShelby((s) => s.messages);
  const running = useShelby((s) => s.running);
  const sessionId = useShelby((s) => s.sessionId);
  const ref = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  if (!sessionId) {
    return (
      <div className="track">
        <div className="empty">
          no session
          <br />
          press Ctrl K → new session
        </div>
      </div>
    );
  }

  return (
    <div className="track" ref={ref} onScroll={onScroll}>
      <div className="track-inner">
        {messages.length === 0 && (
          <div className="empty">
            track is clear
            <br />
            send a prompt to begin
          </div>
        )}
        {messages.map((m) => {
          if (m.role === 'thought') return <Thought key={m.id} msg={m} />;
          if (m.role === 'tool')
            return (
              <div className="msg tool" key={m.id}>
                <span className="msg-marker" />
                <div className="msg-role">Pit stop</div>
                <ToolCard msg={m} />
              </div>
            );
          return (
            <div className={`msg ${m.role}`} key={m.id}>
              <span className="msg-marker" />
              <div className="msg-role">{m.role === 'user' ? 'You' : 'Shelby'}</div>
              <div className="msg-body">
                <RichText text={m.text} />
              </div>
            </div>
          );
        })}
        {running && (
          <div className="msg agent">
            <span className="msg-marker" style={{ animation: 'dot-pulse 1.2s infinite' }} />
            <div className="msg-role">Shelby</div>
            <div className="msg-body" style={{ color: 'var(--faint)' }}>
              working…
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
