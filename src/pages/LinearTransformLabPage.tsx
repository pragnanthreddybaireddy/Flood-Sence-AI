import { useState } from 'react';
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
import { RotateCcw } from 'lucide-react';
import {
  DEFAULT_INPUT_LABELS,
  DEFAULT_INPUT_VECTOR,
  DEFAULT_OUTPUT_LABELS,
  DEFAULT_OUTPUT_UNITS,
  DEFAULT_TRANSFORMATION_MATRIX,
} from '../lib/floodModel';
import type { FloodRegion } from '../lib/floodModel';
import {
  computeMatrixVectorTransformation,
  formatMatrixNumber,
} from '../lib/mathEngine';
import type { LinearTransformationResult, Matrix, Vector } from '../lib/mathEngine';
import { submitLinearTransformation } from '../lib/api';

interface LinearTransformLabPageProps {
  regions: FloodRegion[];
}

const MATRIX_PRESETS: Array<{ name: string; matrix: Matrix }> = [
  { name: 'Balanced Hydrology', matrix: DEFAULT_TRANSFORMATION_MATRIX },
  {
    name: 'Rainfall Heavy',
    matrix: [
      [0.60, 0.25, 0.10, 0.05],
      [0.50, 0.30, 0.15, 0.05],
      [0.20, 0.15, 0.10, 0.55],
      [0.35, 0.25, 0.10, 0.30],
    ],
  },
  {
    name: 'Urban Exposure',
    matrix: [
      [0.25, 0.25, 0.15, 0.35],
      [0.20, 0.35, 0.20, 0.25],
      [0.10, 0.10, 0.05, 0.75],
      [0.15, 0.20, 0.05, 0.60],
    ],
  },
  {
    name: 'Identity (I₄)',
    matrix: [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ],
  },
];

