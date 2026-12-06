import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Globe, LayoutDashboard, LogOut, Menu, Shield, Sparkles, UserCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import type { AppLanguage } from '../types/database';
import { NotificationBell } from '../components/NotificationBell';

export const MainLayout: React.FC = () => {
  const { user, isDemoSession, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'admin'
      ? '/dashboard/admin'
      : user?.role === 'customer'
        ? '/dashboard/customer'
        : '/dashboard/worker';

  const navLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/workers', label: t('nav.findWorkers') },
    { to: '/jobs', label: t('nav.browseJobs') },
    { to: '/fair-price', label: t('nav.fairPrice') },
    { to: '/how-it-works', label: t('nav.howItWorks') },
    { to: '/about', label: t('nav.about') },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-warm-50">
      {/* Top Demo/Sandbox Notice Bar */}
      {isDemoSession && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs font-medium text-amber-900">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            <strong>Demo Sandbox Mode:</strong> Sample profiles &amp; data are clearly labeled. Configure Supabase env
            vars in <code>.env.local</code> for live cloud database persistence.
          </span>
        </div>
      )}

      {/* Main Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="KAAM-SETU AI" className="h-9 w-9 rounded-xl shadow-sm" />
            <div className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight text-navy-900">
                KAAM-SETU <span className="text-emerald-600">AI</span>
              </span>
              <span className="hidden text-[10px] font-semibold tracking-wide text-slate-500 sm:block">
                Har Hunar Ki Pehchaan
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1.5">
              <Globe className="h-3.5 w-3.5 text-emerald-600" />
              <select
                aria-label="Select Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="bg-transparent text-xs font-semibold text-navy-900 focus:outline-none"
              >
                <option value="en">EN</option>
                <option value="hi">हिंदी</option>
                <option value="mr">मराठी</option>
              </select>
            </div>

            {user ? (
              <div className="hidden items-center gap-2 md:flex">
                <NotificationBell />
                <Link to={dashboardPath} className="btn-secondary px-3.5 py-2 text-xs">
                  {user.role === 'admin' ? (
                    <Shield className="h-3.5 w-3.5" />
                  ) : (
                    <LayoutDashboard className="h-3.5 w-3.5" />
                  )}
                  {t('nav.dashboard')}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title={t('nav.logout')}
                  className="btn-outline px-3 py-2 text-xs"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Link to="/login" className="btn-outline px-3.5 py-2 text-xs">
                  {t('nav.login')}
                </Link>
                <Link to="/register/worker" className="btn-primary px-3.5 py-2 text-xs">
                  <UserCheck className="h-3.5 w-3.5" />
                  {t('nav.joinWorker')}
                </Link>
              </div>
            )}

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle mobile menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-navy-900 lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 lg:hidden">
            <div className="flex flex-col gap-1">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      isActive ? 'bg-emerald-50 text-emerald-700' : 'text-navy-800 hover:bg-slate-50'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <NavLink
                to="/contact"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-navy-800 hover:bg-slate-50"
              >
                {t('nav.contact')}
              </NavLink>
            </div>
            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
              {user ? (
                <>
                  <Link
                    to={dashboardPath}
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary w-full justify-center"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    {t('nav.dashboard')} ({user.role})
                  </Link>
                  <button type="button" onClick={handleLogout} className="btn-outline w-full justify-center">
                    <LogOut className="h-4 w-4" />
                    {t('nav.logout')}
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-outline w-full">
                    {t('nav.login')}
                  </Link>
                  <Link to="/register/worker" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                    {t('nav.joinWorker')}
                  </Link>
                  <Link to="/register/customer" onClick={() => setMobileOpen(false)} className="btn-secondary w-full">
                    {t('nav.hireWorker')}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-navy-800 bg-navy-950 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <img src="/favicon.svg" alt="KAAM-SETU AI" className="h-8 w-8 rounded-lg" />
              <span className="text-lg font-extrabold text-white">
                KAAM-SETU <span className="text-emerald-400">AI</span>
              </span>
            </div>
            <p className="text-xs font-semibold text-emerald-300">{t('brand.slogan')}</p>
            <p className="text-xs leading-relaxed text-slate-400">
              AI-powered digital identity, QR skill cards, work portfolios, and fair employment connections for India’s
              skilled workforce.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/workers" className="hover:text-emerald-300">
                  Find Skilled Workers
                </Link>
              </li>
              <li>
                <Link to="/jobs" className="hover:text-emerald-300">
                  Browse Jobs
                </Link>
              </li>
              <li>
                <Link to="/fair-price" className="hover:text-emerald-300">
                  Fair Price Estimator
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-emerald-300">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Get Started</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/register/worker" className="hover:text-emerald-300">
                  Worker Registration
                </Link>
              </li>
              <li>
                <Link to="/register/customer" className="hover:text-emerald-300">
                  Customer Registration
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-emerald-300">
                  Account Login &amp; Demo
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-emerald-300">
                  About KAAM-SETU
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Trust &amp; Support</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/contact" className="hover:text-emerald-300">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-emerald-300">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-emerald-300">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li className="pt-1 text-xs text-slate-400">Support: support@kaamsetu.in</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} KAAM-SETU AI. Built for India’s Skilled Workforce. Sample demo metrics &amp;
          profiles are explicitly labeled where shown.
        </div>
      </footer>
    </div>
  );
};
