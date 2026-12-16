import * as THREE from 'three';

export interface ProceduralTextureSet {
  grassMap: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  cloudSoftMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Grass Albedo & Bump
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 256;
  grassCanvas.height = 256;
  const gCtx = grassCanvas.getContext('2d')!;
  gCtx.fillStyle = '#477a42';
  gCtx.fillRect(0, 0, 256, 256);

  const grassBumpCanvas = document.createElement('canvas');
  grassBumpCanvas.width = 256;
  grassBumpCanvas.height = 256;
  const gbCtx = grassBumpCanvas.getContext('2d')!;
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);

  const randG = seededRand(1042);
  for (let i = 0; i < 2400; i++) {
    const x = randG() * 256;
    const y = randG() * 256;
    const r = 1.5 + randG() * 4.5;
    const shade = randG();
    gCtx.fillStyle =
      shade < 0.33 ? 'rgba(88, 143, 68, 0.32)' : shade < 0.66 ? 'rgba(54, 98, 49, 0.32)' : 'rgba(116, 166, 78, 0.22)';
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();

    const bVal = Math.floor(95 + shade * 85);
    gbCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.35)`;
    gbCtx.beginPath();
    gbCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    gbCtx.fill();
  }

  // 2. Ruin & Cliff Stone Albedo & Bump
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 256;
  stoneCanvas.height = 256;
  const sCtx = stoneCanvas.getContext('2d')!;
  sCtx.fillStyle = '#6c7684';
  sCtx.fillRect(0, 0, 256, 256);

  const stoneBumpCanvas = document.createElement('canvas');
  stoneBumpCanvas.width = 256;
  stoneBumpCanvas.height = 256;
  const sbCtx = stoneBumpCanvas.getContext('2d')!;
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 256, 256);

  const randS = seededRand(2099);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const offset = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + offset;
      const v = 96 + Math.floor(randS() * 34);
      sCtx.fillStyle = `rgb(${v - 4},${v},${v + 8})`;
      sCtx.fillRect(x + 2, y + 2, 60, 28);
      sbCtx.fillStyle = `rgb(${120 + Math.floor(randS() * 40)},${120 + Math.floor(randS() * 40)},${120 + Math.floor(randS() * 40)})`;
      sbCtx.fillRect(x + 2, y + 2, 60, 28);
    }
  }
  for (let i = 0; i < 900; i++) {
    const x = randS() * 256;
    const y = randS() * 256;
    const dark = randS() > 0.5;
    sCtx.fillStyle = dark ? 'rgba(30,38,48,0.16)' : 'rgba(220,230,245,0.12)';
    sCtx.fillRect(x, y, 2 + randS() * 3, 2 + randS() * 3);
  }

  // 3. Timber Bridge Wood Albedo & Bump
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wCtx = woodCanvas.getContext('2d')!;
  wCtx.fillStyle = '#7c5534';
  wCtx.fillRect(0, 0, 256, 256);

  const woodBumpCanvas = document.createElement('canvas');
  woodBumpCanvas.width = 256;
  woodBumpCanvas.height = 256;
  const wbCtx = woodBumpCanvas.getContext('2d')!;
  wbCtx.fillStyle = '#888888';
  wbCtx.fillRect(0, 0, 256, 256);

  const randW = seededRand(3344);
  for (let p = 0; p < 8; p++) {
    const py = p * 32;
    const tone = Math.floor(randW() * 22);
    wCtx.fillStyle = `rgb(${115 + tone},${78 + Math.floor(tone * 0.7)},${48 + Math.floor(tone * 0.4)})`;
    wCtx.fillRect(0, py + 2, 256, 28);
    wCtx.fillStyle = 'rgba(28, 16, 8, 0.55)';
    wCtx.fillRect(0, py, 256, 2);
    wbCtx.fillStyle = '#303030';
    wbCtx.fillRect(0, py, 256, 2);
  }
  for (let i = 0; i < 240; i++) {
    const y = randW() * 256;
    wCtx.fillStyle = 'rgba(40, 22, 10, 0.14)';
    wCtx.fillRect(0, y, 256, 1.5);
  }

  // 4. Radial Contact Shadow Alpha Map
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shCtx = shadowCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(6, 10, 18, 0.85)');
  grad.addColorStop(0.55, 'rgba(6, 10, 18, 0.38)');
  grad.addColorStop(1, 'rgba(6, 10, 18, 0.0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);

  // 5. Soft Cloud Puff Alpha Map
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 128;
  cloudCanvas.height = 128;
  const cCtx = cloudCanvas.getContext('2d')!;
  const cGrad = cCtx.createRadialGradient(64, 64, 12, 64, 64, 60);
  cGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  cGrad.addColorStop(0.5, 'rgba(240, 248, 255, 0.45)');
  cGrad.addColorStop(1, 'rgba(235, 245, 255, 0.0)');
  cCtx.fillStyle = cGrad;
  cCtx.fillRect(0, 0, 128, 128);

  const configureColorTex = (canvas: HTMLCanvasElement, repeat = 4) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = aniso;
    return tex;
  };

  const configureDataTex = (canvas: HTMLCanvasElement, repeat = 4) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = aniso;
    return tex;
  };

  const grassMap = configureColorTex(grassCanvas, 5);
  const grassBump = configureDataTex(grassBumpCanvas, 5);
  const stoneMap = configureColorTex(stoneCanvas, 2);
  const stoneBump = configureDataTex(stoneBumpCanvas, 2);
  const woodMap = configureColorTex(woodCanvas, 2);
  const woodBump = configureDataTex(woodBumpCanvas, 2);

  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;

  const cloudSoftMap = new THREE.CanvasTexture(cloudCanvas);
  cloudSoftMap.colorSpace = THREE.SRGBColorSpace;

  return {
    grassMap,
    grassBump,
    stoneMap,
    stoneBump,
    woodMap,
    woodBump,
    contactShadowMap,
    cloudSoftMap,
    dispose: () => {
      grassMap.dispose();
      grassBump.dispose();
      stoneMap.dispose();
      stoneBump.dispose();
      woodMap.dispose();
      woodBump.dispose();
      contactShadowMap.dispose();
      cloudSoftMap.dispose();
    },
  };
}
