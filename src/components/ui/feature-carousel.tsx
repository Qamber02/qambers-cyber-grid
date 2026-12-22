import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  Shield,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// --- TYPES ---
export interface ProjectData {
  id: string | number;
  title: string;
  subtitle?: string;
  status: string;
  rank?: string;
  gateNumber?: string | number;
  description: string;
  features: string[];
  stack: string[];
  link?: string;
  repo?: string;
}

export interface HeroProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: React.ReactNode;
  subtitle?: string;
  projects: ProjectData[];
}

export interface FeatureCarouselProps extends HeroProps {}

// --- TECH STACK COLOR MAP ---
const techColorMap: Record<string, { bg: string; text: string; border: string }> = {
  'Flutter':        { bg: 'rgba(2,119,189,0.2)',   text: '#4fc3f7', border: 'rgba(2,119,189,0.45)' },
  'Dart':           { bg: 'rgba(2,119,189,0.15)',  text: '#4fc3f7', border: 'rgba(2,119,189,0.35)' },
  'FastAPI':        { bg: 'rgba(0,150,136,0.2)',   text: '#4db6ac', border: 'rgba(0,150,136,0.45)' },
  'Supabase':       { bg: 'rgba(62,207,142,0.2)',  text: '#3ecf8e', border: 'rgba(62,207,142,0.45)' },
  'React':          { bg: 'rgba(97,218,251,0.2)',  text: '#61dafb', border: 'rgba(97,218,251,0.45)' },
  'React 18':       { bg: 'rgba(97,218,251,0.2)',  text: '#61dafb', border: 'rgba(97,218,251,0.45)' },
  'React 19':       { bg: 'rgba(97,218,251,0.2)',  text: '#61dafb', border: 'rgba(97,218,251,0.45)' },
  'React Hooks':    { bg: 'rgba(97,218,251,0.15)', text: '#61dafb', border: 'rgba(97,218,251,0.35)' },
  'TypeScript':     { bg: 'rgba(49,120,198,0.2)',  text: '#5c9cd6', border: 'rgba(49,120,198,0.45)' },
  'Next.js':        { bg: 'rgba(255,255,255,0.08)',text: '#e2e8f0', border: 'rgba(255,255,255,0.2)' },
  'Vite':           { bg: 'rgba(189,139,252,0.2)', text: '#bd8bfc', border: 'rgba(189,139,252,0.45)' },
  'Gemini AI':      { bg: 'rgba(66,133,244,0.2)',  text: '#669df6', border: 'rgba(66,133,244,0.45)' },
  'IndexedDB':      { bg: 'rgba(255,167,38,0.2)',  text: '#ffb74d', border: 'rgba(255,167,38,0.4)' },
  'Electron':       { bg: 'rgba(71,134,154,0.2)',  text: '#47869a', border: 'rgba(71,134,154,0.4)' },
  'SQLite':         { bg: 'rgba(0,150,136,0.15)',  text: '#80cbc4', border: 'rgba(0,150,136,0.35)' },
  'Tailwind CSS':   { bg: 'rgba(56,189,248,0.2)',  text: '#38bdf8', border: 'rgba(56,189,248,0.45)' },
  'RBAC':           { bg: 'rgba(244,114,182,0.2)', text: '#f472b6', border: 'rgba(244,114,182,0.4)' },
};

const defaultTechColor = { bg: 'rgba(148,163,184,0.15)', text: '#94a3b8', border: 'rgba(148,163,184,0.3)' };

function getTechColor(tech: string) {
  return techColorMap[tech] ?? defaultTechColor;
}

// --- GATE CARD CONTENT ---
interface GateCardProps {
  gate: ProjectData;
  index: number;
}

