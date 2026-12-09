import * as THREE from 'three';

export interface CampusTextureSet {
  limestone: THREE.CanvasTexture;
  slatePaving: THREE.CanvasTexture;
  trackField: THREE.CanvasTexture;
  clockDial: THREE.CanvasTexture;
  ringGlow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createCampusTextures(maxAnisotropy: number): CampusTextureSet {
  const anisotropy = Math.min(maxAnisotropy || 1, 8);

  // 1. Dressed Architectural Limestone
  const limeCanvas = document.createElement('canvas');
  limeCanvas.width = 512;
  limeCanvas.height = 512;
  const lCtx = limeCanvas.getContext('2d')!;
  lCtx.fillStyle = '#DCD6CA';
  lCtx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const cols = 4;
  const rH = 512 / rows;
  const cW = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 216 + ((r * 7 + c * 13) % 14);
      lCtx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 12})`;
      lCtx.fillRect(c * cW + off + 2, r * rH + 2, cW - 4, rH - 4);
    }
    lCtx.fillStyle = 'rgba(100, 96, 88, 0.25)';
    lCtx.fillRect(0, r * rH, 512, 2);
  }
  const limestone = new THREE.CanvasTexture(limeCanvas);
  limestone.colorSpace = THREE.SRGBColorSpace;
  limestone.wrapS = THREE.RepeatWrapping;
  limestone.wrapT = THREE.RepeatWrapping;
  limestone.repeat.set(3, 2);
  limestone.anisotropy = anisotropy;

  // 2. Sunlit Architectural Courtyard Flagstone Paving
  const slateCanvas = document.createElement('canvas');
  slateCanvas.width = 512;
  slateCanvas.height = 512;
  const sCtx = slateCanvas.getContext('2d')!;
  sCtx.fillStyle = '#CBD5E1';
  sCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 4; c++) {
      const v = 212 + ((r * 11 + c * 17) % 16);
      sCtx.fillStyle = `rgb(${v}, ${v - 2}, ${v - 8})`;
      sCtx.fillRect(c * 128 + 3, r * 64 + 3, 122, 58);
    }
  }
  const slatePaving = new THREE.CanvasTexture(slateCanvas);
  slatePaving.colorSpace = THREE.SRGBColorSpace;
  slatePaving.wrapS = THREE.RepeatWrapping;
  slatePaving.wrapT = THREE.RepeatWrapping;
  slatePaving.repeat.set(6, 6);
  slatePaving.anisotropy = anisotropy;

  // 3. Sunlit 400m Athletics Track & Turf Field
  const trackCanvas = document.createElement('canvas');
  trackCanvas.width = 1024;
  trackCanvas.height = 512;
  const tCtx = trackCanvas.getContext('2d')!;
  tCtx.fillStyle = '#4B7D4E';
  tCtx.fillRect(0, 0, 1024, 512);

  // Track oval
  tCtx.fillStyle = '#9E3E2E';
  tCtx.beginPath();
  tCtx.roundRect(42, 34, 940, 444, 222);
  tCtx.fill();

  tCtx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
  tCtx.lineWidth = 2.5;
  for (let lane = 0; lane < 5; lane++) {
    const ins = 42 + lane * 14;
    const insY = 34 + lane * 14;
    tCtx.beginPath();
    tCtx.roundRect(
      ins,
      insY,
      1024 - ins * 2,
      512 - insY * 2,
      222 - lane * 14,
    );
    tCtx.stroke();
  }

  // Emerald turf infield
  tCtx.fillStyle = '#1F5134';
  tCtx.beginPath();
  tCtx.roundRect(120, 108, 784, 296, 148);
  tCtx.fill();

  tCtx.save();
  tCtx.beginPath();
  tCtx.roundRect(120, 108, 784, 296, 148);
  tCtx.clip();
  for (let i = 0; i < 12; i++) {
    if (i % 2 === 0) {
      tCtx.fillStyle = 'rgba(255,255,255,0.04)';
      tCtx.fillRect(120 + i * 66, 108, 66, 296);
    }
  }
  tCtx.strokeStyle = 'rgba(255,255,255,0.8)';
  tCtx.lineWidth = 3;
  tCtx.strokeRect(210, 134, 604, 244);
  tCtx.beginPath();
  tCtx.moveTo(512, 134);
  tCtx.lineTo(512, 378);
  tCtx.stroke();
  tCtx.beginPath();
  tCtx.arc(512, 256, 44, 0, Math.PI * 2);
  tCtx.stroke();
  tCtx.restore();

  const trackField = new THREE.CanvasTexture(trackCanvas);
  trackField.colorSpace = THREE.SRGBColorSpace;
  trackField.anisotropy = anisotropy;

  // 4. Illuminated Brass & Obsidian Clock Face
  const clockCanvas = document.createElement('canvas');
  clockCanvas.width = 512;
  clockCanvas.height = 512;
  const cCtx = clockCanvas.getContext('2d')!;
  cCtx.fillStyle = '#FFF9E8';
  cCtx.beginPath();
  cCtx.arc(256, 256, 244, 0, Math.PI * 2);
  cCtx.fill();

  cCtx.strokeStyle = '#C9963B';
  cCtx.lineWidth = 18;
  cCtx.beginPath();
  cCtx.arc(256, 256, 230, 0, Math.PI * 2);
  cCtx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isQ = i % 3 === 0;
    cCtx.strokeStyle = '#0F172A';
    cCtx.lineWidth = isQ ? 10 : 5;
    cCtx.beginPath();
    cCtx.moveTo(
      256 + Math.sin(a) * (isQ ? 164 : 178),
      256 - Math.cos(a) * (isQ ? 164 : 178),
    );
    cCtx.lineTo(256 + Math.sin(a) * 198, 256 - Math.cos(a) * 198);
    cCtx.stroke();
  }
  const clockDial = new THREE.CanvasTexture(clockCanvas);
  clockDial.colorSpace = THREE.SRGBColorSpace;
  clockDial.anisotropy = anisotropy;

  // 5. Crisp Gold & Cobalt Architectural Beacon Ring
  const ringCanvas = document.createElement('canvas');
  ringCanvas.width = 256;
  ringCanvas.height = 256;
  const rCtx = ringCanvas.getContext('2d')!;
  const grad = rCtx.createRadialGradient(128, 128, 76, 128, 128, 124);
  grad.addColorStop(0, 'rgba(59, 130, 246, 0)');
  grad.addColorStop(0.6, 'rgba(59, 130, 246, 0.25)');
  grad.addColorStop(0.84, 'rgba(212, 164, 72, 0.92)');
  grad.addColorStop(1, 'rgba(59, 130, 246, 0)');
  rCtx.fillStyle = grad;
  rCtx.fillRect(0, 0, 256, 256);
  const ringGlow = new THREE.CanvasTexture(ringCanvas);
  ringGlow.colorSpace = THREE.SRGBColorSpace;

  return {
    limestone,
    slatePaving,
    trackField,
    clockDial,
    ringGlow,
    dispose: () => {
      limestone.dispose();
      slatePaving.dispose();
      trackField.dispose();
      clockDial.dispose();
      ringGlow.dispose();
    },
  };
}
