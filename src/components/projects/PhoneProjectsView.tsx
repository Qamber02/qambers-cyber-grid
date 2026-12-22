import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  ChevronLeft,
  ExternalLink,
  GitBranch,
  Github,
  Shield,
  ShoppingBag,
  Sparkles,
  Utensils,
  Wifi,
} from 'lucide-react';
import type { ProjectIconKey, ProjectItem } from '@/data/projects';
import { usePrefersReducedMotion } from '@/hooks/use-performance-guards';

interface PhoneProjectsViewProps {
  projects: ProjectItem[];
}

interface IconTheme {
  icon: React.ReactNode;
  tileClass: string;
  glow: string;
}

function getIconTheme(iconKey: ProjectIconKey): IconTheme {
  switch (iconKey) {
    case 'cherag':
      return {
        icon: <Sparkles size={26} className="text-violet-200" />,
        tileClass: 'from-violet-600/45 via-purple-700/30 to-[#141028] border-violet-400/55',
        glow: '0 0 22px rgba(124,58,237,0.35)',
      };
    case 'karwan':
      return {
        icon: <Utensils size={26} className="text-emerald-200" />,
        tileClass: 'from-emerald-600/35 via-teal-800/25 to-[#101c1c] border-emerald-400/45',
        glow: '0 0 18px rgba(16,185,129,0.22)',
      };
    case 'pos':
      return {
        icon: <ShoppingBag size={26} className="text-amber-200" />,
        tileClass: 'from-amber-600/35 via-violet-900/25 to-[#1a1520] border-amber-400/45',
        glow: '0 0 18px rgba(245,158,11,0.22)',
      };
    case 'dsa':
      return {
        icon: <GitBranch size={26} className="text-sky-200" />,
        tileClass: 'from-sky-600/35 via-indigo-800/30 to-[#101626] border-sky-400/45',
        glow: '0 0 18px rgba(56,189,248,0.24)',
      };
    case 'pajjar':
      return {
        icon: <BookOpen size={26} className="text-fuchsia-200" />,
        tileClass: 'from-fuchsia-600/35 via-purple-900/30 to-[#1a1024] border-fuchsia-400/45',
        glow: '0 0 18px rgba(217,70,239,0.24)',
      };
  }
}

function getRankBadgeClass(rank: ProjectItem['rank']): string {
  switch (rank) {
    case 'S-RANK':
      return 'border-violet-400/60 bg-violet-500/20 text-violet-200';
    case 'A-RANK':
      return 'border-sky-400/50 bg-sky-500/15 text-sky-200';
    case 'B-RANK':
      return 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200';
  }
}

function formatStatusBarTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

const HASH_PREFIX = '#app-';

