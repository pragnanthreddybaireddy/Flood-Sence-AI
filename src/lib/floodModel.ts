export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Critical';

export type FloodScenarioId =
  | 'normal_rainfall'
  | 'heavy_rainfall'
  | 'extreme_rainfall'
  | 'river_overflow'
  | 'urban_flooding'
  | 'multi_region_flooding';

export interface FloodRegion {
  id: string;
  name: string;
  state: string;
  coordinates: [number, number]; // [lat, lng]
  rainfallMm: number; // mm / 24h
  waterLevelM: number; // meters above datum
  dangerLevelM: number; // river danger mark
  soilMoisturePct: number; // 0-100
  populationDensity: number; // people per km2
  population: number; // total monitored residents
  drainageCapacity: number; // 0-100 index
  elevationM: number; // meters above sea level
  floodHistoryScore: number; // 0-10 events / normalized history
  accessibilityDifficulty: number; // 1 (easy) - 5 (severely isolated)
  medicalUrgency: number; // 1 (low) - 5 (critical)
  riskScore: number; // 0-100
  riskLevel: RiskLevel;
  affectedPopulation: number;
  availableBoats: number;
  availableAmbulances: number;
  availablePersonnel: number;
}

export interface RiskInput {
  rainfallMm: number;
  waterLevelM: number;
  soilMoisturePct: number;
  populationDensity: number;
  drainageCapacity: number;
  elevationM: number;
  floodHistory: number; // 0-10 previous major floods in last decade
}

export interface RiskFactorContribution {
  factor: string;
  rawValue: string;
  normalized: number; // 0-1
  weight: number;
  contribution: number; // 0-100 points
}

export interface RiskAnalysisResult {
  score: number;
  percentage: number;
  level: RiskLevel;
  contributions: RiskFactorContribution[];
  explanation: string;
  preventiveActions: string[];
  disclaimer: string;
}

export interface ResourceInventory {
  boats: number;
  ambulances: number;
  personnel: number;
  foodUnits: number;
  medicalKits: number;
}

export interface RegionAllocationInput {
  id: string;
  name: string;
  population: number;
  severity: number; // 0-100
  accessibilityDifficulty: number; // 1-5
  medicalUrgency: number; // 1-5
}

export interface RegionAllocationRow {
  id: string;
  name: string;
  population: number;
  severity: number;
  riskLevel: RiskLevel;
  priorityRank: number;
  priorityScore: number;
  priorityShare: number;
  boats: number;
  ambulances: number;
  personnel: number;
  foodUnits: number;
  medicalKits: number;
  requiredBoats: number;
  requiredAmbulances: number;
  requiredPersonnel: number;
  requiredFoodUnits: number;
  requiredMedicalKits: number;
  shortageFlag: boolean;
  shortages: string[];
}

export interface ResourceAllocationResult {
  inventory: ResourceInventory;
  totalRequired: ResourceInventory;
  netBalance: ResourceInventory;
  shortageWarnings: string[];
  allocations: RegionAllocationRow[];
  methodologyNote: string;
}

export interface FloodAlert {
  id: string;
  regionId: string;
  regionName: string;
  level: RiskLevel;
  title: string;
  message: string;
  timestamp: string;
  recommendedAction: string;
}

export interface ScenarioDefinition {
  id: FloodScenarioId;
  name: string;
  subtitle: string;
  description: string;
  rainfallMultiplier: number;
  waterLevelDeltaM: number;
  soilMoistureDelta: number;
  drainagePenalty: number;
  targetRegionIds: string[] | 'all';
}

export const RISK_COLORS: Record<RiskLevel, string> = {
  Low: '#22C55E',
  Moderate: '#EAB308',
  High: '#F97316',
  Critical: '#EF4444',
};

export const RISK_BG_CLASSES: Record<RiskLevel, string> = {
  Low: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  Moderate: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  High: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
  Critical: 'text-red-400 bg-red-500/10 border-red-500/30',
};

