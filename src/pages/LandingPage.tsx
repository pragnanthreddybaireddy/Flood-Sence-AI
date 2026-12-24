import { motion } from 'framer-motion';
import {
  ArrowRight,
  Gauge,
  Grid3x3,
  MapPin,
  ShieldAlert,
  Sigma,
  Truck,
  Waves,
} from 'lucide-react';
import type { PageId } from '../components/AppShell';

interface LandingPageProps {
  onNavigate: (page: PageId) => void;
}

const FEATURES = [
  {
    icon: Gauge,
    title: 'Flood Risk Analysis',
    description: 'Transparent weighted mathematical scoring across rainfall, river stage, soil moisture, drainage, elevation, and density.',
    target: 'risk-analysis' as PageId,
  },
  {
    icon: MapPin,
    title: 'Interactive Flood Map',
    description: 'Leaflet and OpenStreetMap visualization showing color-coded basin risk zones and regional dispatch readiness.',
    target: 'map' as PageId,
  },
  {
    icon: Truck,
    title: 'Resource Allocation',
    description: 'Deterministic allocation of boats, ambulances, personnel, food packs, and medical kits with shortage alerts.',
    target: 'resources' as PageId,
  },
  {
    icon: Grid3x3,
    title: 'Linear Transformation Lab',
    description: 'Edit transformation matrix A and input vector X to inspect every multiplication and addition step in Y = AX.',
    target: 'linear-transform' as PageId,
  },
  {
    icon: Sigma,
    title: 'Rank-Nullity Theorem',
    description: 'Live Gauss-Jordan reduction computing matrix rank, nullity, pivot columns, null space basis, and column space.',
    target: 'rank-nullity' as PageId,
  },
  {
    icon: ShieldAlert,
    title: 'Scenario Simulation',
    description: 'Switch between six hydrological scenarios to observe cascading changes across risk scores, alerts, and allocations.',
    target: 'simulation' as PageId,
  },
];

