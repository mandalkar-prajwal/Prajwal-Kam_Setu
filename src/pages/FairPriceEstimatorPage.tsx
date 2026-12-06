import React, { useMemo, useState } from 'react';
import { Calculator, Info, IndianRupee } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { PROFESSIONS, formatINR } from '../utils/constants';

const BASE_DAILY_RATES: Record<string, [number, number]> = {
  Electrician: [750, 1100],
  Plumber: [750, 1050],
  Carpenter: [850, 1250],
  Mason: [800, 1150],
  Painter: [650, 950],
  Welder: [850, 1200],
  'Construction Worker': [550, 800],
  Mechanic: [750, 1100],
  'AC Technician': [850, 1300],
  'Tile Setter': [850, 1200],
};

export const FairPriceEstimatorPage: React.FC = () => {
  const { t } = useLanguage();
  const [workType, setWorkType] = useState<string>('Electrician');
  const [cityTier, setCityTier] = useState<'metro' | 'tier2' | 'town'>('metro');
  const [workSize, setWorkSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [durationDays, setDurationDays] = useState<number>(2);
  const [complexity, setComplexity] = useState<'standard' | 'moderate' | 'complex'>('moderate');
  const [workersCount, setWorkersCount] = useState<number>(1);

  const estimate = useMemo(() => {
    const [baseMin, baseMax] = BASE_DAILY_RATES[workType] ?? [700, 1000];
    const tierFactor = cityTier === 'metro' ? 1.15 : cityTier === 'tier2' ? 1.0 : 0.85;
    const complexityFactor = complexity === 'complex' ? 1.25 : complexity === 'moderate' ? 1.1 : 1.0;
    const sizeBonus = workSize === 'large' ? 1.12 : workSize === 'medium' ? 1.05 : 1.0;

    const perDayMin = Math.round(baseMin * tierFactor * complexityFactor);
    const perDayMax = Math.round(baseMax * tierFactor * complexityFactor * sizeBonus);

    const labourMin = perDayMin * durationDays * workersCount;
    const labourMax = perDayMax * durationDays * workersCount;
    const safetyToolAllowance = Math.round(labourMin * 0.08);

    return {
      perDayMin,
      perDayMax,
      totalMin: labourMin + safetyToolAllowance,
      totalMax: labourMax + safetyToolAllowance,
      safetyToolAllowance,
    };
  }, [workType, cityTier, workSize, durationDays, complexity, workersCount]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <Calculator className="h-3.5 w-3.5" />
          Transparent Labour Estimation Tool
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-navy-900">{t('estimator.title')}</h1>
        <p className="mt-2 text-sm text-slate-600">
          Plan fair labour budgets before posting a job. Calculations exclude hardware/raw material purchases unless
          agreed directly with the worker.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        {/* Inputs */}
        <div className="card-surface space-y-5 p-6 lg:col-span-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600">Type of Work</label>
              <select
                value={workType}
                onChange={(e) => setWorkType(e.target.value)}
                className="input-field mt-1.5"
              >
                {PROFESSIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Location Tier</label>
              <select
                value={cityTier}
                onChange={(e) => setCityTier(e.target.value as 'metro' | 'tier2' | 'town')}
                className="input-field mt-1.5"
              >
                <option value="metro">Metro / Tier-1 (Mumbai, Pune, Delhi, BLR)</option>
                <option value="tier2">Tier-2 City (Nashik, Nagpur, Jaipur, Indore)</option>
                <option value="town">Town / Semi-Urban</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Work Size / Scope</label>
              <select
                value={workSize}
                onChange={(e) => setWorkSize(e.target.value as 'small' | 'medium' | 'large')}
                className="input-field mt-1.5"
              >
                <option value="small">Small Repair / Single Point</option>
                <option value="medium">Medium (1–2 Rooms / Partial Setup)</option>
                <option value="large">Large (Full Home / Commercial Site)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Work Complexity</label>
              <select
                value={complexity}
                onChange={(e) => setComplexity(e.target.value as 'standard' | 'moderate' | 'complex')}
                className="input-field mt-1.5"
              >
                <option value="standard">Standard Routine Work</option>
                <option value="moderate">Moderate Technical Fitting</option>
                <option value="complex">Complex / Specialized Diagnostics</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Estimated Duration (Days)</label>
              <input
                type="number"
                min={1}
                max={90}
                value={durationDays}
                onChange={(e) => setDurationDays(Math.max(1, Number(e.target.value)))}
                className="input-field mt-1.5"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600">Workers Required</label>
              <input
                type="number"
                min={1}
                max={20}
                value={workersCount}
                onChange={(e) => setWorkersCount(Math.max(1, Number(e.target.value)))}
                className="input-field mt-1.5"
              />
            </div>
          </div>
        </div>

        {/* Output Breakdown */}
        <div className="card-surface flex flex-col justify-between bg-gradient-to-br from-navy-950 to-navy-900 p-6 text-white lg:col-span-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">Indicative Labour Estimate</p>
            <div className="mt-3 flex items-baseline gap-2">
              <IndianRupee className="h-6 w-6 text-emerald-400" />
              <span className="text-3xl font-extrabold">
                {formatINR(estimate.totalMin)} – {formatINR(estimate.totalMax)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              For {workersCount} {workType}(s) over {durationDays} day(s)
            </p>

            <div className="mt-6 space-y-2.5 border-t border-white/15 pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-300">Indicative Daily Rate / Worker</span>
                <span className="font-semibold">
                  {formatINR(estimate.perDayMin)} – {formatINR(estimate.perDayMax)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Estimated Tools/Travel Buffer (~8%)</span>
                <span className="font-semibold">{formatINR(estimate.safetyToolAllowance)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Complexity Factor</span>
                <span className="font-semibold capitalize">{complexity}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-100">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <p>{t('estimator.disclaimer')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
