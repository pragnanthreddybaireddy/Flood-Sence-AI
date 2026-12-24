import { useEffect, useState } from 'react';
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
import { AlertTriangle, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type {
  FloodRegion,
  RegionAllocationInput,
  ResourceAllocationResult,
  ResourceInventory,
} from '../lib/floodModel';
import { DEFAULT_INVENTORY } from '../lib/floodModel';
import { submitResourceAllocation } from '../lib/api';
import { RiskLabel } from '../components/RiskLabel';

interface ResourceAllocationPageProps {
  regions: FloodRegion[];
  initialInventory: ResourceInventory;
  allocation: ResourceAllocationResult;
  onAllocationUpdate: (inventory: ResourceInventory, result: ResourceAllocationResult) => void;
}

type ChartMetric = 'boats' | 'ambulances' | 'personnel' | 'foodUnits' | 'medicalKits';

const METRIC_META: Record<ChartMetric, { label: string; allocKey: 'boats' | 'ambulances' | 'personnel' | 'foodUnits' | 'medicalKits'; reqKey: 'requiredBoats' | 'requiredAmbulances' | 'requiredPersonnel' | 'requiredFoodUnits' | 'requiredMedicalKits' }> = {
  boats: { label: 'Rescue Boats', allocKey: 'boats', reqKey: 'requiredBoats' },
  ambulances: { label: 'Ambulances', allocKey: 'ambulances', reqKey: 'requiredAmbulances' },
  personnel: { label: 'Personnel', allocKey: 'personnel', reqKey: 'requiredPersonnel' },
  foodUnits: { label: 'Food Units', allocKey: 'foodUnits', reqKey: 'requiredFoodUnits' },
  medicalKits: { label: 'Medical Kits', allocKey: 'medicalKits', reqKey: 'requiredMedicalKits' },
};

function toEditableRegions(regions: FloodRegion[]): RegionAllocationInput[] {
  return regions.slice(0, 8).map((r) => ({
    id: r.id,
    name: r.name,
    population: r.population,
    severity: Math.round(r.riskScore),
    accessibilityDifficulty: r.accessibilityDifficulty,
    medicalUrgency: r.medicalUrgency,
  }));
}

export function ResourceAllocationPage({
  regions,
  initialInventory,
  allocation,
  onAllocationUpdate,
}: ResourceAllocationPageProps) {
  const [inventory, setInventory] = useState<ResourceInventory>(initialInventory);
  const [editableRegions, setEditableRegions] = useState<RegionAllocationInput[]>(() =>
    toEditableRegions(regions)
  );
  const [chartMetric, setChartMetric] = useState<ChartMetric>('boats');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setEditableRegions(toEditableRegions(regions));
  }, [regions]);

  const handleInventoryChange = (key: keyof ResourceInventory, raw: string) => {
    const num = Math.max(0, Math.floor(Number(raw) || 0));
    setInventory((prev) => ({ ...prev, [key]: num }));
  };

  const handleRegionChange = <K extends keyof RegionAllocationInput>(
    idx: number,
    key: K,
    value: RegionAllocationInput[K]
  ) => {
    setEditableRegions((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [key]: value } : row))
    );
  };

  const addRegion = () => {
    setEditableRegions((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        name: `New Basin ${prev.length + 1}`,
        population: 95000,
        severity: 62,
        accessibilityDifficulty: 3,
        medicalUrgency: 3,
      },
    ]);
  };

  const removeRegion = (idx: number) => {
    if (editableRegions.length <= 1) return;
    setEditableRegions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCompute = async (inv = inventory, regs = editableRegions) => {
    setError(null);
    if (regs.length === 0) {
      setError('Add at least one affected region.');
      return;
    }
    setLoading(true);
    try {
      const result = await submitResourceAllocation(inv, regs);
      onAllocationUpdate(inv, result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Allocation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    const freshInv = { ...DEFAULT_INVENTORY };
    const freshRegs = toEditableRegions(regions);
    setInventory(freshInv);
    setEditableRegions(freshRegs);
    void handleCompute(freshInv, freshRegs);
  };

  const activeMetric = METRIC_META[chartMetric];
  const chartData = allocation.allocations.map((row) => ({
    name: row.name.split(' ').slice(0, 2).join(' '),
    allocated: row[activeMetric.allocKey],
    required: row[activeMetric.reqKey],
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-400 mb-1">
            Explainable Priority Allocation · Hamilton Largest-Remainder Integer Rounding
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Emergency Resource Allocation
          </h2>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">
            Configure available inventory and regional demands to compute deterministic dispatch quantities, priority rankings, and exact shortage warnings.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={() => handleCompute()}
            disabled={loading}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? 'Allocating...' : 'Calculate Allocation'}
          </button>
        </div>
      </div>

      {/* Shortage Warnings */}
      {allocation.shortageWarnings.length > 0 && (
        <div className="glass-panel rounded-xl p-4 border-orange-500/35 bg-orange-500/5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-orange-300">
                Resource Shortage Detected ({allocation.shortageWarnings.length})
              </h3>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-200">
                {allocation.shortageWarnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Available Inventory Inputs */}
      <div className="glass-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="font-display text-base font-semibold text-white">
            Available Emergency Inventory
          </h3>
          <span className="text-xs text-slate-400">
            Totals dynamically update shortage warnings and chart bounds
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {([
            ['boats', 'Rescue Boats', allocation.totalRequired.boats],
            ['ambulances', 'Ambulances', allocation.totalRequired.ambulances],
            ['personnel', 'Rescue Personnel', allocation.totalRequired.personnel],
            ['foodUnits', 'Food Supply Units', allocation.totalRequired.foodUnits],
            ['medicalKits', 'Medical Kits', allocation.totalRequired.medicalKits],
          ] as Array<[keyof ResourceInventory, string, number]>).map(([key, label, req]) => {
            const diff = inventory[key] - req;
            return (
              <label key={key} className="block">
                <span className="block text-xs text-slate-300 font-medium mb-1.5">{label}</span>
                <input
                  type="number"
                  min={0}
                  value={inventory[key]}
                  onChange={(e) => handleInventoryChange(key, e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#050d1a] border border-slate-700 rounded-lg text-white tabular-nums"
                />
                <div className="mt-1.5 text-[11px] font-mono tabular-nums flex justify-between">
                  <span className="text-slate-400">Req: {req.toLocaleString()}</span>
                  <span className={diff < 0 ? 'text-red-400' : 'text-emerald-400'}>
                    {diff < 0 ? `${diff.toLocaleString()}` : `+${diff.toLocaleString()}`}
                  </span>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* Editable Affected Regions Table */}
      <div className="glass-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Affected Regions &amp; Demand Factors
            </h3>
            <p className="text-xs text-slate-400">
              Weights: Severity 45% · Population 25% · Accessibility Difficulty 15% · Medical Urgency 15%
            </p>
          </div>
          <button
            type="button"
            onClick={addRegion}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Region</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-400 border-b border-slate-800">
                <th className="py-2 pr-3 font-medium">Region Name</th>
                <th className="py-2 pr-3 font-medium">Population</th>
                <th className="py-2 pr-3 font-medium">Severity (0-100)</th>
                <th className="py-2 pr-3 font-medium">Access Diff (1-5)</th>
                <th className="py-2 pr-3 font-medium">Medical Urgency (1-5)</th>
                <th className="py-2 text-right font-medium">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {editableRegions.map((reg, idx) => (
                <tr key={reg.id}>
                  <td className="py-2 pr-3 min-w-[160px]">
                    <input
                      type="text"
                      value={reg.name}
                      onChange={(e) => handleRegionChange(idx, 'name', e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-[#050d1a] border border-slate-700/80 rounded-md text-white text-xs"
                    />
                  </td>
                  <td className="py-2 pr-3 w-32">
                    <input
                      type="number"
                      min={100}
                      step={1000}
                      value={reg.population}
                      onChange={(e) => handleRegionChange(idx, 'population', Math.max(100, Number(e.target.value) || 100))}
                      className="w-full px-2.5 py-1.5 font-mono bg-[#050d1a] border border-slate-700/80 rounded-md text-white text-xs tabular-nums"
                    />
                  </td>
                  <td className="py-2 pr-3 w-28">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={reg.severity}
                      onChange={(e) => handleRegionChange(idx, 'severity', Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                      className="w-full px-2.5 py-1.5 font-mono bg-[#050d1a] border border-slate-700/80 rounded-md text-white text-xs tabular-nums"
                    />
                  </td>
                  <td className="py-2 pr-3 w-28">
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={reg.accessibilityDifficulty}
                      onChange={(e) => handleRegionChange(idx, 'accessibilityDifficulty', Math.max(1, Math.min(5, Number(e.target.value) || 1)))}
                      className="w-full px-2.5 py-1.5 font-mono bg-[#050d1a] border border-slate-700/80 rounded-md text-white text-xs tabular-nums"
                    />
                  </td>
                  <td className="py-2 pr-3 w-28">
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={reg.medicalUrgency}
                      onChange={(e) => handleRegionChange(idx, 'medicalUrgency', Math.max(1, Math.min(5, Number(e.target.value) || 1)))}
                      className="w-full px-2.5 py-1.5 font-mono bg-[#050d1a] border border-slate-700/80 rounded-md text-white text-xs tabular-nums"
                    />
                  </td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeRegion(idx)}
                      disabled={editableRegions.length <= 1}
                      className="p-1.5 rounded text-slate-400 hover:text-red-400 disabled:opacity-30 transition-colors"
                      aria-label={`Remove ${reg.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error && (
          <p className="mt-3 text-xs text-red-400">{error}</p>
        )}
      </div>

      {/* Allocation Comparison Chart */}
      <div className="glass-panel rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Allocation Comparison: {activeMetric.label}
            </h3>
            <p className="text-xs text-slate-400">
              Assigned dispatch quantities compared against estimated regional need.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#081326] border border-slate-800">
            {(Object.keys(METRIC_META) as ChartMetric[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setChartMetric(m)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  chartMetric === m
                    ? 'bg-cyan-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                {METRIC_META[m].label.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
              <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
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
              <Bar dataKey="allocated" name="Allocated" fill="#06b6d4" radius={[4, 4, 0, 0]} maxBarSize={32} />
              <Bar dataKey="required" name="Required" fill="#f97316" radius={[4, 4, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Priority Ranking & Recommended Dispatch Table */}
      <div className="glass-panel rounded-xl p-5">
        <h3 className="font-display text-base font-semibold text-white">
          Recommended Region-wise Resource Dispatch
        </h3>
        <p className="text-xs text-slate-400 mt-1 mb-4">
          {allocation.methodologyNote}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-400 border-b border-slate-800">
                <th className="py-2.5 pr-3 font-medium">Rank</th>
                <th className="py-2.5 pr-3 font-medium">Region</th>
                <th className="py-2.5 pr-3 font-medium">Risk</th>
                <th className="py-2.5 pr-3 text-right font-medium">Priority %</th>
                <th className="py-2.5 pr-3 text-right font-medium">Boats</th>
                <th className="py-2.5 pr-3 text-right font-medium">Ambulances</th>
                <th className="py-2.5 pr-3 text-right font-medium">Personnel</th>
                <th className="py-2.5 pr-3 text-right font-medium">Food Packs</th>
                <th className="py-2.5 pr-3 text-right font-medium">Med Kits</th>
                <th className="py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {allocation.allocations.map((row) => (
                <tr key={row.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 pr-3 font-mono text-cyan-300 font-semibold tabular-nums">#{row.priorityRank}</td>
                  <td className="py-3 pr-3 font-medium text-white whitespace-nowrap">{row.name}</td>
                  <td className="py-3 pr-3">
                    <RiskLabel level={row.riskLevel} showIcon={false} />
                  </td>
                  <td className="py-3 pr-3 text-right font-mono text-slate-200 tabular-nums">{row.priorityScore.toFixed(1)}%</td>
                  <td className="py-3 pr-3 text-right font-mono text-white tabular-nums">
                    {row.boats} <span className="text-slate-500">/ {row.requiredBoats}</span>
                  </td>
                  <td className="py-3 pr-3 text-right font-mono text-white tabular-nums">
                    {row.ambulances} <span className="text-slate-500">/ {row.requiredAmbulances}</span>
                  </td>
                  <td className="py-3 pr-3 text-right font-mono text-white tabular-nums">
                    {row.personnel} <span className="text-slate-500">/ {row.requiredPersonnel}</span>
                  </td>
                  <td className="py-3 pr-3 text-right font-mono text-white tabular-nums">
                    {row.foodUnits.toLocaleString()}
                  </td>
                  <td className="py-3 pr-3 text-right font-mono text-white tabular-nums">
                    {row.medicalKits.toLocaleString()}
                  </td>
                  <td className="py-3 text-xs">
                    {row.shortageFlag ? (
                      <span className="text-orange-400">Shortage</span>
                    ) : (
                      <span className="text-emerald-400">Covered</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
