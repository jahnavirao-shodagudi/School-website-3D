import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Check, Film, Layers, Move3d } from 'lucide-react';
import {
  ACADEMIC_DIVISIONS,
  BuildingId,
  CAMPUS_BUILDINGS,
  HeroViewMode,
  STORYBOARD_ASSETS,
  STUDIO_ARTIFACTS,
  StudioArtifactId,
  TESTIMONIALS,
} from '../data/campusData';
import {
  mountStudioArtifactScene,
  StudioStageController,
} from '../three/studioArtifactScene';

interface LandingSectionsProps {
  onFocusWingIn3D: (
    wing: BuildingId,
    enableCutaway?: boolean,
    viewMode?: HeroViewMode,
  ) => void;
  onSelectTourFocus: (focusName: string) => void;
}

const KEY_METRICS = [
  {
    value: '100%',
    label: 'Four-Year University Matriculation',
    sub: 'Class of 2026 · 94% first-choice or top-three admits',
  },
  {
    value: '8 : 1',
    label: 'Student-to-Faculty Ratio',
    sub: '12 students average across every seminar & lab table',
  },
  {
    value: '42',
    label: 'Acres & 4 Architectural Wings',
    sub: '177,700 sq ft of custom-built academic & athletic space',
  },
  {
    value: '$4.8M',
    label: 'Annual Need-Based Financial Aid',
    sub: 'Awarded to 34% of enrolled K–12 families',
  },
];

const STORYBOARD_LIST = [STORYBOARD_ASSETS.diorama, STORYBOARD_ASSETS.front];

