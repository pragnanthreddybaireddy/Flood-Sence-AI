import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Play, RotateCcw } from 'lucide-react';
import { FLOOD_SCENARIOS, computeRegionsForScenario } from '../lib/floodModel';
import type {
  FloodRegion,
  FloodScenarioId,
  ResourceAllocationResult,
  ScenarioDefinition,
} from '../lib/floodModel';
import { RiskLabel } from '../components/RiskLabel';
import type { PageId } from '../components/AppShell';

interface SimulationCentrePageProps {
  activeScenario: ScenarioDefinition;
  regions: FloodRegion[];
  allocation: ResourceAllocationResult;
  onRunScenario: (scenarioId: FloodScenarioId) => Promise<void>;
  onNavigate: (page: PageId) => void;
}

const BASELINE_REGIONS = computeRegionsForScenario('normal_rainfall');

export function SimulationCentrePage({
  activeScenario,
  regions,
  allocation,
  onRunScenario,
  onNavigate,
}: SimulationCentrePageProps) {
  const [selectedId, setSelectedId] = useState<FloodScenarioId>(activeScenario.id);
  const [simulating, setSimulating] = useState(false);

  const selectedDef = FLOOD_SCENARIOS.find((s) => s.id === selectedId) ?? activeScenario;

  const handleStart = async () => {
    setSimulating(true);
    try {
      await Promise.all([
        onRunScenario(selectedId),
        new Promise((resolve) => setTimeout(resolve, 650)),
      ]);
    } finally {
      setSimulating(false);
    }
  };

  const handleReset = async () => {
    setSelectedId('normal_rainfall');
    setSimulating(true);
    try {
      await Promise.all([
        onRunScenario('normal_rainfall'),
        new Promise((resolve) => setTimeout(resolve, 450)),
      ]);
    } finally {
      setSimulating(false);
    }
  };

  const totalAffected = regions.reduce((sum, r) => sum + r.affectedPopulation, 0);
  const criticalCount = regions.filter((r) => r.riskLevel === 'Critical').length;
  const highCount = regions.filter((r) => r.riskLevel === 'High').length;
  const avgRisk = regions.reduce((sum, r) => sum + r.riskScore, 0) / Math.max(1, regions.length);

  const compareData = regions.map((r) => {
    const base = BASELINE_REGIONS.find((b) => b.id === r.id);
    return {
      name: r.name.split(' ')[0],
      baseline: base?.riskScore ?? 0,
      simulated: r.riskScore,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-400 mb-1">
            Interactive Stress Testing · Active: {activeScenario.name}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Flood Simulation Centre
          </h2>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">
            Select a hydrological scenario and start the simulation to recalculate regional water levels, risk classifications, affected population, alerts, and emergency resource allocation across the entire platform.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            disabled={simulating}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700 disabled:opacity-50 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Simulation</span>
          </button>
          <button
            type="button"
            onClick={handleStart}
            disabled={simulating}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{simulating ? 'Running...' : 'Start Simulation'}</span>
          </button>
        </div>
      </div>

      {/* Simulation Progress Bar */}
      {simulating && (
        <div className="glass-panel rounded-xl p-4 space-y-2">
          <div className="flex justify-between text-xs text-cyan-300">
            <span>Applying {selectedDef.name} parameters across {regions.length} river basins...</span>
            <span>Recomputing allocations</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <motion.div
              className="h-full bg-cyan-400"
              initial={{ scaleX: 0, transformOrigin: '0% 50%' }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          </div>
        </div>
      )}

      {/* Scenario Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {FLOOD_SCENARIOS.map((sc) => {
          const isSelected = sc.id === selectedId;
          const isActive = sc.id === activeScenario.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => setSelectedId(sc.id)}
              className={`rounded-xl p-5 text-left transition-colors border ${
                isSelected
                  ? 'bg-cyan-500/12 border-cyan-400/70'
                  : 'glass-panel hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs mb-1">
                <span className={isActive ? 'text-emerald-400 font-medium' : 'text-slate-400'}>
                  {isActive ? 'Active Scenario' : sc.subtitle}
                </span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {sc.rainfallMultiplier.toFixed(2)}× rain
                </span>
              </div>
              <h3 className="font-display text-base font-semibold text-white">
                {sc.name}
              </h3>
              <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                {sc.description}
              </p>
              <div className="mt-3 pt-3 border-t border-slate-800/70 flex items-center justify-between text-[11px] font-mono text-slate-300 tabular-nums">
                <span>Water {sc.waterLevelDeltaM >= 0 ? `+${sc.waterLevelDeltaM}` : sc.waterLevelDeltaM} m</span>
                <span>Soil {sc.soilMoistureDelta >= 0 ? `+${sc.soilMoistureDelta}` : sc.soilMoistureDelta}%</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Output Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-xl p-4">
          <div className="text-xs text-slate-400">Mean Risk Score</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">{avgRisk.toFixed(1)}</div>
        </div>
        <div className="glass-panel rounded-xl p-4">
          <div className="text-xs text-slate-400">Est. Affected Population</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">{totalAffected.toLocaleString()}</div>
        </div>
        <div className="glass-panel rounded-xl p-4">
          <div className="text-xs text-slate-400">Critical / High Basins</div>
          <div className="font-mono text-2xl font-semibold text-orange-300 tabular-nums mt-1">
            {criticalCount} / {highCount}
          </div>
        </div>
        <div className="glass-panel rounded-xl p-4">
          <div className="text-xs text-slate-400">Resource Shortages</div>
          <div className={`font-mono text-2xl font-semibold tabular-nums mt-1 ${allocation.shortageWarnings.length > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
            {allocation.shortageWarnings.length}
          </div>
        </div>
      </div>

      {/* Comparison Chart */}
      <div className="glass-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Baseline vs. {activeScenario.name} Risk Scores
            </h3>
            <p className="text-xs text-slate-400">
              Compares Normal Rainfall baseline against the currently active simulated scenario.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
            >
              <span>Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
            >
              <span>Flood Map</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('resources')}
              className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
            >
              <span>Resources</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={compareData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0c1b33',
                  border: '1px solid rgba(148,163,184,0.24)',
                  borderRadius: '8px',
                  color: '#f1f5f9',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="baseline" name="Normal Baseline" fill="#334155" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar dataKey="simulated" name={activeScenario.name} fill="#06b6d4" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Updated Regional Table */}
      <div className="glass-panel rounded-xl p-5">
        <h3 className="font-display text-base font-semibold text-white mb-4">
          Simulated Regional Telemetry Snapshot
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-400 border-b border-slate-800">
                <th className="py-2 pr-3 font-medium">Region</th>
                <th className="py-2 pr-3 text-right font-medium">Rainfall</th>
                <th className="py-2 pr-3 text-right font-medium">Water Level</th>
                <th className="py-2 pr-3 text-right font-medium">Soil Moisture</th>
                <th className="py-2 pr-3 text-right font-medium">Drainage</th>
                <th className="py-2 pr-3 font-medium">Risk Tier</th>
                <th className="py-2 text-right font-medium">Est. Affected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {regions.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 pr-3 font-medium text-white whitespace-nowrap">{r.name}</td>
                  <td className="py-2.5 pr-3 text-right font-mono text-slate-200 tabular-nums">{r.rainfallMm} mm</td>
                  <td className="py-2.5 pr-3 text-right font-mono text-slate-200 tabular-nums">{r.waterLevelM.toFixed(1)} m</td>
                  <td className="py-2.5 pr-3 text-right font-mono text-slate-300 tabular-nums">{r.soilMoisturePct}%</td>
                  <td className="py-2.5 pr-3 text-right font-mono text-slate-300 tabular-nums">{r.drainageCapacity}%</td>
                  <td className="py-2.5 pr-3">
                    <RiskLabel level={r.riskLevel} score={r.riskScore} showIcon={false} />
                  </td>
                  <td className="py-2.5 text-right font-mono text-white tabular-nums">{r.affectedPopulation.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
