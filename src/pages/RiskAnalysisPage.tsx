import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, CheckCircle2, RotateCcw } from 'lucide-react';
import { analyzeFloodRisk, RISK_COLORS } from '../lib/floodModel';
import type { RiskAnalysisResult, RiskInput } from '../lib/floodModel';
import { submitRiskAnalysis } from '../lib/api';
import { RiskLabel } from '../components/RiskLabel';

const DEFAULT_INPUT: RiskInput = {
  rainfallMm: 145,
  waterLevelM: 7.4,
  soilMoisturePct: 80,
  populationDensity: 5400,
  drainageCapacity: 45,
  elevationM: 24,
  floodHistory: 6,
};

const PRESETS: Array<{ label: string; values: RiskInput }> = [
  {
    label: 'Dry Baseline',
    values: {
      rainfallMm: 28,
      waterLevelM: 2.2,
      soilMoisturePct: 32,
      populationDensity: 1800,
      drainageCapacity: 82,
      elevationM: 68,
      floodHistory: 1,
    },
  },
  {
    label: 'Urban Monsoon',
    values: {
      rainfallMm: 165,
      waterLevelM: 6.8,
      soilMoisturePct: 78,
      populationDensity: 12400,
      drainageCapacity: 32,
      elevationM: 34,
      floodHistory: 6,
    },
  },
  {
    label: 'Extreme Delta',
    values: {
      rainfallMm: 235,
      waterLevelM: 10.6,
      soilMoisturePct: 95,
      populationDensity: 6800,
      drainageCapacity: 24,
      elevationM: 7,
      floodHistory: 9,
    },
  },
];

function RiskGauge({ score, level }: { score: number; level: RiskAnalysisResult['level'] }) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 84;
  const circumference = Math.PI * radius; // semicircle arc
  const dashOffset = circumference * (1 - clamped / 100);
  const strokeColor = RISK_COLORS[level];

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <svg viewBox="0 0 220 128" className="w-full max-w-[260px]" role="img" aria-label={`Flood risk gauge showing ${score.toFixed(1)} out of 100 (${level})`}>
        {/* Background track */}
        <path
          d="M 26 108 A 84 84 0 0 1 194 108"
          fill="none"
          stroke="rgba(148,163,184,0.18)"
          strokeWidth="16"
          strokeLinecap="round"
        />
        {/* Active arc */}
        <path
          d="M 26 108 A 84 84 0 0 1 194 108"
          fill="none"
          stroke={strokeColor}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 400ms cubic-bezier(0.16, 1, 0.3, 1), stroke 250ms ease' }}
        />
        <text x="110" y="88" textAnchor="middle" fill="#f8fafc" fontSize="34" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
          {clamped.toFixed(1)}
        </text>
        <text x="110" y="109" textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily="DM Sans, sans-serif">
          Risk Score / 100
        </text>
      </svg>
      <div className="mt-1 flex items-center gap-3 text-xs">
        <RiskLabel level={level} className="text-sm font-semibold" />
        <span className="text-slate-400">·</span>
        <span className="font-mono text-slate-200 tabular-nums">{Math.round(clamped)}% Index</span>
      </div>
      <div className="mt-4 w-full max-w-[260px] flex justify-between text-[11px] text-slate-400">
        <span>0 Low</span>
        <span>30 Mod</span>
        <span>55 High</span>
        <span>75+ Crit</span>
      </div>
    </div>
  );
}

