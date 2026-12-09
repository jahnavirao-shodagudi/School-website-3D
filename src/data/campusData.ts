export type BuildingId =
  | 'overview'
  | 'founders'
  | 'science'
  | 'arts'
  | 'athletics';

export type TimeOfDay = 'morning' | 'noon' | 'golden';

export type HeroViewMode = '3d' | 'storyboard-diorama' | 'storyboard-front';

export type StudioArtifactId = 'robotics' | 'astronomy' | 'architecture';

export const STORYBOARD_ASSETS = {
  diorama: {
    id: 'storyboard-diorama' as const,
    src: '/assets/aistudio/Animated_School_Diorama_Storyboard_a742ad83.gif',
    title: 'Isometric Campus Diorama',
    subtitle: 'Full Grounds & Courtyard Overview',
    caption:
      'Animated isometric view showcasing our red-brick schoolhouse, yellow bus drop-off lane, basketball court, and sunlit playground.',
    linkedWing: 'founders' as BuildingId,
  },
  front: {
    id: 'storyboard-front' as const,
    src: '/assets/aistudio/Animated_School_Days_Storyboard_d656c46f.gif',
    title: 'Main Portico & Front Lawn',
    subtitle: 'Morning Arrival & Garden Courtyard',
    caption:
      'Animated front-quarter view featuring the columned entrance, bell cupola, landscaped garden pond, and oak-lined drive.',
    linkedWing: 'arts' as BuildingId,
  },
};

export interface CampusBuildingInfo {
  id: Exclude<BuildingId, 'overview'>;
  index: string;
  name: string;
  shortLabel: string;
  division: string;
  yearBuilt: string;
  areaSqFt: string;
  summary: string;
  highlights: string[];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  groundPos: [number, number];
  ringRadius: number;
}

export const OVERVIEW_CAMERA = {
  position: [26, 16, 28] as [number, number, number],
  target: [0, 2.0, 0.5] as [number, number, number],
};

export const CAMPUS_BUILDINGS: CampusBuildingInfo[] = [
  {
    id: 'founders',
    index: '01',
    name: 'Founders Heritage Hall & Clock Tower',
    shortLabel: 'Founders Hall',
    division: 'Humanities · Upper School',
    yearBuilt: 'Est. 1928 · Restored 2024',
    areaSqFt: '48,000 sq ft',
    summary:
      'Classic red-brick and dressed limestone colonnade topped with a brass-cupola clock tower, housing our Harkness seminar rooms and central rhetoric forum.',
    highlights: [
      '18 oval-table Harkness seminar classrooms',
      '95-foot brass-cupola astronomical clock tower',
      '140-seat tiered Ethics & Debate Forum',
    ],
    cameraPos: [9.5, 9.2, 14.5],
    cameraTarget: [-5.2, 3.2, -3.8],
    groundPos: [-5.2, -3.8],
    ringRadius: 5.8,
  },
  {
    id: 'science',
    index: '02',
    name: 'Kepler Innovation & Observatory Wing',
    shortLabel: 'Science Wing',
    division: 'STEM · Robotics · Observatory',
    yearBuilt: 'Completed 2024',
    areaSqFt: '36,500 sq ft',
    summary:
      'Daylit glass, steel, and oak timber brise-soleil pavilion housing autonomous robotics bays, wet labs, solar arrays, and a rotating rooftop observatory.',
    highlights: [
      'Rooftop 16-inch computerized observatory dome',
      '5-axis CNC & autonomous robotics fabrication bay',
      'Molecular biology & clean-energy research suites',
    ],
    cameraPos: [18.5, 8.6, 11.0],
    cameraTarget: [7.6, 2.6, -2.4],
    groundPos: [7.6, -2.4],
    ringRadius: 5.4,
  },
  {
    id: 'arts',
    index: '03',
    name: 'Athenaeum Glass Rotunda & Sculpture Plaza',
    shortLabel: 'Arts Rotunda',
    division: 'Library · Architecture · Music',
    yearBuilt: 'Completed 2023',
    areaSqFt: '31,200 sq ft',
    summary:
      'Double-height cylindrical glass library with circular oak mezzanine shelves, patinated copper lantern dome, and a kinetic brass armillary sculpture.',
    highlights: [
      '42,000-volume two-tier circular oak mezzanine',
      'North-lit architectural drafting & ceramics studio',
      'Acoustically tuned chamber recital hall',
    ],
    cameraPos: [-16.5, 8.0, 15.5],
    cameraTarget: [-6.8, 2.4, 6.8],
    groundPos: [-6.8, 6.8],
    ringRadius: 5.0,
  },
  {
    id: 'athletics',
    index: '04',
    name: 'Olympia Barrel-Vault Fieldhouse & Track',
    shortLabel: 'Athletics',
    division: 'Fieldhouse · 400m Track · Aquatics',
    yearBuilt: 'Completed 2025',
    areaSqFt: '62,000 sq ft',
    summary:
      'Glulam-timber barrel-vault gymnasium paired with a sunlit eight-lane 400m track oval, emerald turf field, and six-lane indoor competition pool.',
    highlights: [
      'World Athletics certified 400m competition oval',
      '25-yard indoor aquatics center & diving well',
      'Sports biomechanics & strength studio',
    ],
    cameraPos: [18.0, 10.2, 20.0],
    cameraTarget: [7.0, 1.5, 7.6],
    groundPos: [7.0, 7.6],
    ringRadius: 6.4,
  },
];

