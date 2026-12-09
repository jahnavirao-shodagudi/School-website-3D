import { useEffect, useRef, useState } from 'react';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Compass,
  Film,
  Layers,
  RotateCw,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import {
  BuildingId,
  CAMPUS_BUILDINGS,
  HeroViewMode,
  STORYBOARD_ASSETS,
  TimeOfDay,
} from '../data/campusData';
import {
  CampusSceneController,
  mountCampusScene,
} from '../three/campusScene';

interface HeroCampus3DProps {
  externalCommand?: {
    wing: BuildingId;
    cutaway?: boolean;
    viewMode?: HeroViewMode;
    nonce: number;
  } | null;
  onRequestTourForBuilding: (buildingName: string) => void;
}

const TIME_OPTIONS: Array<{
  id: TimeOfDay;
  label: string;
  Icon: typeof Sun;
}> = [
  { id: 'morning', label: 'Morning', Icon: Sunrise },
  { id: 'noon', label: 'Midday', Icon: Sun },
  { id: 'golden', label: 'Golden Hour', Icon: Sunset },
];

export default function HeroCampus3D({
  externalCommand,
  onRequestTourForBuilding,
}: HeroCampus3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<CampusSceneController | null>(null);

  const [viewMode, setViewMode] = useState<HeroViewMode>('3d');
  const [selectedBuilding, setSelectedBuilding] =
    useState<BuildingId>('overview');
  const [hoveredBuilding, setHoveredBuilding] = useState<{
    id: Exclude<BuildingId, 'overview'>;
    x: number;
    y: number;
  } | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [exploded, setExploded] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [storyboardFailed, setStoryboardFailed] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let controller: CampusSceneController | null = null;
    try {
      controller = mountCampusScene(container, {
        onHoverBuilding: (id, screenPos) => {
          if (id && screenPos) {
            setHoveredBuilding({ id, x: screenPos.x, y: screenPos.y });
          } else {
            setHoveredBuilding(null);
          }
        },
        onSelectBuilding: (id) => {
          setViewMode('3d');
          setSelectedBuilding(id);
        },
        onContextLost: () => setWebglUnavailable(true),
        onContextRestored: () => setWebglUnavailable(false),
      });
      controllerRef.current = controller;
    } catch {
      setWebglUnavailable(true);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      controller?.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!externalCommand) return;
    setViewMode(externalCommand.viewMode ?? '3d');
    setSelectedBuilding(externalCommand.wing);
    controllerRef.current?.focusBuilding(externalCommand.wing);
    if (typeof externalCommand.cutaway === 'boolean') {
      const val = externalCommand.cutaway ? 1 : 0;
      setExploded(val);
      controllerRef.current?.setExploded(val);
    }
  }, [externalCommand]);

  const handleSelectBuilding = (id: BuildingId) => {
    setViewMode('3d');
    setSelectedBuilding(id);
    controllerRef.current?.focusBuilding(id);
  };

  const handleTimeChange = (tod: TimeOfDay) => {
    setViewMode('3d');
    setTimeOfDay(tod);
    controllerRef.current?.setTimeOfDay(tod);
  };

  const handleExplodedToggle = () => {
    setViewMode('3d');
    const next = exploded > 0.5 ? 0 : 1;
    setExploded(next);
    controllerRef.current?.setExploded(next);
  };

  const handleExplodedSlider = (value: number) => {
    setViewMode('3d');
    setExploded(value);
    controllerRef.current?.setExploded(value);
  };

  const handleToggleAutoRotate = () => {
    const next = !autoRotate;
    setAutoRotate(next);
    controllerRef.current?.setAutoRotate(next);
  };

  const activeBuildingInfo =
    selectedBuilding === 'overview'
      ? null
      : CAMPUS_BUILDINGS.find((b) => b.id === selectedBuilding) ?? null;

  const hoveredInfo = hoveredBuilding
    ? CAMPUS_BUILDINGS.find((b) => b.id === hoveredBuilding.id) ?? null
    : null;

  const activeStoryboard =
    viewMode === 'storyboard-diorama'
      ? STORYBOARD_ASSETS.diorama
      : viewMode === 'storyboard-front'
        ? STORYBOARD_ASSETS.front
        : null;

  const showStoryboardFallback =
    viewMode !== '3d' || (webglUnavailable && !activeStoryboard);
  const displayedStoryboard =
    activeStoryboard ?? (webglUnavailable ? STORYBOARD_ASSETS.diorama : null);

  return (
    <section
      id="campus-3d"
      aria-label="Interactive 3D Architectural Campus"
      className="relative w-full h-[calc(100vh-4rem)] min-h-[640px] max-h-[920px] overflow-hidden bg-[#CBE2F8] border-b border-slate-200"
    >
      {/* Isolated WebGL Mount Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        aria-hidden={showStoryboardFallback}
      />

      {/* Full-Viewport Animated Storyboard Overlay (when switched to a Storyboard Reel or WebGL fallback) */}
      {displayedStoryboard && (
        <div className="absolute inset-0 z-10 bg-[#DDEAF8]">
          {!storyboardFailed[displayedStoryboard.id] ? (
            <img
              src={displayedStoryboard.src}
              alt={`${displayedStoryboard.title} — ${displayedStoryboard.subtitle}`}
              referrerPolicy="no-referrer"
              onError={() =>
                setStoryboardFailed((prev) => ({
                  ...prev,
                  [displayedStoryboard.id]: true,
                }))
              }
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#EAF2FB] via-[#F8FAFC] to-[#E2E8F0] p-8 text-center">
              <p className="font-display text-2xl font-semibold text-slate-900">
                {displayedStoryboard.title}
              </p>
              <p className="mt-2 text-sm text-slate-600 max-w-md">
                {displayedStoryboard.caption}
              </p>
            </div>
          )}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-slate-950/20 to-transparent pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-slate-950/25 to-transparent pointer-events-none"
          />
        </div>
      )}

      {/* Top-Left Executive Hero Lockup (Light Editorial Surface, Unobstructed Right 3D / Storyboard) */}
      <div className="relative z-20 max-w-[1280px] mx-auto px-5 sm:px-8 pt-5 sm:pt-8 pointer-events-none">
        <div className="pointer-events-auto max-w-[465px] rounded-2xl bg-white/95 border border-slate-200 p-6 sm:p-7 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.18)]">
          <p className="text-xs font-semibold text-[#B45309] tracking-wide mb-2">
            Independent K–12 Preparatory Campus · Est. 1928
          </p>
          <h1 className="font-display text-[clamp(1.95rem,3.3vw,2.95rem)] font-semibold leading-[1.08] tracking-tight text-slate-950 text-balance">
            Architecture built for inquiry, research, and distinction.
          </h1>
          <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-slate-600">
            Explore our 42-acre daylight campus in interactive 3D or switch
            between animated campus storyboards. Click any wing to fly in, or
            lift rooflines in cutaway mode.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectBuilding('founders')}
              className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
            >
              Inspect Campus Wings
            </button>
            <button
              type="button"
              onClick={handleExplodedToggle}
              className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === '3d' && exploded > 0.5
                  ? 'bg-[#B45309] text-white border-[#B45309]'
                  : 'text-slate-800 hover:text-slate-950 bg-slate-50 hover:bg-slate-100 border-slate-200'
              }`}
            >
              {viewMode === '3d' && exploded > 0.5
                ? 'Close Cutaway'
                : '3D Cutaway View'}
            </button>
            <button
              type="button"
              onClick={() =>
                setViewMode((prev) =>
                  prev === 'storyboard-diorama' ? '3d' : 'storyboard-diorama',
                )
              }
              className={`px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                viewMode !== '3d'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'text-slate-700 hover:text-slate-950 bg-white hover:bg-slate-50 border-slate-200'
              }`}
            >
              <Film className="w-3.5 h-3.5 text-[#B45309]" />
              <span>
                {viewMode === '3d' ? 'Animated Reel' : 'Back to 3D Model'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Hover Tooltip near 3D Cursor */}
      {viewMode === '3d' &&
        hoveredInfo &&
        hoveredBuilding &&
        !webglUnavailable && (
          <div
            className="hidden sm:block absolute z-20 pointer-events-none px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 text-xs shadow-lg"
            style={{
              left: `${Math.min(
                hoveredBuilding.x + 14,
                (mountRef.current?.clientWidth ?? 800) - 220,
              )}px`,
              top: `${Math.max(hoveredBuilding.y - 38, 16)}px`,
            }}
          >
            <span className="font-semibold text-[#1E40AF]">
              {hoveredInfo.shortLabel}
            </span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span className="text-slate-600">Click to inspect</span>
          </div>
        )}

      {/* Selected Building Detail Strip (Above Bottom Dock) */}
      {viewMode === '3d' && activeBuildingInfo && !dockCollapsed && (
        <div className="absolute z-20 left-1/2 -translate-x-1/2 bottom-[88px] sm:bottom-[94px] w-[min(740px,94vw)] rounded-2xl bg-white/96 border border-slate-200 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.22)] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono text-[#B45309] font-semibold tabular-nums">
                  {activeBuildingInfo.index}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeBuildingInfo.division}</span>
                <span aria-hidden="true">·</span>
                <span>{activeBuildingInfo.yearBuilt}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-slate-700 font-medium">
                  {activeBuildingInfo.areaSqFt}
                </span>
              </div>
              <h2 className="mt-1 font-display text-lg sm:text-xl font-semibold text-slate-950">
                {activeBuildingInfo.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => handleSelectBuilding('overview')}
              aria-label="Return to campus overview"
              className="p-2 text-slate-500 hover:text-slate-950 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
            {activeBuildingInfo.summary}
          </p>

          <div className="mt-3 pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">
              {activeBuildingInfo.highlights.map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <span className="text-[#B45309] font-semibold">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => onRequestTourForBuilding(activeBuildingInfo.name)}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tour This Wing
            </button>
          </div>
        </div>
      )}

      {/* Active Storyboard Caption Strip when viewing an Animated GIF Reel */}
      {activeStoryboard && !dockCollapsed && (
        <div className="absolute z-20 left-1/2 -translate-x-1/2 bottom-[88px] sm:bottom-[94px] w-[min(680px,94vw)] rounded-2xl bg-white/96 border border-slate-200 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.2)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#B45309]">
              Animated Campus Storyboard · {activeStoryboard.subtitle}
            </div>
            <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-950">
              {activeStoryboard.title}
            </h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              {activeStoryboard.caption}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectBuilding(activeStoryboard.linkedWing)}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Inspect in 3D
            </button>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Bright White Surface) */}
      <div
        className={`absolute z-30 left-1/2 -translate-x-1/2 bottom-4 sm:bottom-5 w-auto max-w-[96vw] flex flex-col items-center transition-transform duration-200 ${
          dockCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          className="mb-1.5 px-3 py-1 rounded-t-lg bg-white/96 border border-b-0 border-slate-200 text-[11px] font-medium text-slate-600 hover:text-slate-950 flex items-center gap-1.5 shadow-md cursor-pointer whitespace-nowrap"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show Campus Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide Controls (H)</span>
            </>
          )}
        </button>

        <div className="w-full overflow-x-auto rounded-2xl bg-white/96 border border-slate-200 shadow-[0_18px_45px_-12px_rgba(15,23,42,0.2)] px-2.5 py-2 flex items-center gap-2">
          {/* Mode Switcher: 3D Campus vs Two User Storyboard GIFs */}
          <div
            className="flex items-center gap-1"
            role="group"
            aria-label="Viewport mode"
          >
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                viewMode === '3d'
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D Model</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('storyboard-diorama')}
              className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'storyboard-diorama'
                  ? 'bg-[#B45309] text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Diorama Reel</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('storyboard-front')}
              className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'storyboard-front'
                  ? 'bg-[#B45309] text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Portico Reel</span>
            </button>
          </div>

          <div className="h-5 w-px bg-slate-200 shrink-0" aria-hidden="true" />

          {/* Wing Camera Presets */}
          <div
            className="flex items-center gap-1"
            role="group"
            aria-label="Campus wings"
          >
            <button
              type="button"
              onClick={() => handleSelectBuilding('overview')}
              className={`px-2.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                viewMode === '3d' && selectedBuilding === 'overview'
                  ? 'bg-[#1E40AF] text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Overview</span>
            </button>
            {CAMPUS_BUILDINGS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => handleSelectBuilding(b.id)}
                className={`px-2.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === '3d' && selectedBuilding === b.id
                    ? 'bg-[#1E40AF] text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
                }`}
              >
                {b.shortLabel}
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-slate-200 shrink-0" aria-hidden="true" />

          {/* Architectural Cutaway / Roof Lift Slider */}
          <div className="flex items-center gap-2 px-1.5 shrink-0">
            <Layers className="w-3.5 h-3.5 text-[#B45309]" />
            <label
              htmlFor="cutaway-range"
              className="text-xs font-medium text-slate-700 whitespace-nowrap"
            >
              Cutaway
            </label>
            <input
              id="cutaway-range"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={exploded}
              onChange={(e) => handleExplodedSlider(parseFloat(e.target.value))}
              aria-label="Architectural cutaway lift"
              className="w-16 sm:w-20 accent-[#B45309] cursor-pointer"
            />
          </div>

          <div className="h-5 w-px bg-slate-200 shrink-0" aria-hidden="true" />

          {/* Daylight Presets */}
          <div
            className="flex items-center gap-1"
            role="group"
            aria-label="Daylight presets"
          >
            {TIME_OPTIONS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleTimeChange(id)}
                className={`px-2.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                  viewMode === '3d' && timeOfDay === id
                    ? 'bg-slate-100 text-slate-950 border border-slate-300 font-semibold'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-[#B45309]" />
                <span className="hidden lg:inline">{label}</span>
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-slate-200 shrink-0" aria-hidden="true" />

          {/* Auto-Orbit Toggle */}
          <button
            type="button"
            onClick={handleToggleAutoRotate}
            aria-pressed={autoRotate}
            className={`px-2.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
              autoRotate
                ? 'text-[#1E40AF] bg-blue-50 border border-blue-200'
                : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Orbit</span>
          </button>
        </div>
      </div>
    </section>
  );
}
