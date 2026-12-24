import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  DEFAULT_INVENTORY,
  FLOOD_SCENARIOS,
  allocateEmergencyResources,
  analyzeFloodRisk,
  computeRegionsForScenario,
  generateAlertsFromRegions,
} from './src/lib/floodModel.ts';
import {
  analyzeRankNullity,
  computeMatrixVectorTransformation,
  validateMatrix,
} from './src/lib/mathEngine.ts';
import type { FloodScenarioId, ResourceInventory } from './src/lib/floodModel.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STATE_FILE = path.resolve(DATA_DIR, 'floodsense-state.json');

interface PersistedState {
  activeScenarioId: FloodScenarioId;
  inventory: ResourceInventory;
  savedRiskAnalyses: number;
  updatedAt: string;
}

function loadState(): PersistedState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8')) as Partial<PersistedState>;
      const validScenario = FLOOD_SCENARIOS.some((s) => s.id === parsed.activeScenarioId)
        ? (parsed.activeScenarioId as FloodScenarioId)
        : 'heavy_rainfall';
      return {
        activeScenarioId: validScenario,
        inventory: {
          boats: Number(parsed.inventory?.boats ?? DEFAULT_INVENTORY.boats),
          ambulances: Number(parsed.inventory?.ambulances ?? DEFAULT_INVENTORY.ambulances),
          personnel: Number(parsed.inventory?.personnel ?? DEFAULT_INVENTORY.personnel),
          foodUnits: Number(parsed.inventory?.foodUnits ?? DEFAULT_INVENTORY.foodUnits),
          medicalKits: Number(parsed.inventory?.medicalKits ?? DEFAULT_INVENTORY.medicalKits),
        },
        savedRiskAnalyses: Number(parsed.savedRiskAnalyses ?? 0),
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      };
    }
  } catch {
    // Fall back to default demo state if file cannot be read
  }
  return {
    activeScenarioId: 'heavy_rainfall',
    inventory: { ...DEFAULT_INVENTORY },
    savedRiskAnalyses: 0,
    updatedAt: new Date().toISOString(),
  };
}

