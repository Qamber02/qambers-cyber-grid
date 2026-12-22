import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Maximize2, Minimize2, Monitor } from 'lucide-react';
import { supportsWebGL } from '@/lib/webgl';
import {
  useLowPowerMode,
  usePageVisible,
  usePrefersReducedMotion,
} from '@/hooks/use-performance-guards';
import type { ProjectItem } from '@/data/projects';
import MiniOS, { type OpenWindowState } from './MiniOS';
import PCScene, {
  SCREEN_VIRTUAL_HEIGHT,
  SCREEN_VIRTUAL_WIDTH,
} from './PCScene';

interface DesktopProjectsPCProps {
  projects: ProjectItem[];
}

class PCErrorBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

export default function DesktopProjectsPC({ projects }: DesktopProjectsPCProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const screenOverlayRef = useRef<HTMLDivElement>(null);
  const focusBtnRef = useRef<HTMLButtonElement>(null);
  const zoomTimerRef = useRef<number | null>(null);

  const isPageVisible = usePageVisible();
  const prefersReducedMotion = usePrefersReducedMotion();
  const lowPower = useLowPowerMode();

  const [webglSupported, setWebglSupported] = useState<boolean>(() => supportsWebGL());
  const [webglFailed, setWebglFailed] = useState(false);
  const [isInView, setIsInView] = useState(true);

  const [zoomed, setZoomed] = useState(false);
  const [showCrispOverlay, setShowCrispOverlay] = useState(false);

  // Shared Mini OS state (persists seamlessly between 3D preview, zoomed view, and 2D fallback)
  const [booted, setBooted] = useState(false);
  const [openWindows, setOpenWindows] = useState<OpenWindowState[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<number | null>(null);
  const nextZRef = useRef(10);

  // Observe stage visibility so the 3D scene pauses when scrolled off screen
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { rootMargin: '150px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setWebglSupported(supportsWebGL());
    return () => {
      if (zoomTimerRef.current !== null) {
        window.clearTimeout(zoomTimerRef.current);
      }
    };
  }, []);

  const handleBootComplete = useCallback(() => {
    setBooted(true);
  }, []);

  const handleOpenProject = useCallback((projectId: number) => {
    setOpenWindows((prev) => {
      const zIndex = ++nextZRef.current;
      const existing = prev.find((w) => w.id === projectId);
      if (existing) {
        return prev.map((w) => (w.id === projectId ? { ...w, zIndex } : w));
      }
      const offset = (prev.length % 5) * 28;
      return [
        ...prev,
        {
          id: projectId,
          zIndex,
          x: 118 + offset,
          y: 16 + offset,
        },
      ];
    });
    setActiveWindowId(projectId);
  }, []);

  const handleFocusWindow = useCallback((projectId: number) => {
    const zIndex = ++nextZRef.current;
    setOpenWindows((prev) =>
      prev.map((w) => (w.id === projectId ? { ...w, zIndex } : w)),
    );
    setActiveWindowId(projectId);
  }, []);

  const handleCloseWindow = useCallback((projectId: number) => {
    setOpenWindows((prev) => {
      const remaining = prev.filter((w) => w.id !== projectId);
      setActiveWindowId((current) => {
        if (current !== projectId) return current;
        if (remaining.length === 0) return null;
        return remaining.reduce((top, item) => (item.zIndex > top.zIndex ? item : top)).id;
      });
      return remaining;
    });
  }, []);

  const handleMoveWindow = useCallback((projectId: number, x: number, y: number) => {
    setOpenWindows((prev) =>
      prev.map((w) => (w.id === projectId ? { ...w, x, y } : w)),
    );
  }, []);

  const handleShowDesktop = useCallback(() => {
    if (openWindows.length === 0 && projects[0]) {
      handleOpenProject(projects[0].id);
      return;
    }
    setActiveWindowId(null);
  }, [openWindows.length, projects, handleOpenProject]);

  const handleZoomIn = useCallback(() => {
    if (zoomTimerRef.current !== null) {
      window.clearTimeout(zoomTimerRef.current);
      zoomTimerRef.current = null;
    }
    setZoomed(true);
    if (prefersReducedMotion || !webglSupported || webglFailed) {
      setShowCrispOverlay(true);
    } else {
      zoomTimerRef.current = window.setTimeout(() => {
        setShowCrispOverlay(true);
        zoomTimerRef.current = null;
      }, 340);
    }
  }, [prefersReducedMotion, webglSupported, webglFailed]);

  const handleZoomOut = useCallback(() => {
    if (zoomTimerRef.current !== null) {
      window.clearTimeout(zoomTimerRef.current);
      zoomTimerRef.current = null;
    }
    setShowCrispOverlay(false);
    setZoomed(false);
    window.setTimeout(() => focusBtnRef.current?.focus(), 60);
  }, []);

  // Escape key zooms out when zoomed in
  useEffect(() => {
    if (!zoomed) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleZoomOut();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomed, handleZoomOut]);

  const useFallback2D = !webglSupported || webglFailed;

  const miniOSCommon = {
    projects,
    booted,
    onBootComplete: handleBootComplete,
    openWindows,
    activeWindowId,
    onOpenProject: handleOpenProject,
    onFocusWindow: handleFocusWindow,
    onCloseWindow: handleCloseWindow,
    onMoveWindow: handleMoveWindow,
    onShowDesktop: handleShowDesktop,
    reducedMotion: prefersReducedMotion,
  };

  return (
    <div ref={stageRef} className="w-full space-y-5">
      {/* Header row with theme labels and accessible Zoom toggle */}
      <div className="flex flex-wrap items-end justify-between gap-4 px-2">
        <div>
          <p className="system-label text-violet-300">SYSTEM DIRECTORY // WORKSTATION</p>
          <h1 className="mt-2 text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
            Interactive <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-purple-300 to-violet-500">Gates</span> OS.
          </h1>
          <p className="mt-2 text-sm text-white/65 max-w-xl">
            {useFallback2D
              ? 'Flat 2D workstation mode active. Open any project icon to inspect screenshots, stack, and links.'
              : 'Click the monitor (or press Focus Monitor) to zoom in and explore all 5 projects inside Monarch OS.'}
          </p>
        </div>

        {!useFallback2D && (
          <div className="flex items-center gap-2">
            {!zoomed ? (
              <button
                ref={focusBtnRef}
                type="button"
                onClick={handleZoomIn}
                className="system-button rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                <Maximize2 size={14} />
                Focus Monitor
              </button>
            ) : (
              <button
                type="button"
                onClick={handleZoomOut}
                className="system-button system-button--solid rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
              >
                <Minimize2 size={14} />
                Zoom Out (Esc)
              </button>
            )}
          </div>
        )}
      </div>

      {/* Stage Container — never locks page scroll */}
      {useFallback2D ? (
        /* Flat 2D Monitor Fallback when WebGL is unavailable or fails */
        <div className="flex flex-col items-center">
          <div className="relative w-full rounded-2xl border-2 border-violet-500/40 bg-[#100e1b] p-3 shadow-[0_0_50px_rgba(124,58,237,0.18),0_25px_60px_rgba(0,0,0,0.65)]">
            <div className="h-[540px] xl:h-[600px] w-full overflow-hidden rounded-lg border border-violet-400/25">
              <MiniOS {...miniOSCommon} previewMode={false} />
            </div>
            <div className="mt-2 flex items-center justify-between px-2 font-mono text-[10px] text-violet-300/60">
              <span className="inline-flex items-center gap-1.5">
                <Monitor size={12} /> MONARCH DISPLAY // 2D MODE
              </span>
              <span className="h-1.5 w-8 rounded-full bg-violet-400 shadow-[0_0_8px_#a78bfa]" />
            </div>
          </div>
          {/* Subtle CSS stand + keyboard deck */}
          <div className="h-8 w-24 bg-gradient-to-b from-[#1a162b] to-[#110f1d] border-x border-violet-400/20" />
          <div className="h-3 w-72 rounded-t-md bg-gradient-to-b from-[#1f1a33] to-[#0f0d1a] border border-violet-400/25 shadow-[0_4px_20px_rgba(124,58,237,0.25)]" />
        </div>
      ) : (
        <div className="relative w-full h-[580px] xl:h-[640px] rounded-2xl border border-violet-500/30 bg-[#08070e] overflow-hidden shadow-[0_0_50px_rgba(124,58,237,0.16),0_25px_60px_rgba(0,0,0,0.65)]">
          {/* 3D PC Workstation Canvas */}
          <PCErrorBoundary onError={() => setWebglFailed(true)}>
            <PCScene
              screenOverlayRef={screenOverlayRef}
              zoomed={zoomed}
              showHtmlOverlay={showCrispOverlay}
              active={isInView && isPageVisible}
              reducedMotion={prefersReducedMotion}
              lowPower={lowPower}
              onZoomIn={handleZoomIn}
              onContextLost={() => setWebglFailed(true)}
              onContextRestored={() => setWebglFailed(false)}
            />
          </PCErrorBoundary>

          {/* Screen-space projected real HTML Mini OS aligned flush with the 3D monitor bezel */}
          {!showCrispOverlay && (
            <div
              ref={screenOverlayRef}
              style={{
                width: `${SCREEN_VIRTUAL_WIDTH}px`,
                height: `${SCREEN_VIRTUAL_HEIGHT}px`,
                transformOrigin: 'top left',
                opacity: 0,
              }}
              className="absolute left-0 top-0 z-10 overflow-hidden rounded-[4px] border border-violet-400/35 bg-[#0a0a0f] shadow-[0_0_24px_rgba(124,58,237,0.28)] will-change-transform"
            >
              <MiniOS
                {...miniOSCommon}
                previewMode={true}
                onRequestZoomIn={handleZoomIn}
              />
            </div>
          )}

          {/* Razor-sharp zoomed HTML workstation overlay (zero 3D text blur, all links crisp) */}
          {showCrispOverlay && (
            <div className="absolute inset-0 z-20 flex flex-col bg-[#08070e] p-2.5 sm:p-3 animate-in fade-in duration-200">
              <div className="relative flex-1 min-h-0 overflow-hidden rounded-lg border border-violet-400/45 shadow-[0_0_32px_rgba(124,58,237,0.28)]">
                <MiniOS
                  {...miniOSCommon}
                  previewMode={false}
                  onRequestZoomOut={handleZoomOut}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
