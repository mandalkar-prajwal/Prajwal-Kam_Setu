import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { KeyRound, LogIn, Shield, Sparkles, UserCheck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { requestPasswordReset } from '../services/dataService';
import type { UserRole } from '../types/database';

export const LoginPage: React.FC = () => {
  const { login, loginDemo } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showForgot, setShowForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const redirectForRole = (role: UserRole) => {
    if (fromPath && !fromPath.startsWith('/login')) {
      navigate(fromPath, { replace: true });
      return;
    }
    if (role === 'admin') navigate('/dashboard/admin', { replace: true });
    else if (role === 'customer') navigate('/dashboard/customer', { replace: true });
    else navigate('/dashboard/worker', { replace: true });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const profile = await login(email, password);
      showToast(`Welcome back, ${profile.fullName}!`, 'success');
      redirectForRole(profile.role);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignIn = async (role: UserRole) => {
    setSubmitting(true);
    setError(null);
    try {
      const profile = await loginDemo(role);
      showToast(`Signed into Demo ${role.toUpperCase()} account (${profile.fullName})`, 'info');
      redirectForRole(profile.role);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const msg = await requestPasswordReset(resetEmail);
      setResetMessage(msg);
      showToast('Password reset request processed.', 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-5">
        {/* Main Login Form */}
        <div className="card-surface p-6 sm:p-8 lg:col-span-3">
          <h1 className="text-2xl font-extrabold text-navy-900">Sign In to KAAM-SETU AI</h1>
          <p className="mt-1 text-sm text-slate-600">
            Access your worker portfolio, customer hiring workspace, or moderation console.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field mt-1"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">Password</label>
                <button
                  type="button"
                  onClick={() => setShowForgot((v) => !v)}
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field mt-1"
                placeholder="Enter your password"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              <LogIn className="h-4 w-4" />
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          {showForgot && (
            <form onSubmit={handleForgotPassword} className="mt-5 rounded-xl border border-slate-200 bg-warm-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
                <KeyRound className="h-3.5 w-3.5 text-emerald-600" />
                Reset Your Password
              </p>
              <div className="mt-2 flex gap-2">
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  className="input-field flex-1"
                  placeholder="Enter account email"
                />
                <button type="submit" className="btn-secondary text-xs">
                  Send Link
                </button>
              </div>
              {resetMessage && <p className="mt-2 text-xs text-emerald-700">{resetMessage}</p>}
            </form>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-5 text-xs text-slate-600">
            <span>New to KAAM-SETU AI?</span>
            <div className="flex gap-3 font-semibold">
              <Link to="/register/worker" className="text-emerald-700 hover:underline">
                Register as Worker
              </Link>
              <span>•</span>
              <Link to="/register/customer" className="text-navy-800 hover:underline">
                Register as Customer
              </Link>
            </div>
          </div>
        </div>

        {/* Clearly Labeled Hackathon Demo Mode Panel */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-700" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
              Demo Mode (Sample Sandbox)
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-amber-900/90">
            For hackathon evaluation, explore full end-to-end flows using these clearly labeled sample accounts
            (password: <code>demo1234</code>).
          </p>

          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemoSignIn('worker')}
              className="flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-white p-3 text-left transition-all hover:border-emerald-400 hover:shadow-sm"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <UserCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-navy-900">Demo Worker Account</p>
                <p className="text-[11px] text-slate-500">Ramesh Kulkarni (Sample) • Electrician</p>
              </div>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemoSignIn('customer')}
              className="flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-white p-3 text-left transition-all hover:border-navy-400 hover:shadow-sm"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-100 text-navy-800">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-navy-900">Demo Customer Account</p>
                <p className="text-[11px] text-slate-500">Ananya Deshmukh (Sample) • Pune</p>
              </div>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemoSignIn('admin')}
              className="flex w-full items-center gap-3 rounded-xl border border-amber-200 bg-white p-3 text-left transition-all hover:border-amber-500 hover:shadow-sm"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                <Shield className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-navy-900">Demo Admin Moderator</p>
                <p className="text-[11px] text-slate-500">Verification &amp; Trust Governance</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
