import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import gsap from 'gsap';
import { useGate } from './GateContext';

// ── Lazy portal canvas (independent Suspense — not gated behind this) ──
const PortalScene = lazy(() => import('./three/PortalScene'));

// ── Error boundary for the gate's portal canvas only ──
class PortalErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const MESSAGES = [
  '[System] Player has been recognized.',
  'Arise, Qamber Muhammad Hanif.',
];

// ── Typewriter hook with reset & reduced-motion support ──
function useTypewriter(messages: string[], resetKey: string, skipAnimation: boolean) {
  const [msgIndex, setMsgIndex] = useState(() => (skipAnimation ? Math.max(0, messages.length - 1) : 0));
  const [charCount, setCharCount] = useState(() =>
    skipAnimation ? (messages[messages.length - 1]?.length ?? 0) : 0,
  );

  useEffect(() => {
    if (skipAnimation) {
      setMsgIndex(Math.max(0, messages.length - 1));
      setCharCount(messages[messages.length - 1]?.length ?? 0);
      return;
    }
    setMsgIndex(0);
    setCharCount(0);
  }, [resetKey, skipAnimation, messages]);

  useEffect(() => {
    if (skipAnimation) return;
    const msg = messages[msgIndex];
    if (!msg) return;
    if (charCount < msg.length) {
      const t = window.setTimeout(() => setCharCount((c) => c + 1), 27);
      return () => window.clearTimeout(t);
    }
    if (msgIndex < messages.length - 1) {
      const t = window.setTimeout(() => {
        setMsgIndex((i) => i + 1);
        setCharCount(0);
      }, 460);
      return () => window.clearTimeout(t);
    }
  }, [charCount, msgIndex, messages, skipAnimation]);

  const done =
    skipAnimation ||
    (Boolean(messages[msgIndex]) &&
      msgIndex === messages.length - 1 &&
      charCount === messages[msgIndex].length);

  return { text: messages[msgIndex]?.slice(0, charCount) || '', done };
}