const WORKFLOW_STEPS = [
  { num: '01', label: 'Data Input', desc: 'Rainfall, water level, soil moisture, density, and drainage readings.' },
  { num: '02', label: 'Normalization', desc: 'Scale raw hydrological units onto comparable bounded intervals.' },
  { num: '03', label: 'Linear Transform', desc: 'Map input vector X to impact indicators via Y = AX.' },
  { num: '04', label: 'Rank-Nullity Check', desc: 'Verify feature independence, pivot columns, and kernel dimension.' },
  { num: '05', label: 'Risk Classification', desc: 'Assign Low, Moderate, High, or Critical tiers with factor attribution.' },
  { num: '06', label: 'Resource Dispatch', desc: 'Allocate rescue assets using priority ranking and integer rounding.' },
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[#050d1a] text-slate-100">
      {/* Clean 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-[#050d1a]/88 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto h-full px-6 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            FloodSense AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300" aria-label="Landing navigation">
            <a href="#features" className="hover:text-white transition-colors whitespace-nowrap shrink-0">Features</a>
            <a href="#how-it-works" className="hover:text-white transition-colors whitespace-nowrap shrink-0">How It Works</a>
            <a href="#mathematics" className="hover:text-white transition-colors whitespace-nowrap shrink-0">Mathematics</a>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              About
            </button>
          </nav>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Explore Dashboard
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-800/80">
          <div className="max-w-7xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-cyan-400 mb-4 tracking-wide">
                Predict. Prepare. Protect.
              </p>
              <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.08] tracking-tight text-white [text-wrap:balance]">
                Intelligent Flood Impact Analysis
              </h1>
              <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                A disaster monitoring and decision-support platform combining hydrological risk modeling, emergency resource allocation, linear transformations, and the Rank-Nullity Theorem.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('linear-transform')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-slate-200 bg-slate-800/60 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Open Math Lab</span>
                </button>
              </div>
              <div className="mt-10 pt-6 border-t border-slate-800/80 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
                <span>Project Group LG-02</span>
                <span aria-hidden="true">·</span>
                <span>8 Monitored Demo Basins</span>
                <span aria-hidden="true">·</span>
                <span>Live Matrix Computation</span>
              </div>
            </div>

            {/* Animated hydrological visual */}
            <div className="lg:col-span-6 relative min-h-[320px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-700/60 bg-[#081326]">
              <img
                src="/src/assets/images/hero_hydrology_command_1798086323821.jpg"
                alt="Topographic river delta hydrological contour map"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050d1a]/90 via-[#050d1a]/25 to-transparent" />

              {/* Subtle animated radar sweep rings */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <motion.div
                  className="w-44 h-44 rounded-full border border-cyan-400/35"
                  animate={{ scale: [0.75, 1.55], opacity: [0.55, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeOut' }}
                />
                <motion.div
                  className="absolute w-44 h-44 rounded-full border border-cyan-300/25"
                  animate={{ scale: [0.75, 1.8], opacity: [0.4, 0] }}
                  transition={{ duration: 4, delay: 2, repeat: Infinity, ease: 'easeOut' }}
                />
              </div>

              {/* Clean bottom overlay summary */}
              <div className="relative z-10 h-full flex flex-col justify-end p-6">
                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/15">
                  <div>
                    <div className="text-xs text-slate-300">Linear Model</div>
                    <div className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">Y = AX</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-300">Theorem Check</div>
                    <div className="font-mono text-lg font-semibold text-cyan-300 tabular-nums mt-0.5">r + n = k</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-300">Data Source</div>
                    <div className="font-mono text-lg font-semibold text-slate-100 mt-0.5">Simulated</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Key Features */}
        <section id="features" className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-800/80">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl font-bold text-white tracking-tight">
              Operational Platform Modules
            </h2>
            <p className="mt-3 text-slate-400">
              Every module runs real client and server computations with transparent formulas, interactive controls, and synchronized simulation state.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <button
                  key={feat.title}
                  type="button"
                  onClick={() => onNavigate(feat.target)}
                  className="glass-panel rounded-xl p-6 text-left hover:border-cyan-500/40 transition-colors flex flex-col justify-between group"
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-5">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white group-hover:text-cyan-300 transition-colors">
                      {feat.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-slate-400 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                  <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400">
                    <span>Open module</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-800/80">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl font-bold text-white tracking-tight">
              How It Works
            </h2>
            <p className="mt-3 text-slate-400">
              End-to-end engineering pipeline from raw hydrological sensor inputs to actionable emergency dispatch plans.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
            {WORKFLOW_STEPS.map((step) => (
              <div key={step.num} className="pt-5 border-t border-slate-800">
                <div className="font-mono text-xs text-cyan-400 mb-2">{step.num}</div>
                <h3 className="font-display text-base font-semibold text-white">{step.label}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Mathematical Foundation */}
        <section id="mathematics" className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-800/80">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 glass-panel rounded-xl p-8 flex flex-col justify-between">
              <div>
                <div className="text-xs font-medium text-cyan-400 mb-2">Linear Transformation</div>
                <h3 className="font-display text-2xl font-bold text-white">Mapping Inputs to Impact</h3>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                  Normalized flood parameters form an input vector <span className="font-mono text-cyan-300">X ∈ ℝ⁴</span>. Multiplying by transformation matrix <span className="font-mono text-cyan-300">A</span> produces the impact indicator vector <span className="font-mono text-cyan-300">Y = AX</span> across risk index, inundation severity, population exposure, and emergency demand.
                </p>
              </div>
              <div className="mt-8 p-4 rounded-lg bg-[#050d1a] border border-slate-800 font-mono text-xs sm:text-sm text-slate-200 overflow-x-auto">
                <div>Y = A · X</div>
                <div className="text-slate-400 mt-1">
                  X = [ Rainfall, Water Level, Soil Moisture, Pop. Density ]ᵀ
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('linear-transform')}
                className="mt-6 self-start inline-flex items-center gap-1.5 text-sm font-medium text-cyan-400 hover:text-cyan-300"
              >
                <span>Experiment in Transformation Lab</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-6 glass-panel rounded-xl p-8 flex flex-col justify-between">
              <div>
                <div className="text-xs font-medium text-cyan-400 mb-2">Rank-Nullity Theorem</div>
                <h3 className="font-display text-2xl font-bold text-white">Feature Independence Analysis</h3>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                  Using Gauss-Jordan elimination to Reduced Row Echelon Form (RREF), FloodSense AI calculates matrix rank and nullity directly to verify whether input indicators are linearly independent or contain redundant combinations.
                </p>
              </div>
              <div className="mt-8 p-4 rounded-lg bg-[#050d1a] border border-slate-800 font-mono text-xs sm:text-sm text-slate-200 overflow-x-auto">
                <div>Rank(A) + Nullity(A) = Number of Columns of A</div>
                <div className="text-slate-400 mt-1">
                  dim(Col(A)) + dim(Ker(A)) = n
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('rank-nullity')}
                className="mt-6 self-start inline-flex items-center gap-1.5 text-sm font-medium text-cyan-400 hover:text-cyan-300"
              >
                <span>Open Rank-Nullity Analyzer</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Emergency Management Section */}
        <section className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 relative min-h-[300px] rounded-xl overflow-hidden border border-slate-800 bg-[#081326]">
              <img
                src="/src/assets/images/emergency_ops_center_1798086323972.jpg"
                alt="Modern dark navy disaster monitoring operations center"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#050d1a]/30 to-transparent" />
            </div>
            <div className="lg:col-span-5 flex flex-col justify-center">
              <h2 className="font-display text-3xl font-bold text-white tracking-tight">
                Structured Emergency Dispatch
              </h2>
              <p className="mt-4 text-slate-300 leading-relaxed">
                When river basins cross warning thresholds, the resource allocation engine ranks regions by flood severity, population exposure, accessibility difficulty, and medical urgency to produce transparent, shortage-aware dispatch plans.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('resources')}
                  className="px-5 py-2.5 text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Allocate Resources
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('emergency')}
                  className="px-5 py-2.5 text-sm font-medium text-slate-200 bg-slate-800/70 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Emergency Centre
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#081326]/60">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Waves className="w-5 h-5 text-cyan-400 shrink-0" />
            <div>
              <div className="font-display font-semibold text-white">FloodSense AI</div>
              <div className="text-xs text-slate-400">
                Project Group LG-02 · Academic demonstration using simulated hydrological data
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6 text-xs text-slate-400">
            <button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-white transition-colors">Dashboard</button>
            <button type="button" onClick={() => onNavigate('map')} className="hover:text-white transition-colors">Flood Map</button>
            <button type="button" onClick={() => onNavigate('about')} className="hover:text-white transition-colors">About Project</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
