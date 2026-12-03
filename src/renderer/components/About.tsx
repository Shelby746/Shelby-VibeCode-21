import { useEffect, useState } from 'react';
import { useShelby } from '../store';
import { shortPath } from '../lib/format';
import { Mark } from './Mark';
import { ScreenHeader } from './ScreenHeader';
import { BUILD_STRING, DEV_NAME, DEV_ROLE, DEV_URL, SOURCE_LINE, openDeveloper } from '../lib/brand';

function baseName(p: string): string {
  return p.split(/[\\/]/).filter(Boolean).pop() ?? p;
}

interface VersionInfo {
  app: string;
  build: string;
  version: string;
  electron: string;
  node: string;
  engine: string | null;
  source: string;
}

export function About() {
  const [info, setInfo] = useState<VersionInfo | null>(null);
  const [paths, setPaths] = useState<{ config: string; data: string; directive: string } | null>(null);
  const setView = useShelby((s) => s.setView);

  useEffect(() => {
    void (async () => {
      try {
        setInfo((await window.shelby.sys.version()) as VersionInfo);
        setPaths(await window.shelby.sys.paths());
      } catch {
        /* ignore */
      }
    })();
  }, []);

  return (
    <div className="screen about">
      <ScreenHeader
        title="About"
        sub="product · build · author"
        actions={
          <button className="btn" onClick={() => setView('settings')}>
            Settings
          </button>
        }
      />

      <div className="about-layout">
        <div className="about-col">
          <section className="settings-block about-hero">
            <div className="about-mark">
              <Mark size={104} />
            </div>
            <h1 className="about-name">Shelby Vibecode 02</h1>
            <div className="about-source">{SOURCE_LINE}</div>
            <div className="about-build">{info?.build ?? BUILD_STRING}</div>
          </section>

          <section className="settings-block about-dev">
            <div className="about-dev-key">Author / developer</div>
            <div className="about-dev-name">{DEV_NAME}</div>
            <div className="about-dev-sub">{DEV_ROLE}</div>
            <div className="about-dev-url">{DEV_URL}</div>
            <div className="about-dev-meta">
              <div>
                <span>Build</span>
                <b>{info?.build ?? BUILD_STRING}</b>
              </div>
              <div>
                <span>Engine</span>
                <b>OpenCode</b>
              </div>
              <div>
                <span>Runtime</span>
                <b>Electron {info?.electron ?? '—'}</b>
              </div>
            </div>
            <button className="dev-link" onClick={openDeveloper} title={DEV_URL}>
              Profile
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
                <path
                  d="M2 8 L8 2 M4 2 L8 2 L8 6"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </section>
        </div>

        <section className="settings-block about-story">
          <h2 className="settings-title">The build</h2>
          <div className="about-body">
            <p>
              Shelby Vibecode 02 is a cockpit for the OpenCode agent engine. It keeps the engine, the
              model catalogue, the built-in toolchain and the session history in one place, then puts
              a token gauge and a set of session controls around them so you can see a run while it
              happens instead of guessing at it.
            </p>
            <p>
              Every session keeps its transcript, tool calls and usage. Tool calls appear as pit
              stops with their status and full input and output. When a session ends, the egress
              identity is refreshed so the next run starts from a clean address.
            </p>
            <p>
              Each session can be rooted in its own project folder. Choose it before the cockpit
              opens; the agent runs its tools from that directory, and the garage keeps the folder
              with the session so reopening it returns to the same project.
            </p>
            <p>
              The build runs on open model endpoints and the engine&apos;s own tools. No external tool
              servers are seeded, so there is no extra daemon to install, authenticate or keep alive.
            </p>
            <p>
              Two themes ship: AMOLED black and midblue. Every screen is keyboard-first - Ctrl K
              opens the command palette, ESC backs out, and destructive actions confirm inline.
            </p>
          </div>
          <div className="about-facts">
            <div className="about-fact">
              <b>2</b>
              <span>themes</span>
            </div>
            <div className="about-fact">
              <b>1</b>
              <span>engine</span>
            </div>
            <div className="about-fact">
              <b>0</b>
              <span>external servers</span>
            </div>
          </div>
          <p className="about-claim">A new experience with Shelby Vibecode 02.</p>
        </section>

        <section className="settings-block about-specs">
          <h2 className="settings-title">System</h2>
          <div className="about-grid">
            <div className="about-cell">
              <div className="about-key">Version</div>
              <div className="about-val">{info?.version ?? '—'}</div>
            </div>
            <div className="about-cell" title={info?.engine ?? undefined}>
              <div className="about-key">Engine</div>
              <div className="about-val small">{info?.engine ? baseName(info.engine) : 'not found'}</div>
            </div>
            <div className="about-cell">
              <div className="about-key">Electron</div>
              <div className="about-val">{info?.electron ?? '—'}</div>
            </div>
            <div className="about-cell">
              <div className="about-key">Node</div>
              <div className="about-val">{info?.node ?? '—'}</div>
            </div>
            <div className="about-cell wide">
              <div className="about-key">Providers</div>
              <div className="about-val small">open gateway / opencode zen</div>
            </div>
            <div className="about-cell wide">
              <div className="about-key">Toolchain</div>
              <div className="about-val small">built-in / no external servers</div>
            </div>
            <div className="about-cell wide" title={paths?.config}>
              <div className="about-key">Config</div>
              <div className="about-val small">{paths?.config ? shortPath(paths.config) : '—'}</div>
            </div>
            <div className="about-cell wide" title={paths?.directive}>
              <div className="about-key">Directive</div>
              <div className="about-val small">{paths?.directive ? shortPath(paths.directive) : '—'}</div>
            </div>
          </div>
          <div className="about-spec-foot">
            <span>{info?.app ?? 'Shelby Vibecoder 02'}</span>
            <span>{info?.build ?? BUILD_STRING}</span>
          </div>
        </section>
      </div>
    </div>
  );
}
