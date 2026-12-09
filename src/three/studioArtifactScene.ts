import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { StudioArtifactId } from '../data/campusData';
import { detectSoftwareWebGL } from './campusScene';

export interface StudioStageController {
  setArtifact: (id: StudioArtifactId) => void;
  dispose: () => void;
}

export function mountStudioArtifactScene(
  container: HTMLElement,
  initialArtifact: StudioArtifactId,
): StudioStageController {
  const isSoftwareGl = detectSoftwareWebGL();
  const width = Math.max(container.clientWidth, 280);
  const height = Math.max(container.clientHeight, 280);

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
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef3f9);
  scene.fog = new THREE.FogExp2(0xeef3f9, 0.024);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
  camera.position.set(4.8, 3.4, 5.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.0, 0);
  controls.enablePan = false;
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.minDistance = 3.5;
  controls.maxDistance = 10;
  controls.minPolarAngle = 0.3;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
  controls.autoRotate = !isSoftwareGl;
  controls.autoRotateSpeed = 0.9;
  controls.update();

  // Studio 3-point lighting
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0xcbd5e1, 1.05));

  const keyLight = new THREE.DirectionalLight(0xfff7eb, 2.2);
  keyLight.position.set(5, 7, 5);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.95);
  rimLight.position.set(-5, 4, -5);
  scene.add(rimLight);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackG = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackM = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Materials
  const matTitanium = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.28,
      metalness: 0.85,
    }),
  );
  const matBrass = trackM(
    new THREE.MeshPhysicalMaterial({
      color: 0xd4a448,
      roughness: 0.18,
      metalness: 0.94,
      anisotropy: 0.8,
    }),
  );
  const matCobaltGlow = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: new THREE.Color(0x1d4ed8),
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }),
  );
  const matAmberGlow = trackM(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.55,
      roughness: 0.2,
    }),
  );
  const matRubber = trackM(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.88,
      metalness: 0.05,
    }),
  );
  const matLimestone = trackM(
    new THREE.MeshStandardMaterial({
      color: 0xe6e0d4,
      roughness: 0.72,
      metalness: 0.05,
    }),
  );
  const matOak = trackM(
    new THREE.MeshStandardMaterial({
      color: 0xa47148,
      roughness: 0.62,
      metalness: 0.04,
    }),
  );
  const matGlass = trackM(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbe3fa,
      roughness: 0.08,
      metalness: 0.1,
      transmission: isSoftwareGl ? 0 : 0.65,
      transparent: true,
      opacity: isSoftwareGl ? 0.5 : 0.92,
      ior: 1.5,
      clearcoat: 1.0,
    }),
  );

  // Studio Turntable Pedestal
  const pedestal = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(2.5, 2.75, 0.26, 48)),
    trackM(
      new THREE.MeshStandardMaterial({
        color: 0xdbe2ec,
        roughness: 0.55,
        metalness: 0.12,
      }),
    ),
  );
  pedestal.position.y = -0.13;
  pedestal.receiveShadow = !isSoftwareGl;
  scene.add(pedestal);

  const brassTrim = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(2.51, 0.025, 10, 48)),
    matBrass,
  );
  brassTrim.rotation.x = Math.PI / 2;
  brassTrim.position.y = 0.0;
  scene.add(brassTrim);

  // =========================================================================
  // ARTIFACT 1: AUTONOMOUS ROVER & ARTICULATED ARM
  // =========================================================================
  const roverGroup = new THREE.Group();

  const chassis = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(2.1, 0.42, 1.35)),
    matTitanium,
  );
  chassis.position.y = 0.58;
  roverGroup.add(chassis);

  const deck = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(1.75, 0.12, 1.15)),
    matBrass,
  );
  deck.position.y = 0.85;
  roverGroup.add(deck);

  // 6 Wheels
  const wheelGeo = trackG(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 18));
  wheelGeo.rotateX(Math.PI / 2);
  const rimGeo = trackG(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 12));
  rimGeo.rotateX(Math.PI / 2);
  for (const wx of [-0.85, 0, 0.85]) {
    for (const wz of [-0.82, 0.82]) {
      const w = new THREE.Mesh(wheelGeo, matRubber);
      w.position.set(wx, 0.32, wz);
      roverGroup.add(w);
      const r = new THREE.Mesh(rimGeo, matTitanium);
      r.position.set(wx, 0.32, wz);
      roverGroup.add(r);
    }
  }

  // LiDAR mast & rotating scanner head
  const mast = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.08, 0.1, 0.65, 12)),
    matTitanium,
  );
  mast.position.set(-0.55, 1.22, 0);
  roverGroup.add(mast);

  const lidarHead = new THREE.Group();
  lidarHead.position.set(-0.55, 1.62, 0);
  lidarHead.add(
    new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 16)),
      matTitanium,
    ),
  );
  const lidarRing = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 16)),
    matCobaltGlow,
  );
  lidarHead.add(lidarRing);
  roverGroup.add(lidarHead);

  // Articulated 2-stage robotic arm
  const armBase = new THREE.Group();
  armBase.position.set(0.45, 0.92, 0);
  armBase.add(
    new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(0.2, 0.24, 0.2, 16)),
      matTitanium,
    ),
  );
  const armSeg1 = new THREE.Group();
  armSeg1.position.y = 0.12;
  const link1 = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(0.14, 0.88, 0.14)),
    matBrass,
  );
  link1.position.y = 0.44;
  armSeg1.add(link1);

  const armSeg2 = new THREE.Group();
  armSeg2.position.y = 0.86;
  const link2 = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(0.11, 0.72, 0.11)),
    matTitanium,
  );
  link2.position.y = 0.36;
  armSeg2.add(link2);

  const gripper = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(0.24, 0.14, 0.24)),
    matCobaltGlow,
  );
  gripper.position.y = 0.76;
  armSeg2.add(gripper);
  armSeg1.add(armSeg2);
  armBase.add(armSeg1);
  roverGroup.add(armBase);

  // =========================================================================
  // ARTIFACT 2: BRASS CELESTIAL ARMILLARY SPHERE & ORRERY
  // =========================================================================
  const astroGroup = new THREE.Group();

  const aBase = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.95, 1.15, 0.26, 24)),
    matTitanium,
  );
  aBase.position.y = 0.13;
  astroGroup.add(aBase);

  const aStem = new THREE.Mesh(
    trackG(new THREE.CylinderGeometry(0.12, 0.22, 0.7, 16)),
    matBrass,
  );
  aStem.position.y = 0.55;
  astroGroup.add(aStem);

  const outerMeridian = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(1.18, 0.055, 14, 48)),
    matBrass,
  );
  outerMeridian.position.y = 1.75;
  astroGroup.add(outerMeridian);

  const innerRing1 = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(0.96, 0.045, 12, 42)),
    matBrass,
  );
  innerRing1.position.y = 1.75;
  astroGroup.add(innerRing1);

  const innerRing2 = new THREE.Mesh(
    trackG(new THREE.TorusGeometry(0.74, 0.038, 12, 36)),
    matTitanium,
  );
  innerRing2.position.y = 1.75;
  astroGroup.add(innerRing2);

  const sunCore = new THREE.Mesh(
    trackG(new THREE.SphereGeometry(0.24, 20, 20)),
    matAmberGlow,
  );
  sunCore.position.y = 1.75;
  astroGroup.add(sunCore);

  const planetPivot = new THREE.Group();
  planetPivot.position.y = 1.75;
  const planet = new THREE.Mesh(
    trackG(new THREE.SphereGeometry(0.12, 16, 16)),
    matCobaltGlow,
  );
  planet.position.set(0.56, 0, 0);
  planetPivot.add(planet);
  astroGroup.add(planetPivot);

  // =========================================================================
  // ARTIFACT 3: CANTILEVERED ARCHITECTURAL PAVILION SCALE MODEL
  // =========================================================================
  const archGroup = new THREE.Group();

  const plinth = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(3.2, 0.22, 2.4)),
    matLimestone,
  );
  plinth.position.y = 0.11;
  archGroup.add(plinth);

  const coreAtrium = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(1.8, 0.95, 1.4)),
    matAmberGlow,
  );
  coreAtrium.position.set(-0.25, 0.72, 0);
  archGroup.add(coreAtrium);

  const glassEnvelope = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(2.3, 1.15, 1.8)),
    matGlass,
  );
  glassEnvelope.position.set(-0.2, 0.8, 0);
  archGroup.add(glassEnvelope);

  const cantileverDeck = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(3.4, 0.24, 2.1)),
    matOak,
  );
  cantileverDeck.position.set(0.2, 1.48, 0);
  archGroup.add(cantileverDeck);

  const upperStudio = new THREE.Mesh(
    trackG(new THREE.BoxGeometry(2.0, 0.78, 1.5)),
    matLimestone,
  );
  upperStudio.position.set(0.45, 1.98, 0);
  archGroup.add(upperStudio);

  for (const cx of [-1.2, 1.55]) {
    for (const cz of [-0.8, 0.8]) {
      const col = new THREE.Mesh(
        trackG(new THREE.CylinderGeometry(0.04, 0.04, 1.32, 10)),
        matBrass,
      );
      col.position.set(cx, 0.75, cz);
      archGroup.add(col);
    }
  }

  const artifacts: Record<StudioArtifactId, THREE.Group> = {
    robotics: roverGroup,
    astronomy: astroGroup,
    architecture: archGroup,
  };

  for (const group of Object.values(artifacts)) {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = !isSoftwareGl;
        obj.receiveShadow = !isSoftwareGl;
      }
    });
    group.scale.setScalar(0.001);
    group.visible = false;
    scene.add(group);
  }

  let activeId: StudioArtifactId = initialArtifact;
  artifacts[activeId].visible = true;
  artifacts[activeId].scale.setScalar(1);

  const scales: Record<StudioArtifactId, number> = {
    robotics: activeId === 'robotics' ? 1 : 0,
    astronomy: activeId === 'astronomy' ? 1 : 0,
    architecture: activeId === 'architecture' ? 1 : 0,
  };

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let disposed = false;
  let frameId = 0;

  const onResize = () => {
    if (disposed) return;
    const w = Math.max(container.clientWidth, 280);
    const h = Math.max(container.clientHeight, 280);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);
  renderer.domElement.style.cursor = 'grab';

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
    const t = clock.getElapsedTime();

    // Animate robotics rover
    lidarHead.rotation.y = t * 2.4;
    armBase.rotation.y = Math.sin(t * 0.7) * 0.55;
    armSeg1.rotation.z = -0.3 + Math.sin(t * 1.1) * 0.22;
    armSeg2.rotation.z = -0.7 + Math.cos(t * 1.1) * 0.28;

    // Animate armillary orrery
    innerRing1.rotation.x = t * 0.45;
    innerRing1.rotation.y = t * 0.28;
    innerRing2.rotation.y = -t * 0.62;
    innerRing2.rotation.z = t * 0.35;
    planetPivot.rotation.y = t * 1.1;

    // Smooth scale transitions between active artifacts
    for (const id of Object.keys(artifacts) as StudioArtifactId[]) {
      const targetScale = id === activeId ? 1 : 0;
      scales[id] = THREE.MathUtils.damp(scales[id], targetScale, 8, delta);
      const grp = artifacts[id];
      if (scales[id] < 0.01 && targetScale === 0) {
        grp.visible = false;
      } else {
        grp.visible = true;
        grp.scale.setScalar(Math.max(scales[id], 0.001));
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
    setArtifact: (id: StudioArtifactId) => {
      activeId = id;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
