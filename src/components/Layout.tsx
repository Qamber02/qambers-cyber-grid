import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Navigation from './Navigation';
import { SpiderCursor } from '@/components/ui/spider-cursor';
import BackgroundAudio from './BackgroundAudio';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const cursorGlowRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  // Cursor glow — one passive listener for fine-pointer non-reduced-motion devices only
  useEffect(() => {
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isCoarse || prefersReduced) return;

    const handleMouseMove = (event: MouseEvent) => {
      if (cursorGlowRef.current) {
        cursorGlowRef.current.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%)`;
      }
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const isHome = location.pathname === '/';

  return (
    <div className="relative min-h-screen overflow-x-hidden z-0">
      <div className="system-backdrop fixed inset-0 z-0 pointer-events-none" />

      {/* Background OST Audio Controller */}
      <BackgroundAudio />

      {/* Global thematic overlay - broken glass (subtle) */}
      <div
        className="fixed inset-0 z-0 pointer-events-none opacity-[0.07] mix-blend-screen bg-cover bg-center"
        style={{ backgroundImage: 'url(/images/broken-glass.webp)' }}
      />
      {/* SpiderCursor — global overlay below page content — z-index 1 */}
      <SpiderCursor />

      {/* Cursor glow — GPU transform only, hidden on touch devices — z-index 2 */}
      <div
        ref={cursorGlowRef}
        className="pointer-events-none fixed left-0 top-0 z-[2] h-96 w-96 rounded-full bg-violet-700/5 blur-3xl will-change-transform"
        style={{ transform: 'translate3d(-9999px, -9999px, 0)' }}
      />

      {/* Persistent nav — hidden on home (hero has its own CTA buttons) — z-index 50
          The Q logo inside Navigation doubles as the gate replay button when on home,
          so we always render Navigation. On home, the full nav is styled hidden via CSS
          but the Q mark remains accessible. */}
      <Navigation />

      {/* Page content — z-index 3 */}
      <main className={`relative z-[3] px-4 md:px-8 ${isHome ? '' : 'pt-24'}`}>
        {children}
      </main>

      {/* Global footer */}
      {!isHome && (
        <footer className="relative z-[3] mt-20 border-t border-violet-400/15 px-4 py-8">
          <div className="max-w-7xl mx-auto text-center">
            <p className="font-mono text-sm text-violet-100/40">
              © 2025 Qamber Muhammad Hanif — Built with React, TypeScript &amp; Tailwind CSS
            </p>
          </div>
        </footer>
      )}
    </div>
  );
};

export default Layout;
