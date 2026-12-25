import React, { Suspense, useState } from 'react';
import { ArrowLeft, ArrowRight, Mail, User } from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { useAuth } from '../utils/authContext';
import {
  AuthButton,
  AuthCard,
  AuthError,
  AuthInput,
  AuthLayout,
  AuthLoading,
  AuthSuccess,
  AuthTabs,
  getPasswordStrength,
  PasswordInput,
} from './auth';

const LazySalesIntelligenceCore = React.lazy(() =>
  import('./three/SalesIntelligenceCore').then((m) => ({ default: m.SalesIntelligenceCore }))
);

type AuthMode = 'login' | 'register' | 'forgot';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HAS_GOOGLE_AUTH = Boolean(firebaseConfig.oAuthClientId || firebaseConfig.authDomain);

const AUTH_TAB_OPTIONS: { value: 'login' | 'register'; label: string }[] = [
  { value: 'login', label: 'Sign In' },
  { value: 'register', label: 'Create Account' },
];

export const AuthScreen: React.FC = () => {
  const {
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    requestPasswordReset,
    authBusy,
    emailPasswordNotice,
    sessionNotice,
    clearSessionNotice,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setSuccess(null);
    setFieldErrors({});
    clearSessionNotice();
  };

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authBusy) return;
    setError(null);
    setSuccess(null);
    clearSessionNotice();

    const nextFieldErrors: Record<string, string> = {};
    const cleanEmail = email.trim();

    if (!EMAIL_RE.test(cleanEmail)) {
      nextFieldErrors.email = 'Enter a valid email address.';
    }

    if (mode === 'forgot') {
      if (Object.keys(nextFieldErrors).length > 0) {
        setFieldErrors(nextFieldErrors);
        setError('Please enter a valid email address to receive a reset link.');
        return;
      }
      setFieldErrors({});
      const res = await requestPasswordReset(cleanEmail);
      if (res.ok) {
        setSuccess(
          'Password reset instructions have been sent. Check your inbox for a secure recovery link.'
        );
      } else {
        setError(res.error || 'Could not send reset email.');
      }
      return;
    }

    if (mode === 'login') {
      if (!password) {
        nextFieldErrors.password = 'Enter your password.';
      }
      if (Object.keys(nextFieldErrors).length > 0) {
        setFieldErrors(nextFieldErrors);
        setError('Please check the highlighted fields and try again.');
        return;
      }
      setFieldErrors({});
      const res = await loginWithEmail({ email: cleanEmail, password, rememberMe });
      if (!res.ok) {
        setError(res.error || 'Sign-in failed. Please try again.');
      }
      return;
    }

    // Registration validation
    if (fullName.trim().length < 2) {
      nextFieldErrors.fullName = 'Enter your full name (at least 2 characters).';
    }
    const strength = getPasswordStrength(password);
    if (!strength.isStrong) {
      nextFieldErrors.password =
        'Use 8+ characters including uppercase, lowercase, and a number.';
    }
    if (password !== confirmPassword) {
      nextFieldErrors.confirmPassword = 'Passwords do not match.';
    }
    if (!acceptTerms) {
      nextFieldErrors.terms = 'Accept the Terms of Use and Privacy Notice to continue.';
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError('Please review the highlighted fields before creating your account.');
      return;
    }

    setFieldErrors({});
    const res = await registerWithEmail({
      fullName: fullName.trim(),
      email: cleanEmail,
      password,
      rememberMe,
    });
    if (!res.ok) {
      setError(res.error || 'Could not create your account.');
    } else if (res.verificationSent) {
      setSuccess('Account created. A verification email has been sent to your inbox.');
    }
  };

  const handleGoogle = async () => {
    if (authBusy) return;
    setError(null);
    setSuccess(null);
    setFieldErrors({});
    clearSessionNotice();
    const res = await loginWithGoogle();
    if (!res.ok) {
      setError(res.error || 'Google sign-in failed.');
    }
  };

  const activeError = error || sessionNotice;

  const salesVisual = (
    <div className="relative w-full h-[290px] xl:h-[330px] rounded-2xl border border-white/[0.09] bg-gradient-to-br from-[#0A1329]/85 via-[#070E1F]/90 to-[#111530]/85 overflow-hidden shadow-[0_24px_64px_-20px_rgba(2,6,23,0.9),inset_0_1px_0_rgba(255,255,255,0.12)]">
      {/* Subtle electric-cyan + violet chamber wash */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 28% 22%, rgba(56,189,248,0.16), transparent 54%), radial-gradient(circle at 76% 74%, rgba(124,58,237,0.16), transparent 52%)',
        }}
        aria-hidden="true"
      />
      <Suspense
        fallback={
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-16 h-16 rounded-2xl border border-[#38BDF8]/30 bg-[#0D1A33]/70 animate-pulse" />
          </div>
        }
      >
        <LazySalesIntelligenceCore tier="balanced" isDark={true} score={84} />
      </Suspense>
    </div>
  );

  return (
    <AuthLayout visual={salesVisual}>
      <div className="space-y-1.5">
        <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.025em] text-[#F8FAFC]">
          {mode === 'login'
            ? 'Welcome back'
            : mode === 'register'
            ? 'Create your account'
            : 'Recover your password'}
        </h2>
        <p className="text-[13px] text-[#94A3B8] leading-relaxed">
          {mode === 'login'
            ? 'Sign in to access your private sales training workspace.'
            : mode === 'register'
            ? 'Start practicing voice calls, DM setting, and enterprise deals.'
            : 'Enter your account email and we will send a secure reset link.'}
        </p>
      </div>

      <AuthCard className="space-y-5">
        {mode !== 'forgot' && (
          <AuthTabs
            options={AUTH_TAB_OPTIONS}
            value={mode}
            onChange={(next) => switchMode(next)}
            disabled={authBusy}
          />
        )}

        {activeError && <AuthError message={activeError} />}
        {success && <AuthSuccess message={success} />}

        {emailPasswordNotice && (
          <div
            role="note"
            className="p-3.5 rounded-xl bg-amber-500/12 border border-amber-400/30 text-[11px] text-amber-200 leading-relaxed"
          >
            Enable <strong>Email/Password</strong> in Firebase Console → Authentication → Sign-in
            method, or continue with Google below.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {mode === 'register' && (
            <AuthInput
              id="auth-name"
              type="text"
              label="Full Name"
              autoComplete="name"
              icon={<User className="w-4 h-4" />}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                clearFieldError('fullName');
              }}
              placeholder="Alex Mercer"
              error={fieldErrors.fullName}
              disabled={authBusy}
              required
            />
          )}

          <AuthInput
            id="auth-email"
            type="email"
            label="Email Address"
            autoComplete="email"
            icon={<Mail className="w-4 h-4" />}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError('email');
            }}
            placeholder="you@company.com"
            error={fieldErrors.email}
            disabled={authBusy}
            required
          />

          {mode !== 'forgot' && (
            <PasswordInput
              id="auth-password"
              label="Password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearFieldError('password');
              }}
              placeholder={mode === 'login' ? 'Enter your password' : 'Create a strong password'}
              showStrength={mode === 'register'}
              error={fieldErrors.password}
              disabled={authBusy}
              labelRight={
                mode === 'login' ? (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-[11px] font-medium text-[#38BDF8] hover:text-[#7DD3FC] transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                ) : undefined
              }
              required
            />
          )}

          {mode === 'register' && (
            <PasswordInput
              id="auth-confirm"
              label="Confirm Password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                clearFieldError('confirmPassword');
              }}
              placeholder="Re-enter your password"
              error={fieldErrors.confirmPassword}
              disabled={authBusy}
              required
            />
          )}

          {mode !== 'forgot' && (
            <label className="flex items-center gap-2.5 text-xs text-[#94A3B8] hover:text-[#CBD5E1] transition-colors cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={authBusy}
                className="w-3.5 h-3.5 rounded border-white/20 bg-[#070C18] accent-[#38BDF8] cursor-pointer"
              />
              <span>Remember me on this device</span>
            </label>
          )}

          {mode === 'register' && (
            <div className="space-y-1">
              <label className="flex items-start gap-2.5 text-[11px] text-[#94A3B8] leading-relaxed cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => {
                    setAcceptTerms(e.target.checked);
                    clearFieldError('terms');
                  }}
                  disabled={authBusy}
                  className="mt-0.5 w-3.5 h-3.5 rounded border-white/20 bg-[#070C18] accent-[#38BDF8] cursor-pointer"
                />
                <span>I accept the Terms of Use and Privacy Notice.</span>
              </label>
              {fieldErrors.terms && (
                <p className="text-[11px] text-rose-300 pl-6">{fieldErrors.terms}</p>
              )}
            </div>
          )}

          <AuthButton
            type="submit"
            variant="primary"
            loading={authBusy}
            iconRight={<ArrowRight className="w-4 h-4" />}
          >
            {mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : 'Send Reset Link'}
          </AuthButton>

          {authBusy && (
            <AuthLoading
              label={
                mode === 'login'
                  ? 'Verifying credentials…'
                  : mode === 'register'
                  ? 'Creating your workspace…'
                  : 'Sending recovery email…'
              }
            />
          )}
        </form>

        {mode !== 'forgot' && HAS_GOOGLE_AUTH && (
          <>
            <div className="relative flex items-center gap-3">
              <div className="flex-1 border-t border-white/[0.08]" />
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#64748B]">
                or
              </span>
              <div className="flex-1 border-t border-white/[0.08]" />
            </div>

            <AuthButton
              type="button"
              variant="secondary"
              onClick={handleGoogle}
              disabled={authBusy}
              icon={
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              }
            >
              Continue with Google
            </AuthButton>
          </>
        )}

        {mode === 'forgot' && (
          <AuthButton
            type="button"
            variant="ghost"
            onClick={() => switchMode('login')}
            disabled={authBusy}
            icon={<ArrowLeft className="w-3.5 h-3.5" />}
          >
            Back to Sign In
          </AuthButton>
        )}
      </AuthCard>
    </AuthLayout>
  );
};
