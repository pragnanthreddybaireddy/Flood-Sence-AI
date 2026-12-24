import { useState } from 'react';
import { CheckCircle2, Info, Minus, Plus } from 'lucide-react';
import { RANK_NULLITY_PRESETS } from '../lib/floodModel';
import { analyzeRankNullity, formatMatrixNumber } from '../lib/mathEngine';
import type { Matrix, RankNullityResult } from '../lib/mathEngine';
import { submitRankNullity } from '../lib/api';

function clone(m: Matrix): Matrix {
  return m.map((r) => [...r]);
}

export function RankNullityLabPage() {
  const [matrix, setMatrix] = useState<Matrix>(() => clone(RANK_NULLITY_PRESETS[1].matrix));
  const [analysis, setAnalysis] = useState<RankNullityResult>(() =>
    analyzeRankNullity(RANK_NULLITY_PRESETS[1].matrix)
  );
  const [showOps, setShowOps] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const recompute = async (nextM: Matrix) => {
    setError(null);
    try {
      const localRes = analyzeRankNullity(nextM);
      setAnalysis(localRes);
      const apiRes = await submitRankNullity(nextM);
      setAnalysis(apiRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze matrix.');
    }
  };

  const handleCell = (r: number, c: number, raw: string) => {
    const num = raw === '' || raw === '-' ? 0 : Number(raw);
    if (!Number.isFinite(num)) return;
    const nextM = matrix.map((row, ri) =>
      ri === r ? row.map((cell, ci) => (ci === c ? num : cell)) : [...row]
    );
    setMatrix(nextM);
    void recompute(nextM);
  };

  const adjustRows = (delta: number) => {
    const nextRows = Math.max(2, Math.min(5, matrix.length + delta));
    if (nextRows === matrix.length) return;
    const cols = matrix[0]?.length ?? 3;
    const nextM =
      delta > 0
        ? [...clone(matrix), new Array(cols).fill(0)]
        : clone(matrix).slice(0, nextRows);
    setMatrix(nextM);
    void recompute(nextM);
  };

  const adjustCols = (delta: number) => {
    const cols = matrix[0]?.length ?? 3;
    const nextCols = Math.max(2, Math.min(5, cols + delta));
    if (nextCols === cols) return;
    const nextM = matrix.map((r) => (delta > 0 ? [...r, 0] : r.slice(0, nextCols)));
    setMatrix(nextM);
    void recompute(nextM);
  };

  const pivotSet = new Set(analysis.pivotColumns);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-cyan-400 mb-1">
          Linear Algebra Theorem Verification · Live Gauss-Jordan Elimination
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Rank-Nullity Theorem Analysis
        </h2>
        <p className="mt-1 text-sm text-slate-400 max-w-3xl">
          Verify <span className="font-mono text-cyan-300">Rank(A) + Nullity(A) = n</span> on real transformation matrices. Explore pivot columns, dependent columns, the null space (kernel), and the column space (range) computed from scratch.
        </p>
      </div>

      {/* Presets & Dimension Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {RANK_NULLITY_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                const nextM = clone(preset.matrix);
                setMatrix(nextM);
                void recompute(nextM);
              }}
              className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-[#081326] hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {preset.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-300">
          <div className="flex items-center gap-1.5">
            <span>Rows ({matrix.length}):</span>
            <button type="button" onClick={() => adjustRows(-1)} className="p-1 rounded bg-slate-800 hover:bg-slate-700" aria-label="Remove row">
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => adjustRows(1)} className="p-1 rounded bg-slate-800 hover:bg-slate-700" aria-label="Add row">
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <span>Cols ({matrix[0]?.length ?? 0}):</span>
            <button type="button" onClick={() => adjustCols(-1)} className="p-1 rounded bg-slate-800 hover:bg-slate-700" aria-label="Remove column">
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => adjustCols(1)} className="p-1 rounded bg-slate-800 hover:bg-slate-700" aria-label="Add column">
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Theorem Identity Hero Strip */}
      <div className="glass-panel rounded-xl p-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-center text-center">
          <div>
            <div className="text-xs text-slate-400">Rank(A) · dim(Col(A))</div>
            <div className="font-mono text-3xl font-bold text-cyan-300 tabular-nums mt-1">
              {analysis.rank}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Independent columns</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Nullity(A) · dim(Ker(A))</div>
            <div className="font-mono text-3xl font-bold text-amber-400 tabular-nums mt-1">
              {analysis.nullity}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Dependent / free columns</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Columns of A (n)</div>
            <div className="font-mono text-3xl font-bold text-white tabular-nums mt-1">
              {analysis.cols}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">{analysis.rows}×{analysis.cols} matrix</div>
          </div>
          <div className="p-3 rounded-lg bg-[#050d1a] border border-emerald-500/30">
            <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-400 font-medium">
              <CheckCircle2 className="w-4 h-4" />
              <span>Theorem Verified</span>
            </div>
            <div className="font-mono text-sm font-semibold text-white tabular-nums mt-1">
              {analysis.rank} + {analysis.nullity} = {analysis.cols}
            </div>
            {analysis.determinant !== null && (
              <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                det(A) = {formatMatrixNumber(analysis.determinant)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Editable Matrix A and RREF(A) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Matrix A Editor */}
        <div className="lg:col-span-6 glass-panel rounded-xl p-5 overflow-x-auto">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display text-base font-semibold text-white">Input Matrix A</h3>
            <span className="text-[11px] text-slate-400">Edit any entry to recompute</span>
          </div>
          <table className="border-separate border-spacing-2 mx-auto">
            <thead>
              <tr>
                {matrix[0]?.map((_, ci) => (
                  <th
                    key={`h-${ci}`}
                    className={`text-[11px] font-mono font-medium pb-1 ${
                      pivotSet.has(ci) ? 'text-cyan-400' : 'text-amber-400'
                    }`}
                  >
                    c{ci + 1} · {pivotSet.has(ci) ? 'Indep' : 'Dep'}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row, ri) => (
                <tr key={`mr-${ri}`}>
                  {row.map((val, ci) => (
                    <td key={`mc-${ri}-${ci}`}>
                      <input
                        type="number"
                        step="0.5"
                        value={val}
                        onChange={(e) => handleCell(ri, ci, e.target.value)}
                        aria-label={`Matrix A row ${ri + 1} column ${ci + 1}`}
                        className={`w-16 px-2 py-2 text-center font-mono text-xs rounded-lg bg-[#050d1a] text-white tabular-nums border ${
                          pivotSet.has(ci) ? 'border-cyan-500/40' : 'border-amber-500/40'
                        }`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {error && <p className="mt-3 text-xs text-red-400 text-center">{error}</p>}
        </div>

        {/* RREF Output */}
        <div className="lg:col-span-6 glass-panel rounded-xl p-5 overflow-x-auto">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-display text-base font-semibold text-white">
              Reduced Row Echelon Form · RREF(A)
            </h3>
            <span className="text-[11px] text-slate-400">
              {analysis.pivotPositions.length} leading 1{analysis.pivotPositions.length === 1 ? '' : 's'}
            </span>
          </div>
          <table className="border-separate border-spacing-2 mx-auto">
            <thead>
              <tr>
                {analysis.rref[0]?.map((_, ci) => (
                  <th key={`rh-${ci}`} className="text-[11px] font-mono text-slate-400 pb-1">
                    c{ci + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {analysis.rref.map((row, ri) => (
                <tr key={`rr-${ri}`}>
                  {row.map((val, ci) => {
                    const isPivot = analysis.pivotPositions.some(
                      (p) => p.row === ri && p.col === ci
                    );
                    return (
                      <td
                        key={`rc-${ri}-${ci}`}
                        className={`w-16 px-2 py-2 text-center font-mono text-xs rounded-lg tabular-nums border ${
                          isPivot
                            ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200 font-semibold'
                            : 'bg-[#050d1a] border-slate-800 text-slate-300'
                        }`}
                      >
                        {formatMatrixNumber(val)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interpretation & Subspaces */}
      <div className="glass-panel rounded-xl p-5 flex items-start gap-3">
        <Info className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-white">Flood Analysis Interpretation</h3>
          <p className="text-sm text-slate-300 leading-relaxed">{analysis.interpretation}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Column Space (Range) Basis */}
        <div className="glass-panel rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-white">
            Range / Column Space Basis · Col(A)
          </h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Original columns at pivot indices ({analysis.pivotColumns.map((c) => `c${c + 1}`).join(', ') || 'none'}) span the reachable output space.
          </p>
          <div className="flex flex-wrap gap-3">
            {analysis.columnSpaceBasis.length === 0 ? (
              <span className="text-xs text-slate-400 font-mono">{'{ 0 } (zero matrix)'}</span>
            ) : (
              analysis.columnSpaceBasis.map((vec, idx) => (
                <div key={`col-${idx}`} className="px-3.5 py-2.5 rounded-lg bg-[#050d1a] border border-cyan-500/30 font-mono text-xs text-cyan-200 tabular-nums">
                  <div className="text-[10px] text-slate-400 mb-1">
                    v{idx + 1} (c{analysis.pivotColumns[idx] + 1})
                  </div>
                  <div className="flex flex-col items-center gap-0.5">
                    {vec.map((val, i) => (
                      <span key={`cv-${idx}-${i}`}>{formatMatrixNumber(val)}</span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Null Space (Kernel) Basis */}
        <div className="glass-panel rounded-xl p-5">
          <h3 className="font-display text-base font-semibold text-white">
            Kernel / Null Space Basis · Ker(A)
          </h3>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Vectors x satisfying A·x = 0. Free variables: {analysis.freeColumns.length > 0 ? analysis.freeColumns.map((c) => `x${c + 1}`).join(', ') : 'none'}.
          </p>
          <div className="flex flex-wrap gap-3">
            {analysis.nullSpaceBasis.length === 0 ? (
              <div className="p-3 rounded-lg bg-[#050d1a] border border-slate-800 text-xs text-slate-300">
                <span className="font-mono text-emerald-300">Ker(A) = {'{ 0 }'}</span> — trivial null space. Only the zero vector maps to zero output.
              </div>
            ) : (
              analysis.nullSpaceBasis.map((vec, idx) => (
                <div key={`null-${idx}`} className="px-3.5 py-2.5 rounded-lg bg-[#050d1a] border border-amber-500/35 font-mono text-xs text-amber-200 tabular-nums">
                  <div className="text-[10px] text-slate-400 mb-1">
                    n{idx + 1} (x{analysis.freeColumns[idx] + 1}=1)
                  </div>
                  <div className="flex flex-col items-center gap-0.5">
                    {vec.map((val, i) => (
                      <span key={`nv-${idx}-${i}`}>{formatMatrixNumber(val)}</span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Elementary Row Operations Trace */}
      <div className="glass-panel rounded-xl p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Row Reduction Step-by-Step Trace ({analysis.rowOperations.length} steps)
            </h3>
            <p className="text-xs text-slate-400">
              Gauss-Jordan elimination operations converting A into RREF(A).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowOps((v) => !v)}
            className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg whitespace-nowrap shrink-0"
          >
            {showOps ? 'Hide Steps' : 'Show Steps'}
          </button>
        </div>

        {showOps && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {analysis.rowOperations.length === 0 ? (
              <p className="text-xs text-slate-400">Matrix is already in Reduced Row Echelon Form.</p>
            ) : (
              analysis.rowOperations.map((op) => (
                <div key={op.step} className="p-3 rounded-lg bg-[#050d1a] border border-slate-800 space-y-2">
                  <div className="text-[11px] font-mono text-cyan-300">
                    Step {op.step}: {op.description}
                  </div>
                  <div className="font-mono text-[11px] text-slate-300 space-y-0.5 tabular-nums">
                    {op.matrix.map((row, ri) => (
                      <div key={`op-${op.step}-${ri}`} className="flex justify-center gap-2">
                        {row.map((v, ci) => (
                          <span key={`oc-${ci}`} className="w-10 text-center">
                            {formatMatrixNumber(v)}
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