export function classifyRiskLevel(score: number): RiskLevel {
  if (score >= 75) return 'Critical';
  if (score >= 55) return 'High';
  if (score >= 30) return 'Moderate';
  return 'Low';
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/**
 * Transparent documented weighted linear risk model.
 * All weights sum to 1.00 so output maps directly onto a 0-100 risk index.
 */
export function analyzeFloodRisk(input: RiskInput): RiskAnalysisResult {
  const weights = {
    rainfall: 0.25,
    waterLevel: 0.24,
    soilMoisture: 0.14,
    populationDensity: 0.10,
    drainageDeficit: 0.12,
    elevationVulnerability: 0.08,
    floodHistory: 0.07,
  };

  const nRain = clamp01(input.rainfallMm / 250);
  const nWater = clamp01(input.waterLevelM / 12);
  const nSoil = clamp01(input.soilMoisturePct / 100);
  const nDensity = clamp01(input.populationDensity / 15000);
  const nDrainageDeficit = clamp01(1 - input.drainageCapacity / 100);
  const nElevationVuln = clamp01(1 - input.elevationM / 120);
  const nHistory = clamp01(input.floodHistory / 10);

  const contributions: RiskFactorContribution[] = [
    {
      factor: 'Rainfall Intensity',
      rawValue: `${input.rainfallMm.toFixed(1)} mm`,
      normalized: Number(nRain.toFixed(3)),
      weight: weights.rainfall,
      contribution: Number((nRain * weights.rainfall * 100).toFixed(2)),
    },
    {
      factor: 'River Water Level',
      rawValue: `${input.waterLevelM.toFixed(2)} m`,
      normalized: Number(nWater.toFixed(3)),
      weight: weights.waterLevel,
      contribution: Number((nWater * weights.waterLevel * 100).toFixed(2)),
    },
    {
      factor: 'Soil Moisture',
      rawValue: `${input.soilMoisturePct.toFixed(0)}%`,
      normalized: Number(nSoil.toFixed(3)),
      weight: weights.soilMoisture,
      contribution: Number((nSoil * weights.soilMoisture * 100).toFixed(2)),
    },
    {
      factor: 'Drainage Deficit',
      rawValue: `${input.drainageCapacity.toFixed(0)}% cap.`,
      normalized: Number(nDrainageDeficit.toFixed(3)),
      weight: weights.drainageDeficit,
      contribution: Number((nDrainageDeficit * weights.drainageDeficit * 100).toFixed(2)),
    },
    {
      factor: 'Population Density',
      rawValue: `${Math.round(input.populationDensity).toLocaleString()}/km²`,
      normalized: Number(nDensity.toFixed(3)),
      weight: weights.populationDensity,
      contribution: Number((nDensity * weights.populationDensity * 100).toFixed(2)),
    },
    {
      factor: 'Elevation Exposure',
      rawValue: `${input.elevationM.toFixed(1)} m ASL`,
      normalized: Number(nElevationVuln.toFixed(3)),
      weight: weights.elevationVulnerability,
      contribution: Number((nElevationVuln * weights.elevationVulnerability * 100).toFixed(2)),
    },
    {
      factor: 'Flood History',
      rawValue: `${input.floodHistory} events / 10y`,
      normalized: Number(nHistory.toFixed(3)),
      weight: weights.floodHistory,
      contribution: Number((nHistory * weights.floodHistory * 100).toFixed(2)),
    },
  ];

  const totalScore = Math.max(
    0,
    Math.min(100, Number(contributions.reduce((acc, c) => acc + c.contribution, 0).toFixed(1)))
  );
  const level = classifyRiskLevel(totalScore);

  const sorted = [...contributions].sort((a, b) => b.contribution - a.contribution);
  const topTwo = sorted.slice(0, 2);

  const explanation =
    `Computed a ${totalScore.toFixed(1)}/100 (${level}) risk index using a documented linear weighted sum. ` +
    `Primary drivers are ${topTwo[0].factor} (+${topTwo[0].contribution.toFixed(1)} pts) and ` +
    `${topTwo[1].factor} (+${topTwo[1].contribution.toFixed(1)} pts). ` +
    (level === 'Critical'
      ? 'Compound hydrological load exceeds typical urban drainage and embankment margins.'
      : level === 'High'
        ? 'Significant surface runoff and river elevation demand active monitoring and pre-staging.'
        : level === 'Moderate'
          ? 'Localized waterlogging and elevated river flow are plausible if rainfall persists.'
          : 'Current inputs indicate manageable runoff within nominal basin drainage capacity.');

  const preventiveActionsMap: Record<RiskLevel, string[]> = {
    Low: [
      'Maintain routine river-gauge telemetry checks every 6 hours.',
      'Keep stormwater drains and culvert grates clear of debris.',
      'Verify standby rescue boat readiness and volunteer rosters.',
    ],
    Moderate: [
      'Issue weather advisory notices for low-lying streets and underpasses.',
      'Inspect floodgates, retention basins, and pump backup generators.',
      'Stage mobile dewatering pumps and traffic barricades near known hotspots.',
    ],
    High: [
      'Activate district emergency operations briefings and river patrols.',
      'Pre-position rescue boats, ambulances, and medical kits near high-density wards.',
      'Advise vulnerable households and basement facilities to move critical assets upward.',
      'Prepare temporary relief shelters with potable water and backup power.',
    ],
    Critical: [
      'Initiate immediate evacuation alerts for low-elevation and riverbank zones.',
      'Deploy rescue boats, swift-water personnel, and triage ambulances immediately.',
      'Shut down exposed electrical substations and restrict bridge/causeway crossings.',
      'Open emergency shelters and activate supply-chain dispatch for food and medical kits.',
    ],
  };

  return {
    score: totalScore,
    percentage: Math.round(totalScore),
    level,
    contributions,
    explanation,
    preventiveActions: preventiveActionsMap[level],
    disclaimer:
      'Transparent academic weighted formula for demonstration. Not a real-world certified or field-validated meteorological forecast.',
  };
}

/**
 * Largest-remainder integer allocation so assigned counts strictly sum to min(totalAvailable, totalRequired)
 * while respecting proportional priority weights deterministically.
 */
function distributeIntegerResource(
  totalAvailable: number,
  rawWeights: number[],
  requiredCounts: number[]
): number[] {
  const n = rawWeights.length;
  const allocated = new Array<number>(n).fill(0);
  const avail = Math.max(0, Math.floor(totalAvailable));
  if (avail === 0 || n === 0) return allocated;

  const weightSum = rawWeights.reduce((acc, w) => acc + Math.max(0, w), 0);
  if (weightSum <= 0) return allocated;

  const totalReq = requiredCounts.reduce((acc, r) => acc + r, 0);
  // If inventory covers or exceeds total requirement, fulfill requirements exactly
  if (avail >= totalReq && totalReq > 0) {
    return requiredCounts.map((r) => Math.max(0, Math.floor(r)));
  }

  // Otherwise proportional Hamilton largest-remainder capped by required counts
  const exactShares = rawWeights.map((w) => (Math.max(0, w) / weightSum) * avail);
  const floors = exactShares.map((s) => Math.floor(s));
  let assigned = floors.reduce((acc, v) => acc + v, 0);
  const remainders = exactShares
    .map((s, idx) => ({ idx, rem: s - Math.floor(s) }))
    .sort((a, b) => b.rem - a.rem || rawWeights[b.idx] - rawWeights[a.idx]);

  for (let i = 0; i < remainders.length && assigned < avail; i++) {
    floors[remainders[i].idx] += 1;
    assigned += 1;
  }
  return floors;
}

export function allocateEmergencyResources(
  inventory: ResourceInventory,
  regions: RegionAllocationInput[]
): ResourceAllocationResult {
  const safeInventory: ResourceInventory = {
    boats: Math.max(0, Math.floor(inventory.boats)),
    ambulances: Math.max(0, Math.floor(inventory.ambulances)),
    personnel: Math.max(0, Math.floor(inventory.personnel)),
    foodUnits: Math.max(0, Math.floor(inventory.foodUnits)),
    medicalKits: Math.max(0, Math.floor(inventory.medicalKits)),
  };

  // Weighted priority index: 45% severity, 25% population scale, 15% accessibility difficulty, 15% medical urgency
  const maxPop = Math.max(1, ...regions.map((r) => r.population));
  const rawPriorities = regions.map((r) => {
    const sevN = clamp01(r.severity / 100);
    const popN = clamp01(r.population / maxPop);
    const accN = clamp01((r.accessibilityDifficulty - 1) / 4);
    const medN = clamp01((r.medicalUrgency - 1) / 4);
    const composite = 0.45 * sevN + 0.25 * popN + 0.15 * accN + 0.15 * medN;
    return Math.max(0.05, composite * (0.6 + sevN * 0.8));
  });

  const priorityTotal = rawPriorities.reduce((a, b) => a + b, 0) || 1;

  // Deterministic engineering demand estimates per region
  const requiredList = regions.map((r) => {
    const affectedEst = Math.round(r.population * (0.04 + (r.severity / 100) * 0.42));
    const sevMult = 0.5 + r.severity / 100;
    return {
      boats: Math.max(1, Math.ceil((affectedEst / 4500) * sevMult * (0.7 + r.accessibilityDifficulty * 0.15))),
      ambulances: Math.max(1, Math.ceil((affectedEst / 6500) * (0.6 + r.medicalUrgency * 0.2))),
      personnel: Math.max(5, Math.ceil((affectedEst / 950) * sevMult)),
      foodUnits: Math.max(100, Math.ceil(affectedEst * 0.85)),
      medicalKits: Math.max(20, Math.ceil(affectedEst * 0.18 * (0.7 + r.medicalUrgency * 0.15))),
    };
  });

  const totalRequired: ResourceInventory = {
    boats: requiredList.reduce((a, b) => a + b.boats, 0),
    ambulances: requiredList.reduce((a, b) => a + b.ambulances, 0),
    personnel: requiredList.reduce((a, b) => a + b.personnel, 0),
    foodUnits: requiredList.reduce((a, b) => a + b.foodUnits, 0),
    medicalKits: requiredList.reduce((a, b) => a + b.medicalKits, 0),
  };

  const boatAlloc = distributeIntegerResource(safeInventory.boats, rawPriorities, requiredList.map((r) => r.boats));
  const ambAlloc = distributeIntegerResource(safeInventory.ambulances, rawPriorities, requiredList.map((r) => r.ambulances));
  const persAlloc = distributeIntegerResource(safeInventory.personnel, rawPriorities, requiredList.map((r) => r.personnel));
  const foodAlloc = distributeIntegerResource(safeInventory.foodUnits, rawPriorities, requiredList.map((r) => r.foodUnits));
  const medAlloc = distributeIntegerResource(safeInventory.medicalKits, rawPriorities, requiredList.map((r) => r.medicalKits));

  const rankedIndices = regions
    .map((_, idx) => ({ idx, score: rawPriorities[idx] }))
    .sort((a, b) => b.score - a.score);
  const rankMap = new Map<number, number>();
  rankedIndices.forEach((entry, rankIdx) => rankMap.set(entry.idx, rankIdx + 1));

  const allocations: RegionAllocationRow[] = regions.map((r, idx) => {
    const req = requiredList[idx];
    const shortages: string[] = [];
    if (boatAlloc[idx] < req.boats) shortages.push(`Boats (-${req.boats - boatAlloc[idx]})`);
    if (ambAlloc[idx] < req.ambulances) shortages.push(`Ambulances (-${req.ambulances - ambAlloc[idx]})`);
    if (persAlloc[idx] < req.personnel) shortages.push(`Personnel (-${req.personnel - persAlloc[idx]})`);
    if (foodAlloc[idx] < req.foodUnits) shortages.push(`Food (-${(req.foodUnits - foodAlloc[idx]).toLocaleString()})`);
    if (medAlloc[idx] < req.medicalKits) shortages.push(`Med Kits (-${(req.medicalKits - medAlloc[idx]).toLocaleString()})`);

    return {
      id: r.id,
      name: r.name,
      population: r.population,
      severity: r.severity,
      riskLevel: classifyRiskLevel(r.severity),
      priorityRank: rankMap.get(idx) ?? idx + 1,
      priorityScore: Number(((rawPriorities[idx] / priorityTotal) * 100).toFixed(1)),
      priorityShare: Number((rawPriorities[idx] / priorityTotal).toFixed(4)),
      boats: boatAlloc[idx],
      ambulances: ambAlloc[idx],
      personnel: persAlloc[idx],
      foodUnits: foodAlloc[idx],
      medicalKits: medAlloc[idx],
      requiredBoats: req.boats,
      requiredAmbulances: req.ambulances,
      requiredPersonnel: req.personnel,
      requiredFoodUnits: req.foodUnits,
      requiredMedicalKits: req.medicalKits,
      shortageFlag: shortages.length > 0,
      shortages,
    };
  });

  allocations.sort((a, b) => a.priorityRank - b.priorityRank);

  const netBalance: ResourceInventory = {
    boats: safeInventory.boats - totalRequired.boats,
    ambulances: safeInventory.ambulances - totalRequired.ambulances,
    personnel: safeInventory.personnel - totalRequired.personnel,
    foodUnits: safeInventory.foodUnits - totalRequired.foodUnits,
    medicalKits: safeInventory.medicalKits - totalRequired.medicalKits,
  };

  const shortageWarnings: string[] = [];
  if (netBalance.boats < 0) shortageWarnings.push(`Rescue boats short by ${Math.abs(netBalance.boats)} units against estimated demand.`);
  if (netBalance.ambulances < 0) shortageWarnings.push(`Ambulances short by ${Math.abs(netBalance.ambulances)} units against triage demand.`);
  if (netBalance.personnel < 0) shortageWarnings.push(`Rescue personnel short by ${Math.abs(netBalance.personnel)} responders.`);
  if (netBalance.foodUnits < 0) shortageWarnings.push(`Food supply packs short by ${Math.abs(netBalance.foodUnits).toLocaleString()} units.`);
  if (netBalance.medicalKits < 0) shortageWarnings.push(`Medical kits short by ${Math.abs(netBalance.medicalKits).toLocaleString()} kits.`);

  return {
    inventory: safeInventory,
    totalRequired,
    netBalance,
    shortageWarnings,
    allocations,
    methodologyNote:
      'Priority weights combine flood severity (45%), population exposure (25%), accessibility difficulty (15%), and medical urgency (15%), allocated using Hamilton largest-remainder rounding so assignments remain exact integers bounded by inventory.',
  };
}

export const INITIAL_BASE_REGIONS: Array<Omit<FloodRegion, 'riskScore' | 'riskLevel' | 'affectedPopulation' | 'availableBoats' | 'availableAmbulances' | 'availablePersonnel'>> = [
  {
    id: 'godavari-delta',
    name: 'Godavari Delta Sector',
    state: 'Andhra Pradesh',
    coordinates: [16.95, 81.92],
    rainfallMm: 168,
    waterLevelM: 8.6,
    dangerLevelM: 7.5,
    soilMoisturePct: 86,
    populationDensity: 4200,
    population: 185000,
    drainageCapacity: 42,
    elevationM: 11,
    floodHistoryScore: 8,
    accessibilityDifficulty: 4,
    medicalUrgency: 4,
  },
  {
    id: 'musi-urban',
    name: 'Musi Urban Basin',
    state: 'Telangana',
    coordinates: [17.38, 78.48],
    rainfallMm: 124,
    waterLevelM: 5.4,
    dangerLevelM: 6.2,
    soilMoisturePct: 72,
    populationDensity: 11800,
    population: 295000,
    drainageCapacity: 38,
    elevationM: 48,
    floodHistoryScore: 6,
    accessibilityDifficulty: 2,
    medicalUrgency: 4,
  },
  {
    id: 'krishna-plain',
    name: 'Krishna Floodplain',
    state: 'Andhra Pradesh',
    coordinates: [16.51, 80.65],
    rainfallMm: 142,
    waterLevelM: 7.3,
    dangerLevelM: 7.0,
    soilMoisturePct: 79,
    populationDensity: 5100,
    population: 162000,
    drainageCapacity: 50,
    elevationM: 19,
    floodHistoryScore: 7,
    accessibilityDifficulty: 3,
    medicalUrgency: 3,
  },
  {
    id: 'brahmaputra-north',
    name: 'Brahmaputra North Bank',
    state: 'Assam',
    coordinates: [26.20, 91.74],
    rainfallMm: 210,
    waterLevelM: 10.4,
    dangerLevelM: 8.8,
    soilMoisturePct: 92,
    populationDensity: 2800,
    population: 148000,
    drainageCapacity: 35,
    elevationM: 14,
    floodHistoryScore: 9,
    accessibilityDifficulty: 5,
    medicalUrgency: 5,
  },
  {
    id: 'yamuna-east',
    name: 'Yamuna East Embankment',
    state: 'Delhi NCR',
    coordinates: [28.63, 77.26],
    rainfallMm: 92,
    waterLevelM: 6.1,
    dangerLevelM: 6.8,
    soilMoisturePct: 68,
    populationDensity: 14200,
    population: 240000,
    drainageCapacity: 54,
    elevationM: 64,
    floodHistoryScore: 6,
    accessibilityDifficulty: 2,
    medicalUrgency: 3,
  },
  {
    id: 'kaveri-coast',
    name: 'Kaveri Coastal Zone',
    state: 'Tamil Nadu',
    coordinates: [10.95, 79.64],
    rainfallMm: 64,
    waterLevelM: 3.5,
    dangerLevelM: 5.5,
    soilMoisturePct: 52,
    populationDensity: 3100,
    population: 112000,
    drainageCapacity: 68,
    elevationM: 22,
    floodHistoryScore: 4,
    accessibilityDifficulty: 2,
    medicalUrgency: 2,
  },
  {
    id: 'mahanadi-lower',
    name: 'Mahanadi Lower Valley',
    state: 'Odisha',
    coordinates: [20.46, 85.88],
    rainfallMm: 154,
    waterLevelM: 7.9,
    dangerLevelM: 7.4,
    soilMoisturePct: 84,
    populationDensity: 3800,
    population: 138000,
    drainageCapacity: 46,
    elevationM: 18,
    floodHistoryScore: 8,
    accessibilityDifficulty: 4,
    medicalUrgency: 4,
  },
  {
    id: 'narmada-riverside',
    name: 'Narmada Riverside Belt',
    state: 'Gujarat',
    coordinates: [21.70, 72.99],
    rainfallMm: 52,
    waterLevelM: 2.9,
    dangerLevelM: 6.0,
    soilMoisturePct: 44,
    populationDensity: 2400,
    population: 96000,
    drainageCapacity: 74,
    elevationM: 36,
    floodHistoryScore: 3,
    accessibilityDifficulty: 1,
    medicalUrgency: 2,
  },
];

export const DEFAULT_INVENTORY: ResourceInventory = {
  boats: 120,
  ambulances: 85,
  personnel: 1150,
  foodUnits: 185000,
  medicalKits: 42000,
};

export const FLOOD_SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'normal_rainfall',
    name: 'Normal Rainfall',
    subtitle: 'Baseline monsoon conditions',
    description: 'Typical seasonal showers within basin drainage capacity with isolated low-risk waterlogging.',
    rainfallMultiplier: 0.45,
    waterLevelDeltaM: -2.2,
    soilMoistureDelta: -22,
    drainagePenalty: -10,
    targetRegionIds: 'all',
  },
  {
    id: 'heavy_rainfall',
    name: 'Heavy Rainfall',
    subtitle: 'Active regional monsoon surge',
    description: 'Sustained downpour pushing major river deltas toward danger marks and stressing urban drains.',
    rainfallMultiplier: 1.05,
    waterLevelDeltaM: 0.4,
    soilMoistureDelta: 5,
    drainagePenalty: 6,
    targetRegionIds: 'all',
  },
  {
    id: 'extreme_rainfall',
    name: 'Extreme Rainfall',
    subtitle: 'Severe cloudburst & saturation',
    description: 'Widespread extreme precipitation exceeding 200 mm/24h across saturated river catchments.',
    rainfallMultiplier: 1.55,
    waterLevelDeltaM: 2.6,
    soilMoistureDelta: 18,
    drainagePenalty: 18,
    targetRegionIds: 'all',
  },
  {
    id: 'river_overflow',
    name: 'River Overflow',
    subtitle: 'Embankment breach simulation',
    description: 'Upstream dam discharge raises river stages sharply along Brahmaputra, Godavari, Krishna, and Mahanadi.',
    rainfallMultiplier: 1.15,
    waterLevelDeltaM: 3.4,
    soilMoistureDelta: 14,
    drainagePenalty: 12,
    targetRegionIds: ['brahmaputra-north', 'godavari-delta', 'krishna-plain', 'mahanadi-lower'],
  },
  {
    id: 'urban_flooding',
    name: 'Urban Flooding',
    subtitle: 'High-density stormwater failure',
    description: 'Intense localized rain overwhelms impervious concrete drainage corridors in Musi and Yamuna zones.',
    rainfallMultiplier: 1.65,
    waterLevelDeltaM: 1.8,
    soilMoistureDelta: 16,
    drainagePenalty: 28,
    targetRegionIds: ['musi-urban', 'yamuna-east'],
  },
  {
    id: 'multi_region_flooding',
    name: 'Multiple-Region Flooding',
    subtitle: 'Simultaneous multi-basin crisis',
    description: 'Synchronized storm systems stress emergency resource logistics across six river basins at once.',
    rainfallMultiplier: 1.42,
    waterLevelDeltaM: 2.3,
    soilMoistureDelta: 16,
    drainagePenalty: 15,
    targetRegionIds: ['godavari-delta', 'musi-urban', 'krishna-plain', 'brahmaputra-north', 'yamuna-east', 'mahanadi-lower'],
  },
];

