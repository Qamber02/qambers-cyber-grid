import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  GitBranch,
  Github,
  Monitor,
  Shield,
  ShoppingBag,
  Sparkles,
  Utensils,
  X,
  Minimize2,
} from 'lucide-react';
import type { ProjectIconKey, ProjectItem } from '@/data/projects';

export interface OpenWindowState {
  id: number;
  zIndex: number;
  x: number;
  y: number;
}

export interface MiniOSProps {
  projects: ProjectItem[];
  booted: boolean;
  onBootComplete: () => void;
  openWindows: OpenWindowState[];
  activeWindowId: number | null;
  onOpenProject: (projectId: number) => void;
  onFocusWindow: (projectId: number) => void;
  onCloseWindow: (projectId: number) => void;
  onMoveWindow: (projectId: number, x: number, y: number) => void;
  onShowDesktop: () => void;
  reducedMotion?: boolean;
  /** True when rendered inside the zoomed 3D preview (clicking an icon zooms in) */
  previewMode?: boolean;
  onRequestZoomIn?: () => void;
  onRequestZoomOut?: () => void;
}

const BOOT_LINES = [
  '[BIOS] SHADOW MONARCH WORKSTATION v2.6',
  '[OK] MOUNTING LOCAL DRACO ENGINE',
  '[OK] LINKING 5 GATE INSTANCES',
  '[OK] MONARCH OS DESKTOP READY',
];

function ProjectIcon({ iconKey, size = 20 }: { iconKey: ProjectIconKey; size?: number }) {
  switch (iconKey) {
    case 'cherag':
      return <Sparkles size={size} className="text-violet-300" />;
    case 'karwan':
      return <Utensils size={size} className="text-emerald-300" />;
    case 'pos':
      return <ShoppingBag size={size} className="text-amber-300" />;
    case 'dsa':
      return <GitBranch size={size} className="text-sky-300" />;
    case 'pajjar':
      return <BookOpen size={size} className="text-fuchsia-300" />;
  }
}

function getRankColor(rank: ProjectItem['rank']): string {
  switch (rank) {
    case 'S-RANK':
      return 'border-violet-400/60 bg-violet-500/20 text-violet-200';
    case 'A-RANK':
      return 'border-sky-400/50 bg-sky-500/15 text-sky-200';
    case 'B-RANK':
      return 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200';
  }
}

function formatClock(date: Date): { time: string; day: string } {
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const day = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return { time, day };
}

interface WindowFrameProps {
  project: ProjectItem;
  win: OpenWindowState;
  isActive: boolean;
  boundsRef: React.RefObject<HTMLDivElement>;
  onFocus: () => void;
  onClose: () => void;
  onMove: (x: number, y: number) => void;
  previewMode: boolean;
}

