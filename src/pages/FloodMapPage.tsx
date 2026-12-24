import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { CloudRain, Droplets, LifeBuoy, Users } from 'lucide-react';
import type { FloodRegion, RiskLevel } from '../lib/floodModel';
import { RISK_COLORS } from '../lib/floodModel';
import { RiskLabel } from '../components/RiskLabel';

interface FloodMapPageProps {
  regions: FloodRegion[];
  scenarioName: string;
}

export function FloodMapPage({ regions, scenarioName }: FloodMapPageProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [filter, setFilter] = useState<'All' | RiskLevel>('All');
  const [selectedId, setSelectedId] = useState<string>(regions[0]?.id ?? '');

  const visibleRegions =
    filter === 'All' ? regions : regions.filter((r) => r.riskLevel === filter);
  const selectedRegion =
    regions.find((r) => r.id === selectedId) ?? visibleRegions[0] ?? regions[0];

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [21.2, 81.5],
      zoom: 5,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 14,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Sync markers whenever visibleRegions, scenario, or selection changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    visibleRegions.forEach((region) => {
      const color = RISK_COLORS[region.riskLevel];
      const isSelected = region.id === selectedRegion?.id;
      const radiusMeters = 52000 + region.riskScore * 1150;

      // Outer flood risk zone halo
      const zone = L.circle(region.coordinates, {
        radius: radiusMeters,
        color,
        weight: isSelected ? 2.5 : 1.2,
        fillColor: color,
        fillOpacity: isSelected ? 0.28 : 0.16,
      });

      zone.on('click', () => {
        setSelectedId(region.id);
      });

      // Center sensor station marker
      const marker = L.circleMarker(region.coordinates, {
        radius: isSelected ? 9 : 7,
        color: '#ffffff',
        weight: isSelected ? 2.5 : 1.5,
        fillColor: color,
        fillOpacity: 0.95,
      });

      marker.bindTooltip(`${region.name} · ${region.riskLevel} (${region.riskScore.toFixed(1)})`, {
        direction: 'top',
        offset: [0, -8],
      });

      marker.on('click', () => {
        setSelectedId(region.id);
      });

      zone.addTo(group);
      marker.addTo(group);
    });
  }, [visibleRegions, selectedRegion?.id]);

  // Smooth pan when clicking region from list
  const handleSelectRegion = (region: FloodRegion) => {
    setSelectedId(region.id);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(region.coordinates, 6, { duration: 0.6 });
    }
  };

  const filterOptions: Array<'All' | RiskLevel> = ['All', 'Critical', 'High', 'Moderate', 'Low'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-400 mb-1">
            Demo Coordinates &amp; Simulated Telemetry · {scenarioName}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Interactive Flood Map
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Click any color-coded basin zone on the map or in the directory to inspect water levels, rainfall, affected population, and rescue units.
          </p>
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#081326] border border-slate-800">
          {filterOptions.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setFilter(opt)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === opt
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Map Stage */}
        <div className="lg:col-span-8 glass-panel rounded-xl overflow-hidden">
          <div className="h-[460px] sm:h-[520px] w-full relative">
            <div ref={mapContainerRef} className="w-full h-full z-10" />
          </div>
          {/* Map Legend Bar */}
          <div className="px-5 py-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
            <div className="flex flex-wrap items-center gap-5">
              {(['Low', 'Moderate', 'High', 'Critical'] as RiskLevel[]).map((lvl) => (
                <div key={lvl} className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full inline-block border border-white/40"
                    style={{ backgroundColor: RISK_COLORS[lvl] }}
                    aria-hidden="true"
                  />
                  <span>{lvl} Risk</span>
                </div>
              ))}
            </div>
            <span className="text-slate-400">OpenStreetMap · Demo Basin Data</span>
          </div>
        </div>

        {/* Inspector & Directory */}
        <div className="lg:col-span-4 space-y-5">
          {selectedRegion && (
            <div className="glass-panel rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-400">{selectedRegion.state} · Simulated Demo Site</div>
                  <h3 className="font-display text-lg font-bold text-white mt-0.5">
                    {selectedRegion.name}
                  </h3>
                </div>
                <RiskLabel level={selectedRegion.riskLevel} className="text-xs shrink-0" />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
                <div className="p-3 rounded-lg bg-[#050d1a] border border-slate-800/80">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-sky-400" />
                    <span>Water Level</span>
                  </div>
                  <div className="font-mono text-lg font-semibold text-white tabular-nums mt-1">
                    {selectedRegion.waterLevelM.toFixed(1)} m
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Danger: {selectedRegion.dangerLevelM.toFixed(1)} m
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#050d1a] border border-slate-800/80">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <CloudRain className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Rainfall</span>
                  </div>
                  <div className="font-mono text-lg font-semibold text-white tabular-nums mt-1">
                    {selectedRegion.rainfallMm} mm
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Soil: {selectedRegion.soilMoisturePct}%
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#050d1a] border border-slate-800/80">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-amber-400" />
                    <span>Est. Affected</span>
                  </div>
                  <div className="font-mono text-lg font-semibold text-white tabular-nums mt-1">
                    {selectedRegion.affectedPopulation.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    of {selectedRegion.population.toLocaleString()}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#050d1a] border border-slate-800/80">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <LifeBuoy className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Risk Score</span>
                  </div>
                  <div className="font-mono text-lg font-semibold text-white tabular-nums mt-1">
                    {selectedRegion.riskScore.toFixed(1)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Elev: {selectedRegion.elevationM} m ASL
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 text-xs text-slate-300 space-y-1.5">
                <div className="text-slate-400 font-medium">Local Rescue Units (Demo)</div>
                <div className="flex justify-between font-mono tabular-nums">
                  <span className="font-sans text-slate-400">Rescue Boats</span>
                  <span>{selectedRegion.availableBoats}</span>
                </div>
                <div className="flex justify-between font-mono tabular-nums">
                  <span className="font-sans text-slate-400">Ambulances</span>
                  <span>{selectedRegion.availableAmbulances}</span>
                </div>
                <div className="flex justify-between font-mono tabular-nums">
                  <span className="font-sans text-slate-400">Rescue Personnel</span>
                  <span>{selectedRegion.availablePersonnel}</span>
                </div>
              </div>
            </div>
          )}

          {/* Region Selector List */}
          <div className="glass-panel rounded-xl p-4">
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="font-display text-sm font-semibold text-white">
                Monitored Zones ({visibleRegions.length})
              </h3>
              <span className="text-[11px] text-slate-400">Sorted by risk</span>
            </div>
            {visibleRegions.length === 0 ? (
              <div className="text-xs text-slate-400 py-6 text-center">
                No regions match the selected risk filter.
              </div>
            ) : (
              <ul className="space-y-1 max-h-[260px] overflow-y-auto pr-1">
                {[...visibleRegions]
                  .sort((a, b) => b.riskScore - a.riskScore)
                  .map((r) => {
                    const active = r.id === selectedRegion?.id;
                    return (
                      <li key={r.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectRegion(r)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left transition-colors ${
                            active
                              ? 'bg-cyan-500/15 border border-cyan-500/30'
                              : 'hover:bg-slate-800/60 border border-transparent'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-white truncate">{r.name}</div>
                            <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                              {r.rainfallMm} mm · {r.waterLevelM.toFixed(1)} m
                            </div>
                          </div>
                          <RiskLabel level={r.riskLevel} score={r.riskScore} showIcon={false} className="text-[11px] shrink-0" />
                        </button>
                      </li>
                    );
                  })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
