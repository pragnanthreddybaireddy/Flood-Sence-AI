import { ArrowRight } from 'lucide-react';

const WORKFLOW_PIPELINE = [
  'Data Input',
  'Data Normalization',
  'Linear Transformation',
  'Flood Impact Analysis',
  'Risk Classification',
  'Emergency Resource Allocation',
  'Response Recommendations',
];

const OBJECTIVES = [
  'Model flood risk transparently using normalized multi-factor hydrological inputs and documented weights.',
  'Demonstrate matrix-vector multiplication (Y = AX) to convert sensor parameters into flood impact indicators.',
  'Verify the Rank-Nullity Theorem (Rank(A) + Nullity(A) = n) computationally through Gauss-Jordan RREF reduction.',
  'Support explainable, shortage-aware allocation of boats, ambulances, personnel, food packs, and medical kits.',
  'Provide an interactive scenario simulation workspace for students, evaluators, and disaster management demonstrations.',
];

const MATH_CONCEPTS = [
  { title: 'Vectors & Normalization', detail: 'Environmental inputs represented as X ∈ ℝ⁴ scaled into comparable bounded intervals.' },
  { title: 'Matrices & Transformations', detail: 'Weight matrix A maps raw normalized vectors to composite flood impact vector Y = AX.' },
  { title: 'Matrix Rank', detail: 'Number of pivot columns in RREF(A), measuring linearly independent feature directions.' },
  { title: 'Null Space (Kernel)', detail: 'Set of vectors x such that Ax = 0; captures redundant input combinations under A.' },
  { title: 'Range (Column Space)', detail: 'Span of pivot columns in A, defining all reachable output impact indicator combinations.' },
  { title: 'Rank-Nullity Theorem', detail: 'Computational proof on arbitrary matrices that Rank(A) + Nullity(A) equals column count n.' },
];

export function AboutProjectPage() {
  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-xl p-6 sm:p-8">
        <p className="text-xs font-medium text-cyan-400 mb-2">
          Project Group LG-02 · Academic Engineering Presentation
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight max-w-4xl">
          FloodSense AI – Intelligent Flood Impact Analysis and Emergency Resource Allocation Using Linear Transformations and Rank-Nullity
        </h2>
        <p className="mt-3 text-sm text-slate-300 leading-relaxed max-w-3xl">
          FloodSense AI bridges applied Linear Algebra with disaster management operations. Rather than presenting opaque black-box scores, every risk index, transformation step, matrix rank, null space basis, and emergency dispatch allocation is computed deterministically and displayed transparently.
        </p>
      </div>

      {/* Visual Workflow */}
      <div className="glass-panel rounded-xl p-6">
        <h3 className="font-display text-base font-semibold text-white mb-4">
          End-to-End Analytical Workflow
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          {WORKFLOW_PIPELINE.map((stage, idx) => (
            <div key={stage} className="flex items-center gap-2">
              <div className="px-3.5 py-2.5 rounded-lg bg-[#050d1a] border border-cyan-500/25 text-xs font-medium text-slate-100 whitespace-nowrap">
                <span className="font-mono text-cyan-400 mr-1.5">0{idx + 1}</span>
                {stage}
              </div>
              {idx < WORKFLOW_PIPELINE.length - 1 && (
                <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-xl p-6 space-y-3">
          <h3 className="font-display text-base font-semibold text-white">Problem Statement</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            Urban and riverine floods cause severe human and infrastructure losses when warning indicators are fragmented and emergency resource dispatch relies on ad-hoc estimates. Simultaneously, engineering students often study linear transformations, matrix rank, and nullity purely abstractly without seeing how they apply to real decision-support systems.
          </p>
          <h3 className="font-display text-base font-semibold text-white pt-3">Proposed Solution</h3>
          <p className="text-sm text-slate-300 leading-relaxed">
            A unified web platform combining simulated basin monitoring, Leaflet geospatial mapping, transparent weighted risk scoring, priority-driven resource allocation, and interactive linear algebra laboratories powered by live numerical Gauss-Jordan elimination.
          </p>
        </div>

        <div className="glass-panel rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-white mb-3">Project Objectives</h3>
          <ul className="space-y-2.5">
            {OBJECTIVES.map((obj, idx) => (
              <li key={obj} className="flex items-start gap-2.5 text-sm text-slate-300">
                <span className="font-mono text-xs text-cyan-400 mt-0.5 shrink-0">0{idx + 1}</span>
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Mathematical Concepts Grid */}
      <div className="glass-panel rounded-xl p-6">
        <h3 className="font-display text-base font-semibold text-white mb-4">
          Mathematical Concepts Implemented
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MATH_CONCEPTS.map((c) => (
            <div key={c.title} className="p-4 rounded-lg bg-[#050d1a] border border-slate-800">
              <div className="text-sm font-semibold text-cyan-300">{c.title}</div>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{c.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Architecture, Technologies, Outcomes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-panel rounded-xl p-6 space-y-2">
          <h3 className="font-display text-base font-semibold text-white">System Architecture</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Modular React + Vite frontend communicates over REST endpoints (<span className="font-mono text-cyan-300">/api/*</span>) with a live Node.js + Express + TypeScript backend implementing numerical linear algebra, risk scoring, allocation, and scenario state persistence.
          </p>
          <p className="text-xs text-slate-400 leading-relaxed pt-1">
            The linear algebra engine directly mirrors Gauss-Jordan RREF, rank, kernel, and dot-product routines implemented with NumPy/SciPy in Python FastAPI coursework architectures.
          </p>
        </div>

        <div className="glass-panel rounded-xl p-6 space-y-2">
          <h3 className="font-display text-base font-semibold text-white">Technologies Used</h3>
          <ul className="text-xs text-slate-300 space-y-1.5">
            <li><span className="text-slate-400">Frontend:</span> React 19, Vite, TypeScript, Tailwind CSS</li>
            <li><span className="text-slate-400">Charts &amp; Maps:</span> Recharts, Leaflet, OpenStreetMap</li>
            <li><span className="text-slate-400">Motion &amp; Icons:</span> Framer Motion, Lucide React</li>
            <li><span className="text-slate-400">Backend &amp; API:</span> Express REST server (TypeScript), JSON state persistence</li>
            <li><span className="text-slate-400">Mathematics:</span> Custom Gauss-Jordan RREF &amp; Rank-Nullity solver</li>
          </ul>
        </div>

        <div className="glass-panel rounded-xl p-6 space-y-2">
          <h3 className="font-display text-base font-semibold text-white">Outcomes &amp; Future Work</h3>
          <ul className="text-xs text-slate-300 space-y-1.5">
            <li>Demonstrates exact Rank-Nullity verification interactively on any valid matrix.</li>
            <li>Integrates live scenario simulations with geospatial risk zones and dispatch tables.</li>
            <li><span className="text-slate-400">Future:</span> Connect real-time meteorological APIs, satellite flood rasters, and calibrated hydrological ML models.</li>
            <li><span className="text-slate-400">Future:</span> Add multi-depot vehicle routing and offline mobile evacuation guidance.</li>
          </ul>
        </div>
      </div>

      {/* Note */}
      <div className="p-4 rounded-xl border border-slate-800 bg-[#081326]/60 text-xs text-slate-400 leading-relaxed">
        Academic Notice: All basin readings, river stages, rainfall values, affected population counts, alerts, and emergency contacts displayed in FloodSense AI are simulated demonstration data created for educational project evaluation by Group LG-02. They must not be used for real-world emergency evacuation decisions.
      </div>
    </div>
  );
}
