import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BuildingId,
  CAMPUS_BUILDINGS,
  OVERVIEW_CAMERA,
  TimeOfDay,
} from '../data/campusData';
import { createCampusTextures } from './campusTextures';

export interface CampusSceneCallbacks {
  onHoverBuilding: (
    buildingId: Exclude<BuildingId, 'overview'> | null,
    screenPos?: { x: number; y: number },
  ) => void;
  onSelectBuilding: (buildingId: BuildingId) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export interface CampusSceneController {
  focusBuilding: (id: BuildingId) => void;
  setTimeOfDay: (tod: TimeOfDay) => void;
  setExploded: (amount: number) => void;
  setAutoRotate: (enabled: boolean) => void;
  dispose: () => void;
}

interface TimePreset {
  skyHex: number;
  sunPos: [number, number, number];
  sunColorHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  fogDensity: number;
  windowGlow: number;
  lampGlow: number;
  moteOpacity: number;
}

const TIME_PRESETS: Record<TimeOfDay, TimePreset> = {
  morning: {
    skyHex: 0xcbe2f8,
    sunPos: [26, 28, 22],
    sunColorHex: 0xfff6e6,
    sunIntensity: 2.35,
    hemiSkyHex: 0xbae6fd,
    hemiGroundHex: 0x5c7c54,
    hemiIntensity: 1.05,
    fogDensity: 0.0072,
    windowGlow: 0.16,
    lampGlow: 0.0,
    moteOpacity: 0.25,
  },
  noon: {
    skyHex: 0xdceaf7,
    sunPos: [14, 38, 18],
    sunColorHex: 0xffffff,
    sunIntensity: 2.45,
    hemiSkyHex: 0xe0f2fe,
    hemiGroundHex: 0x628359,
    hemiIntensity: 1.15,
    fogDensity: 0.0065,
    windowGlow: 0.08,
    lampGlow: 0.0,
    moteOpacity: 0.15,
  },
  golden: {
    skyHex: 0xfde4c4,
    sunPos: [-28, 13, 22],
    sunColorHex: 0xffb766,
    sunIntensity: 2.5,
    hemiSkyHex: 0xfed7aa,
    hemiGroundHex: 0x4c6244,
    hemiIntensity: 0.9,
    fogDensity: 0.0085,
    windowGlow: 0.72,
    lampGlow: 0.65,
    moteOpacity: 0.48,
  },
};

const _targetSky = new THREE.Color();
const _targetSunColor = new THREE.Color();
const _targetHemiSky = new THREE.Color();
const _targetHemiGround = new THREE.Color();
const _targetSunPos = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3(...OVERVIEW_CAMERA.position);
const _camGoalTarget = new THREE.Vector3(...OVERVIEW_CAMERA.target);
const _mouseVec = new THREE.Vector2();
const _dummy = new THREE.Object3D();
const _colorTmp = new THREE.Color();

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function mountCampusScene(
  container: HTMLElement,
  callbacks: CampusSceneCallbacks,
): CampusSceneController {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 320);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
  );
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const initialPreset = TIME_PRESETS.morning;
  scene.background = new THREE.Color(initialPreset.skyHex);
  scene.fog = new THREE.FogExp2(initialPreset.skyHex, initialPreset.fogDensity);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.25, 220);
  camera.position.set(...OVERVIEW_CAMERA.position);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...OVERVIEW_CAMERA.target);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.minDistance = 10;
  controls.maxDistance = 54;
  controls.minPolarAngle = 0.24;
  controls.maxPolarAngle = Math.PI / 2 - 0.08;
  controls.autoRotate = !isSoftwareGl;
  controls.autoRotateSpeed = 0.34;
  controls.update();

  const textures = createCampusTextures(
    renderer.capabilities.getMaxAnisotropy(),
  );
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMaterials.push(m);
    return m;
  };

  // --- Studio Architectural Lighting Rig ---
  const hemiLight = new THREE.HemisphereLight(
    initialPreset.hemiSkyHex,
    initialPreset.hemiGroundHex,
    initialPreset.hemiIntensity,
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(
    initialPreset.sunColorHex,
    initialPreset.sunIntensity,
  );
  keyLight.position.set(...initialPreset.sunPos);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 90;
    const d = 24;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.75);
  rimLight.position.set(20, 14, -22);
  scene.add(rimLight);

  // --- Executive PBR Material Palette ---
  const matLimestone = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.limestone,
      roughness: 0.72,
      metalness: 0.05,
    }),
  );
  const matSlate = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.slatePaving,
      roughness: 0.58,
      metalness: 0.16,
    }),
  );
  const matDarkSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.3,
      metalness: 0.85,
    }),
  );
  const matBrass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd4a448,
      roughness: 0.2,
      metalness: 0.94,
      anisotropy: 0.75,
    }),
  );
  const matCopper = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4b8779,
      roughness: 0.42,
      metalness: 0.58,
    }),
  );
  const matOak = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa47148,
      roughness: 0.65,
      metalness: 0.05,
    }),
  );
  const matCobalt = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.28,
      metalness: 0.5,
    }),
  );
  const matGlass = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xbfe0ff,
      roughness: 0.08,
      metalness: 0.12,
      transmission: isSoftwareGl ? 0 : 0.64,
      transparent: true,
      opacity: isSoftwareGl ? 0.52 : 0.92,
      ior: 1.52,
      clearcoat: 1.0,
    }),
  );
  const matWarmInterior = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d6,
      emissive: new THREE.Color(0xffbe55),
      emissiveIntensity: initialPreset.windowGlow,
      roughness: 0.22,
      metalness: 0.1,
    }),
  );
  const matLampGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e7,
      emissive: new THREE.Color(0xffca63),
      emissiveIntensity: initialPreset.lampGlow,
      roughness: 0.2,
    }),
  );

  const enableShadows = (group: THREE.Group) => {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = !isSoftwareGl;
        obj.receiveShadow = !isSoftwareGl;
      }
    });
  };

  // --- Cutaway / Exploded Animation Registry ---
  const cutawayParts: Array<{
    obj: THREE.Object3D;
    baseY: number;
    liftY: number;
  }> = [];

  // =========================================================================
  // 1. ARCHITECTURAL TOPOGRAPHY, SLATE PLAZA & REFLECTING POOL
  // =========================================================================
  const groundGeo = trackGeo(new THREE.CircleGeometry(105, 64));
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4f7f4b,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = !isSoftwareGl;
  scene.add(ground);

  // Subtle architectural landscape berms in horizon
  const bermMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x447041,
      roughness: 0.95,
    }),
  );
  for (const [bx, bz, br, by] of [
    [-36, -24, 20, 4.0],
    [36, -26, 22, 4.6],
    [0, -40, 28, 4.8],
    [-40, 16, 17, 3.4],
    [40, 18, 18, 3.6],
  ] as Array<[number, number, number, number]>) {
    const bGeo = trackGeo(
      new THREE.SphereGeometry(br, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    );
    bGeo.scale(1.3, by / br, 1.0);
    const berm = new THREE.Mesh(bGeo, bermMat);
    berm.position.set(bx, -0.2, bz);
    scene.add(berm);
  }

  // Central Basalt Slate Plaza & Walkways (Y-offset + polygonOffset)
  const mainPlaza = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(11.5, 11.8, 0.14, 48)),
    matSlate,
  );
  mainPlaza.position.set(0, 0.07, 1.5);
  mainPlaza.receiveShadow = !isSoftwareGl;
  scene.add(mainPlaza);

  // Radiating limestone walkways connecting all 4 wings
  const addWalkway = (w: number, d: number, x: number, z: number, rotY = 0) => {
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, 0.08, d)),
      matLimestone,
    );
    mesh.position.set(x, 0.04, z);
    mesh.rotation.y = rotY;
    mesh.receiveShadow = !isSoftwareGl;
    scene.add(mesh);
  };
  addWalkway(2.2, 26, 0, 1.5);
  addWalkway(26, 2.2, 0, 1.5);
  addWalkway(1.8, 16, -5.8, 1.6, Math.PI / 4);
  addWalkway(1.8, 16, 5.8, 1.6, -Math.PI / 4);

  // Central Reflecting Pool with Animated Shader Ripples
  const poolRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.6, 0.18, 12, 42)),
    matLimestone,
  );
  poolRim.rotation.x = Math.PI / 2;
  poolRim.position.set(0, 0.22, 1.5);
  poolRim.receiveShadow = !isSoftwareGl;
  scene.add(poolRim);

  const waterUniforms = { uTime: { value: 0 } };
  const waterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      roughness: 0.06,
      metalness: 0.2,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.85,
    }),
  );
  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float d = length(position.xz);
        transformed.y += sin(d * 6.5 - uTime * 3.0) * 0.025;`,
      );
  };
  const waterGeo = trackGeo(new THREE.CircleGeometry(2.52, 42));
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, 0.2, 1.5);
  scene.add(waterMesh);

  // Central illuminated architectural obelisk
  const centerColumn = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 1.85, 8)),
    matBrass,
  );
  centerColumn.position.set(0, 1.0, 1.5);
  centerColumn.castShadow = !isSoftwareGl;
  scene.add(centerColumn);

  // --- Selection Beacon Rings & Raycast Proxies ---
  const proxyMeshes: THREE.Mesh[] = [];
  const ringMeshes = new Map<
    Exclude<BuildingId, 'overview'>,
    THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  >();

  const registerProxy = (
    id: Exclude<BuildingId, 'overview'>,
    center: [number, number, number],
    size: [number, number, number],
  ) => {
    const proxy = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(...size)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false })),
    );
    proxy.position.set(...center);
    proxy.userData.buildingId = id;
    proxy.layers.set(1);
    scene.add(proxy);
    proxyMeshes.push(proxy);
  };

  for (const b of CAMPUS_BUILDINGS) {
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.ringGlow,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    const ringGeo = trackGeo(
      new THREE.PlaneGeometry(b.ringRadius * 2, b.ringRadius * 2),
    );
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(b.groundPos[0], 0.16, b.groundPos[1]);
    scene.add(ring);
    ringMeshes.set(b.id, ring);
  }

  // =========================================================================
  // WING 1: FOUNDERS HERITAGE HALL & ASTRONOMICAL CLOCK TOWER
  // =========================================================================
  const founders = new THREE.Group();
  founders.position.set(-5.2, 0, -3.8);

  const fPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.8, 0.38, 4.6)),
    matSlate,
  );
  fPlinth.position.y = 0.19;
  founders.add(fPlinth);

  // Exterior limestone shell + warm glowing interior forum exposed on cutaway
  const fInteriorForum = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, 2.3, 3.1)),
    matWarmInterior,
  );
  fInteriorForum.position.y = 1.55;
  founders.add(fInteriorForum);

  // Interior Harkness seminar ring visible during cutaway
  const harknessTable = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.95, 0.18, 8, 24)),
    matOak,
  );
  harknessTable.rotation.x = Math.PI / 2;
  harknessTable.position.set(-2.1, 1.35, 0);
  founders.add(harknessTable);

  const fShell = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.1, 2.75, 3.85)),
    matLimestone,
  );
  fShell.position.y = 1.75;
  founders.add(fShell);

  // Glowing glass curtain ribs along wings
  for (const wx of [-3.1, -2.15, 2.15, 3.1]) {
    for (const wy of [1.2, 2.3]) {
      const pane = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.58, 0.78, 3.92)),
        matWarmInterior,
      );
      pane.position.set(wx, wy, 0);
      founders.add(pane);
    }
  }

  // Front Portico Colonnade (6 limestone columns)
  for (const cx of [-1.25, -0.65, -0.05, 0.55, 1.15]) {
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 2.65, 14)),
      matLimestone,
    );
    col.position.set(cx + 0.05, 1.7, 2.35);
    founders.add(col);
  }

  // Liftable Roof Assembly (Cutaway Group)
  const fRoofGroup = new THREE.Group();
  const fCornice = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.4, 0.25, 4.2)),
    matLimestone,
  );
  fCornice.position.y = 3.22;
  fRoofGroup.add(fCornice);

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-2.15, 0);
  roofShape.lineTo(2.15, 0);
  roofShape.lineTo(0, 1.35);
  roofShape.closePath();
  const fRoofGeo = trackGeo(
    new THREE.ExtrudeGeometry(roofShape, { depth: 8.3, bevelEnabled: false }),
  );
  fRoofGeo.rotateY(Math.PI / 2);
  fRoofGeo.translate(-4.15, 3.35, 0);
  fRoofGroup.add(new THREE.Mesh(fRoofGeo, matCopper));

  founders.add(fRoofGroup);
  cutawayParts.push({ obj: fRoofGroup, baseY: 0, liftY: 2.8 });

  // Central Clock Tower + Animated Brass Hands
  const towerBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.75, 5.6, 1.75)),
    matLimestone,
  );
  towerBody.position.set(0, 3.0, 0);
  founders.add(towerBody);

  const towerLantern = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.52, 1.75, 1.52)),
    matLimestone,
  );
  towerLantern.position.set(0, 6.25, 0);
  founders.add(towerLantern);

  const dialMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.clockDial,
      emissive: new THREE.Color(0xfff3d1),
      emissiveMap: textures.clockDial,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    }),
  );
  const handMat = matDarkSteel;
  const minuteHands: THREE.Mesh[] = [];
  const hourHands: THREE.Mesh[] = [];

  for (const dc of [
    { pos: [0, 6.25, 0.78] as [number, number, number], rotY: 0 },
    { pos: [0.78, 6.25, 0] as [number, number, number], rotY: Math.PI / 2 },
    { pos: [-0.78, 6.25, 0] as [number, number, number], rotY: -Math.PI / 2 },
  ]) {
    const face = new THREE.Group();
    face.position.set(...dc.pos);
    face.rotation.y = dc.rotY;
    face.add(
      new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.54, 24)), dialMat),
    );
    const mGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.38, 0.02));
    mGeo.translate(0, 0.16, 0.02);
    const mh = new THREE.Mesh(mGeo, handMat);
    face.add(mh);
    minuteHands.push(mh);

    const hGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.25, 0.025));
    hGeo.translate(0, 0.1, 0.025);
    const hh = new THREE.Mesh(hGeo, handMat);
    face.add(hh);
    hourHands.push(hh);
    founders.add(face);
  }

  const cupolaGroup = new THREE.Group();
  const cBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.62, 0.72, 0.65, 8)),
    matBrass,
  );
  cBase.position.y = 7.45;
  cupolaGroup.add(cBase);

  const cDome = new THREE.Mesh(
    trackGeo(
      new THREE.SphereGeometry(0.62, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    ),
    matCopper,
  );
  cDome.position.y = 7.78;
  cupolaGroup.add(cDome);

  const cSpire = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.08, 1.15, 8)),
    matBrass,
  );
  cSpire.position.y = 8.85;
  cupolaGroup.add(cSpire);
  founders.add(cupolaGroup);
  cutawayParts.push({ obj: cupolaGroup, baseY: 0, liftY: 2.2 });

  enableShadows(founders);
  scene.add(founders);
  registerProxy('founders', [-5.2, 3.8, -3.8], [9.4, 8.8, 5.4]);

  // =========================================================================
  // WING 2: KEPLER INNOVATION & OBSERVATORY WING
  // =========================================================================
  const science = new THREE.Group();
  science.position.set(7.6, 0, -2.4);

  const sPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.6, 0.34, 4.9)),
    matSlate,
  );
  sPlinth.position.y = 0.17;
  science.add(sPlinth);

  const sGlassLower = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.4, 2.25, 4.1)),
    matGlass,
  );
  sGlassLower.position.set(-0.2, 1.45, 0);
  science.add(sGlassLower);

  const sCoreGlow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.4, 1.85, 3.1)),
    matWarmInterior,
  );
  sCoreGlow.position.set(-0.2, 1.35, 0);
  science.add(sCoreGlow);

  // Dark anodized steel structural frames + oak brise-soleil louvers
  for (const mx of [-2.9, -1.45, 0, 1.45, 2.65]) {
    const frame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 2.35, 4.26)),
      matDarkSteel,
    );
    frame.position.set(mx - 0.1, 1.45, 0);
    science.add(frame);
  }
  for (let i = 0; i < 6; i++) {
    const louver = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 1.9, 0.25)),
      matOak,
    );
    louver.position.set(-2.4 + i * 0.9, 1.5, 2.15);
    louver.rotation.y = 0.35;
    science.add(louver);
  }

  // Interior structural steel roof trusses exposed when cutaway activates
  for (const tx of [-2.4, -0.8, 0.8, 2.4]) {
    const truss = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.25, 3.6)),
      matBrass,
    );
    truss.position.set(tx + 0.3, 2.65, 0.1);
    science.add(truss);
  }

  // Cantilevered Upper Lab + Observatory (Liftable Cutaway Group)
  const sUpperGroup = new THREE.Group();
  const sUpperBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.8, 1.45, 4.35)),
    matLimestone,
  );
  sUpperBox.position.set(0.35, 3.25, 0.1);
  sUpperGroup.add(sUpperBox);

  const sRibbon = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.88, 0.72, 3.55)),
    matWarmInterior,
  );
  sRibbon.position.set(0.35, 3.28, 0.1);
  sUpperGroup.add(sRibbon);

  // Rooftop solar array
  for (let i = 0; i < 4; i++) {
    const panel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.15, 0.08, 2.6)),
      matCobalt,
    );
    panel.position.set(-2.2 + i * 1.2, 4.18, 0.1);
    panel.rotation.z = -0.32;
    sUpperGroup.add(panel);
  }

  // Rotating Geodesic Observatory Dome
  const observatoryGroup = new THREE.Group();
  observatoryGroup.position.set(2.4, 3.98, 0.1);
  observatoryGroup.add(
    new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.18, 1.24, 0.62, 24)),
      matDarkSteel,
    ),
  );
  const obsDome = new THREE.Mesh(
    trackGeo(
      new THREE.SphereGeometry(1.16, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    ),
    matLimestone,
  );
  obsDome.position.y = 0.3;
  observatoryGroup.add(obsDome);

  const telescope = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.12, 0.15, 1.25, 12)),
    matBrass,
  );
  telescope.position.set(0, 0.98, 0.72);
  telescope.rotation.x = Math.PI / 3;
  observatoryGroup.add(telescope);
  sUpperGroup.add(observatoryGroup);

  science.add(sUpperGroup);
  cutawayParts.push({ obj: sUpperGroup, baseY: 0, liftY: 2.5 });

  enableShadows(science);
  scene.add(science);
  registerProxy('science', [7.6, 2.7, -2.4], [8.4, 5.4, 5.4]);

  // =========================================================================
  // WING 3: ATHENAEUM GLASS ROTUNDA & KINETIC ARMILLARY PLAZA
  // =========================================================================
  const arts = new THREE.Group();
  arts.position.set(-6.8, 0, 6.8);

  const aStep1 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.2, 4.4, 0.24, 36)),
    matSlate,
  );
  aStep1.position.y = 0.12;
  arts.add(aStep1);

  const aStep2 = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.7, 3.85, 0.24, 36)),
    matLimestone,
  );
  aStep2.position.y = 0.36;
  arts.add(aStep2);

  // Two concentric oak library mezzanine rings inside glass (exposed in Cutaway!)
  const shelfLower = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.1, 2.1, 0.95, 24, 1, true)),
    matOak,
  );
  shelfLower.position.y = 1.05;
  arts.add(shelfLower);

  const shelfUpper = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.7, 1.7, 0.85, 24, 1, true)),
    matOak,
  );
  shelfUpper.position.y = 2.15;
  arts.add(shelfUpper);

  const aGlass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.8, 2.8, 2.45, 32)),
    matGlass,
  );
  aGlass.position.y = 1.7;
  arts.add(aGlass);

  const aGlowCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.3, 1.3, 2.2, 20)),
    matWarmInterior,
  );
  aGlowCore.position.y = 1.65;
  arts.add(aGlowCore);

  for (let i = 0; i < 12; i++) {
    const theta = (i / 12) * Math.PI * 2;
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.13, 0.15, 2.55, 12)),
      matLimestone,
    );
    col.position.set(Math.cos(theta) * 3.34, 1.72, Math.sin(theta) * 3.34);
    arts.add(col);
  }

  // Liftable Copper Rotunda Roof & Glass Lantern
  const aRoofGroup = new THREE.Group();
  const aEntab = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.62, 3.55, 0.36, 36)),
    matLimestone,
  );
  aEntab.position.y = 3.12;
  aRoofGroup.add(aEntab);

  const aCone = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(3.58, 1.35, 36)),
    matCopper,
  );
  aCone.position.y = 3.96;
  aRoofGroup.add(aCone);

  const aLantern = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.76, 0.84, 0.65, 16)),
    matWarmInterior,
  );
  aLantern.position.y = 4.65;
  aRoofGroup.add(aLantern);

  const aFinial = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.84, 0.55, 16)),
    matBrass,
  );
  aFinial.position.y = 5.22;
  aRoofGroup.add(aFinial);
  arts.add(aRoofGroup);
  cutawayParts.push({ obj: aRoofGroup, baseY: 0, liftY: 2.6 });

  // Kinetic Brass & Cobalt Armillary Sphere Sculpture
  const sculpture = new THREE.Group();
  sculpture.position.set(3.9, 0.1, 2.3);
  const sPed = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.45, 0.52, 0.55, 16)),
    matSlate,
  );
  sPed.position.y = 0.28;
  sculpture.add(sPed);

  const ringA = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.62, 0.055, 12, 32)),
    matBrass,
  );
  ringA.position.y = 1.35;
  sculpture.add(ringA);

  const ringB = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.44, 0.045, 12, 28)),
    matCobalt,
  );
  ringB.position.y = 1.35;
  sculpture.add(ringB);

  const coreSphere = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.16, 16, 16)),
    matBrass,
  );
  coreSphere.position.y = 1.35;
  sculpture.add(coreSphere);
  arts.add(sculpture);

  enableShadows(arts);
  scene.add(arts);
  registerProxy('arts', [-6.8, 2.7, 6.8], [8.0, 5.6, 8.0]);

  // =========================================================================
  // WING 4: OLYMPIA BARREL-VAULT FIELDHOUSE & ILLUMINATED TRACK
  // =========================================================================
  const athletics = new THREE.Group();
  athletics.position.set(7.0, 0, 7.6);

  const fhBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.6, 1.55, 3.8)),
    matLimestone,
  );
  fhBase.position.set(0, 0.85, -2.5);
  athletics.add(fhBase);

  const fhGlassLobby = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.8, 1.3, 1.0)),
    matWarmInterior,
  );
  fhGlassLobby.position.set(0, 0.74, -0.45);
  athletics.add(fhGlassLobby);

  // Liftable Glulam Barrel-Vault Roof (Cutaway exposes indoor hardwood court!)
  const courtInterior = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.8, 0.12, 3.1)),
    matOak,
  );
  courtInterior.position.set(0, 0.25, -2.5);
  athletics.add(courtInterior);

  const fhRoofGroup = new THREE.Group();
  const barrelGeo = trackGeo(
    new THREE.CylinderGeometry(1.9, 1.9, 5.7, 24, 1, false, 0, Math.PI),
  );
  barrelGeo.rotateZ(Math.PI / 2);
  barrelGeo.rotateX(Math.PI / 2);
  const barrelRoof = new THREE.Mesh(barrelGeo, matDarkSteel);
  barrelRoof.position.set(0, 1.62, -2.5);
  fhRoofGroup.add(barrelRoof);

  for (const rx of [-2.4, -1.2, 0, 1.2, 2.4]) {
    const rib = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.94, 0.08, 8, 24, Math.PI)),
      matOak,
    );
    rib.rotation.y = Math.PI / 2;
    rib.position.set(rx, 1.62, -2.5);
    fhRoofGroup.add(rib);
  }
  athletics.add(fhRoofGroup);
  cutawayParts.push({ obj: fhRoofGroup, baseY: 0, liftY: 2.3 });

  // Illuminated 400m Track & Turf Oval
  const fieldPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.8, 0.08, 4.6)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.trackField,
        roughness: 0.82,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
  );
  fieldPad.position.set(0, 0.05, 2.1);
  athletics.add(fieldPad);

  // Stadium floodlight stanchions
  for (const [lx, lz] of [
    [-4.1, -0.1],
    [4.1, -0.1],
    [-4.1, 4.3],
    [4.1, 4.3],
  ] as Array<[number, number]>) {
    const mast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 8)),
      matDarkSteel,
    );
    mast.position.set(lx, 1.8, lz);
    athletics.add(mast);

    const head = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.45, 0.16, 0.2)),
      matLampGlow,
    );
    head.position.set(lx, 3.6, lz);
    athletics.add(head);
  }

  enableShadows(athletics);
  scene.add(athletics);
  registerProxy('athletics', [7.0, 1.8, 7.6], [9.2, 4.2, 9.6]);

  // =========================================================================
  // ARCHITECTURAL TREES & BOLLARD PATH LAMPS
  // =========================================================================
  const treeCoords: Array<[number, number]> = [
    [-12.8, -10.5],
    [-14.8, -4.2],
    [-14.2, 2.8],
    [-12.5, 12.2],
    [-6.5, -12.8],
    [1.8, -12.0],
    [12.8, -10.4],
    [15.4, -5.2],
    [14.8, 2.8],
    [15.2, 12.6],
    [1.2, 14.0],
    [-3.2, 13.5],
    [-19.2, -10.5],
    [19.5, -11.5],
    [19.2, 6.2],
    [-19.2, 8.8],
    [0.5, -16.8],
    [-9.5, 16.5],
    [11.2, 16.4],
  ];
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.2, 1.8, 7));
  trunkGeo.translate(0, 0.9, 0);
  const trunkInst = new THREE.InstancedMesh(
    trunkGeo,
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.9 })),
    treeCoords.length,
  );
  trunkInst.castShadow = !isSoftwareGl;

  const crownGeo = trackGeo(new THREE.IcosahedronGeometry(1.1, 1));
  crownGeo.translate(0, 2.45, 0);
  const crownInst = new THREE.InstancedMesh(
    crownGeo,
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 })),
    treeCoords.length,
  );
  crownInst.castShadow = !isSoftwareGl;

  const foliagePalette = [0x3d7a47, 0x4b8f51, 0x5ba35b, 0x418249];
  treeCoords.forEach(([tx, tz], i) => {
    const scale = 0.85 + ((i * 37) % 30) / 100;
    _dummy.position.set(tx, 0, tz);
    _dummy.rotation.set(0, (i * 1.13) % (Math.PI * 2), 0);
    _dummy.scale.setScalar(scale);
    _dummy.updateMatrix();
    trunkInst.setMatrixAt(i, _dummy.matrix);
    crownInst.setMatrixAt(i, _dummy.matrix);
    _colorTmp.setHex(foliagePalette[i % foliagePalette.length]);
    crownInst.setColorAt(i, _colorTmp);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  scene.add(trunkInst);
  scene.add(crownInst);

  // Architectural Bollard Path Lamps
  const bollardGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.85, 8));
  bollardGeo.translate(0, 0.42, 0);
  const bollardCapGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
  bollardCapGeo.translate(0, 0.9, 0);
  for (const [lx, lz] of [
    [-1.5, -3.5],
    [1.5, -3.5],
    [-1.5, 6.8],
    [1.5, 6.8],
    [-5.2, 1.5],
    [5.2, 1.5],
  ] as Array<[number, number]>) {
    const post = new THREE.Mesh(bollardGeo, matDarkSteel);
    post.position.set(lx, 0, lz);
    scene.add(post);
    const bulb = new THREE.Mesh(bollardCapGeo, matLampGlow);
    bulb.position.set(lx, 0, lz);
    scene.add(bulb);
  }

  // Ambient Golden Light Motes
  const moteCount = 96;
  const motePos = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = ((i * 73) % 36) - 18;
    motePos[i * 3 + 1] = 0.8 + ((i * 29) % 55) * 0.1;
    motePos[i * 3 + 2] = ((i * 53) % 34) - 16;
    moteSeeds[i] = i * 0.71;
  }
  const moteGeo = trackGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xfde68a,
      size: 0.14,
      transparent: true,
      opacity: initialPreset.moteOpacity,
      depthWrite: false,
    }),
  );
  scene.add(new THREE.Points(moteGeo, moteMat));

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // --- Control State ---
  let activeTimePreset: TimePreset = TIME_PRESETS.morning;
  let hoveredBuilding: Exclude<BuildingId, 'overview'> | null = null;
  let selectedBuilding: BuildingId = 'overview';
  let explodedGoal = 0;
  let explodedCurrent = 0;
  let isCameraGliding = false;
  let disposed = false;
  let frameId = 0;

  const raycaster = new THREE.Raycaster();
  raycaster.layers.set(1);
  let pointerDownPos = { x: 0, y: 0 };
  let lastMoveTime = 0;

  const updateMouseCoords = (clientX: number, clientY: number) => {
    const rect = renderer.domElement.getBoundingClientRect();
    _mouseVec.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _mouseVec.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const onPointerDown = (e: PointerEvent) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - lastMoveTime < 35) return;
    lastMoveTime = now;

    const screenPos = updateMouseCoords(e.clientX, e.clientY);
    raycaster.setFromCamera(_mouseVec, camera);
    const hits = raycaster.intersectObjects(proxyMeshes, false);

    const hitId =
      hits.length > 0
        ? (hits[0].object.userData.buildingId as Exclude<
            BuildingId,
            'overview'
          >)
        : null;

    if (hitId !== hoveredBuilding) {
      hoveredBuilding = hitId;
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
    }
    callbacks.onHoverBuilding(hitId, hitId ? screenPos : undefined);
  };

  const onPointerLeave = () => {
    if (hoveredBuilding !== null) {
      hoveredBuilding = null;
      renderer.domElement.style.cursor = 'grab';
      callbacks.onHoverBuilding(null);
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return;

    updateMouseCoords(e.clientX, e.clientY);
    raycaster.setFromCamera(_mouseVec, camera);
    const hits = raycaster.intersectObjects(proxyMeshes, false);
    if (hits.length > 0) {
      const hitId = hits[0].object.userData.buildingId as Exclude<
        BuildingId,
        'overview'
      >;
      focusBuilding(hitId);
      callbacks.onSelectBuilding(hitId);
    }
  };

  const onControlsStart = () => {
    isCameraGliding = false;
  };

  const onContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextLost?.();
  };

  const onContextRestored = () => {
    callbacks.onContextRestored?.();
  };

  const onResize = () => {
    if (disposed) return;
    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
  };

  renderer.domElement.style.cursor = 'grab';
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerleave', onPointerLeave);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener(
    'webglcontextrestored',
    onContextRestored,
  );
  controls.addEventListener('start', onControlsStart);
  window.addEventListener('resize', onResize);

  const focusBuilding = (id: BuildingId) => {
    selectedBuilding = id;
    if (id === 'overview') {
      _camGoalPos.set(...OVERVIEW_CAMERA.position);
      _camGoalTarget.set(...OVERVIEW_CAMERA.target);
    } else {
      const b = CAMPUS_BUILDINGS.find((item) => item.id === id);
      if (b) {
        _camGoalPos.set(...b.cameraPos);
        _camGoalTarget.set(...b.cameraTarget);
      }
    }
    isCameraGliding = true;
  };

  const setTimeOfDay = (tod: TimeOfDay) => {
    activeTimePreset = TIME_PRESETS[tod];
  };

  const setExploded = (amount: number) => {
    explodedGoal = THREE.MathUtils.clamp(amount, 0, 1);
  };

  const setAutoRotate = (enabled: boolean) => {
    controls.autoRotate = !isSoftwareGl && enabled;
  };

  const clock = new THREE.Clock();

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;

    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();

    waterUniforms.uTime.value = elapsed;

    for (const mh of minuteHands) mh.rotation.z = -elapsed * 0.45;
    for (const hh of hourHands) hh.rotation.z = -elapsed * 0.04;

    observatoryGroup.rotation.y = Math.sin(elapsed * 0.22) * 0.72;
    ringA.rotation.y = elapsed * 0.55;
    ringB.rotation.x = Math.PI / 3 + elapsed * 0.42;
    ringB.rotation.z = elapsed * 0.3;

    // Smooth Architectural Cutaway Lift
    explodedCurrent = THREE.MathUtils.damp(
      explodedCurrent,
      explodedGoal,
      6.5,
      delta,
    );
    for (const part of cutawayParts) {
      part.obj.position.y = part.baseY + part.liftY * explodedCurrent;
    }

    // Floating light motes
    const mAttr = moteGeo.attributes.position;
    for (let i = 0; i < moteCount; i++) {
      const seed = moteSeeds[i];
      const baseY = 0.8 + ((i * 29) % 55) * 0.1;
      mAttr.setY(i, baseY + Math.sin(elapsed * 0.8 + seed) * 0.35);
    }
    mAttr.needsUpdate = true;

    // Atmosphere transitions
    const dampLambda = 3.4;
    _targetSky.setHex(activeTimePreset.skyHex);
    (scene.background as THREE.Color).lerp(
      _targetSky,
      1 - Math.exp(-dampLambda * delta),
    );
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(scene.background as THREE.Color);
      scene.fog.density = THREE.MathUtils.damp(
        scene.fog.density,
        activeTimePreset.fogDensity,
        dampLambda,
        delta,
      );
    }

    _targetSunPos.set(...activeTimePreset.sunPos);
    keyLight.position.lerp(_targetSunPos, 1 - Math.exp(-dampLambda * delta));
    _targetSunColor.setHex(activeTimePreset.sunColorHex);
    keyLight.color.lerp(_targetSunColor, 1 - Math.exp(-dampLambda * delta));
    keyLight.intensity = THREE.MathUtils.damp(
      keyLight.intensity,
      activeTimePreset.sunIntensity,
      dampLambda,
      delta,
    );

    _targetHemiSky.setHex(activeTimePreset.hemiSkyHex);
    _targetHemiGround.setHex(activeTimePreset.hemiGroundHex);
    hemiLight.color.lerp(_targetHemiSky, 1 - Math.exp(-dampLambda * delta));
    hemiLight.groundColor.lerp(
      _targetHemiGround,
      1 - Math.exp(-dampLambda * delta),
    );
    hemiLight.intensity = THREE.MathUtils.damp(
      hemiLight.intensity,
      activeTimePreset.hemiIntensity,
      dampLambda,
      delta,
    );

    matWarmInterior.emissiveIntensity = THREE.MathUtils.damp(
      matWarmInterior.emissiveIntensity,
      activeTimePreset.windowGlow,
      dampLambda,
      delta,
    );
    matLampGlow.emissiveIntensity = THREE.MathUtils.damp(
      matLampGlow.emissiveIntensity,
      activeTimePreset.lampGlow,
      dampLambda,
      delta,
    );
    moteMat.opacity = THREE.MathUtils.damp(
      moteMat.opacity,
      activeTimePreset.moteOpacity,
      dampLambda,
      delta,
    );

    // Highlight beacon rings
    for (const b of CAMPUS_BUILDINGS) {
      const ring = ringMeshes.get(b.id);
      const isFocused = selectedBuilding === b.id || hoveredBuilding === b.id;
      if (ring) {
        const targetOpacity =
          selectedBuilding === b.id ? 0.95 : hoveredBuilding === b.id ? 0.65 : 0;
        ring.material.opacity = THREE.MathUtils.damp(
          ring.material.opacity,
          targetOpacity,
          8,
          delta,
        );
        const s = isFocused ? 1.0 + Math.sin(elapsed * 2.5) * 0.025 : 0.94;
        ring.scale.setScalar(THREE.MathUtils.damp(ring.scale.x, s, 8, delta));
      }
    }

    if (isCameraGliding) {
      const factor = 1 - Math.exp(-4.2 * delta);
      camera.position.lerp(_camGoalPos, factor);
      controls.target.lerp(_camGoalTarget, factor);
      if (
        camera.position.distanceToSquared(_camGoalPos) < 0.02 &&
        controls.target.distanceToSquared(_camGoalTarget) < 0.01
      ) {
        isCameraGliding = false;
      }
    }

    controls.update();
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  return {
    focusBuilding,
    setTimeOfDay,
    setExploded,
    setAutoRotate,
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        onContextLost,
      );
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored,
      );
      controls.removeEventListener('start', onControlsStart);
      window.removeEventListener('resize', onResize);

      controls.dispose();
      for (const g of disposableGeometries) g.dispose();
      for (const m of disposableMaterials) m.dispose();
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