export function computeRegionsForScenario(scenarioId: FloodScenarioId): FloodRegion[] {
  const scenario = FLOOD_SCENARIOS.find((s) => s.id === scenarioId) ?? FLOOD_SCENARIOS[1];
  return INITIAL_BASE_REGIONS.map((base) => {
    const targeted = scenario.targetRegionIds === 'all' || scenario.targetRegionIds.includes(base.id);
    const rainMult = targeted ? scenario.rainfallMultiplier : 0.72;
    const waterDelta = targeted ? scenario.waterLevelDeltaM : -0.8;
    const soilDelta = targeted ? scenario.soilMoistureDelta : -8;
    const drainPen = targeted ? scenario.drainagePenalty : -4;

    const rainfallMm = Math.max(12, Math.min(280, Math.round(base.rainfallMm * rainMult)));
    const waterLevelM = Number(Math.max(1.2, Math.min(12.8, base.waterLevelM + waterDelta)).toFixed(2));
    const soilMoisturePct = Math.max(20, Math.min(100, Math.round(base.soilMoisturePct + soilDelta)));
    const drainageCapacity = Math.max(12, Math.min(95, Math.round(base.drainageCapacity - drainPen)));

    const risk = analyzeFloodRisk({
      rainfallMm,
      waterLevelM,
      soilMoisturePct,
      populationDensity: base.populationDensity,
      drainageCapacity,
      elevationM: base.elevationM,
      floodHistory: base.floodHistoryScore,
    });

    const affectedPopulation = Math.round(base.population * (0.03 + Math.pow(risk.score / 100, 1.45) * 0.56));
    const availableBoats = Math.max(3, Math.round((affectedPopulation / 6000) * 0.8 + 4));
    const availableAmbulances = Math.max(2, Math.round((affectedPopulation / 9500) * 0.8 + 3));
    const availablePersonnel = Math.max(18, Math.round((affectedPopulation / 1200) * 0.9 + 20));

    return {
      ...base,
      rainfallMm,
      waterLevelM,
      soilMoisturePct,
      drainageCapacity,
      riskScore: risk.score,
      riskLevel: risk.level,
      affectedPopulation,
      availableBoats,
      availableAmbulances,
      availablePersonnel,
    };
  });
}