export default function PhoneProjectsView({ projects }: PhoneProjectsViewProps) {
  const prefersReducedMotion = usePrefersReducedMotion();

  const [now, setNow] = useState(() => new Date());
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [overlayVisible, setOverlayVisible] = useState(false);

  // Live swipe-down gesture state (GPU transform + opacity only)
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const pushedHistoryRef = useRef(false);
  const closingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const backButtonRef = useRef<HTMLButtonElement | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const activeProjectRef = useRef<ProjectItem | null>(null);

  const swipeRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    tracking: boolean;
    fromHeader: boolean;
  }>({
    startX: 0,
    startY: 0,
    startTime: 0,
    tracking: false,
    fromHeader: false,
  });

  useEffect(() => {
    activeProjectRef.current = activeProject;
  }, [activeProject]);

  // Live status bar clock (every 15s)
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(interval);
  }, []);

  // Cleanup any pending animation frames or timers on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const triggerAnimatedClose = useCallback(() => {
    if (closingRef.current || !activeProjectRef.current) return;
    closingRef.current = true;
    setIsDragging(false);
    setDragY(0);

    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (prefersReducedMotion) {
      setOverlayVisible(false);
      setActiveProject(null);
      closingRef.current = false;
      window.setTimeout(() => lastTriggerRef.current?.focus(), 0);
      return;
    }

    setOverlayVisible(false);
    closeTimerRef.current = window.setTimeout(() => {
      setActiveProject(null);
      closingRef.current = false;
      closeTimerRef.current = null;
      lastTriggerRef.current?.focus();
    }, 260);
  }, [prefersReducedMotion]);

  const showProjectOverlay = useCallback(
    (project: ProjectItem) => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      closingRef.current = false;
      setDragY(0);
      setIsDragging(false);
      setActiveProject(project);

      if (prefersReducedMotion) {
        setOverlayVisible(true);
        window.setTimeout(() => backButtonRef.current?.focus(), 0);
      } else {
        setOverlayVisible(false);
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = requestAnimationFrame(() => {
            setOverlayVisible(true);
            backButtonRef.current?.focus();
            rafRef.current = null;
          });
        });
      }
    },
    [prefersReducedMotion],
  );

  const openApp = useCallback(
    (project: ProjectItem, triggerEl: HTMLButtonElement | null) => {
      lastTriggerRef.current = triggerEl;
      const hash = `${HASH_PREFIX}${project.slug}`;
      if (window.location.hash !== hash) {
        const nextState = {
          ...(typeof window.history.state === 'object' && window.history.state !== null
            ? window.history.state
            : {}),
          phoneAppSlug: project.slug,
        };
        window.history.pushState(nextState, '', `${window.location.pathname}${window.location.search}${hash}`);
        pushedHistoryRef.current = true;
      }
      showProjectOverlay(project);
    },
    [showProjectOverlay],
  );

  const requestClose = useCallback(() => {
    if (!activeProjectRef.current || closingRef.current) return;
    if (pushedHistoryRef.current) {
      // Clear guard immediately so rapid double-taps cannot pop past /projects
      pushedHistoryRef.current = false;
      window.history.back();
    } else {
      if (window.location.hash.startsWith(HASH_PREFIX)) {
        const nextState =
          typeof window.history.state === 'object' && window.history.state !== null
            ? { ...(window.history.state as Record<string, unknown>) }
            : {};
        delete nextState.phoneAppSlug;
        window.history.replaceState(
          nextState,
          '',
          `${window.location.pathname}${window.location.search}`,
        );
      }
      triggerAnimatedClose();
    }
  }, [triggerAnimatedClose]);

  // Deep-link support on initial mount (#app-<slug>)
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.startsWith(HASH_PREFIX)) return;
    const slug = hash.slice(HASH_PREFIX.length);
    const match = projects.find((item) => item.slug === slug);
    if (match) {
      pushedHistoryRef.current = false;
      showProjectOverlay(match);
    }
  }, [projects, showProjectOverlay]);

  // Browser back / forward integration
  useEffect(() => {
    const handlePopState = () => {
      const stateSlug =
        typeof window.history.state === 'object' && window.history.state !== null
          ? (window.history.state as { phoneAppSlug?: string }).phoneAppSlug
          : undefined;
      const hashSlug = window.location.hash.startsWith(HASH_PREFIX)
        ? window.location.hash.slice(HASH_PREFIX.length)
        : undefined;
      const targetSlug = stateSlug ?? hashSlug;

      if (activeProjectRef.current && targetSlug !== activeProjectRef.current.slug) {
        pushedHistoryRef.current = false;
        triggerAnimatedClose();
        return;
      }

      if (!activeProjectRef.current && targetSlug) {
        const match = projects.find((item) => item.slug === targetSlug);
        if (match) {
          pushedHistoryRef.current = false;
          showProjectOverlay(match);
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [projects, showProjectOverlay, triggerAnimatedClose]);

  // Escape key closes open full-screen app
  useEffect(() => {
    if (!activeProject) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        requestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProject, requestClose]);

  // Swipe-down handlers (GPU transform + opacity only)
  const beginSwipe = (clientX: number, clientY: number, fromHeader: boolean) => {
    const scrollTop = bodyScrollRef.current?.scrollTop ?? 0;
    if (!fromHeader && scrollTop > 0) {
      swipeRef.current.tracking = false;
      return;
    }
    swipeRef.current = {
      startX: clientX,
      startY: clientY,
      startTime: performance.now(),
      tracking: true,
      fromHeader,
    };
  };

  const moveSwipe = (clientX: number, clientY: number) => {
    const swipe = swipeRef.current;
    if (!swipe.tracking) return;
    const deltaX = clientX - swipe.startX;
    const deltaY = clientY - swipe.startY;
    const scrollTop = bodyScrollRef.current?.scrollTop ?? 0;

    if (!swipe.fromHeader && scrollTop > 0) {
      swipe.tracking = false;
      setIsDragging(false);
      setDragY(0);
      return;
    }

    if (deltaY > 6 && Math.abs(deltaY) > Math.abs(deltaX)) {
      setIsDragging(true);
      setDragY(Math.min(deltaY, 320));
    } else if (deltaY <= 0) {
      setIsDragging(false);
      setDragY(0);
    }
  };

  const cancelSwipe = () => {
    swipeRef.current.tracking = false;
    setIsDragging(false);
    setDragY(0);
  };

  const endSwipe = (clientY: number) => {
    const swipe = swipeRef.current;
    if (!swipe.tracking) return;
    const deltaY = clientY - swipe.startY;
    const elapsed = Math.max(1, performance.now() - swipe.startTime);
    const velocity = deltaY / elapsed;
    swipe.tracking = false;

    if (deltaY >= 90 || (deltaY > 40 && velocity > 0.5)) {
      setIsDragging(false);
      requestClose();
    } else {
      setIsDragging(false);
      setDragY(0);
    }
  };

  const overlayTransform = overlayVisible
    ? `translate3d(0, ${dragY}px, 0) scale(1)`
    : 'translate3d(0, 28px, 0) scale(0.96)';
  const overlayOpacity = overlayVisible
    ? Math.max(0.35, 1 - dragY / 420)
    : 0;
  const transitionStyle =
    prefersReducedMotion || isDragging
      ? 'none'
      : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease';

  return (
    <div className="flex w-full flex-col items-center">
      {/* Realistic Smartphone Frame (zero horizontal overflow at 360px) */}
      <div
        className="relative w-full max-w-[340px] sm:max-w-[372px] rounded-[2.6rem] border-[3px] border-violet-400/35 bg-[#08070f] p-2 shadow-[0_0_45px_rgba(124,58,237,0.18),0_28px_60px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.12)]"
      >
        {/* Inner OLED Screen */}
        <div
          className="relative flex min-h-[590px] w-full flex-col overflow-hidden rounded-[2.15rem] border border-white/10 bg-[#0a0a0f]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 75% 18%, rgba(124,58,237,0.28), transparent 46%), radial-gradient(circle at 18% 84%, rgba(76,29,149,0.24), transparent 46%), linear-gradient(rgba(167,139,250,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(167,139,250,0.04) 1px, transparent 1px)',
            backgroundSize: 'auto, auto, 28px 28px, 28px 28px',
          }}
        >
          {/* Realistic Status Bar */}
          <div className="relative z-10 flex h-11 shrink-0 items-center justify-between px-5 text-white/90 select-none">
            <span className="font-mono text-xs font-semibold tabular-nums">
              {formatStatusBarTime(now)}
            </span>

            {/* Dynamic Island Pill */}
            <div
              className="flex h-6 w-24 items-center justify-end rounded-full border border-violet-400/20 bg-[#040407] px-2.5"
              aria-hidden="true"
            >
              <span className="h-2.5 w-2.5 rounded-full border border-violet-400/40 bg-violet-950/90 shadow-[inset_0_0_4px_rgba(167,139,250,0.5)]" />
            </div>

            {/* Signal, Wi-Fi & Battery */}
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <div className="flex items-end gap-[1.5px] h-2.5">
                <span className="w-[2px] h-1 rounded-sm bg-white/85" />
                <span className="w-[2px] h-1.5 rounded-sm bg-white/85" />
                <span className="w-[2px] h-2 rounded-sm bg-white/85" />
                <span className="w-[2px] h-2.5 rounded-sm bg-violet-300" />
              </div>
              <Wifi size={12} className="text-white/90" />
              <div className="flex items-center gap-0.5">
                <div className="flex h-2.5 w-5 items-center rounded-[2px] border border-white/60 p-[1px]">
                  <span className="h-full w-[88%] rounded-[1px] bg-emerald-400" />
                </div>
                <span className="h-1 w-[1.5px] rounded-r-sm bg-white/60" />
              </div>
            </div>
          </div>

          {/* Home Screen System Widget */}
          <div className="px-4 pt-3 pb-2">
            <div className="rounded-2xl border border-violet-400/25 bg-[#12101f]/80 px-4 py-3 backdrop-blur-md">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.2em] text-violet-300">
                  MONARCH OS
                </span>
                <span className="font-mono text-[10px] text-white/55">
                  {formatShortDate(now)}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-white">
                {projects.length} Gate Apps Installed
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-violet-200/70">
                Tap any app icon to launch full screen
              </p>
            </div>
          </div>

          {/* App Icon Grid (one app per project, >= 44px tap targets) */}
          <div
            className="grid flex-1 grid-cols-3 content-start gap-x-2 gap-y-4 px-3 py-5"
            aria-label="Project apps grid"
          >
            {projects.map((project) => {
              const theme = getIconTheme(project.iconKey);
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={(event) => openApp(project, event.currentTarget)}
                  aria-label={`Open ${project.title}`}
                  className="group flex min-h-[92px] min-w-[44px] flex-col items-center justify-start gap-2 rounded-2xl p-2 text-center transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 cursor-pointer"
                >
                  <div
                    style={{ boxShadow: theme.glow }}
                    className={`relative flex h-14 w-14 items-center justify-center rounded-[1.1rem] border bg-gradient-to-br transition-transform duration-150 group-hover:scale-105 ${theme.tileClass}`}
                  >
                    {theme.icon}
                    <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-violet-400/50 bg-[#0a0a0f] px-1 font-mono text-[10px] font-bold text-violet-200">
                      {project.rank.charAt(0)}
                    </span>
                  </div>
                  <span className="w-full font-mono text-xs leading-tight text-violet-100 break-words">
                    {project.shortTitle}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Subtle Bottom Dock + Home Indicator */}
          <div className="mt-auto px-4 pb-3 pt-2 flex flex-col items-center gap-3">
            <div className="flex w-full items-center justify-between rounded-2xl border border-violet-400/20 bg-white/[0.04] px-4 py-2.5">
              <span className="font-mono text-[10px] tracking-[0.18em] text-violet-300/80">
                SWIPE DOWN TO CLOSE
              </span>
              <span className="font-mono text-[10px] text-white/45">
                {projects.length} / {projects.length}
              </span>
            </div>
            <div className="h-1 w-28 rounded-full bg-violet-300/35" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Full-Screen App Launch Overlay rendered in a document.body portal above site header & audio pill */}
      {activeProject &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex flex-col items-center bg-[#06050b]/95 backdrop-blur-sm"
            style={{
              opacity: overlayOpacity,
              transition: prefersReducedMotion || isDragging ? 'none' : 'opacity 220ms ease',
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`${activeProject.title} details`}
              style={{
                transform: overlayTransform,
                opacity: overlayOpacity,
                transition: transitionStyle,
              }}
              className="flex h-full w-full max-w-xl flex-col bg-[#0a0a0f] text-white will-change-transform sm:my-4 sm:h-[calc(100%-2rem)] sm:rounded-3xl sm:border sm:border-violet-400/35 sm:shadow-[0_0_50px_rgba(124,58,237,0.28)] overflow-hidden"
            >
              {/* Drag Handle + App Top Bar (swipe down here to close) */}
              <header
                onTouchStart={(event) => {
                  const touch = event.touches[0];
                  if (touch) beginSwipe(touch.clientX, touch.clientY, true);
                }}
                onTouchMove={(event) => {
                  const touch = event.touches[0];
                  if (touch) moveSwipe(touch.clientX, touch.clientY);
                }}
                onTouchEnd={(event) => {
                  const touch = event.changedTouches[0];
                  if (touch) endSwipe(touch.clientY);
                }}
                onTouchCancel={cancelSwipe}
                className="shrink-0 touch-none border-b border-violet-400/20 bg-[#0d0b18] px-3 pt-2 pb-2 select-none"
              >
                <div className="mx-auto mb-1.5 h-1 w-10 rounded-full bg-violet-300/40" aria-hidden="true" />
                <div className="flex min-h-[46px] items-center justify-between gap-2">
                  <button
                    ref={backButtonRef}
                    type="button"
                    onClick={requestClose}
                    aria-label="Close app and return to phone home"
                    className="inline-flex min-h-[46px] min-w-[48px] items-center gap-1 rounded-xl border border-violet-400/30 bg-violet-500/10 px-3.5 font-mono text-xs font-semibold text-violet-100 transition-transform duration-150 active:scale-95 hover:bg-violet-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 cursor-pointer"
                  >
                    <ChevronLeft size={18} />
                    <span>Back</span>
                  </button>

                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[11px] tracking-wider text-violet-300 truncate">
                      GATE {activeProject.gateNumber}
                    </span>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider ${getRankBadgeClass(activeProject.rank)}`}
                    >
                      {activeProject.rank}
                    </span>
                  </div>
                </div>
              </header>

              {/* Scrollable Full-Screen App Content (swipe down when at top to close) */}
              <div
                ref={bodyScrollRef}
                onTouchStart={(event) => {
                  const touch = event.touches[0];
                  if (touch) beginSwipe(touch.clientX, touch.clientY, false);
                }}
                onTouchMove={(event) => {
                  const touch = event.touches[0];
                  if (touch) moveSwipe(touch.clientX, touch.clientY);
                }}
                onTouchEnd={(event) => {
                  const touch = event.changedTouches[0];
                  if (touch) endSwipe(touch.clientY);
                }}
                onTouchCancel={cancelSwipe}
                className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 pb-8 space-y-5"
              >
                {/* Screenshot */}
                <div className="relative w-full aspect-[16/10] overflow-hidden rounded-2xl border border-violet-400/30 bg-[#07070c]">
                  <img
                    src={activeProject.screenshot}
                    alt={`${activeProject.title} screenshot`}
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-violet-300/40 bg-[#0a0a0f]/85 px-3 py-1 font-mono text-[11px] text-violet-100 backdrop-blur-sm">
                    <span className="h-2 w-2 rounded-full bg-violet-400" />
                    {activeProject.status}
                  </span>
                </div>

                {/* Title & Description */}
                <div className="space-y-2">
                  <h2 className="text-2xl font-extrabold tracking-tight text-white leading-tight">
                    {activeProject.title}
                  </h2>
                  <p className="font-mono text-xs text-violet-300">{activeProject.subtitle}</p>
                  <p className="pt-1 text-[15px] leading-relaxed text-white/85">
                    {activeProject.description}
                  </p>
                </div>

                {/* Highlights */}
                {activeProject.features.length > 0 && (
                  <div className="space-y-2.5 rounded-2xl border border-violet-400/20 bg-white/[0.03] p-4">
                    <p className="font-mono text-[11px] tracking-[0.2em] text-violet-300 uppercase">
                      Key Highlights
                    </p>
                    <ul className="space-y-2 border-l-2 border-violet-500/45 pl-3">
                      {activeProject.features.map((feature) => (
                        <li key={feature} className="text-sm leading-relaxed text-violet-100/90">
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Tech Stack */}
                <div className="space-y-2">
                  <p className="font-mono text-[11px] tracking-[0.2em] text-violet-300 uppercase">
                    Tech Stack
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {activeProject.stack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-lg border border-violet-400/30 bg-violet-950/55 px-3 py-1.5 font-mono text-xs text-violet-100"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Action Links (>= 48px tap height) */}
                <div className="flex flex-col gap-3 border-t border-white/10 pt-5">
                  {activeProject.link && (
                    <a
                      href={activeProject.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 font-mono text-sm font-semibold text-white transition-transform duration-150 active:scale-95 hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
                    >
                      <span>Live Site</span>
                      <ExternalLink size={16} />
                    </a>
                  )}
                  {activeProject.repo && (
                    <a
                      href={activeProject.repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-violet-400/40 bg-white/5 px-4 font-mono text-sm font-semibold text-violet-100 transition-transform duration-150 active:scale-95 hover:bg-violet-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
                    >
                      <Github size={16} />
                      <span>GitHub</span>
                    </a>
                  )}
                  {!activeProject.link && !activeProject.repo && (
                    <div className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-violet-400/30 bg-violet-950/45 px-4 font-mono text-xs tracking-wider text-violet-200">
                      <Shield size={15} />
                      <span>PROPRIETARY // LOCAL INSTANCE</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={requestClose}
                    className="flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-transparent px-4 font-mono text-xs text-white/75 transition-transform duration-150 active:scale-95 hover:border-violet-400/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 cursor-pointer"
                  >
                    <ChevronLeft size={15} />
                    <span>Back to Apps</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
