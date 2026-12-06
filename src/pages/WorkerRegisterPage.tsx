import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mic, Plus, Sparkles, Upload, UserCheck, X } from 'lucide-react';
import { VoiceOnboardingModal } from '../components/VoiceOnboardingModal';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { registerWorker } from '../services/dataService';
import type { AvailabilityStatus, VoiceProfileExtraction } from '../types/database';
import { INDIAN_CITIES, LANGUAGES_LIST, PROFESSIONS, validateImageFile } from '../utils/constants';

export const WorkerRegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  const { language } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [voiceModalOpen, setVoiceModalOpen] = useState(searchParams.get('voice') === '1');
  const [voiceFilledNotice, setVoiceFilledNotice] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profession, setProfession] = useState<string>(PROFESSIONS[0]);
  const [skills, setSkills] = useState<string[]>(['House Wiring']);
  const [skillInput, setSkillInput] = useState('');
  const [experienceYears, setExperienceYears] = useState<number>(3);
  const [city, setCity] = useState('Pune');
  const [state, setState] = useState('Maharashtra');
  const [locality, setLocality] = useState('');
  const [preferredWorkLocation, setPreferredWorkLocation] = useState('');
  const [availability, setAvailability] = useState<AvailabilityStatus>('available');
  const [expectedDailyRate, setExpectedDailyRate] = useState<number>(800);
  const [languagesKnown, setLanguagesKnown] = useState<string[]>(['Hindi', 'English']);
  const [bio, setBio] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const matchedCity = INDIAN_CITIES.find((c) => c.city.toLowerCase() === city.toLowerCase());
    if (matchedCity) setState(matchedCity.state);
  }, [city]);

  const handleVoiceConfirm = (data: VoiceProfileExtraction) => {
    if (data.fullName) setFullName(data.fullName);
    if (data.profession) setProfession(data.profession);
    if (data.skills.length) setSkills(data.skills);
    setExperienceYears(data.experienceYears);
    if (data.city) setCity(data.city);
    if (data.state) setState(data.state);
    if (data.locality) setLocality(data.locality);
    if (data.expectedDailyRate) setExpectedDailyRate(data.expectedDailyRate);
    if (data.languagesKnown.length) setLanguagesKnown(data.languagesKnown);
    if (data.bio) setBio(data.bio);
    setVoiceFilledNotice(true);
    showToast('Voice details loaded! Please review, add email/password, and submit.', 'info');
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file, 2);
    if (err) {
      showToast(err, 'error');
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const addSkill = () => {
    const clean = skillInput.trim();
    if (!clean) return;
    if (!skills.includes(clean)) setSkills((prev) => [...prev, clean]);
    setSkillInput('');
  };

  const toggleLanguage = (lang: string) => {
    setLanguagesKnown((prev) => (prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Full Name must be at least 2 characters.');
      return;
    }
    if (!/^[+\d\s-]{8,15}$/.test(phone.trim())) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (skills.length === 0) {
      setError('Please add at least one skill.');
      return;
    }

    setSubmitting(true);
    try {
      const { worker } = await registerWorker({
        fullName,
        phone,
        email,
        password,
        profession,
        skills,
        experienceYears,
        city,
        state,
        locality,
        preferredWorkLocation: preferredWorkLocation || city,
        availability,
        expectedDailyRate,
        languagesKnown,
        bio,
        avatarFile,
        preferredLanguage: language,
      });
      await refreshUser();
      showToast(`Welcome! Your Worker ID is ${worker.workerCode}.`, 'success');
      navigate('/dashboard/worker', { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      {/* AI Voice Onboarding Banner */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-gradient-to-r from-navy-900 to-emerald-900 p-6 text-white shadow-lg">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
            <Sparkles className="h-3.5 w-3.5" />
            AI Voice-to-Profile
          </span>
          <h2 className="text-lg font-bold">Prefer speaking instead of typing?</h2>
          <p className="text-xs text-slate-200">
            Speak in Marathi, Hindi, or English — AI extracts your profile for you to review &amp; confirm.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setVoiceModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-emerald-400"
        >
          <Mic className="h-4 w-4" />
          Start Voice Onboarding
        </button>
      </div>

      <div className="card-surface p-6 sm:p-8">
        <div className="border-b border-slate-100 pb-4">
          <h1 className="text-2xl font-extrabold text-navy-900">Worker Registration</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create your professional digital identity, showcase work photos, and receive a unique QR Worker ID.
          </p>
        </div>

        {voiceFilledNotice && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
            Voice extraction applied! Please verify every field below and enter your email, mobile number, and password
            to save your account.
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Profile Photo */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-warm-50">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Profile preview" className="h-full w-full object-cover" />
              ) : (
                <UserCheck className="h-8 w-8 text-slate-400" />
              )}
            </div>
            <div>
              <label className="btn-outline cursor-pointer text-xs">
                <Upload className="h-3.5 w-3.5" />
                Upload Profile Photo (Optional)
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />
              </label>
              <p className="mt-1 text-[11px] text-slate-500">JPG, PNG, or WEBP up to 2 MB.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600">Full Name *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input-field mt-1"
                placeholder="e.g. Ramesh Kulkarni"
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
                placeholder="name@example.com"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Password (min 8 characters) *</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field mt-1"
                placeholder="Create a strong password"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Primary Profession *</label>
              <select
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                className="input-field mt-1"
              >
                {PROFESSIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Experience (Years) *</label>
              <input
                type="number"
                min={0}
                max={60}
                required
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value))}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">City *</label>
              <input
                list="indian-cities"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="input-field mt-1"
              />
              <datalist id="indian-cities">
                {INDIAN_CITIES.map((c) => (
                  <option key={c.city} value={c.city} />
                ))}
              </datalist>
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
            <div>
              <label className="text-xs font-semibold text-slate-600">Area / Locality *</label>
              <input
                type="text"
                required
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="input-field mt-1"
                placeholder="e.g. Kothrud, Andheri West"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Preferred Work Location</label>
              <input
                type="text"
                value={preferredWorkLocation}
                onChange={(e) => setPreferredWorkLocation(e.target.value)}
                className="input-field mt-1"
                placeholder="e.g. Pune & PCMC"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Availability *</label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)}
                className="input-field mt-1"
              >
                <option value="available">Available Now</option>
                <option value="part_time">Part-Time</option>
                <option value="busy">Currently Busy</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Expected Daily Labour Charge (₹) *</label>
              <input
                type="number"
                min={200}
                max={10000}
                required
                value={expectedDailyRate}
                onChange={(e) => setExpectedDailyRate(Number(e.target.value))}
                className="input-field mt-1"
              />
            </div>
          </div>

          {/* Skills Tag Builder */}
          <div>
            <label className="text-xs font-semibold text-slate-600">Skills *</label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                className="input-field flex-1"
                placeholder="Type a skill (e.g. MCB Panel, Inverter Setup) and click Add"
              />
              <button type="button" onClick={addSkill} className="btn-outline">
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {skills.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200"
                >
                  {s}
                  <button
                    type="button"
                    onClick={() => setSkills((prev) => prev.filter((item) => item !== s))}
                    aria-label={`Remove ${s}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Languages */}
          <div>
            <label className="text-xs font-semibold text-slate-600">Languages Known</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {LANGUAGES_LIST.map((lang) => {
                const active = languagesKnown.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-navy-800 bg-navy-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bio */}
          <div>
            <label className="text-xs font-semibold text-slate-600">Short Professional Description</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="input-field mt-1"
              placeholder="Briefly describe your experience, tools you use, and types of projects you specialize in..."
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <p className="text-xs text-slate-500">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
                Sign in here
              </Link>
            </p>
            <button type="submit" disabled={submitting} className="btn-primary px-7 py-3">
              {submitting ? 'Creating Worker Profile...' : 'Create Worker Profile & Generate ID'}
            </button>
          </div>
        </form>
      </div>

      <VoiceOnboardingModal
        isOpen={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        onConfirmExtracted={handleVoiceConfirm}
      />
    </div>
  );
};