export function generateAlertsFromRegions(regions: FloodRegion[], scenarioLabel: string): FloodAlert[] {
  const sorted = [...regions].sort((a, b) => b.riskScore - a.riskScore);
  const nowLabels = ['4 min ago', '11 min ago', '19 min ago', '27 min ago', '41 min ago', '58 min ago'];

  return sorted.slice(0, 6).map((region, idx) => {
    const overDanger = region.waterLevelM - region.dangerLevelM;
    const title =
      region.riskLevel === 'Critical'
        ? `Critical Evacuation Advisory — ${region.name}`
        : region.riskLevel === 'High'
          ? `High Water-Level Warning — ${region.name}`
          : region.riskLevel === 'Moderate'
            ? `Moderate Runoff Watch — ${region.name}`
            : `Nominal Basin Update — ${region.name}`;

    const message =
      `[${scenarioLabel}] Rainfall at ${region.rainfallMm} mm/24h, gauge at ${region.waterLevelM.toFixed(1)} m ` +
      `(${overDanger >= 0 ? `+${overDanger.toFixed(1)} m above` : `${Math.abs(overDanger).toFixed(1)} m below`} danger mark). ` +
      `Estimated ${region.affectedPopulation.toLocaleString()} residents exposed.`;

    const recommendedAction =
      region.riskLevel === 'Critical'
        ? 'Evacuate low-lying wards immediately and deploy swift-water boats.'
        : region.riskLevel === 'High'
          ? 'Pre-stage ambulances, pumps, and medical kits near river embankments.'
          : region.riskLevel === 'Moderate'
            ? 'Clear arterial storm drains and maintain 2-hour gauge monitoring.'
            : 'Continue standard scheduled telemetry verification.';

    return {
      id: `alert-${region.id}-${idx}`,
      regionId: region.id,
      regionName: region.name,
      level: region.riskLevel,
      title,
      message,
      timestamp: nowLabels[idx] ?? '1 hr ago',
      recommendedAction,
    };
  });
}