export interface StudioArtifactInfo {
  id: StudioArtifactId;
  label: string;
  wing: string;
  title: string;
  facultyLead: string;
  summary: string;
  specs: Array<{ label: string; value: string }>;
}

export const STUDIO_ARTIFACTS: StudioArtifactInfo[] = [
  {
    id: 'robotics',
    label: '01. Autonomous Rover',
    wing: 'Kepler Innovation Wing · Fab Lab',
    title: 'Six-Wheel Telemetry Rover & Articulated Arm',
    facultyLead: 'Dr. Kenji Takahashi, Chair of Engineering',
    summary:
      'Upper School engineering cohorts machine the anodized aluminum chassis, integrate LiDAR spatial mapping, and program inverse-kinematic arm control from first principles.',
    specs: [
      { label: 'Annual Lab Hours', value: '1,400 hrs' },
      { label: 'CNC Precision', value: '±0.05 mm' },
      { label: 'Cohort Size', value: '10 Students' },
    ],
  },
  {
    id: 'astronomy',
    label: '02. Celestial Armillary',
    wing: 'Founders Hall & Observatory',
    title: 'Precision Brass Orrery & Orbital Mechanics',
    facultyLead: 'Elena Rostova, Dean of Natural Philosophy',
    summary:
      'Bridging classical geometry and modern astrophysics, students calibrate multi-axis brass orbital rings and capture deep-sky photometry from our rooftop 16-inch dome.',
    specs: [
      { label: 'Observatory Aperture', value: '16 inches' },
      { label: 'Seminar Format', value: 'Harkness' },
      { label: 'Senior Thesis', value: '100% Defended' },
    ],
  },
  {
    id: 'architecture',
    label: '03. Cantilever Pavilion',
    wing: 'Athenaeum Design Studio',
    title: 'Structural Timber & Glass Scale Modeling',
    facultyLead: 'Marcus Vance, Director of Architecture & Arts',
    summary:
      'Students translate structural load calculations into basswood, steel-rod, and frosted-acrylic architectural scale models reviewed by visiting practicing architects.',
    specs: [
      { label: 'Studio Ratio', value: '14 : 1' },
      { label: 'Annual Juried Shows', value: '3 Exhibitions' },
      { label: 'Portfolio Admits', value: '98% Placement' },
    ],
  },
];

export interface AcademicDivision {
  id: 'lower' | 'middle' | 'upper';
  index: string;
  name: string;
  grades: string;
  ratio: string;
  wingFocus: Exclude<BuildingId, 'overview'>;
  headline: string;
  description: string;
  pillars: string[];
}

export const ACADEMIC_DIVISIONS: AcademicDivision[] = [
  {
    id: 'lower',
    index: '01',
    name: 'Lower School',
    grades: 'Kindergarten – Grade 5',
    ratio: '7:1 Cohort Ratio',
    wingFocus: 'arts',
    headline: 'Foundational Literacy, Singapore Math & Studio Craft',
    description:
      'Structured phonics, spatial mathematics, daily Mandarin or Spanish immersion, and outdoor ecology set a confident intellectual rhythm from age five.',
    pillars: [
      'Daily studio ceramics & ensemble strings',
      'Guided courtyard science & ecology trails',
      'Individualized reading & numeracy mentorship',
    ],
  },
  {
    id: 'middle',
    index: '02',
    name: 'Middle School',
    grades: 'Grades 6 – 8',
    ratio: '8:1 Seminar Ratio',
    wingFocus: 'science',
    headline: 'Applied Inquiry, Robotics & Classical Rhetoric',
    description:
      'Students transition into lab-first physics, CAD architectural modeling, and debate seminars while building independent executive study habits.',
    pillars: [
      'Introductory CNC fabrication & robotics',
      'Formal logic, ethics & persuasive speaking',
      'Intramural athletics & outdoor leadership',
    ],
  },
  {
    id: 'upper',
    index: '03',
    name: 'Upper School',
    grades: 'Grades 9 – 12',
    ratio: '8:1 Harkness Ratio',
    wingFocus: 'founders',
    headline: 'University-Level Research, Capstones & Varsity Excellence',
    description:
      'Thirty-six honors and AP seminars paired with a mandatory senior research defense inside Founders Hall and the Kepler Innovation Wing.',
    pillars: [
      '30-page defended senior capstone thesis',
      '18 varsity & championship athletic teams',
      '100% four-year university matriculation',
    ],
  },
];

export interface TestimonialItem {
  quote: string;
  author: string;
  role: string;
  outcome: string;
}

export const TESTIMONIALS: TestimonialItem[] = [
  {
    quote:
      'Within one semester in the Kepler fabrication studio, our daughter went from treating math as abstract memorization to calculating truss loads and leading her autonomous robotics sub-team.',
    author: 'Dr. Priya Nair',
    role: 'Parent of Maya Nair ’27 · Upper School',
    outcome: 'Regional Science Fair Grand Prize',
  },
  {
    quote:
      'Defending my 30-page historical thesis in Founders Hall taught me how to synthesize primary archives and respond to tough questions on my feet—preparation that made university seminars effortless.',
    author: 'Julian Mercer ’24',
    role: 'Alumnus · Mechanical Engineering',
    outcome: 'Matriculated to Stanford University',
  },
  {
    quote:
      'An eight-to-one faculty ratio means every student is truly known. Our children’s advisors track both their studio design critiques and their 800-meter track milestones.',
    author: 'Catherine & David Hollis',
    role: 'Parents of Liam ’26 & Claire ’29',
    outcome: '6-Year Alderbrook Family',
  },
];
