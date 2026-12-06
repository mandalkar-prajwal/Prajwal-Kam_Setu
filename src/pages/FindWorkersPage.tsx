import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, Grid, Map as MapIcon, MapPin, Search, SlidersHorizontal, Star } from 'lucide-react';
import { AvailabilityBadge, VerificationBadge } from '../components/StatusPill';
import { WorkerMapView } from '../components/WorkerMapView';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { fetchWorkers, toggleShortlistWorker } from '../services/dataService';
import type { WorkerProfile } from '../types/database';
import { PROFESSIONS, formatINR } from '../utils/constants';

const PAGE_SIZE = 6;

export const FindWorkersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [workers, setWorkers] = useState<WorkerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');

  const [query, setQuery] = useState('');
  const [profession, setProfession] = useState(searchParams.get('profession') ?? '');
  const [city, setCity] = useState('');
  const [minExp, setMinExp] = useState(0);
  const [availability, setAvailability] = useState('');
  const [maxRate, setMaxRate] = useState(3000);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<'experience' | 'rate_asc' | 'rating'>('experience');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    fetchWorkers()
      .then(setWorkers)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = workers.filter((w) => {
      if (q) {
        const hay = `${w.fullName} ${w.profession} ${w.city} ${w.locality} ${w.skills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (profession && w.profession.toLowerCase() !== profession.toLowerCase()) return false;
      if (city && !`${w.city} ${w.locality}`.toLowerCase().includes(city.toLowerCase())) return false;
      if (w.experienceYears < minExp) return false;
      if (availability && w.availability !== availability) return false;
      if (w.expectedDailyRate > maxRate) return false;
      if (minRating > 0 && w.ratingAvg < minRating) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rate_asc') return a.expectedDailyRate - b.expectedDailyRate;
      if (sortBy === 'rating') return b.ratingAvg - a.ratingAvg;
      return b.experienceYears - a.experienceYears;
    });
  }, [workers, query, profession, city, minExp, availability, maxRate, minRating, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleShortlist = async (workerId: string) => {
    if (!user || user.role !== 'customer') {
      showToast('Please sign in as a Customer to shortlist workers.', 'info');
      return;
    }
    const added = await toggleShortlistWorker(user.id, workerId);
    showToast(added ? 'Worker added to your shortlist!' : 'Worker removed from shortlist.', 'success');
  };

  const resetFilters = () => {
    setQuery('');
    setProfession('');
    setCity('');
    setMinExp(0);
    setAvailability('');
    setMaxRate(3000);
    setMinRating(0);
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-navy-900">Find Skilled Workers</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search verified tradespeople by skill, city, experience, budget, and live availability.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              viewMode === 'grid' ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              viewMode === 'map' ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            Map View
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card-surface mt-6 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-6">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, skill, locality..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={profession}
            onChange={(e) => {
              setProfession(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="">All Professions</option>
            {PROFESSIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setPage(1);
            }}
            placeholder="City (e.g. Pune)"
            className="input-field"
          />

          <select
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="">Any Availability</option>
            <option value="available">Available Now</option>
            <option value="part_time">Part-Time</option>
            <option value="busy">Busy</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'experience' | 'rate_asc' | 'rating')}
            className="input-field"
          >
            <option value="experience">Sort: Most Experienced</option>
            <option value="rate_asc">Sort: Lowest Daily Rate</option>
            <option value="rating">Sort: Highest Rated</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 font-semibold text-slate-600">
              <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-600" />
              Min Exp:
              <select
                value={minExp}
                onChange={(e) => setMinExp(Number(e.target.value))}
                className="rounded-lg border border-slate-200 px-2 py-1"
              >
                <option value={0}>Any</option>
                <option value={2}>2+ yrs</option>
                <option value={5}>5+ yrs</option>
                <option value={8}>8+ yrs</option>
              </select>
            </label>

            <label className="flex items-center gap-2 font-semibold text-slate-600">
              Max Budget: {formatINR(maxRate)}/day
              <input
                type="range"
                min={500}
                max={3000}
                step={100}
                value={maxRate}
                onChange={(e) => setMaxRate(Number(e.target.value))}
                className="accent-emerald-600"
              />
            </label>

            <label className="flex items-center gap-2 font-semibold text-slate-600">
              Min Rating:
              <select
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="rounded-lg border border-slate-200 px-2 py-1"
              >
                <option value={0}>Any</option>
                <option value={4}>4.0+ Stars</option>
                <option value={4.5}>4.5+ Stars</option>
              </select>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-500">{filtered.length} worker(s) found</span>
            <button type="button" onClick={resetFilters} className="font-semibold text-emerald-700 hover:underline">
              {t('common.reset')}
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="mt-6">
        {loading ? (
          <div className="grid gap-6 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card-surface p-12 text-center">
            <p className="text-lg font-bold text-navy-900">No workers match these filters</p>
            <p className="mt-1 text-sm text-slate-600">
              Try clearing city or budget constraints to view more skilled professionals.
            </p>
            <button type="button" onClick={resetFilters} className="btn-primary mt-4">
              Reset Search Filters
            </button>
          </div>
        ) : viewMode === 'map' ? (
          <WorkerMapView workers={filtered} />
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {paginated.map((w) => (
                <div key={w.id} className="card-surface flex flex-col justify-between p-5 hover:shadow-card-hover">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            w.avatarUrl ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(w.fullName)}&background=0D9468&color=fff`
                          }
                          alt={w.fullName}
                          className="h-14 w-14 rounded-2xl border border-slate-200 object-cover"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-bold text-navy-900">{w.fullName}</h3>
                          </div>
                          <p className="text-xs font-semibold text-emerald-700">
                            {w.profession} • {w.experienceYears} yrs exp
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                            <MapPin className="h-3 w-3" />
                            {w.locality ? `${w.locality}, ` : ''}
                            {w.city}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleShortlist(w.id)}
                        title="Shortlist worker"
                        className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:border-emerald-300 hover:text-emerald-700"
                      >
                        <Bookmark className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <VerificationBadge status={w.verificationStatus} />
                      <AvailabilityBadge availability={w.availability} />
                      {w.isSample && (
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          SAMPLE
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {w.skills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-navy-800"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>

                    {w.reviewCount > 0 && (
                      <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        <span>{w.ratingAvg.toFixed(1)}</span>
                        <span className="text-slate-400">({w.reviewCount} review{w.reviewCount > 1 ? 's' : ''})</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <div>
                      <span className="text-base font-extrabold text-navy-900">{formatINR(w.expectedDailyRate)}</span>
                      <span className="text-xs text-slate-500">/day</span>
                    </div>
                    <div className="flex gap-2">
                      <Link to={`/workers/${w.workerCode}`} className="btn-outline px-3 py-2 text-xs">
                        {t('common.viewProfile')}
                      </Link>
                      <Link
                        to={user?.role === 'customer' ? '/dashboard/customer' : `/workers/${w.workerCode}`}
                        className="btn-primary px-3 py-2 text-xs"
                      >
                        Hire
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="btn-outline px-3 py-1.5 text-xs"
                >
                  Previous
                </button>
                <span className="text-xs font-semibold text-slate-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-outline px-3 py-1.5 text-xs"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
