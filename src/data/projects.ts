export type ProjectIconKey = 'cherag' | 'karwan' | 'pos' | 'dsa' | 'pajjar';

export interface ProjectItem {
  id: number;
  slug: string;
  gateNumber: string;
  rank: 'S-RANK' | 'A-RANK' | 'B-RANK';
  title: string;
  shortTitle: string;
  subtitle: string;
  status: string;
  description: string;
  features: string[];
  stack: string[];
  screenshot: string;
  iconKey: ProjectIconKey;
  link?: string;
  repo?: string;
}

/**
 * Single source of truth for both the Desktop Interactive PC (Mini OS)
 * and the Mobile / Tablet Phone view.
 */
export const projectsData: ProjectItem[] = [
  {
    id: 1,
    slug: 'cherag',
    gateNumber: '01',
    rank: 'S-RANK',
    title: 'Cherág',
    shortTitle: 'Cherág',
    subtitle: 'AI Study Platform for Low Connectivity',
    status: '800+ Users Live',
    description:
      'AI-powered study assistant designed for students with limited/unreliable internet. Features an automatic failover cascade.',
    features: [
      '5-tier LLM cascade fallback (Gemini, DeepSeek, Groq, HuggingFace)',
      'Cognitive Belief Graph Engine modeling per-concept student understanding',
    ],
    stack: ['React 19', 'FastAPI', 'Supabase', 'Gemini AI', 'Vite'],
    screenshot: '/images/projects/cherag.webp',
    iconKey: 'cherag',
    link: 'https://cherag.pages.dev',
    repo: 'https://github.com/Qamber02/cherag',
  },
  {
    id: 2,
    slug: 'karwan',
    gateNumber: '02',
    rank: 'S-RANK',
    title: 'Karwan',
    shortTitle: 'Karwan',
    subtitle: 'Hyperlocal Food Delivery for Gwadar & Turbat',
    status: 'Zero-Coverage Region',
    description:
      'Hyperlocal food delivery platform built specifically for Gwadar and Turbat — regions with zero existing food delivery coverage.',
    features: [
      'Engineered customer app, vendor dashboard, and admin panel on unified backend',
      'Multi-role authentication with RBAC and session persistence',
    ],
    stack: ['Flutter', 'FastAPI', 'Supabase', 'React', 'RBAC'],
    screenshot: '/images/projects/karwan.webp',
    iconKey: 'karwan',
  },
  {
    id: 3,
    slug: 'pos-system',
    gateNumber: '03',
    rank: 'A-RANK',
    title: 'Offline-First POS System',
    shortTitle: 'POS System',
    subtitle: 'Retail Point of Sale with IndexedDB',
    status: '100% Offline Capable',
    description:
      'Full-featured, offline-first POS system built specifically for low-connectivity retail environments.',
    features: [
      'Runs at 100% capacity offline with local IndexedDB storage',
      'Automatic background sync to Supabase when internet reconnects',
    ],
    stack: ['React 18', 'TypeScript', 'IndexedDB', 'Supabase', 'Electron'],
    screenshot: '/images/projects/pos-system.webp',
    iconKey: 'pos',
    repo: 'https://github.com/Qamber02/pos-system',
  },
  {
    id: 4,
    slug: 'dsa-visualizer',
    gateNumber: '04',
    rank: 'A-RANK',
    title: 'DSA Visualizer',
    shortTitle: 'DSA Vis',
    subtitle: 'Interactive Algorithm & Data Structure Tool',
    status: '40% Comprehension Boost',
    description:
      'Interactive visualization tool illustrating complex data structures and algorithms dynamically.',
    features: [
      '15+ interactive visualizer modules for algorithms & data structures',
      '40% increase in user comprehension during usability testing',
    ],
    stack: ['TypeScript', 'Next.js', 'Tailwind CSS', 'React Hooks'],
    screenshot: '/images/projects/dsa-visualizer.webp',
    iconKey: 'dsa',
    repo: 'https://github.com/Qamber02/dsa-visualizer',
  },
  {
    id: 5,
    slug: 'pajjar',
    gateNumber: '05',
    rank: 'B-RANK',
    title: 'Pajjar',
    shortTitle: 'Pajjar',
    subtitle: 'High-Performance Offline Dictionary',
    status: 'Local Instance',
    description:
      'High-performance offline dictionary application engineered to provide instant search and robust local data storage.',
    features: [
      'Zero-latency offline search queries across full dictionary catalog',
      'Optimized local database architecture for zero-delay response',
    ],
    stack: ['Flutter', 'Dart', 'SQLite'],
    screenshot: '/images/projects/pajjar.webp',
    iconKey: 'pajjar',
  },
];