function saveState(state: PersistedState): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Non-fatal in read-only sandboxes
  }
}

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  let state = loadState();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'FloodSense AI API', scenario: state.activeScenarioId });
  });

  app.get('/api/regions', (_req, res) => {
    const scenario = FLOOD_SCENARIOS.find((s) => s.id === state.activeScenarioId) ?? FLOOD_SCENARIOS[1];
    const regions = computeRegionsForScenario(scenario.id);
    const alerts = generateAlertsFromRegions(regions, scenario.name);
    const allocation = allocateEmergencyResources(
      state.inventory,
      regions.map((r) => ({
        id: r.id,
        name: r.name,
        population: r.population,
        severity: r.riskScore,
        accessibilityDifficulty: r.accessibilityDifficulty,
        medicalUrgency: r.medicalUrgency,
      }))
    );
    res.json({
      scenario,
      regions,
      alerts,
      inventory: state.inventory,
      allocation,
      simulated: true,
    });
  });

  app.get('/api/alerts', (_req, res) => {
    const scenario = FLOOD_SCENARIOS.find((s) => s.id === state.activeScenarioId) ?? FLOOD_SCENARIOS[1];
    const regions = computeRegionsForScenario(scenario.id);
    const alerts = generateAlertsFromRegions(regions, scenario.name);
    res.json({ scenario: scenario.name, alerts, simulated: true });
  });

  app.post('/api/simulate', (req, res) => {
    const scenarioId = req.body?.scenarioId as FloodScenarioId | undefined;
    const scenario = FLOOD_SCENARIOS.find((s) => s.id === scenarioId);
    if (!scenario) {
      res.status(400).json({ error: 'Unknown flood simulation scenario ID.' });
      return;
    }
    state = { ...state, activeScenarioId: scenario.id, updatedAt: new Date().toISOString() };
    saveState(state);

    const regions = computeRegionsForScenario(scenario.id);
    const alerts = generateAlertsFromRegions(regions, scenario.name);
    const allocation = allocateEmergencyResources(
      state.inventory,
      regions.map((r) => ({
        id: r.id,
        name: r.name,
        population: r.population,
        severity: r.riskScore,
        accessibilityDifficulty: r.accessibilityDifficulty,
        medicalUrgency: r.medicalUrgency,
      }))
    );
    res.json({ scenario, regions, alerts, allocation, inventory: state.inventory, simulated: true });
  });

  app.post('/api/risk/analyze', (req, res) => {
    const body = req.body ?? {};
    const fields = ['rainfallMm', 'waterLevelM', 'soilMoisturePct', 'populationDensity', 'drainageCapacity', 'elevationM', 'floodHistory'] as const;
    for (const key of fields) {
      const val = Number(body[key]);
      if (!Number.isFinite(val) || val < 0) {
        res.status(400).json({ error: `Field "${key}" must be a non-negative number.` });
        return;
      }
    }
    const result = analyzeFloodRisk({
      rainfallMm: Number(body.rainfallMm),
      waterLevelM: Number(body.waterLevelM),
      soilMoisturePct: Number(body.soilMoisturePct),
      populationDensity: Number(body.populationDensity),
      drainageCapacity: Number(body.drainageCapacity),
      elevationM: Number(body.elevationM),
      floodHistory: Number(body.floodHistory),
    });
    state = { ...state, savedRiskAnalyses: state.savedRiskAnalyses + 1, updatedAt: new Date().toISOString() };
    saveState(state);
    res.json(result);
  });

  app.post('/api/resources/allocate', (req, res) => {
    const inv = req.body?.inventory;
    const regions = req.body?.regions;
    if (!inv || !Array.isArray(regions) || regions.length === 0) {
      res.status(400).json({ error: 'Valid resource inventory and at least one region are required.' });
      return;
    }
    const inventory: ResourceInventory = {
      boats: Math.max(0, Number(inv.boats) || 0),
      ambulances: Math.max(0, Number(inv.ambulances) || 0),
      personnel: Math.max(0, Number(inv.personnel) || 0),
      foodUnits: Math.max(0, Number(inv.foodUnits) || 0),
      medicalKits: Math.max(0, Number(inv.medicalKits) || 0),
    };
    state = { ...state, inventory, updatedAt: new Date().toISOString() };
    saveState(state);

    const parsedRegions = regions.map((r: Record<string, unknown>, i: number) => ({
      id: typeof r.id === 'string' && r.id.trim() ? r.id : `region-${i + 1}`,
      name: typeof r.name === 'string' && r.name.trim() ? r.name : `Region ${i + 1}`,
      population: Math.max(100, Number(r.population) || 10000),
      severity: Math.max(0, Math.min(100, Number(r.severity) || 0)),
      accessibilityDifficulty: Math.max(1, Math.min(5, Number(r.accessibilityDifficulty) || 3)),
      medicalUrgency: Math.max(1, Math.min(5, Number(r.medicalUrgency) || 3)),
    }));
    res.json(allocateEmergencyResources(inventory, parsedRegions));
  });

  app.post('/api/math/transform', (req, res) => {
    const { matrix, inputVector, inputLabels, outputLabels, outputUnits } = req.body ?? {};
    const valid = validateMatrix(matrix);
    if (!valid.valid) {
      res.status(400).json({ error: valid.error });
      return;
    }
    if (!Array.isArray(inputVector)) {
      res.status(400).json({ error: 'inputVector must be an array of numbers.' });
      return;
    }
    try {
      const result = computeMatrixVectorTransformation(matrix, inputVector, inputLabels, outputLabels, outputUnits);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Transformation calculation failed.' });
    }
  });

  app.post('/api/math/rank-nullity', (req, res) => {
    const { matrix } = req.body ?? {};
    const valid = validateMatrix(matrix);
    if (!valid.valid) {
      res.status(400).json({ error: valid.error });
      return;
    }
    try {
      const result = analyzeRankNullity(matrix);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Rank-nullity calculation failed.' });
    }
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`FloodSense AI server running on http://localhost:${port}`);
  });
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun && process.env.VERCEL !== '1') {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