const GateCard: React.FC<GateCardProps> = ({ gate, index }) => {
  const gateLabel = gate.gateNumber
    ? `GATE ${String(gate.gateNumber).padStart(2, '0')}`
    : `GATE ${String(index + 1).padStart(2, '0')}`;

  return (
    <div className="flex flex-col h-full px-5 pt-10 pb-5 sm:px-6 sm:pt-12 sm:pb-6">
      {/* GATE Badge + Rank */}
      <div className="flex items-center gap-2.5 mb-4 flex-wrap">
        <span
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-mono text-sm font-bold tracking-[0.15em] uppercase"
          style={{
            background: 'linear-gradient(135deg, rgba(124,58,237,0.25), rgba(139,92,246,0.15))',
            border: '1px solid rgba(167,139,250,0.45)',
            color: '#c4b5fd',
            boxShadow: '0 0 12px rgba(124,58,237,0.2)',
          }}
        >
          <Shield size={14} className="text-purple-400" />
          {gateLabel}
          {gate.rank && (
            <>
              <span className="text-purple-500/60">·</span>
              <span className="text-purple-300">{gate.rank}</span>
            </>
          )}
        </span>
      </div>

      {/* Status chip */}
      {gate.status && (
        <div className="flex items-center gap-2 mb-3">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium"
            style={{
              background: 'rgba(124,58,237,0.12)',
              border: '1px solid rgba(167,139,250,0.3)',
              color: '#a78bfa',
            }}
          >
            <span
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ background: '#a78bfa', boxShadow: '0 0 6px rgba(167,139,250,0.6)' }}
            />
            {gate.status}
          </span>
        </div>
      )}

      {/* Title */}
      <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight mb-1">
        {gate.title}
      </h2>

      {/* Subtitle */}
      {gate.subtitle && (
        <p
          className="text-xs font-mono tracking-wide mb-3"
          style={{ color: 'rgba(167,139,250,0.7)' }}
        >
          {gate.subtitle}
        </p>
      )}

      {/* Description */}
      <p className="text-sm leading-relaxed mb-4" style={{ color: 'rgba(203,213,225,0.85)' }}>
        {gate.description}
      </p>

      {/* Feature bullets */}
      {gate.features.length > 0 && (
        <div
          className="space-y-2 mb-4 pl-3"
          style={{ borderLeft: '2px solid rgba(124,58,237,0.35)' }}
        >
          {gate.features.map((feature, fIdx) => (
            <div key={fIdx} className="flex items-start gap-2">
              <Sparkles size={13} className="text-purple-400 shrink-0 mt-0.5" />
              <span className="text-xs leading-relaxed" style={{ color: 'rgba(196,181,253,0.9)' }}>
                {feature}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Spacer to push bottom content down */}
      <div className="flex-1 min-h-2" />

      {/* Tech stack pills */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {gate.stack.map((tech) => {
          const colors = getTechColor(tech);
          return (
            <span
              key={tech}
              className="px-2.5 py-1 rounded-full text-[11px] font-mono font-medium uppercase tracking-wider"
              style={{
                background: colors.bg,
                color: colors.text,
                border: `1px solid ${colors.border}`,
              }}
            >
              {tech}
            </span>
          );
        })}
      </div>

      {/* Footer: action links or proprietary notice */}
      <div
        className="pt-3 flex flex-wrap items-center gap-2"
        style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}
      >
        {gate.link && gate.link !== '#' && (
          <a
            href={gate.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-mono font-semibold transition-all"
            style={{
              background: '#7c3aed',
              color: '#fff',
              boxShadow: '0 4px 14px rgba(124,58,237,0.35)',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background = '#8b5cf6';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = '#7c3aed';
            }}
          >
            <span>Launch Gate</span>
            <ExternalLink size={13} />
          </a>
        )}

        {gate.repo && gate.repo !== '#' && (
          <a
            href={gate.repo}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-mono font-medium transition-all"
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.15)',
              color: '#e2e8f0',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.14)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)';
            }}
          >
            <Github size={13} />
            <span>Repository</span>
          </a>
        )}

        {(!gate.link || gate.link === '#') && (!gate.repo || gate.repo === '#') && (
          <div
            className="inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-mono tracking-wider"
            style={{
              background: 'rgba(124,58,237,0.12)',
              border: '1px solid rgba(167,139,250,0.3)',
              color: '#a78bfa',
              backdropFilter: 'blur(8px)',
            }}
          >
            <Shield size={13} className="text-purple-400" />
            <span>PROPRIETARY // IN PRODUCTION</span>
          </div>
        )}
      </div>
    </div>
  );
};

