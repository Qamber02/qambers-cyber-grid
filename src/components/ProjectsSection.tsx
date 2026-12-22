import { lazy, Suspense, useEffect, useState } from 'react';
import { projectsData } from '@/data/projects';
import PhoneProjectsView from './projects/PhoneProjectsView';

// Lazily loaded ONLY on desktop (>= 1024px) with a fine pointer — phones never download PC code.
const DesktopProjectsPC = lazy(() => import('./projects/DesktopProjectsPC'));

const DESKTOP_PC_QUERY = '(min-width: 1024px) and (pointer: fine)';

function useIsDesktopPC(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(DESKTOP_PC_QUERY).matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(DESKTOP_PC_QUERY);
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    setIsDesktop(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

const ProjectsSection = () => {
  const isDesktopPC = useIsDesktopPC();

  return (
    <section
      id="projects"
      className="relative min-h-screen px-0 sm:px-6 py-10 sm:py-20 overflow-x-clip"
    >
      {/* Subtle Soldiers Background Overlay */}
      <div
        className="absolute top-0 left-0 w-full h-[900px] opacity-[0.08] pointer-events-none mix-blend-screen"
        style={{
          backgroundImage: 'url(/images/soldiers.webp)',
          backgroundSize: 'cover',
          backgroundPosition: 'top center',
          maskImage: 'linear-gradient(to bottom, black 20%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 20%, transparent 100%)',
        }}
      />

      <div className="relative mx-auto max-w-6xl z-10">
        {isDesktopPC ? (
          <div className="rounded-3xl border border-violet-500/20 bg-black/50 backdrop-blur-xl p-4 sm:p-6 shadow-2xl">
            <Suspense
              fallback={
                <div className="flex h-[580px] xl:h-[640px] items-center justify-center rounded-2xl border border-violet-500/25 bg-[#08070e]">
                  <span className="font-mono text-xs tracking-[0.25em] text-violet-300 animate-pulse">
                    BOOTING WORKSTATION...
                  </span>
                </div>
              }
            >
              <DesktopProjectsPC projects={projectsData} />
            </Suspense>
          </div>
        ) : (
          <div className="flex flex-col items-center px-2 sm:px-6 py-4">
            <div className="mb-6 sm:mb-8 max-w-xl text-center px-2">
              <p className="system-label text-violet-300">SYSTEM DIRECTORY // GATES</p>
              <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Explore the{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-purple-300 to-violet-500">
                  Gates
                </span>
                .
              </h1>
              <p className="mt-2.5 text-sm text-white/70 leading-relaxed">
                Tap an app inside the phone to inspect screenshots, stack, and live links.
              </p>
            </div>

            <PhoneProjectsView projects={projectsData} />
          </div>
        )}
      </div>
    </section>
  );
};

export default ProjectsSection;