export default function LandingSections({
  onFocusWingIn3D,
  onSelectTourFocus,
}: LandingSectionsProps) {
  const studioMountRef = useRef<HTMLDivElement | null>(null);
  const studioControllerRef = useRef<StudioStageController | null>(null);

  const [activeArtifactId, setActiveArtifactId] =
    useState<StudioArtifactId>('robotics');
  const [selectedDivision, setSelectedDivision] = useState<
    'all' | 'lower' | 'middle' | 'upper'
  >('all');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const el = studioMountRef.current;
    if (!el) return;
    const ctrl = mountStudioArtifactScene(el, 'robotics');
    studioControllerRef.current = ctrl;
    return () => {
      ctrl.dispose();
      studioControllerRef.current = null;
    };
  }, []);

  const handleSelectArtifact = (id: StudioArtifactId) => {
    setActiveArtifactId(id);
    studioControllerRef.current?.setArtifact(id);
  };

  const activeArtifact =
    STUDIO_ARTIFACTS.find((a) => a.id === activeArtifactId) ??
    STUDIO_ARTIFACTS[0];

  const visibleDivisions =
    selectedDivision === 'all'
      ? ACADEMIC_DIVISIONS
      : ACADEMIC_DIVISIONS.filter((d) => d.id === selectedDivision);

  return (
    <>
      {/* 4-Column Executive KPI Strip */}
      <section
        aria-label="Academy key indicators"
        className="bg-white border-b border-slate-200"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            {KEY_METRICS.map((metric) => (
              <div
                key={metric.label}
                className="py-7 sm:px-6 first:sm:pl-0 last:sm:pr-0"
              >
                <div className="font-mono text-3xl sm:text-[34px] font-semibold tracking-tight text-slate-950 tabular-nums">
                  {metric.value}
                </div>
                <div className="mt-1.5 text-sm font-semibold text-[#1E40AF]">
                  {metric.label}
                </div>
                <div className="mt-1 text-xs text-slate-500 leading-relaxed">
                  {metric.sub}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Animated Campus Storyboards (User's Two Attached GIFs) */}
      <section
        id="storyboards"
        className="py-20 sm:py-24 bg-[#F8FAFC] border-b border-slate-200"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-slate-200">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#B45309] tracking-wide mb-2">
                Campus in Motion · Animated Storyboards
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-950 text-balance">
                Daylight arrival, campus life, and architectural character.
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              Preview our illustrated campus storyboards in continuous motion,
              or jump straight into the live 3D wing model.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
            {STORYBOARD_LIST.map((reel, idx) => (
              <motion.article
                key={reel.id}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_8px_30px_-12px_rgba(15,23,42,0.08)] flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] w-full bg-[#EAF2FB] overflow-hidden border-b border-slate-200">
                    {!failedImages[reel.id] ? (
                      <img
                        src={reel.src}
                        alt={`${reel.title} — ${reel.subtitle}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [reel.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover object-center"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-100">
                        <Film className="w-7 h-7 text-slate-400 mb-2" />
                        <p className="text-sm font-medium text-slate-700">
                          {reel.title}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="p-6 sm:p-7">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#B45309] tabular-nums">
                        0{idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{reel.subtitle}</span>
                    </div>
                    <h3 className="mt-2 font-display text-2xl font-semibold text-slate-950 tracking-tight">
                      {reel.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                      {reel.caption}
                    </p>
                  </div>
                </div>

                <div className="px-6 sm:px-7 pb-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onFocusWingIn3D(reel.linkedWing, false, reel.id)
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] hover:text-[#1E3A8A] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Film className="w-4 h-4" />
                    <span>Open Full-Screen Storyboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onFocusWingIn3D(reel.linkedWing, false, '3d')
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#B45309] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Inspect Wing in 3D</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 01: Campus Architecture Dossier (Direct Links to 3D Camera & Cutaway) */}
      <section id="architecture" className="py-20 sm:py-24 bg-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-slate-200">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#B45309] tracking-wide mb-2">
                01. Architectural Masterplan
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-950 text-balance">
                Four purpose-built pavilions connected by a central quad.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onFocusWingIn3D('overview', true, '3d')}
              className="px-4 py-2.5 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 self-start lg:self-auto cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Open Full 3D Cutaway</span>
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            {CAMPUS_BUILDINGS.map((wing) => (
              <motion.article
                key={wing.id}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="bg-[#F8FAFC] border border-slate-200 hover:border-slate-300 rounded-2xl p-6 sm:p-8 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums text-[#B45309] font-semibold">
                        {wing.index}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{wing.division}</span>
                    </div>
                    <span className="font-mono tabular-nums text-slate-700 font-medium">
                      {wing.areaSqFt}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-2xl font-semibold text-slate-950 tracking-tight">
                    {wing.name}
                  </h3>

                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                    {wing.summary}
                  </p>

                  <ul className="mt-5 pt-4 border-t border-slate-200 space-y-2">
                    {wing.highlights.map((h) => (
                      <li
                        key={h}
                        className="flex items-start gap-2 text-xs sm:text-sm text-slate-700"
                      >
                        <Check className="w-4 h-4 text-[#1E40AF] shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onFocusWingIn3D(wing.id, false, '3d')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] hover:text-[#1E3A8A] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Move3d className="w-4 h-4" />
                    <span>Fly Camera to Wing</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onFocusWingIn3D(wing.id, true, '3d')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#B45309] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Inspect Interior Cutaway</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 02: Interactive 3D Curriculum Studios Turntable */}
      <section
        id="studios"
        className="py-20 sm:py-24 bg-[#F8FAFC] border-y border-slate-200"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-xl">
              <p className="text-xs font-semibold text-[#B45309] tracking-wide mb-2">
                02. Interactive 3D Learning Studios
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-950 text-balance">
                Inspect student engineering and design models in 360° 3D.
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="3D curriculum artifacts"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl self-start"
            >
              {STUDIO_ARTIFACTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={activeArtifactId === item.id}
                  onClick={() => handleSelectArtifact(item.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    activeArtifactId === item.id
                      ? 'bg-[#1E40AF] text-white font-semibold'
                      : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Live Interactive 3D Studio Viewport (Bright Architectural Gallery Stage) */}
            <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-slate-200 bg-[#EEF3F9] min-h-[380px] lg:min-h-[460px]">
              <div ref={studioMountRef} className="w-full h-full min-h-[380px]" />
              <div className="absolute bottom-4 left-4 pointer-events-none px-3 py-1.5 rounded-lg bg-white/95 border border-slate-200 text-[11px] font-medium text-slate-700 shadow-sm">
                Drag to rotate 360° · Scroll to zoom
              </div>
            </div>

            {/* Artifact Dossier Panel */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-7 sm:p-8 flex flex-col justify-between shadow-[0_8px_30px_-12px_rgba(15,23,42,0.06)]">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">
                    {activeArtifact.wing}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeArtifact.facultyLead}</span>
                </div>

                <h3 className="mt-3 font-display text-2xl sm:text-3xl font-semibold text-slate-950 tracking-tight">
                  {activeArtifact.title}
                </h3>

                <p className="mt-4 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                  {activeArtifact.summary}
                </p>

                <dl className="mt-7 pt-6 border-t border-slate-200 grid grid-cols-3 gap-4">
                  {activeArtifact.specs.map((spec) => (
                    <div key={spec.label}>
                      <dt className="text-[11px] text-slate-500">
                        {spec.label}
                      </dt>
                      <dd className="mt-1 font-mono text-base sm:text-lg font-semibold text-slate-950 tabular-nums">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectTourFocus(activeArtifact.wing)}
                  className="px-4 py-2.5 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Book Studio Walkthrough
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onFocusWingIn3D(
                      activeArtifact.id === 'robotics'
                        ? 'science'
                        : activeArtifact.id === 'astronomy'
                          ? 'founders'
                          : 'arts',
                      true,
                      '3d',
                    )
                  }
                  className="text-xs font-semibold text-[#B45309] hover:text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
                >
                  View Wing in Campus 3D
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 03: Academic Divisions & Proven Outcomes */}
      <section id="outcomes" className="py-20 sm:py-24 bg-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-slate-200">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#B45309] tracking-wide mb-2">
                03. Divisions & Outcomes
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-950 text-balance">
                A continuous K–12 trajectory from foundational mastery to senior
                defense.
              </h2>
            </div>

            <div
              role="group"
              aria-label="Filter academic divisions"
              className="inline-flex items-center gap-1 p-1 bg-[#F8FAFC] border border-slate-200 rounded-xl self-start lg:self-auto"
            >
              {(
                [
                  { id: 'all', label: 'All Divisions' },
                  { id: 'lower', label: 'Lower' },
                  { id: 'middle', label: 'Middle' },
                  { id: 'upper', label: 'Upper' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedDivision(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedDivision === tab.id
                      ? 'bg-[#1E40AF] text-white font-semibold'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {visibleDivisions.map((div) => (
              <article
                key={div.id}
                className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#B45309] tabular-nums">
                      {div.index}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{div.grades}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{div.ratio}</span>
                  </div>

                  <h3 className="mt-2.5 font-display text-2xl font-semibold text-slate-950">
                    {div.name}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-[#1E40AF]">
                    {div.headline}
                  </p>
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                    {div.description}
                  </p>

                  <ul className="mt-5 pt-4 border-t border-slate-200 space-y-2">
                    {div.pillars.map((pillar) => (
                      <li
                        key={pillar}
                        className="flex items-start gap-2 text-xs text-slate-700"
                      >
                        <Check className="w-3.5 h-3.5 text-[#B45309] shrink-0 mt-0.5" />
                        <span>{pillar}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => onFocusWingIn3D(div.wingFocus, false, '3d')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] hover:text-[#1E3A8A] transition-colors cursor-pointer"
                  >
                    <span>Explore {div.name} Wing in 3D</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Attributable Outcomes & Testimonials */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <figure
                key={t.author}
                className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between shadow-[0_6px_24px_-12px_rgba(15,23,42,0.08)]"
              >
                <blockquote className="text-sm text-slate-700 leading-relaxed">
                  “{t.quote}”
                </blockquote>
                <figcaption className="mt-6 pt-5 border-t border-slate-100">
                  <div className="text-sm font-semibold text-slate-950">
                    {t.author}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{t.role}</div>
                  <div className="text-xs font-semibold text-[#B45309] mt-2">
                    {t.outcome}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
