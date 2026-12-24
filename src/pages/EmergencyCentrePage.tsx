import { AlertTriangle, CheckCircle2, PhoneCall, ShieldAlert } from 'lucide-react';
import type {
  FloodAlert,
  FloodRegion,
  ResourceAllocationResult,
} from '../lib/floodModel';
import { EMERGENCY_CONTACTS } from '../lib/floodModel';
import { RiskLabel } from '../components/RiskLabel';
import type { PageId } from '../components/AppShell';

interface EmergencyCentrePageProps {
  regions: FloodRegion[];
  alerts: FloodAlert[];
  allocation: ResourceAllocationResult;
  scenarioName: string;
  onNavigate: (page: PageId) => void;
}

const PREPAREDNESS_CHECKLIST = [
  'Elevate backup power generators, water pumps, and communication repeaters above projected flood crest.',
  'Stage rescue boats and life jackets at designated embankment staging yards before nightfall.',
  'Confirm evacuation bus corridors avoid known low-elevation bridges and underpasses.',
  'Pre-pack triage medical kits with oral rehydration salts, water purification tablets, and trauma dressings.',
  'Broadcast clear multilingual advisories specifying shelter locations and emergency contact lines.',
];

export function EmergencyCentrePage({
  regions,
  alerts,
  allocation,
  scenarioName,
  onNavigate,
}: EmergencyCentrePageProps) {
  const criticalOrHigh = [...regions]
    .filter((r) => r.riskLevel === 'Critical' || r.riskLevel === 'High')
    .sort((a, b) => b.riskScore - a.riskScore);

  const evacuationQueue = allocation.allocations.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-400 mb-1">
            Emergency Response Coordination · Sample Data ({scenarioName})
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Emergency Response Centre
          </h2>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">
            Centralized view of flood alerts, high-priority basins, evacuation rankings, shortage advisories, and sample emergency response contacts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('resources')}
          className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          Manage Resource Dispatch
        </button>
      </div>

      {/* Resource Shortage Advisories */}
      <div className="glass-panel rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className={`w-4 h-4 ${allocation.shortageWarnings.length > 0 ? 'text-orange-400' : 'text-emerald-400'}`} />
          <h3 className="font-display text-base font-semibold text-white">
            Resource Shortage Status
          </h3>
        </div>
        {allocation.shortageWarnings.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {allocation.shortageWarnings.map((warning) => (
              <div key={warning} className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/25 text-xs text-orange-200">
                {warning}
              </div>
            ))}
          </div>
        ) : (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Current inventory meets estimated regional requirements across all five resource categories.</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Critical Flood Locations */}
        <div className="lg:col-span-6 glass-panel rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-400" />
              <span>Elevated &amp; Critical Flood Locations</span>
            </h3>
            <span className="font-mono text-xs text-slate-400 tabular-nums">{criticalOrHigh.length} zones</span>
          </div>
          {criticalOrHigh.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              No regions are currently at High or Critical risk under the {scenarioName} scenario.
            </p>
          ) : (
            <div className="space-y-3">
              {criticalOrHigh.map((r) => (
                <div key={r.id} className="p-4 rounded-lg bg-[#050d1a] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-medium text-white text-sm">{r.name}</div>
                    <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                      {r.state} · {r.rainfallMm} mm · Stage {r.waterLevelM.toFixed(1)} m / Danger {r.dangerLevelM.toFixed(1)} m
                    </div>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <RiskLabel level={r.riskLevel} score={r.riskScore} className="text-xs" />
                    <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                      ~{r.affectedPopulation.toLocaleString()} exposed
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Evacuation Priorities */}
        <div className="lg:col-span-6 glass-panel rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-white mb-4">
            Recommended Evacuation Priority Queue
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-400 border-b border-slate-800">
                  <th className="py-2 pr-3 font-medium">Priority</th>
                  <th className="py-2 pr-3 font-medium">Region</th>
                  <th className="py-2 pr-3 font-medium">Risk</th>
                  <th className="py-2 text-right font-medium">Boats Assigned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {evacuationQueue.map((row) => (
                  <tr key={row.id}>
                    <td className="py-3 pr-3 font-mono font-semibold text-cyan-300 tabular-nums">#{row.priorityRank}</td>
                    <td className="py-3 pr-3 font-medium text-white">{row.name}</td>
                    <td className="py-3 pr-3">
                      <RiskLabel level={row.riskLevel} showIcon={false} />
                    </td>
                    <td className="py-3 text-right font-mono text-slate-200 tabular-nums">
                      {row.boats} boats · {row.personnel} crew
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-slate-400">
            Rankings update immediately when scenarios change or resource constraints are recalculated.
          </p>
        </div>
      </div>

      {/* Active Alerts Log */}
      <div className="glass-panel rounded-xl p-5">
        <h3 className="font-display text-base font-semibold text-white mb-4">
          Active Alert Dispatch Feed
        </h3>
        <div className="divide-y divide-slate-800/70">
          {alerts.map((alert) => (
            <div key={alert.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="space-y-1 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <RiskLabel level={alert.level} className="text-xs" />
                  <span className="text-slate-500">·</span>
                  <span className="font-medium text-white">{alert.title}</span>
                </div>
                <p className="text-xs text-slate-300">{alert.message}</p>
                <p className="text-xs text-cyan-300">Action: {alert.recommendedAction}</p>
              </div>
              <span className="font-mono text-xs text-slate-400 whitespace-nowrap shrink-0">
                {alert.timestamp}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Contacts & Preparedness */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 glass-panel rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-white flex items-center gap-2 mb-4">
            <PhoneCall className="w-4 h-4 text-cyan-400" />
            <span>Emergency Contacts (Demo Directory)</span>
          </h3>
          <div className="space-y-3">
            {EMERGENCY_CONTACTS.map((c) => (
              <div key={c.organization} className="p-3.5 rounded-lg bg-[#050d1a] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-medium text-white">{c.organization}</div>
                  <div className="text-xs text-slate-400">{c.role} · {c.coverage}</div>
                </div>
                <div className="font-mono text-xs text-cyan-300 whitespace-nowrap">{c.phone}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 glass-panel rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-white mb-4">
            Preparedness Recommendations
          </h3>
          <ul className="space-y-3">
            {PREPAREDNESS_CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