// --- PHONE MOCKUP FRAME ---
interface PhoneFrameProps {
  children: React.ReactNode;
}

const PhoneFrame: React.FC<PhoneFrameProps> = ({ children }) => (
  <div
    className="relative mx-auto w-full"
    style={{
      maxWidth: '360px',
      aspectRatio: '9 / 19.5',
    }}
  >
    {/* Outer glow */}
    <div
      className="absolute -inset-1 rounded-[2.75rem] pointer-events-none"
      style={{
        background: 'radial-gradient(ellipse at center, rgba(124,58,237,0.12), transparent 70%)',
        filter: 'blur(20px)',
      }}
    />

    {/* Device frame */}
    <div
      className="relative w-full h-full rounded-[2.5rem] overflow-hidden"
      style={{
        border: '2px solid rgba(124,58,237,0.35)',
        background: 'rgba(8,6,18,0.95)',
        boxShadow: `
          0 0 30px rgba(124,58,237,0.12),
          0 0 60px rgba(124,58,237,0.06),
          inset 0 1px 0 rgba(255,255,255,0.05),
          0 25px 50px rgba(0,0,0,0.5)
        `,
      }}
    >
      {/* Notch */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20">
        <div
          className="w-28 h-6 rounded-b-2xl"
          style={{
            background: '#0a0a0f',
            borderLeft: '1px solid rgba(124,58,237,0.2)',
            borderRight: '1px solid rgba(124,58,237,0.2)',
            borderBottom: '1px solid rgba(124,58,237,0.2)',
          }}
        >
          {/* Camera dot */}
          <div
            className="absolute top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full"
            style={{
              background: 'rgba(124,58,237,0.3)',
              border: '1px solid rgba(124,58,237,0.4)',
              boxShadow: '0 0 4px rgba(124,58,237,0.3)',
            }}
          />
        </div>
      </div>

      {/* Top accent bar */}
      <div
        className="absolute top-0 left-0 right-0 h-[2px] z-10"
        style={{
          background: 'linear-gradient(90deg, transparent, rgba(124,58,237,0.6), rgba(167,139,250,0.8), rgba(124,58,237,0.6), transparent)',
        }}
      />

      {/* Scrollable content area */}
      <div
        className="relative w-full h-full overflow-y-auto"
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        <style>{`.phone-scroll::-webkit-scrollbar { display: none; }`}</style>
        <div className="phone-scroll w-full h-full overflow-y-auto">
          {children}
        </div>
      </div>

      {/* Bottom home indicator */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20">
        <div
          className="w-28 h-1 rounded-full"
          style={{ background: 'rgba(167,139,250,0.3)' }}
        />
      </div>
    </div>
  </div>
);

// --- MAIN CAROUSEL COMPONENT ---
export const FeatureCarousel = React.forwardRef<HTMLDivElement, FeatureCarouselProps>(
  ({ title, subtitle, projects, className, ...props }, ref) => {
    const [currentIndex, setCurrentIndex] = React.useState(0);
    const [slideDirection, setSlideDirection] = React.useState<'left' | 'right' | null>(null);
    const [isAnimating, setIsAnimating] = React.useState(false);
    const touchStartX = React.useRef<number | null>(null);
    const autoAdvanceRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

    const total = projects.length;

    // Auto-advance timer
    const resetAutoAdvance = React.useCallback(() => {
      if (autoAdvanceRef.current) clearInterval(autoAdvanceRef.current);
      autoAdvanceRef.current = setInterval(() => {
        setSlideDirection('left');
        setIsAnimating(true);
        setTimeout(() => {
          setCurrentIndex((prev) => (prev + 1) % total);
          setIsAnimating(false);
        }, 300);
      }, 6000);
    }, [total]);

    React.useEffect(() => {
      if (!total) return;
      resetAutoAdvance();
      return () => {
        if (autoAdvanceRef.current) clearInterval(autoAdvanceRef.current);
      };
    }, [total, resetAutoAdvance]);

    const navigateTo = React.useCallback(
      (direction: 'prev' | 'next') => {
        if (isAnimating || !total) return;
        setSlideDirection(direction === 'next' ? 'left' : 'right');
        setIsAnimating(true);
        resetAutoAdvance();

        setTimeout(() => {
          setCurrentIndex((prev) =>
            direction === 'next' ? (prev + 1) % total : (prev - 1 + total) % total
          );
          setIsAnimating(false);
        }, 300);
      },
      [isAnimating, total, resetAutoAdvance]
    );

    const goToIndex = React.useCallback(
      (targetIndex: number) => {
        if (isAnimating || targetIndex === currentIndex || !total) return;
        setSlideDirection(targetIndex > currentIndex ? 'left' : 'right');
        setIsAnimating(true);
        resetAutoAdvance();

        setTimeout(() => {
          setCurrentIndex(targetIndex);
          setIsAnimating(false);
        }, 300);
      },
      [isAnimating, currentIndex, total, resetAutoAdvance]
    );

    // Touch handlers for swipe
    const handleTouchStart = React.useCallback((e: React.TouchEvent) => {
      touchStartX.current = e.touches[0].clientX;
    }, []);

    const handleTouchEnd = React.useCallback(
      (e: React.TouchEvent) => {
        if (touchStartX.current === null) return;
        const delta = e.changedTouches[0].clientX - touchStartX.current;
        const threshold = 50;
        if (Math.abs(delta) > threshold) {
          navigateTo(delta < 0 ? 'next' : 'prev');
        }
        touchStartX.current = null;
      },
      [navigateTo]
    );

    if (!projects || projects.length === 0) return null;

    const currentGate = projects[currentIndex];
    const gateDisplay = currentGate.gateNumber
      ? String(currentGate.gateNumber).padStart(2, '0')
      : String(currentIndex + 1).padStart(2, '0');

    // Slide animation styles
    const getSlideTransform = (): React.CSSProperties => {
      if (!isAnimating) {
        return { transform: 'translateX(0)', opacity: 1, transition: 'transform 0.3s ease-out, opacity 0.3s ease-out' };
      }
      const xOffset = slideDirection === 'left' ? '-12%' : '12%';
      return {
        transform: `translateX(${xOffset})`,
        opacity: 0,
        transition: 'transform 0.3s ease-out, opacity 0.3s ease-out',
      };
    };

    return (
      <div
        ref={ref}
        className={cn(
          'relative w-full flex flex-col items-center justify-center bg-transparent text-foreground py-6 sm:py-8 px-2 sm:px-6 select-none',
          className
        )}
        {...props}
      >
        {/* Background Ambient Glow */}
        <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" aria-hidden="true">
          <div className="absolute bottom-0 left-[-15%] right-0 top-[-10%] h-[500px] w-[500px] rounded-full bg-[radial-gradient(circle_farthest-side,rgba(124,58,237,0.25),rgba(255,255,255,0))]" />
          <div className="absolute bottom-0 right-[-15%] top-[-10%] h-[500px] w-[500px] rounded-full bg-[radial-gradient(circle_farthest-side,rgba(167,139,250,0.2),rgba(255,255,255,0))]" />
        </div>

        {/* Section Header */}
        <div className="z-10 flex w-full flex-col items-center text-center space-y-3 mb-6 sm:mb-10 max-w-4xl px-4">
          {title && (
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="text-sm sm:text-base max-w-2xl" style={{ color: 'rgba(148,163,184,0.8)' }}>
              {subtitle}
            </p>
          )}
          {/* Decorative divider */}
          <div className="flex items-center gap-3 pt-2">
            <div className="w-12 h-px" style={{ background: 'linear-gradient(to right, transparent, rgba(124,58,237,0.5))' }} />
            <div className="w-2 h-2 rotate-45" style={{ border: '1px solid rgba(124,58,237,0.5)', background: 'rgba(124,58,237,0.15)' }} />
            <div className="w-12 h-px" style={{ background: 'linear-gradient(to left, transparent, rgba(124,58,237,0.5))' }} />
          </div>
        </div>

        {/* Phone + Navigation Area */}
        <div
          className="relative z-10 flex items-center justify-center w-full max-w-3xl gap-3 sm:gap-6"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Prev Button */}
          <button
            onClick={() => navigateTo('prev')}
            className="shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer group"
            style={{
              background: 'rgba(0,0,0,0.6)',
              border: '1px solid rgba(124,58,237,0.3)',
              backdropFilter: 'blur(12px)',
              boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(167,139,250,0.6)';
              (e.currentTarget as HTMLElement).style.boxShadow = '0 0 20px rgba(124,58,237,0.25), 0 4px 16px rgba(0,0,0,0.3)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(124,58,237,0.3)';
              (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 16px rgba(0,0,0,0.3)';
            }}
            aria-label="Previous project"
          >
            <ChevronLeft className="w-5 h-5 text-purple-300 group-hover:text-purple-200 transition-colors" />
          </button>

          {/* Phone Mockup */}
          <div className="flex-1 max-w-[360px]">
            <PhoneFrame>
              <div style={getSlideTransform()} className="h-full">
                <GateCard gate={currentGate} index={currentIndex} />
              </div>
            </PhoneFrame>
          </div>

          {/* Next Button */}
          <button
            onClick={() => navigateTo('next')}
            className="shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer group"
            style={{
              background: 'rgba(0,0,0,0.6)',
              border: '1px solid rgba(124,58,237,0.3)',
              backdropFilter: 'blur(12px)',
              boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(167,139,250,0.6)';
              (e.currentTarget as HTMLElement).style.boxShadow = '0 0 20px rgba(124,58,237,0.25), 0 4px 16px rgba(0,0,0,0.3)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(124,58,237,0.3)';
              (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 16px rgba(0,0,0,0.3)';
            }}
            aria-label="Next project"
          >
            <ChevronRight className="w-5 h-5 text-purple-300 group-hover:text-purple-200 transition-colors" />
          </button>
        </div>

        {/* Progress Dots + GATE Counter */}
        <div className="z-10 flex flex-col items-center gap-3 mt-6 sm:mt-8">
          {/* Dots */}
          <div className="flex items-center gap-2">
            {projects.map((_, idx) => (
              <button
                key={idx}
                onClick={() => goToIndex(idx)}
                className="w-2.5 h-2.5 rounded-full transition-all duration-300 cursor-pointer"
                style={{
                  background: idx === currentIndex ? '#a78bfa' : 'rgba(255,255,255,0.2)',
                  boxShadow: idx === currentIndex ? '0 0 8px rgba(167,139,250,0.6)' : 'none',
                  transform: idx === currentIndex ? 'scale(1.3)' : 'scale(1)',
                }}
                aria-label={`Go to project ${idx + 1}`}
              />
            ))}
          </div>

          {/* GATE counter */}
          <span
            className="font-mono text-sm tracking-[0.2em] uppercase"
            style={{ color: 'rgba(167,139,250,0.6)' }}
          >
            GATE {gateDisplay} // {String(total).padStart(2, '0')}
          </span>
        </div>
      </div>
    );
  }
);

FeatureCarousel.displayName = 'FeatureCarousel';
export const HeroSection = FeatureCarousel;