export default function BootSequence() {
  const { status, enter, directorRef } = useGate();

  // ── UI refs for GSAP ──
  const overlayRef     = useRef<HTMLDivElement>(null);
  const labelRef       = useRef<HTMLParagraphElement>(null);
  const messageRef     = useRef<HTMLParagraphElement>(null);
  const pillRef        = useRef<HTMLDivElement>(null);
  const blackClipRef   = useRef<HTMLDivElement>(null);

  const gsapCtxRef     = useRef<gsap.Context | null>(null);

  // Respect reduced-motion preference
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Hero canvas state — pre-mounted at opacity 0 ──
  const [heroMounted, setHeroMounted]     = useState(false);
  const [heroVisible, setHeroVisible]     = useState(false);
  const [animating, setAnimating]         = useState(false);
  const [portalReady, setPortalReady]     = useState(false);

  const { text, done } = useTypewriter(MESSAGES, status, prefersReduced);

  // Defer 3D portal mount until after initial text/UI paints cleanly
  useEffect(() => {
    if (status !== 'showing') {
      setPortalReady(false);
      return;
    }
    const timer = window.setTimeout(() => setPortalReady(true), 250);
    return () => window.clearTimeout(timer);
  }, [status]);

  // Clean up any active GSAP timeline on unmount
  useEffect(() => {
    return () => {
      gsapCtxRef.current?.revert();
      gsapCtxRef.current = null;
    };
  }, []);

  // Clean reset whenever status becomes 'showing' (e.g. on Gate Replay)
  useEffect(() => {
    if (status === 'showing') {
      setAnimating(false);
      setHeroMounted(false);
      setHeroVisible(false);
      if (directorRef.current) {
        directorRef.current.progress = 0;
      }
      // Reset GSAP animated DOM elements back to full visibility
      if (labelRef.current) gsap.set(labelRef.current, { autoAlpha: 1, y: 0 });
      if (messageRef.current) gsap.set(messageRef.current, { autoAlpha: 1, y: 0 });
      if (pillRef.current) gsap.set(pillRef.current, { autoAlpha: 1, y: 0 });
      if (blackClipRef.current) gsap.set(blackClipRef.current, { autoAlpha: 0 });
    }
  }, [status, directorRef]);

  const handleEnter = useCallback(() => {
    if (animating) return;
    setAnimating(true);

    // Warm the Hero Rune Dagger GLB during the gate fly-through transition
    void import('@/lib/model-preload')
      .then((mod) => mod.preloadDaggerModel())
      .catch(() => {
        // Non-fatal: FloatingProp will load the model directly on mount
      });

    // Step 1: pre-mount hero canvas (idle, invisible)
    setHeroMounted(true);

    if (prefersReduced) {
      // Reduced-motion: plain opacity cross-fade, no zoom
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({
          onComplete: () => {
            enter();
          },
        });
        tl.to(overlayRef.current, { autoAlpha: 0, duration: 0.25 }).call(() => {
          setHeroVisible(true);
        });
      });
      gsapCtxRef.current = ctx;
      return;
    }

    // Full fly-through animation
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          ctx.revert();
          if (gsapCtxRef.current === ctx) gsapCtxRef.current = null;
        },
      });

      // t=0 → ~1.1s: tween director.progress 0→1 (portal scales/distorts)
      tl.to(directorRef.current, {
        progress: 1,
        duration: 1.1,
        ease: 'power2.inOut',
      }, 0);

      // Staggered UI fade — label → message → pill
      tl.to(
        [labelRef.current, messageRef.current, pillRef.current].filter(Boolean),
        {
          autoAlpha: 0,
          y: -12,
          stagger: 0.1,
          duration: 0.35,
          ease: 'power2.in',
        },
        0.1,
      );

      // ~0.9s: black clip overlay fades in
      tl.to(
        blackClipRef.current,
        { autoAlpha: 1, duration: 0.2, ease: 'power2.in' },
        0.85,
      );

      // ~1.0s: at black peak — fade in
      tl.call(() => {
        setHeroVisible(true);
      }, [], 1.0);

      tl.to(
        blackClipRef.current,
        { autoAlpha: 0, duration: 0.25, ease: 'power2.out' },
        1.05,
      );

      // Gate fully unmounts, session set
      tl.call(() => {
        enter();
      }, [], 1.2);
    });
    gsapCtxRef.current = ctx;
  }, [animating, directorRef, enter, prefersReduced]);

  // Don't render anything if already entered
  if (status === 'entered') return null;

  return (
    <div ref={overlayRef} className="boot-sequence fixed inset-0 z-[100] overflow-hidden bg-[#050507]">
      {/* ── Full-black cross-fade clip overlay ── */}
      <div
        ref={blackClipRef}
        className="pointer-events-none absolute inset-0 z-50 bg-[#050507]"
        style={{ opacity: 0 }}
        aria-hidden="true"
      />

      {/* ── Hero canvas pre-mount (invisible, idle) ── */}
      {heroMounted && (
        <div
          className="absolute inset-0 z-40"
          style={{
            opacity: heroVisible ? 1 : 0,
            transition: 'opacity 0.25s ease',
          }}
          aria-hidden="true"
        >
          {/* HeroSection import would create a circular dep — we embed only the portal here */}
        </div>
      )}

      {/* ── Gate atmospheric background ── */}
      <div
        className="absolute inset-0 z-0 opacity-45 bg-cover bg-center"
        style={{ backgroundImage: 'url(/images/gate.webp)' }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 z-0 opacity-40 mix-blend-screen bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: 'url(/images/broken-glass.webp)' }}
        aria-hidden="true"
      />

      {/* ── Gate 3D canvas — own Suspense ── */}
      <div className="absolute inset-0 z-10" aria-hidden="true">
        <PortalErrorBoundary
          fallback={
            <div
              className="absolute inset-0 opacity-40 bg-cover bg-center"
              style={{ backgroundImage: 'url(/images/gate.webp)' }}
            />
          }
        >
          {portalReady ? (
            <Suspense fallback={
              <div className="absolute inset-0 flex items-center justify-center">
                <div
                  className="w-40 h-40 rounded-full border-2 border-violet-500/30 border-t-violet-400"
                  style={{
                    animation: 'spin 1.2s linear infinite',
                    boxShadow: '0 0 40px rgba(124, 58, 237, 0.25), inset 0 0 30px rgba(124, 58, 237, 0.15)',
                  }}
                />
              </div>
            }>
              <PortalScene director={directorRef} />
            </Suspense>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className="w-40 h-40 rounded-full border-2 border-violet-500/30 border-t-violet-400"
                style={{
                  animation: 'spin 1.2s linear infinite',
                  boxShadow: '0 0 40px rgba(124, 58, 237, 0.25), inset 0 0 30px rgba(124, 58, 237, 0.15)',
                }}
              />
            </div>
          )}
        </PortalErrorBoundary>
      </div>

      {/* ── Dark gradient overlay for text readability ── */}
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#050507]/70 via-[#050507]/20 to-[#050507]/80"
        aria-hidden="true"
      />

      {/* ── Foreground UI (renders synchronously — always clickable) ── */}
      <div className="relative z-20 flex h-full flex-col items-center justify-center px-6 text-center">
        <p
          ref={labelRef}
          className="system-label mb-5 text-violet-300/80 tracking-[0.3em] font-bold"
        >
          SYSTEM // INITIALIZATION
        </p>
        <p
          ref={messageRef}
          className="h-[5.5rem] sm:h-[6rem] max-w-2xl font-mono text-xl leading-relaxed text-violet-100 md:text-3xl drop-shadow-[0_0_8px_rgba(167,139,250,0.6)] flex items-center justify-center"
        >
          <span>
            {text}
            <span className="boot-caret">▋</span>
          </span>
        </p>

        <div
          ref={pillRef}
          className={`mt-10 h-14 flex items-center justify-center transition-opacity duration-200 ${done ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
          aria-hidden={!done}
        >
          <button
            id="gate-enter-btn"
            type="button"
            onClick={handleEnter}
            tabIndex={done ? 0 : -1}
            className="animate-pulse rounded-sm border border-violet-500/50 bg-violet-500/10 px-8 py-3 backdrop-blur-sm transition-all hover:bg-violet-500/30 hover:shadow-[0_0_20px_rgba(124,58,237,0.4)] hover:animate-none cursor-pointer"
            aria-label="Enter the gate"
          >
            <p className="font-mono text-sm tracking-[0.25em] text-violet-200">
              ENTER THE GATE
            </p>
          </button>
        </div>
      </div>
    </div>
  );
}
