import { useEffect } from 'react';
import { useShelby } from './store';
import { TopBar } from './components/TopBar';
import { ProjectBar } from './components/ProjectBar';
import { Sidebar } from './components/Sidebar';
import { StatusBar } from './components/StatusBar';
import { Track } from './components/Track';
import { Composer } from './components/Composer';
import { Instruments } from './components/Instruments';
import { Boot, Garage } from './components/screens';
import { Settings } from './components/Settings';
import { About } from './components/About';
import { CommandPalette, PermissionModal } from './components/overlays';
import { JailbreakPanel } from './components/JailbreakPanel';

export default function App() {
  const view = useShelby((s) => s.view);
  const setPalette = useShelby((s) => s.setPalette);
  const lastError = useShelby((s) => s.lastError);
  const toast = useShelby((s) => s.toast);
  const dismissToast = useShelby((s) => s.dismissToast);
  const theme = useShelby((s) => s.settings.theme);
  const telemetry = useShelby((s) => s.settings.telemetry);
  const sidebarOpen = useShelby((s) => s.sidebarOpen);
  const inspectorOpen = useShelby((s) => s.inspectorOpen);
  const sidebarWidth = useShelby((s) => s.sidebarWidth);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const state = useShelby.getState();
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette(true);
        return;
      }
      if (mod && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        state.requestNewSession();
        return;
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        if (!state.sidebarOpen) state.setSidebar(true);
        state.focusSearch();
        return;
      }
      if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        state.setSidebar(!state.sidebarOpen);
        return;
      }
      if (e.key !== 'Escape') return;

      // Overlays own Escape while they are open; the palette closes first,
      // and a pending permission request is never dismissed by a keypress.
      if (state.jailbreakOpen) return;
      if (state.paletteOpen) {
        state.setPalette(false);
        return;
      }
      if (state.permissions.length > 0) return;
      if (state.view === 'boot') return;
      state.back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setPalette]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const settings = useShelby((s) => s.settings);

  useEffect(() => {
    document.documentElement.dataset.motion = settings.reduceMotion ? 'reduced' : 'full';
  }, [settings.reduceMotion]);

  if (view === 'boot') {
    return (
      <div className="app boot">
        <Boot />
      </div>
    );
  }

  const showSidebar = sidebarOpen && (view === 'cockpit' || view === 'garage');
  const showInspector = inspectorOpen && telemetry && view === 'cockpit';

  return (
    <div className="app">
      <TopBar />
      <ProjectBar />

      <div className={`workspace ${showSidebar ? 'with-sidebar' : ''}`} style={showSidebar ? { gridTemplateColumns: `${sidebarWidth}px minmax(0, 1fr)` } : undefined}>
        {showSidebar && <Sidebar />}

        {view === 'cockpit' ? (
          <div className={`main cockpit ${showInspector ? 'with-inspector' : ''}`}>
            <section className="stage">
              <Track />
              <Composer />
            </section>
            {showInspector && (
              <aside className="inspector" aria-label="Telemetry">
                <Instruments />
              </aside>
            )}
          </div>
        ) : (
          <div className="main single">
            {view === 'garage' && <Garage />}
            {view === 'settings' && <Settings />}
            {view === 'about' && <About />}
          </div>
        )}
      </div>

      <StatusBar />
      <CommandPalette />
      <PermissionModal />
      <JailbreakPanel />
      {toast && (
        <div className="toast toast-info" onClick={dismissToast} role="status">
          {toast}
        </div>
      )}
      {lastError && (
        <div className="toast" onClick={() => useShelby.setState({ lastError: null })}>
          {lastError}
        </div>
      )}
    </div>
  );
}
