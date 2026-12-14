import type { ReactNode } from 'react';

export interface TechItem {
  name: string;
  category: string;
  icon: ReactNode;
}

export const PROJECT_TECHNOLOGIES: TechItem[] = [
  {
    name: 'React.js',
    category: 'UI Architecture',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7 text-cyan-400" fill="none">
        <circle cx="16" cy="16" r="2.6" fill="currentColor" />
        <ellipse cx="16" cy="16" rx="12" ry="4.8" stroke="currentColor" strokeWidth="1.5" />
        <ellipse
          cx="16"
          cy="16"
          rx="12"
          ry="4.8"
          stroke="currentColor"
          strokeWidth="1.5"
          transform="rotate(60 16 16)"
        />
        <ellipse
          cx="16"
          cy="16"
          rx="12"
          ry="4.8"
          stroke="currentColor"
          strokeWidth="1.5"
          transform="rotate(120 16 16)"
        />
      </svg>
    ),
  },
  {
    name: 'TypeScript',
    category: 'Type Safety',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7 text-blue-400" fill="none">
        <rect x="4" y="4" width="24" height="24" rx="4" stroke="currentColor" strokeWidth="1.75" />
        <path
          d="M10 14H16.5M13.25 14V23M23.5 15.2C22.8 14.3 21.8 14 20.6 14C19.1 14 18 14.8 18 16.1C18 17.5 19.2 18 20.8 18.5C22.4 19 23.6 19.6 23.6 21.1C23.6 22.5 22.3 23.3 20.6 23.3C19.1 23.3 18 22.7 17.4 21.8"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Tailwind CSS',
    category: 'Design System',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7 text-sky-400" fill="none">
        <path
          d="M16 9C12.5 9 10.3 10.75 9.5 14.25C10.7 12.5 12.1 11.85 13.7 12.3C14.6 12.55 15.25 13.2 15.95 13.9C17.1 15.05 18.4 16.35 21.25 16.35C24.75 16.35 26.95 14.6 27.75 11.1C26.55 12.85 25.15 13.5 23.55 13.05C22.65 12.8 22 12.15 21.3 11.45C20.15 10.3 18.85 9 16 9ZM10.75 16.35C7.25 16.35 5.05 18.1 4.25 21.6C5.45 19.85 6.85 19.2 8.45 19.65C9.35 19.9 10 20.55 10.7 21.25C11.85 22.4 13.15 23.7 16 23.7C19.5 23.7 21.7 21.95 22.5 18.45C21.3 20.2 19.9 20.85 18.3 20.4C17.4 20.15 16.75 19.5 16.05 18.8C14.9 17.65 13.6 16.35 10.75 16.35Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
  {
    name: 'Three.js',
    category: '3D WebGL Engine',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7 text-red-400" fill="none">
        <path
          d="M7 24L16 5L25 24H7Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M11.5 14.5H20.5L16 24L11.5 14.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Firebase Authentication',
    category: 'Identity & Access',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7 text-amber-400" fill="none">
        <path
          d="M16 4L25 8V15.5C25 21.2 21.1 26.2 16 28C10.9 26.2 7 21.2 7 15.5V8L16 4Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="14" r="2.75" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M12.2 20.8C13 19.1 14.4 18.2 16 18.2C17.6 18.2 19 19.1 19.8 20.8"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    name: 'Cloud Firestore',
    category: 'Real-Time Database',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7 text-orange-400" fill="none">
        <ellipse cx="16" cy="8.5" rx="9" ry="3.5" stroke="currentColor" strokeWidth="1.75" />
        <path
          d="M7 8.5V16C7 17.93 11.03 19.5 16 19.5C20.97 19.5 25 17.93 25 16V8.5"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path
          d="M7 16V23.5C7 25.43 11.03 27 16 27C20.97 27 25 25.43 25 23.5V16"
          stroke="currentColor"
          strokeWidth="1.75"
        />
      </svg>
    ),
  },
  {
    name: 'Firebase Storage',
    category: 'Media Hosting',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7 text-yellow-400" fill="none">
        <path
          d="M10.5 23H22.5C25 23 27 21 27 18.5C27 16.2 25.2 14.3 23 14.05C22.2 10.6 19.1 8 15.4 8C11.3 8 8 11.3 8 15.4C8 15.6 8 15.8 8.03 16C6.3 16.6 5 18.2 5 20.1C5 22.5 7 23 10.5 23Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M16 19.5V13.5M16 13.5L13.5 16M16 13.5L18.5 16"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Framer Motion',
    category: 'UI Transitions',
    icon: (
      <svg viewBox="0 0 32 32" className="w-7 h-7 text-rose-400" fill="none">
        <path
          d="M8 6H24V13H16L8 6ZM8 13H16L24 20H8V13ZM8 20H16V27L8 20Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];