export function LinearTransformLabPage({ regions }: LinearTransformLabPageProps) {
  const [matrix, setMatrix] = useState<Matrix>(() =>
    DEFAULT_TRANSFORMATION_MATRIX.map((r) => [...r])
  );
  const [inputVec, setInputVec] = useState<Vector>(() => [...DEFAULT_INPUT_VECTOR]);
  const [selectedRegionId, setSelectedRegionId] = useState<string>('');
  const [result, setResult] = useState<LinearTransformationResult>(() =>
    computeMatrixVectorTransformation(
      DEFAULT_TRANSFORMATION_MATRIX,
      DEFAULT_INPUT_VECTOR,
      DEFAULT_INPUT_LABELS,
      DEFAULT_OUTPUT_LABELS,
      DEFAULT_OUTPUT_UNITS
    )
  );
  const [error, setError] = useState<string | null>(null);

  const recompute = async (nextM: Matrix, nextX: Vector) => {
    setError(null);
    try {
      const computed = computeMatrixVectorTransformation(
        nextM,
        nextX,
        DEFAULT_INPUT_LABELS,
        DEFAULT_OUTPUT_LABELS,
        DEFAULT_OUTPUT_UNITS
      );
      setResult(computed);
      const apiComputed = await submitLinearTransformation(
        nextM,
        nextX,
        DEFAULT_INPUT_LABELS,
        DEFAULT_OUTPUT_LABELS,
        DEFAULT_OUTPUT_UNITS
      );
      setResult(apiComputed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transformation calculation failed.');
    }
  };

  const handleMatrixCell = (r: number, c: number, raw: string) => {
    const val = raw === '' || raw === '-' ? 0 : Number(raw);
    if (!Number.isFinite(val)) return;
    const nextM = matrix.map((row, ri) =>
      ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : [...row]
    );
    setMatrix(nextM);
    void recompute(nextM, inputVec);
  };

  const handleInputCell = (idx: number, raw: string) => {
    const val = raw === '' || raw === '-' ? 0 : Number(raw);
    if (!Number.isFinite(val)) return;
    const nextX = inputVec.map((x, i) => (i === idx ? val : x));
    setInputVec(nextX);
    void recompute(matrix, nextX);
  };

  const loadFromRegion = (regionId: string) => {
    setSelectedRegionId(regionId);
    const reg = regions.find((r) => r.id === regionId);
    if (!reg) return;
    const nextX: Vector = [
      Number(Math.min(1, reg.rainfallMm / 250).toFixed(2)),
      Number(Math.min(1, reg.waterLevelM / 12).toFixed(2)),
      Number(Math.min(1, reg.soilMoisturePct / 100).toFixed(2)),
      Number(Math.min(1, reg.populationDensity / 15000).toFixed(2)),
    ];
    setInputVec(nextX);
    void recompute(matrix, nextX);
  };

  const handleReset = () => {
    const freshM = DEFAULT_TRANSFORMATION_MATRIX.map((r) => [...r]);
    const freshX = [...DEFAULT_INPUT_VECTOR];
    setMatrix(freshM);
    setInputVec(freshX);
    setSelectedRegionId('');
    void recompute(freshM, freshX);
  };

  const comparisonData = DEFAULT_INPUT_LABELS.map((inLabel, i) => ({
    dimension: `Dim ${i + 1}`,
    inputLabel: inLabel,
    outputLabel: DEFAULT_OUTPUT_LABELS[i],
    inputValue: result.inputVector[i],
    outputValue: result.outputVector[i],
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-400 mb-1">
            Linear Algebra Laboratory · Matrix-Vector Mapping T(X) = AX
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Linear Transformation Laboratory
          </h2>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">
            Modify transformation matrix <span className="font-mono text-cyan-300">A</span> and normalized input vector <span className="font-mono text-cyan-300">X</span> to observe real-time output impact indicators <span className="font-mono text-cyan-300">Y = AX</span> and every arithmetic step.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedRegionId}
            onChange={(e) => loadFromRegion(e.target.value)}
            aria-label="Load normalized vector from region"
            className="px-3 py-2 text-xs bg-[#081326] border border-slate-700 rounded-lg text-slate-200"
          >
            <option value="">Load from basin...</option>
            {regions.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-400 mr-1">Matrix presets:</span>
        {MATRIX_PRESETS.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() => {
              const nextM = p.matrix.map((r) => [...r]);
              setMatrix(nextM);
              void recompute(nextM, inputVec);
            }}
            className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-[#081326] hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Interactive Equation Workspace: Y = A · X */}
      <div className="glass-panel rounded-xl p-6 overflow-x-auto">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h3 className="font-display text-base font-semibold text-white">
            Interactive Transformation: Y = A · X
          </h3>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            (4×1) = (4×4) · (4×1)
          </span>
        </div>

        <div className="flex flex-col xl:flex-row items-center justify-center gap-6 min-w-fit">
          {/* Matrix A */}
          <div className="space-y-2">
            <div className="text-xs font-mono text-cyan-300 text-center">Matrix A (Weights)</div>
            <div className="grid grid-cols-5 gap-2 items-center p-3 rounded-lg bg-[#050d1a] border border-slate-700/80">
              <div />
              {DEFAULT_INPUT_LABELS.map((lbl) => (
                <div key={lbl} className="text-[10px] text-slate-400 text-center truncate w-16" title={lbl}>
                  {lbl.split(' ')[0]}
                </div>
              ))}
              {matrix.map((row, ri) => (
                <div key={`row-${ri}`} className="contents">
                  <div className="text-[10px] text-slate-400 pr-1 text-right whitespace-nowrap">
                    y{ri + 1}
                  </div>
                  {row.map((val, ci) => (
                    <input
                      key={`${ri}-${ci}`}
                      type="number"
                      step="0.05"
                      value={val}
                      onChange={(e) => handleMatrixCell(ri, ci, e.target.value)}
                      aria-label={`Matrix A row ${ri + 1} column ${ci + 1}`}
                      className="w-16 px-2 py-1.5 text-center font-mono text-xs bg-[#0c1b33] border border-slate-700 rounded text-white tabular-nums focus:border-cyan-400"
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="font-mono text-2xl text-slate-500">×</div>

          {/* Input Vector X */}
          <div className="space-y-2">
            <div className="text-xs font-mono text-sky-300 text-center">Input Vector X</div>
            <div className="space-y-2 p-3 rounded-lg bg-[#050d1a] border border-slate-700/80">
              {inputVec.map((val, idx) => (
                <div key={DEFAULT_INPUT_LABELS[idx]} className="flex items-center gap-2.5">
                  <span className="w-24 text-[11px] text-slate-300 truncate">{DEFAULT_INPUT_LABELS[idx]}</span>
                  <input
                    type="number"
                    step="0.02"
                    value={val}
                    onChange={(e) => handleInputCell(idx, e.target.value)}
                    aria-label={`Input vector ${DEFAULT_INPUT_LABELS[idx]}`}
                    className="w-18 px-2 py-1.5 text-center font-mono text-xs bg-[#0c1b33] border border-sky-500/40 rounded text-sky-200 tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="font-mono text-2xl text-slate-500">=</div>

          {/* Output Vector Y */}
          <div className="space-y-2">
            <div className="text-xs font-mono text-emerald-300 text-center">Output Vector Y</div>
            <div className="space-y-2 p-3 rounded-lg bg-[#050d1a] border border-cyan-500/35">
              {result.outputVector.map((val, idx) => (
                <div key={DEFAULT_OUTPUT_LABELS[idx]} className="flex items-center justify-between gap-4 py-1">
                  <span className="text-[11px] text-slate-300 whitespace-nowrap">{DEFAULT_OUTPUT_LABELS[idx]}</span>
                  <span className="font-mono text-sm font-semibold text-cyan-300 tabular-nums">
                    {formatMatrixNumber(val)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {error && <p className="mt-4 text-xs text-red-400 text-center">{error}</p>}

        {/* Vector Magnitude Summary */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-xs text-slate-400">Input Euclidean Norm ‖X‖₂</div>
            <div className="font-mono text-xl font-semibold text-sky-300 tabular-nums mt-1">
              {result.inputNorm.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Output Euclidean Norm ‖Y‖₂</div>
            <div className="font-mono text-xl font-semibold text-cyan-300 tabular-nums mt-1">
              {result.outputNorm.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Magnitude Scaling Ratio (‖Y‖ / ‖X‖)</div>
            <div className="font-mono text-xl font-semibold text-white tabular-nums mt-1">
              {result.scalingFactor.toFixed(4)}×
            </div>
          </div>
        </div>
      </div>

      {/* Charts + Step-by-Step */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Vector Magnitude Visualization */}
        <div className="lg:col-span-5 glass-panel rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-white">
            Input vs. Transformed Vector Magnitude
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Visualizing how matrix A scales and re-weights normalized parameter magnitudes.
          </p>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
                <XAxis dataKey="dimension" tick={{ fill: '#94a3b8', fontSize: 11 }} />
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
                <Bar dataKey="inputValue" name="Input Xᵢ" fill="#38bdf8" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="outputValue" name="Output Yᵢ" fill="#06b6d4" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Step-by-Step Multiplication */}
        <div className="lg:col-span-7 glass-panel rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-white">
            Step-by-Step Matrix-Vector Multiplication
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Each output component yᵢ is the dot product of row i of A with input vector X.
          </p>
          <div className="space-y-3">
            {result.steps.map((step) => (
              <div key={step.rowIndex} className="p-3.5 rounded-lg bg-[#050d1a] border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">
                    y{step.rowIndex + 1} · {step.outputLabel}
                  </span>
                  <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums">
                    = {step.sum.toFixed(4)}
                  </span>
                </div>
                <div className="font-mono text-xs text-slate-300 overflow-x-auto whitespace-nowrap pb-1">
                  {step.terms.map((t, i) => (
                    <span key={t.colIndex}>
                      {i > 0 && <span className="text-slate-500"> + </span>}
                      <span className="text-cyan-200">{formatMatrixNumber(t.matrixValue)}</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-sky-200">{formatMatrixNumber(t.inputValue)}</span>
                    </span>
                  ))}
                  <span className="text-slate-500"> = </span>
                  {step.terms.map((t, i) => (
                    <span key={`p-${t.colIndex}`}>
                      {i > 0 && <span className="text-slate-500"> + </span>}
                      <span className="text-slate-200">{t.product.toFixed(3)}</span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