function ProjectWindow({
  project,
  win,
  isActive,
  boundsRef,
  onFocus,
  onClose,
  onMove,
  previewMode,
}: WindowFrameProps) {
  const dragState = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const handleTitlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (previewMode) return;
    if ((event.target as HTMLElement).closest('button')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: win.x,
      originY: win.y,
    };
    onFocus();
  };

  const handleTitlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragState.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const bounds = boundsRef.current?.getBoundingClientRect();
    const maxW = bounds ? Math.max(40, bounds.width - 520) : 260;
    const maxH = bounds ? Math.max(20, bounds.height - 140) : 140;
    const nextX = Math.max(8, Math.min(maxW, drag.originX + (event.clientX - drag.startX)));
    const nextY = Math.max(8, Math.min(maxH, drag.originY + (event.clientY - drag.startY)));
    onMove(nextX, nextY);
  };

  const handleTitlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragState.current?.pointerId === event.pointerId) {
      dragState.current = null;
    }
  };

  return (
    <div
      role="dialog"
      aria-label={`${project.title} project details`}
      onMouseDown={onFocus}
      onFocus={onFocus}
      style={{
        left: `${win.x}px`,
        top: `${win.y}px`,
        zIndex: win.zIndex,
      }}
      className={`absolute flex flex-col w-[min(92%,560px)] max-h-[calc(100%-16px)] rounded-lg border overflow-hidden transition-shadow duration-150 ${
        isActive
          ? 'border-violet-400/75 bg-[#0d0b18] shadow-[0_18px_48px_rgba(0,0,0,0.8),0_0_24px_rgba(124,58,237,0.32)]'
          : 'border-violet-400/30 bg-[#0b0a14] shadow-[0_12px_30px_rgba(0,0,0,0.65)]'
      }`}
    >
      {/* Window Title Bar */}
      <div
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handleTitlePointerUp}
        onPointerCancel={handleTitlePointerUp}
        className={`flex items-center justify-between gap-2 px-3 py-2 border-b select-none shrink-0 ${
          previewMode ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
        } ${
          isActive
            ? 'border-violet-400/30 bg-violet-950/60'
            : 'border-violet-400/15 bg-black/50'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <ProjectIcon iconKey={project.iconKey} size={14} />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-violet-100 truncate">
            GATE {project.gateNumber} // {project.title}
          </span>
          <span
            className={`hidden sm:inline-flex px-1.5 py-0.5 rounded border font-mono text-[9px] font-bold tracking-wider ${getRankColor(project.rank)}`}
          >
            {project.rank}
          </span>
        </div>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onClose();
          }}
          aria-label={`Close ${project.title}`}
          className="flex h-6 w-6 items-center justify-center rounded border border-white/10 bg-white/5 text-white/70 hover:border-red-400/60 hover:bg-red-500/25 hover:text-red-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 transition-colors cursor-pointer"
        >
          <X size={13} />
        </button>
      </div>

      {/* Window Body (real HTML, sharp text, working links) */}
      <div className="overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-3 text-left">
        {/* Screenshot */}
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md border border-violet-400/25 bg-[#07070c]">
          <img
            src={project.screenshot}
            alt={`${project.title} interface screenshot`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
          <span className="absolute top-2 right-2 inline-flex items-center gap-1.5 rounded-full border border-violet-300/35 bg-[#0a0a0f]/85 px-2.5 py-0.5 font-mono text-[10px] text-violet-200 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
            {project.status}
          </span>
        </div>

        {/* Heading & Description */}
        <div>
          <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
            {project.title}
          </h3>
          <p className="font-mono text-[11px] text-violet-300/80 mt-0.5">{project.subtitle}</p>
          <p className="text-xs sm:text-[13px] leading-relaxed text-white/80 mt-2">
            {project.description}
          </p>
        </div>

        {/* Highlights */}
        {project.features.length > 0 && (
          <ul className="space-y-1 border-l-2 border-violet-500/40 pl-2.5">
            {project.features.map((feature) => (
              <li key={feature} className="text-[11px] leading-relaxed text-violet-100/85">
                {feature}
              </li>
            ))}
          </ul>
        )}

        {/* Tech Stack */}
        <div className="flex flex-wrap gap-1.5">
          {project.stack.map((tech) => (
            <span
              key={tech}
              className="rounded border border-violet-400/25 bg-violet-950/50 px-2 py-0.5 font-mono text-[10px] text-violet-200"
            >
              {tech}
            </span>
          ))}
        </div>

        {/* Links / Proprietary Badge */}
        <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
          {project.link && (
            <a
              href={project.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md bg-violet-600 px-3 py-1.5 font-mono text-[11px] font-semibold text-white hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 transition-colors"
            >
              <span>Live Site</span>
              <ExternalLink size={12} />
            </a>
          )}
          {project.repo && (
            <a
              href={project.repo}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-violet-400/35 bg-white/5 px-3 py-1.5 font-mono text-[11px] font-medium text-violet-100 hover:bg-violet-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 transition-colors"
            >
              <Github size={12} />
              <span>GitHub</span>
            </a>
          )}
          {!project.link && !project.repo && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-violet-400/30 bg-violet-950/40 px-2.5 py-1 font-mono text-[10px] tracking-wider text-violet-300">
              <Shield size={12} />
              PROPRIETARY // LOCAL INSTANCE
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MiniOS({
  projects,
  booted,
  onBootComplete,
  openWindows,
  activeWindowId,
  onOpenProject,
  onFocusWindow,
  onCloseWindow,
  onMoveWindow,
  onShowDesktop,
  reducedMotion = false,
  previewMode = false,
  onRequestZoomIn,
  onRequestZoomOut,
}: MiniOSProps) {
  const desktopRef = useRef<HTMLDivElement>(null);
  const [bootLineCount, setBootLineCount] = useState(booted || reducedMotion ? BOOT_LINES.length : 1);
  const [now, setNow] = useState(() => new Date());

  // Short skippable boot sequence (runs once; instant under reduced motion)
  useEffect(() => {
    if (booted) return;
    if (reducedMotion) {
      setBootLineCount(BOOT_LINES.length);
      onBootComplete();
      return;
    }
    const lineTimers = BOOT_LINES.slice(1).map((_, index) =>
      window.setTimeout(() => setBootLineCount(index + 2), (index + 1) * 280),
    );
    const doneTimer = window.setTimeout(() => {
      onBootComplete();
    }, BOOT_LINES.length * 280 + 250);
    return () => {
      for (const id of lineTimers) window.clearTimeout(id);
      window.clearTimeout(doneTimer);
    };
  }, [booted, reducedMotion, onBootComplete]);

  // Live taskbar clock
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(interval);
  }, []);

  const clock = formatClock(now);

  const handleIconClick = (projectId: number) => {
    onOpenProject(projectId);
    if (previewMode && onRequestZoomIn) {
      onRequestZoomIn();
    }
  };

  if (!booted) {
    return (
      <div
        className="relative flex h-full w-full flex-col justify-between bg-[#08070e] p-5 sm:p-7 font-mono text-violet-200 select-none"
        onClick={previewMode && onRequestZoomIn ? onRequestZoomIn : undefined}
      >
        <div className="flex items-center justify-between text-[11px] tracking-[0.2em] text-violet-400/80">
          <span>MONARCH BIOS // POST</span>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onBootComplete();
            }}
            className="rounded border border-violet-400/40 bg-violet-500/15 px-2.5 py-1 text-[10px] tracking-widest text-violet-100 hover:bg-violet-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 cursor-pointer"
          >
            SKIP
          </button>
        </div>

        <div className="space-y-2.5 my-auto">
          <div className="flex items-center gap-2 text-violet-300 mb-4">
            <Monitor size={18} />
            <span className="text-sm font-bold tracking-[0.2em]">MONARCH OS</span>
          </div>
          {BOOT_LINES.slice(0, bootLineCount).map((line) => (
            <p key={line} className="text-xs sm:text-sm text-violet-200/90">
              {line}
            </p>
          ))}
          <div className="mt-4 h-1 w-full max-w-xs overflow-hidden rounded-full bg-violet-950/80">
            <div
              className="h-full bg-gradient-to-r from-violet-600 to-violet-300 transition-[width] duration-300"
              style={{ width: `${(bootLineCount / BOOT_LINES.length) * 100}%` }}
            />
          </div>
        </div>

        <p className="text-[10px] tracking-[0.2em] text-violet-400/50">
          PRESS SKIP OR WAIT TO LAUNCH DESKTOP
        </p>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-full flex-col bg-[#0a0a0f] text-white overflow-hidden select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle at 72% 28%, rgba(124,58,237,0.22), transparent 45%), radial-gradient(circle at 18% 82%, rgba(76,29,149,0.2), transparent 42%), linear-gradient(rgba(167,139,250,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(167,139,250,0.05) 1px, transparent 1px)',
        backgroundSize: 'auto, auto, 32px 32px, 32px 32px',
      }}
    >
      {/* Desktop Workspace */}
      <div
        ref={desktopRef}
        className="relative flex-1 min-h-0 overflow-hidden p-3 sm:p-4"
        onClick={(event) => {
          if (previewMode && onRequestZoomIn && event.target === event.currentTarget) {
            onRequestZoomIn();
          }
        }}
      >
        {/* Subtle System Watermark */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center opacity-[0.14]">
          <span className="font-mono text-2xl sm:text-4xl font-bold tracking-[0.35em] text-violet-300">
            ARISE
          </span>
          <span className="mt-1 font-mono text-[10px] tracking-[0.45em] text-violet-200/70">
            MONARCH OS // {projects.length} GATES
          </span>
        </div>

        {/* Desktop Icons (one per project) */}
        <div
          className="relative z-[1] grid grid-cols-1 gap-2.5 w-24"
          aria-label="Project desktop icons"
        >
          {projects.map((project) => {
            const isOpen = openWindows.some((win) => win.id === project.id);
            const isFocused = activeWindowId === project.id;
            return (
              <button
                key={project.id}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleIconClick(project.id);
                }}
                className={`group flex flex-col items-center gap-1 rounded-md p-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 cursor-pointer ${
                  isFocused
                    ? 'bg-violet-500/25 ring-1 ring-violet-400/50'
                    : isOpen
                      ? 'bg-violet-500/12'
                      : 'hover:bg-white/10'
                }`}
                aria-label={`Open ${project.title}`}
              >
                <div className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-violet-400/35 bg-[#12101f]/90 shadow-[0_0_16px_rgba(124,58,237,0.2)] group-hover:border-violet-300 group-hover:shadow-[0_0_20px_rgba(124,58,237,0.45)] transition-all">
                  <ProjectIcon iconKey={project.iconKey} size={19} />
                  <span className="absolute -top-1 -right-1 rounded bg-[#0a0a0f] px-1 font-mono text-[8px] font-bold text-violet-300 border border-violet-400/40">
                    {project.rank.charAt(0)}
                  </span>
                </div>
                <span className="font-mono text-[10px] leading-tight text-violet-100/95 line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  {project.shortTitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Open Project Windows */}
        {openWindows.map((win) => {
          const project = projects.find((item) => item.id === win.id);
          if (!project) return null;
          return (
            <ProjectWindow
              key={win.id}
              project={project}
              win={win}
              isActive={activeWindowId === win.id}
              boundsRef={desktopRef}
              onFocus={() => onFocusWindow(win.id)}
              onClose={() => onCloseWindow(win.id)}
              onMove={(x, y) => onMoveWindow(win.id, x, y)}
              previewMode={previewMode}
            />
          );
        })}

        {/* Subtle preview callout */}
        {previewMode && onRequestZoomIn && openWindows.length === 0 && (
          <button
            type="button"
            onClick={onRequestZoomIn}
            className="absolute bottom-4 right-4 z-[2] rounded-md border border-violet-400/50 bg-violet-600/30 px-3 py-1.5 font-mono text-[10px] tracking-widest text-violet-100 backdrop-blur-md hover:bg-violet-600/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 cursor-pointer"
          >
            CLICK MONITOR TO ZOOM IN
          </button>
        )}
      </div>

      {/* Taskbar */}
      <div className="relative z-40 flex h-10 shrink-0 items-center justify-between gap-2 border-t border-violet-400/25 bg-[#090812]/95 px-2.5 backdrop-blur-md">
        <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto">
          <button
            type="button"
            onClick={onShowDesktop}
            className="inline-flex shrink-0 items-center gap-1.5 rounded border border-violet-400/40 bg-violet-600/25 px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-violet-100 hover:bg-violet-600/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 cursor-pointer"
            aria-label="Show desktop"
          >
            <Monitor size={12} />
            <span className="hidden sm:inline">MONARCH</span>
          </button>

          {openWindows.map((win) => {
            const project = projects.find((item) => item.id === win.id);
            if (!project) return null;
            const isActive = activeWindowId === win.id;
            return (
              <button
                key={win.id}
                type="button"
                onClick={() => onFocusWindow(win.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 cursor-pointer ${
                  isActive
                    ? 'border-violet-400/70 bg-violet-500/30 text-white'
                    : 'border-white/10 bg-white/5 text-white/65 hover:border-violet-400/35 hover:text-violet-100'
                }`}
              >
                <ProjectIcon iconKey={project.iconKey} size={11} />
                <span className="max-w-[90px] truncate">{project.shortTitle}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!previewMode && onRequestZoomOut && (
            <button
              type="button"
              onClick={onRequestZoomOut}
              className="inline-flex items-center gap-1 rounded border border-violet-400/40 bg-violet-500/15 px-2 py-1 font-mono text-[10px] text-violet-100 hover:bg-violet-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 cursor-pointer"
              aria-label="Zoom out of monitor"
            >
              <Minimize2 size={11} />
              <span>Esc</span>
            </button>
          )}
          <div className="flex flex-col items-end leading-none font-mono text-violet-200/90 pr-1">
            <span className="text-[11px] font-semibold">{clock.time}</span>
            <span className="text-[8px] text-violet-300/60">{clock.day}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
