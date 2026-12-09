/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import Navbar from './components/Navbar';
import HeroCampus3D from './components/HeroCampus3D';
import LandingSections from './components/LandingSections';
import AdmissionsForm from './components/AdmissionsForm';
import { BuildingId, HeroViewMode } from './data/campusData';

export default function App() {
  const [selectedTourFocus, setSelectedTourFocus] = useState(
    'Full 42-Acre Campus Overview',
  );
  const [heroCommand, setHeroCommand] = useState<{
    wing: BuildingId;
    cutaway?: boolean;
    viewMode?: HeroViewMode;
    nonce: number;
  } | null>(null);

  const scrollToAdmissions = (focusName?: string) => {
    if (focusName) {
      setSelectedTourFocus(focusName);
    }
    const el = document.getElementById('admissions');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleFocusWingIn3D = (
    wing: BuildingId,
    enableCutaway?: boolean,
    viewMode: HeroViewMode = '3d',
  ) => {
    setHeroCommand((prev) => ({
      wing,
      cutaway: enableCutaway,
      viewMode,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    const el = document.getElementById('campus-3d');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Navbar onBookTourClick={() => scrollToAdmissions()} />

      <main className="flex-1">
        <HeroCampus3D
          externalCommand={heroCommand}
          onRequestTourForBuilding={(buildingName) =>
            scrollToAdmissions(buildingName)
          }
        />

        <LandingSections
          onFocusWingIn3D={handleFocusWingIn3D}
          onSelectTourFocus={(studioFocus) => scrollToAdmissions(studioFocus)}
        />

        <AdmissionsForm preferredWing={selectedTourFocus} />
      </main>

      <footer className="bg-[#0F2147] text-slate-200 py-12 border-t border-slate-800/30">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="font-display text-lg font-semibold text-white">
              Alderbrook Academy
            </div>
            <p className="mt-1 text-xs text-slate-300">
              1400 Alderbrook Lane, Brookline, MA 02445 · Independent K–12 Day
              School
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-200"
          >
            <a
              href="#campus-3d"
              className="hover:text-white transition-colors whitespace-nowrap"
            >
              3D Campus
            </a>
            <a
              href="#storyboards"
              className="hover:text-white transition-colors whitespace-nowrap"
            >
              Storyboards
            </a>
            <a
              href="#architecture"
              className="hover:text-white transition-colors whitespace-nowrap"
            >
              Architecture
            </a>
            <a
              href="#studios"
              className="hover:text-white transition-colors whitespace-nowrap"
            >
              3D Studios
            </a>
            <a
              href="#admissions"
              className="hover:text-white transition-colors whitespace-nowrap"
            >
              Admissions
            </a>
          </nav>

          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} Alderbrook Academy. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
