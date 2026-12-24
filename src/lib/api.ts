import {
  DEFAULT_INVENTORY,
  FLOOD_SCENARIOS,
  allocateEmergencyResources,
  analyzeFloodRisk,
  computeRegionsForScenario,
  generateAlertsFromRegions,
} from './floodModel';
import type {
  FloodAlert,
  FloodRegion,
  FloodScenarioId,
  RegionAllocationInput,
  ResourceAllocationResult,
  ResourceInventory,
  RiskAnalysisResult,
  RiskInput,
  ScenarioDefinition,
} from './floodModel';
import {
  analyzeRankNullity,
  computeMatrixVectorTransformation,
} from './mathEngine';
import type {
  LinearTransformationResult,
  Matrix,
  RankNullityResult,
  Vector,
} from './mathEngine';

export interface SystemSnapshotResponse {
  scenario: ScenarioDefinition;
  regions: FloodRegion[];
  alerts: FloodAlert[];
  inventory: ResourceInventory;
  allocation: ResourceAllocationResult;
  simulated: boolean;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `Request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export async function fetchSystemSnapshot(): Promise<SystemSnapshotResponse> {
  try {
    const res = await fetch('/api/regions');
    if (!res.ok) throw new Error('Snapshot fetch failed');
    return (await res.json()) as SystemSnapshotResponse;
  } catch {
    const scenario = FLOOD_SCENARIOS[1];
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
      simulated: true,
    };
  }
}

export async function runScenarioSimulation(scenarioId: FloodScenarioId): Promise<SystemSnapshotResponse> {
  try {
    return await postJson<SystemSnapshotResponse>('/api/simulate', { scenarioId });
  } catch {
    const scenario = FLOOD_SCENARIOS.find((s) => s.id === scenarioId) ?? FLOOD_SCENARIOS[1];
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
      simulated: true,
    };
  }
}

export async function submitRiskAnalysis(input: RiskInput): Promise<RiskAnalysisResult> {
  try {
    return await postJson<RiskAnalysisResult>('/api/risk/analyze', input);
  } catch {
    return analyzeFloodRisk(input);
  }
}

export async function submitResourceAllocation(
  inventory: ResourceInventory,
  regions: RegionAllocationInput[]
): Promise<ResourceAllocationResult> {
  try {
    return await postJson<ResourceAllocationResult>('/api/resources/allocate', {
      inventory,
      regions,
    });
  } catch {
    return allocateEmergencyResources(inventory, regions);
  }
}

export async function submitLinearTransformation(
  matrix: Matrix,
  inputVector: Vector,
  inputLabels: string[],
  outputLabels: string[],
  outputUnits: string[]
): Promise<LinearTransformationResult> {
  try {
    return await postJson<LinearTransformationResult>('/api/math/transform', {
      matrix,
      inputVector,
      inputLabels,
      outputLabels,
      outputUnits,
    });
  } catch {
    return computeMatrixVectorTransformation(matrix, inputVector, inputLabels, outputLabels, outputUnits);
  }
}

export async function submitRankNullity(matrix: Matrix): Promise<RankNullityResult> {
  try {
    return await postJson<RankNullityResult>('/api/math/rank-nullity', { matrix });
  } catch {
    return analyzeRankNullity(matrix);
  }
}
