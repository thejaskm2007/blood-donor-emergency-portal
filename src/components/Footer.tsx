import type { User } from 'firebase/auth';
import { LogIn, LogOut, ShieldCheck } from 'lucide-react';
import type { PortalRoute } from '../types';

interface FooterProps {
  currentUser: User | null;
  isAdmin: boolean;
  onNavigate: (route: PortalRoute) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function Footer({
  currentUser,
  isAdmin,
  onNavigate,
  onSignIn,
  onSignOut,
}: FooterProps) {
  const go = (route: PortalRoute) => {
    onNavigate(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#060608]/95 mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 items-start">
          <div className="space-y-3">
            <div className="font-display text-lg font-bold text-white tracking-tight">
              HemaLink Portal
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Blood Donor &amp; Emergency Blood Availability Portal connecting voluntary donors with patients during medical emergencies.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Navigation
            </h3>
            <div className="grid grid-cols-2 gap-y-2 gap-x-6 text-sm">
              <button
                type="button"
                onClick={() => go('home')}
                className="text-left text-slate-300 hover:text-white transition-colors"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => go('find-blood')}
                className="text-left text-slate-300 hover:text-white transition-colors"
              >
                Find Blood
              </button>
              <button
                type="button"
                onClick={() => go('compatibility')}
                className="text-left text-slate-300 hover:text-white transition-colors"
              >
                Compatibility
              </button>
              <button
                type="button"
                onClick={() => go('emergency')}
                className="text-left text-slate-300 hover:text-white transition-colors"
              >
                Emergency
              </button>
              <button
                type="button"
                onClick={() => go('register-donor')}
                className="text-left text-slate-300 hover:text-white transition-colors"
              >
                Register Donor
              </button>
              <button
                type="button"
                onClick={() => go('about')}
                className="text-left text-slate-300 hover:text-white transition-colors"
              >
                About Us
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Account &amp; Administration
            </h3>
            <div className="flex flex-wrap items-center gap-3">
              {currentUser ? (
                <>
                  <button
                    type="button"
                    onClick={() => go('login')}
                    className="text-xs text-slate-300 hover:text-white truncate max-w-[210px] transition-colors"
                  >
                    Signed in as <span className="text-white font-medium">{currentUser.email}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/10 text-xs font-medium text-slate-200 hover:text-white hover:border-red-500/40 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => go('login')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-500/40 bg-red-950/50 hover:bg-red-900/60 text-xs font-medium text-white transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5 text-red-400" />
                    User Login / Register
                  </button>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Google Sign In
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => go('admin')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors border ${
                  isAdmin
                    ? 'bg-red-950/60 border-red-500/40 text-red-200 hover:bg-red-900/60'
                    : 'border-white/10 text-slate-300 hover:text-white hover:border-red-500/40'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-red-400" />
                Admin Dashboard
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>Blood Donor &amp; Emergency Blood Availability Portal</span>
          <span>Voluntary Donor Coordination Network</span>
        </div>
      </div>
    </footer>
  );
}