export function RiskAnalysisPage() {
  const [input, setInput] = useState<RiskInput>(DEFAULT_INPUT);
  const [result, setResult] = useState<RiskAnalysisResult>(() => analyzeFloodRisk(DEFAULT_INPUT));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const updateField = (key: keyof RiskInput, raw: string) => {
    const val = raw === '' ? 0 : Number(raw);
    if (!Number.isFinite(val)) return;
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (input.rainfallMm < 0 || input.rainfallMm > 500) {
      setError('Rainfall intensity must be between 0 and 500 mm.');
      return;
    }
    if (input.waterLevelM < 0 || input.waterLevelM > 30) {
      setError('River water level must be between 0 and 30 meters.');
      return;
    }
    if (input.soilMoisturePct < 0 || input.soilMoisturePct > 100) {
      setError('Soil moisture percentage must be between 0 and 100.');
      return;
    }
    if (input.drainageCapacity < 0 || input.drainageCapacity > 100) {
      setError('Drainage capacity must be between 0 and 100%.');
      return;
    }
    if (input.populationDensity < 0) {
      setError('Population density cannot be negative.');
      return;
    }
    if (input.elevationM < 0) {
      setError('Elevation above sea level cannot be negative.');
      return;
    }
    if (input.floodHistory < 0 || input.floodHistory > 20) {
      setError('Previous flood history should be between 0 and 20 events.');
      return;
    }

    setLoading(true);
    try {
      const res = await submitRiskAnalysis(input);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compute flood risk.');
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = async (values: RiskInput) => {
    setInput(values);
    setError(null);
    const res = await submitRiskAnalysis(values);
    setResult(res);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-400 mb-1">
            Transparent Weighted Linear Model · Simulated Academic Demonstration
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Flood Risk Analysis
          </h2>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">
            Enter seven basin parameters to compute a transparent risk index, factor attribution breakdown, and recommended preventive actions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset.values)}
              className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800/70 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Form */}
        <form onSubmit={handleAnalyze} className="lg:col-span-5 glass-panel rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-white">
              Hydrological Input Parameters
            </h3>
            <button
              type="button"
              onClick={() => applyPreset(DEFAULT_INPUT)}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-300 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <div className="space-y-4">
            <label className="block">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300 font-medium">1. Rainfall Intensity (mm / 24h)</span>
                <span className="font-mono text-cyan-300 tabular-nums">{input.rainfallMm} mm</span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={300}
                  step={1}
                  value={input.rainfallMm}
                  onChange={(e) => updateField('rainfallMm', e.target.value)}
                  className="flex-1"
                />
                <input
                  type="number"
                  min={0}
                  max={500}
                  step={1}
                  value={input.rainfallMm}
                  onChange={(e) => updateField('rainfallMm', e.target.value)}
                  className="w-20 px-2.5 py-1.5 text-xs font-mono bg-[#050d1a] border border-slate-700 rounded-lg text-white tabular-nums"
                />
              </div>
            </label>

            <label className="block">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300 font-medium">2. River Water Level (meters)</span>
                <span className="font-mono text-cyan-300 tabular-nums">{input.waterLevelM.toFixed(1)} m</span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={14}
                  step={0.1}
                  value={input.waterLevelM}
                  onChange={(e) => updateField('waterLevelM', e.target.value)}
                  className="flex-1"
                />
                <input
                  type="number"
                  min={0}
                  max={30}
                  step={0.1}
                  value={input.waterLevelM}
                  onChange={(e) => updateField('waterLevelM', e.target.value)}
                  className="w-20 px-2.5 py-1.5 text-xs font-mono bg-[#050d1a] border border-slate-700 rounded-lg text-white tabular-nums"
                />
              </div>
            </label>

            <label className="block">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-300 font-medium">3. Soil Moisture (%)</span>
                <span className="font-mono text-cyan-300 tabular-nums">{input.soilMoisturePct}%</span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={input.soilMoisturePct}
                  onChange={(e) => updateField('soilMoisturePct', e.target.value)}
                  className="flex-1"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={input.soilMoisturePct}
                  onChange={(e) => updateField('soilMoisturePct', e.target.value)}
                  className="w-20 px-2.5 py-1.5 text-xs font-mono bg-[#050d1a] border border-slate-700 rounded-lg text-white tabular-nums"
                />
              </div>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <label className="block">
                <span className="block text-xs text-slate-300 font-medium mb-1.5">4. Population Density (/km²)</span>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  step={100}
                  value={input.populationDensity}
                  onChange={(e) => updateField('populationDensity', e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#050d1a] border border-slate-700 rounded-lg text-white tabular-nums"
                />
              </label>

              <label className="block">
                <span className="block text-xs text-slate-300 font-medium mb-1.5">5. Drainage Capacity (%)</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={input.drainageCapacity}
                  onChange={(e) => updateField('drainageCapacity', e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#050d1a] border border-slate-700 rounded-lg text-white tabular-nums"
                />
              </label>

              <label className="block">
                <span className="block text-xs text-slate-300 font-medium mb-1.5">6. Elevation (m ASL)</span>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  step={1}
                  value={input.elevationM}
                  onChange={(e) => updateField('elevationM', e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#050d1a] border border-slate-700 rounded-lg text-white tabular-nums"
                />
              </label>

              <label className="block">
                <span className="block text-xs text-slate-300 font-medium mb-1.5">7. Flood History (events / 10y)</span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={1}
                  value={input.floodHistory}
                  onChange={(e) => updateField('floodHistory', e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#050d1a] border border-slate-700 rounded-lg text-white tabular-nums"
                />
              </label>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 rounded-lg transition-colors"
          >
            {loading ? 'Analysing...' : 'Analyse Flood Risk'}
          </button>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            {result.disclaimer}
          </p>
        </form>

        {/* Results Panel */}
        <div className="lg:col-span-7 space-y-6">
          {/* Gauge + Explanation */}
          <div className="glass-panel rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5">
              <RiskGauge score={result.score} level={result.level} />
            </div>
            <div className="md:col-span-7 space-y-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  Risk Classification Summary
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  {result.explanation}
                </p>
              </div>
              <div className="pt-3 border-t border-slate-800/80">
                <div className="text-xs font-medium text-cyan-400 mb-2">
                  Recommended Preventive Actions
                </div>
                <ul className="space-y-1.5">
                  {result.preventiveActions.map((action) => (
                    <li key={action} className="text-xs sm:text-sm text-slate-300 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Factor Contribution Chart */}
          <div className="glass-panel rounded-xl p-6">
            <h3 className="font-display text-base font-semibold text-white">
              Weighted Factor Contributions
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Points contributed by each normalized variable (weights sum to 1.00 = 100 pts max).
            </p>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={result.contributions}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
                >
                  <CartesianGrid stroke="rgba(148,163,184,0.1)" horizontal={false} />
                  <XAxis type="number" domain={[0, 26]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis type="category" dataKey="factor" width={125} tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1b33',
                      border: '1px solid rgba(148,163,184,0.24)',
                      borderRadius: '8px',
                      color: '#f1f5f9',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="contribution" name="Points Added" radius={[0, 4, 4, 0]} barSize={16}>
                    {result.contributions.map((c) => (
                      <Cell key={c.factor} fill={c.normalized >= 0.7 ? '#f97316' : c.normalized >= 0.45 ? '#eab308' : '#06b6d4'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-400 border-b border-slate-800">
                    <th className="py-2 pr-3 font-medium">Factor</th>
                    <th className="py-2 pr-3 font-medium">Raw Input</th>
                    <th className="py-2 pr-3 text-right font-medium">Normalized (xᵢ)</th>
                    <th className="py-2 pr-3 text-right font-medium">Weight (wᵢ)</th>
                    <th className="py-2 text-right font-medium">Score (100·wᵢ·xᵢ)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {result.contributions.map((c) => (
                    <tr key={c.factor}>
                      <td className="py-2 pr-3 text-slate-200">{c.factor}</td>
                      <td className="py-2 pr-3 font-mono text-slate-400">{c.rawValue}</td>
                      <td className="py-2 pr-3 text-right font-mono text-slate-200 tabular-nums">{c.normalized.toFixed(3)}</td>
                      <td className="py-2 pr-3 text-right font-mono text-slate-300 tabular-nums">{c.weight.toFixed(2)}</td>
                      <td className="py-2 text-right font-mono text-cyan-300 tabular-nums">+{c.contribution.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
