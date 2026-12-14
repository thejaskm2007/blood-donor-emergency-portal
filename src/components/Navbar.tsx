import { useState } from 'react';
import type { User } from 'firebase/auth';
import { Menu, UserCheck, UserRound, X } from 'lucide-react';
import type { PortalRoute } from '../types';

interface NavbarProps {
  currentRoute: PortalRoute;
  currentUser: User | null;
  onNavigate: (route: PortalRoute) => void;
}

const NAV_LINKS: { route: PortalRoute; label: string }[] = [
  { route: 'find-blood', label: 'Find Blood' },
  { route: 'compatibility', label: 'Compatibility' },
  { route: 'emergency', label: 'Emergency' },
  { route: 'about', label: 'About Us' },
  { route: 'admin', label: 'Admin' },
];

export function Navbar({ currentRoute, currentUser, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (route: PortalRoute) => {
    onNavigate(route);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#08090d]/95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-md px-1 py-1"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 28 28"
            className="w-6 h-6 shrink-0"
            fill="none"
          >
            <path
              d="M14 3C14 3 6 12.2 6 17.5C6 21.9 9.6 25 14 25C18.4 25 22 21.9 22 17.5C22 12.2 14 3 14 3Z"
              fill="#B91C1C"
              stroke="#F87171"
              strokeWidth="1.5"
            />
            <path
              d="M14 13.5V19.5M11 16.5H17"
              stroke="#FFFFFF"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            HemaLink
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_LINKS.map((link) => {
            const active = currentRoute === link.route;
            return (
              <button
                key={link.route}
                type="button"
                onClick={() => handleSelect(link.route)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded ${
                  active
                    ? 'text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[1px] h-0.5 bg-red-500 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: User Login/Account + Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('login')}
            className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 ${
              currentRoute === 'login'
                ? 'bg-white/15 border-white/30 text-white'
                : 'bg-white/[0.04] hover:bg-white/10 border-white/15 text-slate-200 hover:text-white'
            }`}
          >
            {currentUser ? (
              <>
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Account</span>
              </>
            ) : (
              <>
                <UserRound className="w-3.5 h-3.5 text-red-400" />
                <span>User Login</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSelect('register-donor')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide uppercase rounded-lg bg-red-700 hover:bg-red-600 text-white border border-red-500/40 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            Register Donor
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-white/10 text-slate-200 hover:text-white hover:border-red-500/40 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#08090d] px-4 py-4 space-y-2">
          {NAV_LINKS.map((link) => {
            const active = currentRoute === link.route;
            return (
              <button
                key={link.route}
                type="button"
                onClick={() => handleSelect(link.route)}
                className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-red-950/50 text-white border border-red-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {link.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleSelect('login')}
            className="w-full px-4 py-3 rounded-lg text-sm font-medium text-slate-200 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors text-left"
          >
            {currentUser ? 'User Account' : 'User Login / Register'}
          </button>
          <button
            type="button"
            onClick={() => handleSelect('register-donor')}
            className="w-full mt-2 px-4 py-3 rounded-lg text-sm font-semibold text-white bg-red-700 hover:bg-red-600 transition-colors"
          >
            Register Donor
          </button>
        </div>
      )}
    </header>
  );
}