export const EMERGENCY_CONTACTS = [
  { organization: 'National Disaster Response Force (Demo)', role: 'Water Rescue & Evacuation', phone: '1078 (Control Desk)', coverage: 'All Monitored Basins' },
  { organization: 'Central Flood Forecasting Unit (Demo)', role: 'Hydrology & Gauge Warnings', phone: '1800-112-400 (Sample)', coverage: 'River Telemetry Grid' },
  { organization: 'Emergency Medical Dispatch (Demo)', role: 'Ambulance & Trauma Triage', phone: '108 (Standard)', coverage: 'Regional Hospitals' },
  { organization: 'District Relief Logistics Cell (Demo)', role: 'Food Packs & Shelter Operations', phone: '1070 (State Desk)', coverage: 'Shelter Corridors' },
];

export const DEFAULT_TRANSFORMATION_MATRIX = [
  [0.42, 0.35, 0.18, 0.05], // Structural Flood Risk Index
  [0.25, 0.45, 0.22, 0.08], // Inundation Severity Factor
  [0.10, 0.20, 0.15, 0.55], // Population Exposure Load
  [0.15, 0.30, 0.10, 0.45], // Emergency Demand Indicator
];

export const DEFAULT_INPUT_LABELS = ['Rainfall', 'Water Level', 'Soil Moisture', 'Pop. Density'];
export const DEFAULT_INPUT_VECTOR = [0.68, 0.72, 0.80, 0.54]; // Normalized 0-1 values
export const DEFAULT_OUTPUT_LABELS = [
  'Flood Risk Index',
  'Inundation Severity',
  'Population Exposure',
  'Emergency Demand',
];
export const DEFAULT_OUTPUT_UNITS = ['idx', 'idx', 'idx', 'idx'];

