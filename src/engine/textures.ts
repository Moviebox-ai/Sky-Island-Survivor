import * as THREE from 'three';

export interface ProceduralTextureSet {
  grassMap: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  grassRough: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  stoneRough: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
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
  const aniso = Math.min(16, Math.max(1, maxAnisotropy));

  // 1. Rich 512x512 Grass, Clover & Moss Albedo + Bump + Roughness
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 512;
  grassCanvas.height = 512;
  const gCtx = grassCanvas.getContext('2d')!;
  gCtx.fillStyle = '#3f763a';
  gCtx.fillRect(0, 0, 512, 512);

  const grassBumpCanvas = document.createElement('canvas');
  grassBumpCanvas.width = 512;
  grassBumpCanvas.height = 512;
  const gbCtx = grassBumpCanvas.getContext('2d')!;
  gbCtx.fillStyle = '#787878';
  gbCtx.fillRect(0, 0, 512, 512);

  const grassRoughCanvas = document.createElement('canvas');
  grassRoughCanvas.width = 512;
  grassRoughCanvas.height = 512;
  const grCtx = grassRoughCanvas.getContext('2d')!;
  grCtx.fillStyle = '#d8d8d8';
  grCtx.fillRect(0, 0, 512, 512);

  const randG = seededRand(1042);
  // Soft organic turf patches (wrapped at 512px edges for seamless tiling)
  for (let i = 0; i < 420; i++) {
    const x = randG() * 512;
    const y = randG() * 512;
    const r = 12 + randG() * 28;
    const shade = randG();
    gCtx.fillStyle =
      shade < 0.4 ? 'rgba(42, 88, 38, 0.22)' : shade < 0.78 ? 'rgba(94, 154, 68, 0.2)' : 'rgba(132, 178, 76, 0.16)';
    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        const px = x + ox;
        const py = y + oy;
        if (px + r < 0 || px - r > 512 || py + r < 0 || py - r > 512) continue;
        gCtx.beginPath();
        gCtx.arc(px, py, r, 0, Math.PI * 2);
        gCtx.fill();
      }
    }
  }
  // Individual grass blade strokes (wrapped across tile edges)
  for (let i = 0; i < 6500; i++) {
    const x = randG() * 512;
    const y = randG() * 512;
    const len = 4 + randG() * 9;
    const ang = -Math.PI * 0.5 + (randG() - 0.5) * 0.9;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;
    const tone = randG();
    const strokeCol =
      tone < 0.35
        ? 'rgba(50, 96, 44, 0.45)'
        : tone < 0.75
          ? 'rgba(104, 164, 72, 0.45)'
          : 'rgba(154, 198, 92, 0.38)';
    const lw = 1.2 + randG() * 1.1;
    const bVal = Math.floor(110 + tone * 115);
    const bCol = `rgba(${bVal},${bVal},${bVal},0.48)`;
    const rVal = Math.floor(185 + (1 - tone) * 55);
    const rCol = `rgba(${rVal},${rVal},${rVal},0.35)`;

    for (const ox of x < 16 ? [0, 512] : x > 496 ? [0, -512] : [0]) {
      for (const oy of y < 16 ? [0, 512] : y > 496 ? [0, -512] : [0]) {
        const px = x + ox;
        const py = y + oy;
        gCtx.strokeStyle = strokeCol;
        gCtx.lineWidth = lw;
        gCtx.beginPath();
        gCtx.moveTo(px, py);
        gCtx.lineTo(px + dx, py + dy);
        gCtx.stroke();

        gbCtx.strokeStyle = bCol;
        gbCtx.lineWidth = 1.2;
        gbCtx.beginPath();
        gbCtx.moveTo(px, py);
        gbCtx.lineTo(px + dx, py + dy);
        gbCtx.stroke();

        grCtx.fillStyle = rCol;
        grCtx.fillRect(px, py, 2, 2);
      }
    }
  }
  // Tiny sunlit wildflower flecks
  for (let i = 0; i < 140; i++) {
    const x = randG() * 512;
    const y = randG() * 512;
    gCtx.fillStyle = randG() > 0.4 ? 'rgba(253, 224, 71, 0.7)' : 'rgba(186, 230, 253, 0.7)';
    gCtx.beginPath();
    gCtx.arc(x, y, 1.4 + randG() * 1.2, 0, Math.PI * 2);
    gCtx.fill();
  }

  // 2. Rich 512x512 Ancient Temple Masonry & Cliff Stone Albedo + Bump + Roughness
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 512;
  stoneCanvas.height = 512;
  const sCtx = stoneCanvas.getContext('2d')!;
  sCtx.fillStyle = '#535e6e';
  sCtx.fillRect(0, 0, 512, 512);

  const stoneBumpCanvas = document.createElement('canvas');
  stoneBumpCanvas.width = 512;
  stoneBumpCanvas.height = 512;
  const sbCtx = stoneBumpCanvas.getContext('2d')!;
  sbCtx.fillStyle = '#3c3c3c';
  sbCtx.fillRect(0, 0, 512, 512);

  const stoneRoughCanvas = document.createElement('canvas');
  stoneRoughCanvas.width = 512;
  stoneRoughCanvas.height = 512;
  const srCtx = stoneRoughCanvas.getContext('2d')!;
  srCtx.fillStyle = '#cfcfcf';
  srCtx.fillRect(0, 0, 512, 512);

  const randS = seededRand(2099);
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    const offset = (row % 2) * 64;
    for (let col = -1; col < 5; col++) {
      const x = col * 128 + offset;
      const base = 98 + Math.floor(randS() * 34);
      sCtx.fillStyle = `rgb(${base - 4},${base + 2},${base + 12})`;
      sCtx.fillRect(x + 3, y + 3, 122, 58);

      // Top/left chiseled bevel highlight & bottom/right shadow
      sCtx.fillStyle = 'rgba(235, 244, 255, 0.16)';
      sCtx.fillRect(x + 3, y + 3, 122, 4);
      sCtx.fillRect(x + 3, y + 3, 4, 58);
      sCtx.fillStyle = 'rgba(18, 24, 34, 0.25)';
      sCtx.fillRect(x + 3, y + 57, 122, 4);

      const bv = 135 + Math.floor(randS() * 55);
      sbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      sbCtx.fillRect(x + 3, y + 3, 122, 58);

      const rv = 155 + Math.floor(randS() * 65);
      srCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      srCtx.fillRect(x + 3, y + 3, 122, 58);
    }
  }
  // Weathering grain & subtle moss flecks
  for (let i = 0; i < 3200; i++) {
    const x = randS() * 512;
    const y = randS() * 512;
    const mode = randS();
    sCtx.fillStyle =
      mode < 0.45
        ? 'rgba(20, 26, 36, 0.18)'
        : mode < 0.88
          ? 'rgba(226, 236, 248, 0.12)'
          : 'rgba(72, 124, 68, 0.22)';
    sCtx.fillRect(x, y, 2 + randS() * 4, 2 + randS() * 4);
    const bNoise = Math.floor(80 + mode * 130);
    sbCtx.fillStyle = `rgba(${bNoise},${bNoise},${bNoise},0.28)`;
    sbCtx.fillRect(x, y, 2 + randS() * 3, 2 + randS() * 3);
  }

  // 3. Rich 512x512 Weathered Oak Planks Albedo & Bump
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 512;
  woodCanvas.height = 512;
  const wCtx = woodCanvas.getContext('2d')!;
  wCtx.fillStyle = '#6f4a2a';
  wCtx.fillRect(0, 0, 512, 512);

  const woodBumpCanvas = document.createElement('canvas');
  woodBumpCanvas.width = 512;
  woodBumpCanvas.height = 512;
  const wbCtx = woodBumpCanvas.getContext('2d')!;
  wbCtx.fillStyle = '#909090';
  wbCtx.fillRect(0, 0, 512, 512);

  const randW = seededRand(3344);
  for (let p = 0; p < 8; p++) {
    const py = p * 64;
    const tone = Math.floor(randW() * 28);
    wCtx.fillStyle = `rgb(${112 + tone},${75 + Math.floor(tone * 0.7)},${44 + Math.floor(tone * 0.4)})`;
    wCtx.fillRect(0, py + 3, 512, 58);

    // Highlight bevel
    wCtx.fillStyle = 'rgba(245, 210, 170, 0.15)';
    wCtx.fillRect(0, py + 3, 512, 3);

    // Deep plank seam
    wCtx.fillStyle = 'rgba(22, 12, 6, 0.72)';
    wCtx.fillRect(0, py, 512, 3);
    wbCtx.fillStyle = '#202020';
    wbCtx.fillRect(0, py, 512, 3);

    // Brass/iron plank rivets
    for (let r = 0; r < 4; r++) {
      const rx = 32 + r * 128;
      wCtx.fillStyle = '#2d241e';
      wCtx.beginPath();
      wCtx.arc(rx, py + 14, 3.2, 0, Math.PI * 2);
      wCtx.arc(rx, py + 50, 3.2, 0, Math.PI * 2);
      wCtx.fill();
    }
  }
  for (let i = 0; i < 800; i++) {
    const y = randW() * 512;
    const x = randW() * 512;
    wCtx.fillStyle = randW() > 0.5 ? 'rgba(35, 18, 8, 0.18)' : 'rgba(195, 148, 95, 0.12)';
    wCtx.fillRect(x, y, 28 + randW() * 80, 1.5);
    wbCtx.fillStyle = 'rgba(70,70,70,0.22)';
    wbCtx.fillRect(x, y, 28 + randW() * 80, 1.5);
  }

  // 4. Furrowed Tree Bark Texture
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = 256;
  barkCanvas.height = 256;
  const bkCtx = barkCanvas.getContext('2d')!;
  bkCtx.fillStyle = '#5a3a22';
  bkCtx.fillRect(0, 0, 256, 256);

  const barkBumpCanvas = document.createElement('canvas');
  barkBumpCanvas.width = 256;
  barkBumpCanvas.height = 256;
  const bkbCtx = barkBumpCanvas.getContext('2d')!;
  bkbCtx.fillStyle = '#808080';
  bkbCtx.fillRect(0, 0, 256, 256);

  const randB = seededRand(5521);
  for (let i = 0; i < 380; i++) {
    const x = randB() * 256;
    const y = randB() * 256;
    const h = 18 + randB() * 48;
    const dark = randB() > 0.4;
    bkCtx.fillStyle = dark ? 'rgba(32, 18, 10, 0.42)' : 'rgba(130, 92, 58, 0.3)';
    bkCtx.fillRect(x, y, 2 + randB() * 3, h);
    bkbCtx.fillStyle = dark ? 'rgba(40, 40, 40, 0.5)' : 'rgba(200, 200, 200, 0.4)';
    bkbCtx.fillRect(x, y, 2 + randB() * 3, h);
  }

  // 5. Radial Contact Shadow Alpha Map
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

  // 6. Soft Cloud Puff Alpha Map
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 128;
  cloudCanvas.height = 128;
  const cCtx = cloudCanvas.getContext('2d')!;
  const cGrad = cCtx.createRadialGradient(64, 64, 12, 64, 64, 60);
  cGrad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
  cGrad.addColorStop(0.55, 'rgba(240, 248, 255, 0.5)');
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

  const grassMap = configureColorTex(grassCanvas, 8);
  const grassBump = configureDataTex(grassBumpCanvas, 8);
  const grassRough = configureDataTex(grassRoughCanvas, 8);
  const stoneMap = configureColorTex(stoneCanvas, 3);
  const stoneBump = configureDataTex(stoneBumpCanvas, 3);
  const stoneRough = configureDataTex(stoneRoughCanvas, 3);
  const woodMap = configureColorTex(woodCanvas, 2);
  const woodBump = configureDataTex(woodBumpCanvas, 2);
  const barkMap = configureColorTex(barkCanvas, 2);
  const barkBump = configureDataTex(barkBumpCanvas, 2);

  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;

  const cloudSoftMap = new THREE.CanvasTexture(cloudCanvas);
  cloudSoftMap.colorSpace = THREE.SRGBColorSpace;

  return {
    grassMap,
    grassBump,
    grassRough,
    stoneMap,
    stoneBump,
    stoneRough,
    woodMap,
    woodBump,
    barkMap,
    barkBump,
    contactShadowMap,
    cloudSoftMap,
    dispose: () => {
      grassMap.dispose();
      grassBump.dispose();
      grassRough.dispose();
      stoneMap.dispose();
      stoneBump.dispose();
      stoneRough.dispose();
      woodMap.dispose();
      woodBump.dispose();
      barkMap.dispose();
      barkBump.dispose();
      contactShadowMap.dispose();
      cloudSoftMap.dispose();
    },
  };
}
