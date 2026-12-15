import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  registerUserWithEmail,
  reloadCurrentUser,
  resendVerificationWithEmail,
  sendPasswordReset,
  sendVerificationToCurrentUser,
  signInWithEmail,
} from '../firebase';
import type { PortalRoute } from '../types';

interface UserLoginPageProps {
  currentUser: User | null;
  isAdmin: boolean;
  checkingAdminRole: boolean;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onAuthRefreshed: (user: User | null) => void;
  onNavigate: (route: PortalRoute) => void;
}

type AuthTab = 'signin' | 'register' | 'reset';

export function UserLoginPage({
  currentUser,
  isAdmin,
  checkingAdminRole,
  onSignInGoogle,
  onSignOut,
  onAuthRefreshed,
  onNavigate,
}: UserLoginPageProps) {
  const [tab, setTab] = useState<AuthTab>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const mapAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('auth/operation-not-allowed')) {
      return 'Email/Password authentication is not enabled yet in Firebase Authentication -> Sign-in method. You can use Continue with Google below.';
    }
    if (
      msg.includes('auth/invalid-credential') ||
      msg.includes('auth/wrong-password') ||
      msg.includes('auth/user-not-found')
    ) {
      return 'Invalid email or password. Double-check your credentials or create an account.';
    }
    if (msg.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Switch to Sign In instead.';
    }
    if (msg.includes('auth/weak-password')) {
      return 'Password must be at least 6 characters long.';
    }
    if (msg.includes('auth/invalid-email')) {
      return 'Please enter a valid email address.';
    }
    if (
      msg.includes('auth/unauthorized-continue-uri') ||
      msg.includes('auth/invalid-continue-uri') ||
      msg.includes('auth/missing-continue-uri')
    ) {
      return 'Verification link configuration error in Firebase Authentication. Ensure your domain is authorized in Firebase Console -> Authentication -> Settings.';
    }
    if (msg.includes('auth/user-disabled')) {
      return 'This account has been disabled in Firebase Authentication.';
    }
    if (msg.includes('auth/network-request-failed')) {
      return 'Network error while contacting Firebase Authentication. Please check your connection and try again.';
    }
    if (msg.includes('auth/too-many-requests')) {
      return 'Too many verification or sign-in attempts. Please wait a few minutes before requesting another email.';
    }
    return msg;
  };

  const resetMessages = () => {
    setErrorMsg(null);
    setWarningMsg(null);
    setSuccessMsg(null);
  };

  // Automatically check verification status when user returns to this tab after clicking the link
  useEffect(() => {
    if (!currentUser || currentUser.emailVerified) return;

    const checkOnReturn = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const refreshed = await reloadCurrentUser();
        if (refreshed?.emailVerified) {
          onAuthRefreshed(refreshed);
          setWarningMsg(null);
          setErrorMsg(null);
          setSuccessMsg('Email verified successfully!');
        }
      } catch {
        // Ignore silent background checks; manual refresh remains available.
      }
    };

    const onFocus = () => {
      void checkOnReturn();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void checkOnReturn();
      }
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [currentUser, currentUser?.emailVerified, onAuthRefreshed]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);

    try {
      if (tab === 'signin') {
        const user = await signInWithEmail(email, password);
        await user.reload();
        if (!user.emailVerified) {
          setWarningMsg(
            'Your email address is not verified yet. Please check your inbox and verify your email.',
          );
          return;
        }
        await user.getIdToken(true);
        onAuthRefreshed(user);
        setSuccessMsg('Signed in successfully.');
      } else if (tab === 'register') {
        if (displayName.trim().length < 2) {
          setErrorMsg('Please enter your full name (at least 2 characters).');
          return;
        }
        const { user, verificationEmailSent, verificationError } =
          await registerUserWithEmail(displayName, email, password);
        onAuthRefreshed(user);

        if (verificationEmailSent) {
          setWarningMsg(
            'Account created! Please verify your email address before registering as a donor or submitting requests.',
          );
          setSuccessMsg(
            `Verification email sent to ${user.email || email.trim()}. Check your inbox (and spam/junk folder), click the verification link, then click "I Have Verified — Refresh".`,
          );
        } else {
          setWarningMsg(
            'Your account was created, but sending the verification email failed.',
          );
          setErrorMsg(
            verificationError
              ? mapAuthError(new Error(verificationError))
              : 'Could not send verification email automatically. Click "Resend Verification Email" below to try again.',
          );
        }
      } else {
        await sendPasswordReset(email);
        setSuccessMsg(
          `Password reset email sent to ${email.trim()}. Check your inbox to choose a new password.`,
        );
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendFromLogin = async () => {
    resetMessages();
    if (!email.trim() || !password) {
      setErrorMsg(
        'Enter your email and password above, then click Resend Verification Email.',
      );
      return;
    }
    setResending(true);
    try {
      const { user, alreadyVerified } = await resendVerificationWithEmail(
        email,
        password,
      );
      if (alreadyVerified) {
        onAuthRefreshed(user);
        setSuccessMsg('Your email is already verified.');
      } else {
        setWarningMsg('Your email address is not verified yet.');
        setSuccessMsg(
          `Verification email sent to ${user.email || email.trim()}. Check your inbox (and spam/junk folder) and verify before continuing.`,
        );
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setResending(false);
    }
  };

  const handleResendSignedIn = async () => {
    resetMessages();
    setResending(true);
    try {
      const { sent, alreadyVerified } = await sendVerificationToCurrentUser();
      if (alreadyVerified) {
        onAuthRefreshed(await reloadCurrentUser());
        setSuccessMsg('Your email is already verified!');
      } else if (sent) {
        setWarningMsg('Your email address is not verified yet.');
        setSuccessMsg(
          `Verification email sent to ${currentUser?.email || 'your email'}. Please check your inbox (and spam/junk folder) and click the link.`,
        );
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setResending(false);
    }
  };

  const handleRefreshVerification = async () => {
    resetMessages();
    setRefreshing(true);
    try {
      const refreshed = await reloadCurrentUser();
      onAuthRefreshed(refreshed);
      if (refreshed && !refreshed.emailVerified) {
        setWarningMsg(
          'Email is still unverified. Click the verification link in your email inbox first, then refresh.',
        );
      } else if (refreshed?.emailVerified) {
        setSuccessMsg('Email verified successfully.');
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setRefreshing(false);
    }
  };

  const handleGoogleSignIn = async () => {
    resetMessages();
    setLoading(true);
    try {
      await onSignInGoogle();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    resetMessages();
    await onSignOut();
  };

  // Unauthenticated User Login / Register / Reset View
  if (!currentUser) {
    return (
      <div className="relative z-10 max-w-md mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="glass-panel-crimson rounded-3xl p-7 sm:p-9 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-950/70 border border-red-500/35 flex items-center justify-center mx-auto text-red-400">
              {tab === 'register' ? (
                <UserPlus className="w-6 h-6" />
              ) : (
                <KeyRound className="w-6 h-6" />
              )}
            </div>
            <h1 className="font-display text-2xl font-bold text-white">
              {tab === 'signin'
                ? 'User Sign In'
                : tab === 'register'
                  ? 'Create User Account'
                  : 'Reset Password'}
            </h1>
            <p className="text-sm text-slate-400">
              Sign in or register to manage your donor profile, submit emergency requests, and coordinate with donors.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-black/50 p-1 border border-white/10">
            {(
              [
                { id: 'signin', label: 'Sign In' },
                { id: 'register', label: 'Register' },
                { id: 'reset', label: 'Reset' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  resetMessages();
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                  tab === item.id
                    ? 'bg-red-700 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/50 p-3.5 text-xs text-red-200 leading-relaxed">
              {errorMsg}
            </div>
          )}

          {warningMsg && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 p-3.5 text-xs text-amber-200 leading-relaxed">
              {warningMsg}
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-3.5 text-xs text-emerald-200 leading-relaxed flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'register' && (
              <div>
                <label htmlFor="user-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  id="user-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>
            )}

            <div>
              <label htmlFor="user-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                id="user-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
              />
            </div>

            {tab !== 'reset' && (
              <div>
                <label htmlFor="user-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Password
                </label>
                <input
                  id="user-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="submit"
                disabled={loading || resending}
                className="w-full py-3 px-5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-semibold border border-red-500/40 transition-colors"
              >
                {loading
                  ? 'Please wait...'
                  : tab === 'signin'
                    ? 'Sign In'
                    : tab === 'register'
                      ? 'Create Account'
                      : 'Send Password Reset Email'}
              </button>

              {tab === 'signin' && (
                <button
                  type="button"
                  disabled={loading || resending}
                  onClick={handleResendFromLogin}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-50 text-slate-200 text-xs font-medium border border-white/15 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-red-400" />
                  {resending ? 'Sending Verification Email...' : 'Resend Verification Email'}
                </button>
              )}
            </div>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-white/10" />
            <span className="mx-3 text-[11px] font-mono uppercase text-slate-500">
              Or
            </span>
            <div className="flex-grow border-t border-white/10" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-50 text-white text-sm font-medium border border-white/15 transition-colors"
          >
            <LogIn className="w-4 h-4 text-red-400" />
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  // Signed in, awaiting email verification
  if (!currentUser.emailVerified) {
    return (
      <div className="relative z-10 max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel-crimson rounded-3xl p-8 sm:p-10 space-y-5 text-center">
          <Mail className="w-10 h-10 text-amber-400 mx-auto" />
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-white">
              Verify Your Email Address
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Signed in as <span className="text-white font-medium">{currentUser.email}</span>. Verify your email address to unlock donor registration, emergency requests, and donor coordination.
            </p>
          </div>

          {loading && !successMsg && !errorMsg && (
            <div className="rounded-xl border border-white/15 bg-black/40 p-3.5 text-xs text-slate-200 flex items-center justify-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 text-red-400 animate-spin" />
              <span>Sending verification email...</span>
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-3.5 text-xs text-emerald-200 flex items-start gap-2 text-left">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {warningMsg && !successMsg && !loading && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 p-3.5 text-xs text-amber-200">
              {warningMsg}
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-950/50 p-3.5 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={loading || resending || refreshing}
              onClick={handleResendSignedIn}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-50 text-xs font-semibold text-white transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-red-400" />
              {resending ? 'Sending...' : 'Resend Verification Email'}
            </button>
            <button
              type="button"
              disabled={loading || resending || refreshing}
              onClick={handleRefreshVerification}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-50 text-xs font-semibold text-white transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              I Have Verified — Refresh
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-black/40 hover:bg-black/60 border border-white/10 text-xs font-medium text-slate-300 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed pt-1">
            Check your Spam or Junk folder for an email from <span className="font-mono text-slate-300">noreply@gen-lang-client-0281371994.firebaseapp.com</span>. If emails are blocked by your mail provider, configure a Custom SMTP sender in Firebase Console → Authentication → Templates.
          </p>
        </div>
      </div>
    );
  }

  // Signed in & verified user profile summary
  return (
    <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="glass-panel-crimson rounded-3xl p-8 sm:p-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
              <UserCheck className="w-4 h-4" />
              Verified Account
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {currentUser.displayName || 'Portal Member'}
            </h1>
            <p className="text-sm text-slate-300">{currentUser.email}</p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white transition-colors self-start"
          >
            <LogOut className="w-3.5 h-3.5 text-red-400" />
            Sign Out
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-black/40 p-4 text-xs">
          <div>
            <div className="text-slate-400 uppercase font-mono text-[11px]">
              Role Status
            </div>
            <div className="mt-1 font-semibold text-white flex items-center gap-1.5">
              {checkingAdminRole ? (
                <span>Checking permissions...</span>
              ) : isAdmin ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-red-400" />
                  <span>Authorized Administrator</span>
                </>
              ) : (
                <>
                  <Droplets className="w-4 h-4 text-red-400" />
                  <span>Registered User / Donor</span>
                </>
              )}
            </div>
          </div>
          <div>
            <div className="text-slate-400 uppercase font-mono text-[11px]">
              User ID (UID)
            </div>
            <div className="mt-1 font-mono text-slate-300 break-all">
              {currentUser.uid}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('register-donor')}
            className="px-5 py-3 rounded-xl bg-red-700 hover:bg-red-600 text-white text-xs font-semibold border border-red-500/40 transition-colors"
          >
            Register / Update Donor Profile
          </button>
          <button
            type="button"
            onClick={() => onNavigate('find-blood')}
            className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-semibold border border-white/15 transition-colors"
          >
            Find Blood Donors
          </button>
          <button
            type="button"
            onClick={() => onNavigate('emergency')}
            className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-semibold border border-white/15 transition-colors"
          >
            Emergency Blood Requests
          </button>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-red-950/70 hover:bg-red-900/70 text-red-100 text-xs font-semibold border border-red-500/40 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-red-400" />
              Open Admin Dashboard
            </button>
          ) : (
            <div className="px-4 py-3 rounded-xl bg-black/30 border border-white/10 text-[11px] text-slate-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Admin portal access requires administrator authorization.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
