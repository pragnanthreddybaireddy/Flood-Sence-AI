import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import type { PageId } from './components/AppShell';
import {
  DEFAULT_INVENTORY,
  FLOOD_SCENARIOS,
  allocateEmergencyResources,
  computeRegionsForScenario,
  generateAlertsFromRegions,
} from './lib/floodModel';
import type {
  FloodAlert,
  FloodRegion,
  FloodScenarioId,
  ResourceAllocationResult,
  ResourceInventory,
  ScenarioDefinition,
} from './lib/floodModel';
import { fetchSystemSnapshot, runScenarioSimulation } from './lib/api';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { RiskAnalysisPage } from './pages/RiskAnalysisPage';
import { FloodMapPage } from './pages/FloodMapPage';
import { ResourceAllocationPage } from './pages/ResourceAllocationPage';
import { LinearTransformLabPage } from './pages/LinearTransformLabPage';
import { RankNullityLabPage } from './pages/RankNullityLabPage';
import { SimulationCentrePage } from './pages/SimulationCentrePage';
import { EmergencyCentrePage } from './pages/EmergencyCentrePage';
import { AboutProjectPage } from './pages/AboutProjectPage';
import { Waves } from 'lucide-react';

function buildInitialState() {
  const scenario = FLOOD_SCENARIOS[1]; // Heavy Rainfall baseline
  const regions = computeRegionsForScenario(scenario.id);
  const alerts = generateAlertsFromRegions(regions, scenario.name);
  const allocation = allocateEmergencyResources(
    DEFAULT_INVENTORY,
    regions.map((r) => ({
      id: r.id,
      name: r.name,
      population: r.population,
      severity: r.riskScore,
      accessibilityDifficulty: r.accessibilityDifficulty,
      medicalUrgency: r.medicalUrgency,
    }))
  );
  return {
    scenario,
    regions,
    alerts,
    inventory: { ...DEFAULT_INVENTORY },
    allocation,
  };
}

export default function App() {
  const initial = buildInitialState();
  const [activePage, setActivePage] = useState<PageId>('landing');
  const [scenario, setScenario] = useState<ScenarioDefinition>(initial.scenario);
  const [regions, setRegions] = useState<FloodRegion[]>(initial.regions);
  const [alerts, setAlerts] = useState<FloodAlert[]>(initial.alerts);
  const [inventory, setInventory] = useState<ResourceInventory>(initial.inventory);
  const [allocation, setAllocation] = useState<ResourceAllocationResult>(initial.allocation);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const snapshot = await fetchSystemSnapshot();
        if (!active) return;
        setScenario(snapshot.scenario);
        setRegions(snapshot.regions);
        setAlerts(snapshot.alerts);
        setInventory(snapshot.inventory);
        setAllocation(snapshot.allocation);
      } finally {
        if (active) setBooting(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleRunScenario = async (scenarioId: FloodScenarioId) => {
    const snapshot = await runScenarioSimulation(scenarioId);
    setScenario(snapshot.scenario);
    setRegions(snapshot.regions);
    setAlerts(snapshot.alerts);
    setInventory(snapshot.inventory);
    setAllocation(snapshot.allocation);
  };

  const handleResetAll = () => {
    void handleRunScenario('heavy_rainfall');
  };

  const handleAllocationUpdate = (
    nextInventory: ResourceInventory,
    nextResult: ResourceAllocationResult
  ) => {
    setInventory(nextInventory);
    setAllocation(nextResult);
  };

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#050d1a] flex flex-col items-center justify-center gap-4 text-slate-300">
        <div className="w-12 h-12 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
          <Waves className="w-6 h-6 animate-pulse" />
        </div>
        <div className="font-display font-semibold text-white">FloodSense AI</div>
        <div className="text-xs text-slate-400">Loading hydrology workspace...</div>
      </div>
    );
  }

  if (activePage === 'landing') {
    return <LandingPage onNavigate={handleNavigate} />;
  }

  return (
    <AppShell
      activePage={activePage}
      activeScenarioName={scenario.name}
      onNavigate={handleNavigate}
      onResetAll={handleResetAll}
    >
      {activePage === 'dashboard' && (
        <DashboardPage
          scenario={scenario}
          regions={regions}
          alerts={alerts}
          allocation={allocation}
          onNavigate={handleNavigate}
        />
      )}
      {activePage === 'risk-analysis' && <RiskAnalysisPage />}
      {activePage === 'map' && (
        <FloodMapPage regions={regions} scenarioName={scenario.name} />
      )}
      {activePage === 'resources' && (
        <ResourceAllocationPage
          regions={regions}
          initialInventory={inventory}
          allocation={allocation}
          onAllocationUpdate={handleAllocationUpdate}
        />
      )}
      {activePage === 'linear-transform' && (
        <LinearTransformLabPage regions={regions} />
      )}
      {activePage === 'rank-nullity' && <RankNullityLabPage />}
      {activePage === 'simulation' && (
        <SimulationCentrePage
          activeScenario={scenario}
          regions={regions}
          allocation={allocation}
          onRunScenario={handleRunScenario}
          onNavigate={handleNavigate}
        />
      )}
      {activePage === 'emergency' && (
        <EmergencyCentrePage
          regions={regions}
          alerts={alerts}
          allocation={allocation}
          scenarioName={scenario.name}
          onNavigate={handleNavigate}
        />
      )}
      {activePage === 'about' && <AboutProjectPage />}
    </AppShell>
  );
}
