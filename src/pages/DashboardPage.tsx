import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  CloudRain,
  Droplets,
  MapPin,
  ShieldAlert,
  Truck,
  Users,
} from 'lucide-react';
import type {
  FloodAlert,
  FloodRegion,
  ResourceAllocationResult,
  RiskLevel,
  ScenarioDefinition,
} from '../lib/floodModel';
import { RISK_COLORS, classifyRiskLevel } from '../lib/floodModel';
import { RiskLabel } from '../components/RiskLabel';
import type { PageId } from '../components/AppShell';

interface DashboardPageProps {
  scenario: ScenarioDefinition;
  regions: FloodRegion[];
  alerts: FloodAlert[];
  allocation: ResourceAllocationResult;
  onNavigate: (page: PageId) => void;
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#0c1b33',
  border: '1px solid rgba(148,163,184,0.24)',
  borderRadius: '8px',
  color: '#f1f5f9',
  fontSize: '12px',
};

export function DashboardPage({
  scenario,
  regions,
  alerts,
  allocation,
  onNavigate,
}: DashboardPageProps) {
  const avgRisk = regions.length
    ? regions.reduce((sum, r) => sum + r.riskScore, 0) / regions.length
    : 0;
  const maxRiskRegion = [...regions].sort((a, b) => b.riskScore - a.riskScore)[0];
  const overallLevel: RiskLevel = classifyRiskLevel(avgRisk);
  const totalAffected = regions.reduce((sum, r) => sum + r.affectedPopulation, 0);
  const avgRainfall = regions.length
    ? regions.reduce((sum, r) => sum + r.rainfallMm, 0) / regions.length
    : 0;
  const avgWaterLevel = regions.length
    ? regions.reduce((sum, r) => sum + r.waterLevelM, 0) / regions.length
    : 0;
  const floodProb = Math.min(98, Math.round(avgRisk * 0.94));
  const totalResourcesCount =
    allocation.inventory.boats +
    allocation.inventory.ambulances +
    allocation.inventory.personnel;

  // Risk distribution data
  const levels: RiskLevel[] = ['Low', 'Moderate', 'High', 'Critical'];
  const riskDistData = levels.map((lvl) => ({
    name: lvl,
    count: regions.filter((r) => r.riskLevel === lvl).length,
    color: RISK_COLORS[lvl],
  }));

  // Rainfall vs water level
  const rainfallWaterData = regions.map((r) => ({
    name: r.name.split(' ')[0],
    rainfall: r.rainfallMm,
    waterLevel: r.waterLevelM,
    dangerLevel: r.dangerLevelM,
  }));

  // Region impact
  const impactData = [...regions]
    .sort((a, b) => b.riskScore - a.riskScore)
    .map((r) => ({
      name: r.name.split(' ').slice(0, 2).join(' '),
      riskScore: r.riskScore,
      affectedK: Number((r.affectedPopulation / 1000).toFixed(1)),
      color: RISK_COLORS[r.riskLevel],
    }));

  // Resource availability vs required (normalized percentage fill plus raw numbers)
  const resourceCompareData = [
    {
      resource: 'Boats',
      available: allocation.inventory.boats,
      required: allocation.totalRequired.boats,
    },
    {
      resource: 'Ambulances',
      available: allocation.inventory.ambulances,
      required: allocation.totalRequired.ambulances,
    },
    {
      resource: 'Personnel (÷10)',
      available: Math.round(allocation.inventory.personnel / 10),
      required: Math.round(allocation.totalRequired.personnel / 10),
    },
    {
      resource: 'Med Kits (÷500)',
      available: Math.round(allocation.inventory.medicalKits / 500),
      required: Math.round(allocation.totalRequired.medicalKits / 500),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-400 mb-1">
            Simulated Monitoring Data · Active Scenario: {scenario.name}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Flood Monitoring Overview
          </h2>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">
            {scenario.description}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Inspect Flood Map
          </button>
          <button
            type="button"
            onClick={() => onNavigate('risk-analysis')}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Analyze Risk
          </button>
        </div>
      </div>

      {/* KPI Metric Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('risk-analysis')}
          className="glass-panel rounded-xl p-5 text-left hover:border-cyan-500/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Current Flood Risk</span>
            <ShieldAlert className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
              {avgRisk.toFixed(1)}
            </span>
            <span className="text-xs text-slate-400">/ 100 avg</span>
          </div>
          <div className="mt-2">
            <RiskLabel level={overallLevel} className="text-xs" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('map')}
          className="glass-panel rounded-xl p-5 text-left hover:border-cyan-500/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Monitored Regions</span>
            <MapPin className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
              {regions.length}
            </span>
            <span className="text-xs text-slate-400">river basins</span>
          </div>
          <div className="mt-2 text-xs text-slate-400 truncate">
            Highest: <span className="text-slate-200">{maxRiskRegion?.name}</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('resources')}
          className="glass-panel rounded-xl p-5 text-left hover:border-cyan-500/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Est. Affected Population</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
              {totalAffected.toLocaleString()}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Simulated exposure estimate
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('resources')}
          className="glass-panel rounded-xl p-5 text-left hover:border-cyan-500/40 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Available Response Units</span>
            <Truck className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-white tabular-nums">
              {totalResourcesCount.toLocaleString()}
            </span>
            <span className="text-xs text-slate-400">active units</span>
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {allocation.inventory.boats} boats · {allocation.inventory.ambulances} amb · {allocation.inventory.personnel} crew
          </div>
        </button>
      </div>

      {/* Secondary Hydrological Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-panel-subtle rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">Mean Rainfall Intensity</div>
            <div className="font-mono text-xl font-semibold text-cyan-300 tabular-nums mt-1">
              {avgRainfall.toFixed(1)} <span className="text-xs text-slate-400 font-sans">mm / 24h</span>
            </div>
          </div>
          <CloudRain className="w-6 h-6 text-cyan-400/70" />
        </div>

        <div className="glass-panel-subtle rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">Mean River Water Level</div>
            <div className="font-mono text-xl font-semibold text-sky-300 tabular-nums mt-1">
              {avgWaterLevel.toFixed(2)} <span className="text-xs text-slate-400 font-sans">meters</span>
            </div>
          </div>
          <Droplets className="w-6 h-6 text-sky-400/70" />
        </div>

        <div className="glass-panel-subtle rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">Model Flood Probability</div>
            <div className="font-mono text-xl font-semibold text-white tabular-nums mt-1">
              {floodProb}% <span className="text-xs text-slate-400 font-sans">weighted idx</span>
            </div>
          </div>
          <AlertTriangle className="w-6 h-6 text-amber-400/80" />
        </div>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Rainfall vs Water Level */}
        <div className="lg:col-span-8 glass-panel rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Rainfall vs. Water Level by Basin
              </h3>
              <p className="text-xs text-slate-400">
                Simulated 24h precipitation (mm) compared against river stage and danger mark (m).
              </p>
            </div>
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={rainfallWaterData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis yAxisId="left" tick={{ fill: '#94a3b8', fontSize: 11 }} label={{ value: 'mm', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: '#94a3b8', fontSize: 11 }} label={{ value: 'm', angle: 90, position: 'insideRight', fill: '#64748b', fontSize: 11 }} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#cbd5e1' }} />
                <Bar yAxisId="left" dataKey="rainfall" name="Rainfall (mm)" fill="#06b6d4" radius={[4, 4, 0, 0]} maxBarSize={36} />
                <Line yAxisId="right" type="monotone" dataKey="waterLevel" name="Water Level (m)" stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 3.5 }} />
                <Line yAxisId="right" type="monotone" dataKey="dangerLevel" name="Danger Mark (m)" stroke="#ef4444" strokeDasharray="4 4" strokeWidth={1.8} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Distribution */}
        <div className="lg:col-span-4 glass-panel rounded-xl p-5 flex flex-col">
          <h3 className="font-display text-base font-semibold text-white">
            Flood Risk Distribution
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            Count of monitored regions per risk band.
          </p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskDistData.filter((d) => d.count > 0)}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {riskDistData
                    .filter((d) => d.count > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="#0c1b33" strokeWidth={2} />
                    ))}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-auto grid grid-cols-2 gap-x-4 gap-y-2 pt-3 border-t border-slate-800/80">
            {riskDistData.map((d) => (
              <div key={d.name} className="flex items-center justify-between text-xs">
                <RiskLabel level={d.name as RiskLevel} showIcon={false} />
                <span className="font-mono text-slate-200 tabular-nums">{d.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Region-wise Flood Impact */}
        <div className="lg:col-span-6 glass-panel rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-white">
            Region-wise Risk Score
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Sorted weighted risk index across all simulated monitoring zones.
          </p>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={impactData} layout="vertical" margin={{ top: 4, right: 20, left: 20, bottom: 4 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="riskScore" name="Risk Score" radius={[0, 4, 4, 0]} barSize={18}>
                  {impactData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Emergency Resource Availability */}
        <div className="lg:col-span-6 glass-panel rounded-xl p-5">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Emergency Resource Availability vs. Demand
              </h3>
              <p className="text-xs text-slate-400">
                Scaled counts comparing inventory against estimated regional requirements.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('resources')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>Adjust</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={resourceCompareData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 3" />
                <XAxis dataKey="resource" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="available" name="Available" fill="#06b6d4" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="required" name="Estimated Demand" fill="#f97316" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Alerts Table */}
      <div className="glass-panel rounded-xl p-5">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Recent Alerts and Notifications
            </h3>
            <p className="text-xs text-slate-400">
              Automatically generated from current simulated scenario thresholds.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('emergency')}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap shrink-0"
          >
            View Emergency Centre
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-slate-800">
                <th className="py-2.5 pr-4 font-medium">Severity</th>
                <th className="py-2.5 pr-4 font-medium">Region</th>
                <th className="py-2.5 pr-4 font-medium">Summary</th>
                <th className="py-2.5 text-right font-medium">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {alerts.slice(0, 5).map((alert) => (
                <tr key={alert.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 pr-4 align-top">
                    <RiskLabel level={alert.level} className="text-xs" />
                  </td>
                  <td className="py-3 pr-4 font-medium text-white whitespace-nowrap align-top">
                    {alert.regionName}
                  </td>
                  <td className="py-3 pr-4 text-slate-300 text-xs sm:text-sm max-w-xl">
                    <div>{alert.title}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{alert.recommendedAction}</div>
                  </td>
                  <td className="py-3 text-right font-mono text-xs text-slate-400 whitespace-nowrap align-top">
                    {alert.timestamp}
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