export const RANK_NULLITY_PRESETS = [
  {
    id: 'full_rank',
    name: 'Full Rank (4×4)',
    description: 'All four flood parameter columns are linearly independent (Rank 4, Nullity 0).',
    matrix: [
      [0.42, 0.35, 0.18, 0.05],
      [0.25, 0.45, 0.22, 0.08],
      [0.10, 0.20, 0.15, 0.55],
      [0.15, 0.30, 0.10, 0.45],
    ],
  },
  {
    id: 'redundant_column',
    name: 'Dependent Sensor (3×4)',
    description: 'Column 3 equals Col 1 + Col 2, creating a 1-dimensional null space (Rank 2, Nullity 2).',
    matrix: [
      [1, 2, 3, 0],
      [0, 1, 1, 2],
      [1, 3, 4, 2],
    ],
  },
  {
    id: 'classroom_classic',
    name: 'Textbook Example (3×3)',
    description: 'Row 3 is Row 1 + Row 2; demonstrates a singular matrix with determinant 0 (Rank 2, Nullity 1).',
    matrix: [
      [1, 2, 1],
      [2, 5, 3],
      [3, 7, 4],
    ],
  },
  {
    id: 'overdetermined',
    name: 'Tall Matrix (4×3)',
    description: 'Four impact indicators mapped from three inputs where Col 3 = 2·Col 1 − Col 2 (Rank 2, Nullity 1).',
    matrix: [
      [1, 0, 2],
      [0, 1, -1],
      [1, 1, 1],
      [2, -1, 5],
    ],
  },
];
