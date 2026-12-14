import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  registerWithEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGooglePopup,
} from '../lib/firebaseClient';
import { AppView } from '../types/exchange';

interface AuthViewProps {
  initialMode?: 'login' | 'register' | 'reset';
  inviteToken?: string;
  onNavigate: (view: AppView) => void;
}

export function AuthView({
  initialMode = 'login',
  inviteToken,
  onNavigate,
}: AuthViewProps) {
  const { firebaseStatus, adminStatus, firebaseUser, refreshSession } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleAfterSignIn = () => {
    void refreshSession();
    if (inviteToken) {
      onNavigate({ page: 'organization', inviteToken });
    } else {
      onNavigate({ page: 'workspace' });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
        handleAfterSignIn();
      } else if (mode === 'register') {
        if (!displayName.trim()) {
          setErrorMsg('Please enter your full name or display name.');
          setSubmitting(false);
          return;
        }
        if (password.length < 8) {
          setErrorMsg('Password must be at least 8 characters long.');
          setSubmitting(false);
          return;
        }
        await registerWithEmail({ email, password, displayName });
        setInfoMsg(
          'Account created. A verification email has been sent—check your inbox to verify your email for full workspace write privileges.'
        );
        handleAfterSignIn();
      } else {
        await sendPasswordReset(email);
        setInfoMsg('Password reset instructions sent if an account exists for that email.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (submitting) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      await signInWithGooglePopup();
      handleAfterSignIn();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (firebaseUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-navy-900">
            Signed in as {firebaseUser.displayName || firebaseUser.email}
          </h1>
          <p className="text-sm text-slate-600">
            Your Firebase Authentication session is active. Continue to your organization workspace.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleAfterSignIn}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Open Workspace</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'account' })}
              className="px-5 py-2.5 text-sm font-semibold text-navy-900 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Account Settings
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-8rem)] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Institutional Framing Panel */}
        <div className="lg:col-span-5 bg-navy-950 text-white rounded-xl p-8 space-y-6 border border-navy-800">
          <div>
            <p className="text-xs font-semibold text-emerald-400">
              Phase 3.0 · Multi-Tenant Cloud Workspaces
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight mt-1">
              ExchangeMatch™ Cloud Account
            </h1>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Save listing assessments, collaborate across your token project team, manage private due-diligence files, and preserve AI research across sessions.
            </p>
          </div>

          <ul className="space-y-3 text-xs text-slate-300">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Multi-tenant organization isolation with role-based access control (Owner, Admin, Analyst, Member, Viewer).</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Private organization document vault backed by Firebase Storage and server-verified downloads.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Public catalog pages (Explorer, Venue Profiles, Comparison, Methodology) remain accessible without sign-in.</span>
            </li>
          </ul>

          {(!firebaseStatus.configured || (adminStatus && !adminStatus.configured)) && (
            <div className="p-4 rounded-lg bg-navy-900 border border-amber-500/40 space-y-2 text-xs">
              <p className="font-semibold text-amber-300 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Firebase Project Configuration Required</span>
              </p>
              {!firebaseStatus.configured && (
                <p className="text-slate-300 leading-relaxed">
                  Client environment variables missing:{' '}
                  <span className="font-mono text-amber-200">
                    {firebaseStatus.missingKeys.join(', ')}
                  </span>
                  . Add real Firebase project credentials in <code className="font-mono">.env</code> to activate live sign-in.
                </p>
              )}
              {adminStatus && !adminStatus.configured && (
                <p className="text-slate-300 leading-relaxed">
                  Server Admin SDK status: Firebase Admin credentials are not configured on the server yet.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          {inviteToken && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-300 text-xs text-emerald-900">
              <strong>Workspace Invitation Detected:</strong> Sign in or register using the invited email address to accept your organization invitation automatically.
            </div>
          )}

          {/* Mode Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                mode === 'login'
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                mode === 'register'
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('reset');
                setErrorMsg(null);
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                mode === 'reset'
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Reset Password
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-display-name" className="block text-xs font-semibold text-navy-900">
                  Full Name / Display Name
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="block text-xs font-semibold text-navy-900">
                Work Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="founder@project.io"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
              />
            </div>

            {mode !== 'reset' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-navy-900">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={mode === 'register' ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
                />
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900">
                {errorMsg}
              </div>
            )}
            {infoMsg && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !firebaseStatus.configured}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {mode === 'login' && (
                <>
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Signing In...' : 'Sign In with Email'}</span>
                </>
              )}
              {mode === 'register' && (
                <>
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Creating Account...' : 'Create Account & Verify Email'}</span>
                </>
              )}
              {mode === 'reset' && (
                <>
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Sending...' : 'Send Password Reset Email'}</span>
                </>
              )}
            </button>
          </form>

          {mode !== 'reset' && (
            <>
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200" />
                <span className="shrink mx-3 text-xs text-slate-400">or</span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <button
                type="button"
                disabled={submitting || !firebaseStatus.configured}
                onClick={() => void handleGoogleSignIn()}
                className="w-full py-2.5 px-4 text-sm font-semibold text-navy-900 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 border border-slate-300 rounded-lg cursor-pointer"
              >
                Continue with Google
              </button>
            </>
          )}

          <p className="text-xs text-slate-500 text-center">
            By signing up or signing in, you agree to the ExchangeMatch{' '}
            <button
              type="button"
              onClick={() => onNavigate({ page: 'terms' })}
              className="text-emerald-700 hover:underline font-medium cursor-pointer"
            >
              Terms of Service
            </button>{' '}
            and{' '}
            <button
              type="button"
              onClick={() => onNavigate({ page: 'privacy' })}
              className="text-emerald-700 hover:underline font-medium cursor-pointer"
            >
              Privacy Policy
            </button>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
