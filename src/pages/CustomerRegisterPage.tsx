import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { registerCustomer } from '../services/dataService';

export const CustomerRegisterPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const { language } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState<'homeowner' | 'contractor' | 'business'>('homeowner');
  const [companyName, setCompanyName] = useState('');
  const [city, setCity] = useState('Pune');
  const [state, setState] = useState('Maharashtra');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await registerCustomer({
        fullName,
        phone,
        email,
        password,
        accountType,
        companyName,
        city,
        state,
        address,
        preferredLanguage: language,
      });
      await refreshUser();
      showToast('Customer account created successfully!', 'success');
      navigate('/dashboard/customer', { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card-surface p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900">Customer Registration</h1>
            <p className="text-xs text-slate-600">
              Post jobs, discover verified tradespeople, and use AI Smart Matching.
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-field mt-1"
                placeholder="e.g. Ananya Deshmukh"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Mobile Number *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-field mt-1"
                placeholder="+91 98XXXXXXXX"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Email Address *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Password (min 8 chars) *</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Account Type</label>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as 'homeowner' | 'contractor' | 'business')}
                className="input-field mt-1"
              >
                <option value="homeowner">Homeowner / Individual</option>
                <option value="contractor">Contractor</option>
                <option value="business">Business / Facility</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Company / Residence Name</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="input-field mt-1"
                placeholder="Optional"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">State *</label>
              <input
                type="text"
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="input-field mt-1"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">Address / Site Locality</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="input-field mt-1"
              placeholder="e.g. Baner Road, Pune"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <Link to="/login" className="text-xs font-semibold text-emerald-700 hover:underline">
              Already have an account? Login
            </Link>
            <button type="submit" disabled={submitting} className="btn-secondary px-6 py-3">
              {submitting ? 'Creating Account...' : 'Create Customer Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
