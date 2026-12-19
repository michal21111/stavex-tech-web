import { useEffect, useRef, useState } from 'react';
import type * as ThreeTypes from 'three';

export type WallMaterial = 'beton' | 'cihla';

interface DrillCrownSceneProps {
  material: WallMaterial;
}

function shouldUseWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('no3d') === '1') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return false;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) return false;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return false;
  try {
    const testCanvas = document.createElement('canvas');
    const ctx = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    return Boolean(ctx);
  } catch {
    return false;
  }
}

function createConcreteTextures(THREE: typeof ThreeTypes) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#8b8f8c';
  ctx.fillRect(0, 0, size, size);

  // Subtle formwork tonal variation
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, 'rgba(255,255,255,0.08)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.04)');
  grad.addColorStop(1, 'rgba(255,255,255,0.05)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Formwork seam lines
  ctx.strokeStyle = 'rgba(42,46,48,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 170);
  ctx.lineTo(size, 170);
  ctx.moveTo(0, 342);
  ctx.lineTo(size, 342);
  ctx.stroke();

  // Deterministic pseudo-random aggregate & pores
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 2.2;
    const shade = Math.floor(110 + rand() * 65);
    ctx.fillStyle = `rgba(${shade},${shade + 1},${shade - 2},${0.16 + rand() * 0.22})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 2.4;
    ctx.fillStyle = `rgba(38,42,44,${0.18 + rand() * 0.25})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cut-section texture with exposed aggregate pebbles
  const cutCanvas = document.createElement('canvas');
  cutCanvas.width = size;
  cutCanvas.height = size;
  const cctx = cutCanvas.getContext('2d')!;
  cctx.fillStyle = '#6e7371';
  cctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.2 + rand() * 4.5;
    const isLight = rand() > 0.45;
    const v = isLight ? Math.floor(155 + rand() * 50) : Math.floor(60 + rand() * 40);
    cctx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.62)`;
    cctx.beginPath();
    cctx.ellipse(x, y, r, r * (0.6 + rand() * 0.5), rand() * Math.PI, 0, Math.PI * 2);
    cctx.fill();
  }
  // Fine circular wet-cut striations
  cctx.strokeStyle = 'rgba(230,234,230,0.09)';
  cctx.lineWidth = 1;
  for (let y = 0; y < size; y += 6) {
    cctx.beginPath();
    cctx.moveTo(0, y);
    cctx.lineTo(size, y);
    cctx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(colorCanvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;

  const cutMap = new THREE.CanvasTexture(cutCanvas);
  cutMap.wrapS = cutMap.wrapT = THREE.RepeatWrapping;
  cutMap.colorSpace = THREE.SRGBColorSpace;

  return { map, bump, cutMap };
}

function createBrickTextures(THREE: typeof ThreeTypes) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  // Mortar base
  ctx.fillStyle = '#aba599';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, size, size);

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const rows = 8;
  const cols = 4;
  const mortar = 7;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + mortar * 0.5;
      const y = r * rowH + mortar * 0.5;
      const w = colW - mortar;
      const h = rowH - mortar;

      const red = Math.floor(156 + (rand() - 0.5) * 32);
      const green = Math.floor(76 + (rand() - 0.5) * 20);
      const blue = Math.floor(50 + (rand() - 0.5) * 14);
      ctx.fillStyle = `rgb(${red},${green},${blue})`;
      ctx.fillRect(x, y, w, h);

      bctx.fillStyle = '#dcdcdc';
      bctx.fillRect(x, y, w, h);

      // Fired clay surface speckles
      for (let s = 0; s < 35; s++) {
        const sx = x + rand() * w;
        const sy = y + rand() * h;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(40,18,10,0.22)' : 'rgba(235,180,145,0.14)';
        ctx.fillRect(sx, sy, 2 + rand() * 3, 1 + rand() * 2);
      }
    }
  }

  // Cut-section for drilled brick core & inner wall
  const cutCanvas = document.createElement('canvas');
  cutCanvas.width = size;
  cutCanvas.height = size;
  const cctx = cutCanvas.getContext('2d')!;
  cctx.fillStyle = '#9c4c30';
  cctx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    cctx.fillStyle = '#b6afa2';
    cctx.fillRect(0, y, size, mortar + 2);
    // Brick chamber dark slots subtly visible in cross section
    cctx.fillStyle = 'rgba(58,24,14,0.34)';
    for (let k = 0; k < 6; k++) {
      cctx.fillRect(k * 86 + 18, y + mortar + 12, 24, rowH - mortar - 22);
    }
  }
  cctx.strokeStyle = 'rgba(255,230,210,0.08)';
  for (let y = 0; y < size; y += 6) {
    cctx.beginPath();
    cctx.moveTo(0, y);
    cctx.lineTo(size, y);
    cctx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;

  const cutMap = new THREE.CanvasTexture(cutCanvas);
  cutMap.wrapS = cutMap.wrapT = THREE.RepeatWrapping;
  cutMap.colorSpace = THREE.SRGBColorSpace;

  return { map, bump, cutMap };
}

function createBrushedSteelTexture(THREE: typeof ThreeTypes) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9da6a9';
  ctx.fillRect(0, 0, size, size);

  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < size; y++) {
    const shade = Math.floor(138 + rand() * 52);
    ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 6})`;
    ctx.fillRect(0, y, size, 1);
  }
  // Subtle machined turning grooves
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let i = 0; i < 40; i++) {
    ctx.fillRect(0, rand() * size, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(THREE: typeof ThreeTypes) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.16, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, 'rgba(8,10,12,0.72)');
  grad.addColorStop(0.55, 'rgba(8,10,12,0.34)');
  grad.addColorStop(1, 'rgba(8,10,12,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

function StaticDrillIllustration({ material }: { material: WallMaterial }) {
  const isBrick = material === 'cihla';
  return (
    <svg
      className="static-drill-svg"
      viewBox="0 0 640 480"
      role="img"
      aria-label={`Technický náhled diamantové vrtací korunky a otvoru ve stěně – ${isBrick ? 'cihelné zdivo' : 'monolitický beton'}`}
      data-testid="scene-static-fallback"
    >
      <defs>
        <linearGradient id="steelBarrel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e4e8e6" />
          <stop offset="18%" stopColor="#8c9497" />
          <stop offset="34%" stopColor="#d0d5d4" />
          <stop offset="56%" stopColor="#586063" />
          <stop offset="78%" stopColor="#9aa2a4" />
          <stop offset="100%" stopColor="#3c4346" />
        </linearGradient>
        <linearGradient id="concreteFace" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9a9e9b" />
          <stop offset="55%" stopColor="#7c817f" />
          <stop offset="100%" stopColor="#5f6463" />
        </linearGradient>
        <linearGradient id="brickFace" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#b56440" />
          <stop offset="55%" stopColor="#934b2e" />
          <stop offset="100%" stopColor="#6f3620" />
        </linearGradient>
        <pattern id="brickPattern" width="64" height="32" patternUnits="userSpaceOnUse">
          <rect width="64" height="32" fill="#9a4e30" />
          <path d="M0 0h64M0 16h64M32 0v16M0 16v16M64 16v16" stroke="#b9b1a4" strokeWidth="2.5" opacity="0.72" />
        </pattern>
        <radialGradient id="boreDepth" cx="42%" cy="46%" r="56%">
          <stop offset="0%" stopColor="#14181a" />
          <stop offset="68%" stopColor="#262c2f" />
          <stop offset="100%" stopColor={isBrick ? '#6d3520' : '#585d5c'} />
        </radialGradient>
        <filter id="crownShadow" x="-15%" y="-15%" width="140%" height="150%">
          <feDropShadow dx="12" dy="18" stdDeviation="12" floodColor="#0b0e10" floodOpacity="0.65" />
        </filter>
      </defs>

      {/* Subtle architectural reticle */}
      <circle cx="338" cy="240" r="184" fill="none" stroke="#e9e5db" strokeOpacity="0.14" strokeWidth="1" />
      <circle cx="338" cy="240" r="222" fill="none" stroke="#e9e5db" strokeOpacity="0.07" strokeWidth="1" strokeDasharray="4 6" />
      <line x1="60" y1="240" x2="600" y2="240" stroke="#e9e5db" strokeOpacity="0.12" strokeWidth="1" />

      {/* Three-quarter wall slab */}
      <g>
        {/* Slab side thickness */}
        <polygon points="500,82 558,108 558,392 500,368" fill={isBrick ? '#6a331d' : '#555a5b'} />
        {/* Slab front face */}
        <polygon
          points="272,96 500,82 500,368 272,386"
          fill={isBrick ? 'url(#brickPattern)' : 'url(#concreteFace)'}
          stroke="#cfd3cf"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
        {!isBrick && (
          <g stroke="#2a2f31" strokeOpacity="0.24" strokeWidth="1.2">
            <line x1="272" y1="192" x2="500" y2="184" />
            <line x1="272" y1="292" x2="500" y2="286" />
          </g>
        )}

        {/* Precision circular opening */}
        <ellipse cx="386" cy="238" rx="68" ry="86" fill="url(#boreDepth)" stroke="#d8d6ce" strokeOpacity="0.45" strokeWidth="2" />

        {/* Drilled cylindrical core emerging inside the bore */}
        <g>
          <path
            d="M342,170 L394,166 A46,66 0 0,1 394,310 L342,306 Z"
            fill={isBrick ? '#8a4429' : '#6f7472'}
          />
          <ellipse
            cx="342"
            cy="238"
            rx="46"
            ry="68"
            fill={isBrick ? 'url(#brickPattern)' : 'url(#concreteFace)'}
            stroke="#e8e5dc"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
        </g>
      </g>

      {/* Hollow steel cylindrical drill crown in three-quarter view */}
      <g filter="url(#crownShadow)">
        {/* Rear drive spindle */}
        <ellipse cx="86" cy="238" rx="18" ry="30" fill="#464d50" stroke="#9aa2a4" strokeWidth="1.5" />
        <rect x="86" y="208" width="28" height="60" fill="url(#steelBarrel)" />
        {/* Main steel barrel */}
        <path
          d="M114,158 L272,152 A56,86 0 0,1 272,324 L114,318 A48,80 0 0,1 114,158 Z"
          fill="url(#steelBarrel)"
        />
        {/* Hollow mouth interior */}
        <ellipse cx="272" cy="238" rx="50" ry="82" fill="#1b2023" stroke="#cfd4d2" strokeWidth="4" />
        <ellipse cx="268" cy="238" rx="40" ry="70" fill="#101416" />

        {/* Individual diamond segments around rim */}
        {[
          { x: 272, y: 156, r: 0 },
          { x: 298, y: 168, r: 26 },
          { x: 315, y: 196, r: 54 },
          { x: 320, y: 238, r: 90 },
          { x: 315, y: 280, r: 126 },
          { x: 298, y: 308, r: 154 },
          { x: 272, y: 320, r: 180 },
          { x: 244, y: 306, r: 206 },
          { x: 228, y: 276, r: 234 },
          { x: 224, y: 238, r: 270 },
          { x: 228, y: 200, r: 306 },
          { x: 244, y: 170, r: 334 },
        ].map((seg, idx) => (
          <rect
            key={idx}
            x={seg.x - 9}
            y={seg.y - 5}
            width="18"
            height="10"
            rx="1.5"
            fill="#e95716"
            stroke="#ffd4bc"
            strokeOpacity="0.45"
            strokeWidth="0.8"
            transform={`rotate(${seg.r} ${seg.x} ${seg.y})`}
          />
        ))}
      </g>

      {/* Subtle dimensioning callout */}
      <g fontFamily="IBM Plex Mono, monospace" fontSize="11" fill="#c7cbc8" opacity="0.85">
        <line x1="386" y1="138" x2="386" y2="152" stroke="#e95716" strokeWidth="1.2" />
        <line x1="386" y1="324" x2="386" y2="338" stroke="#e95716" strokeWidth="1.2" />
        <text x="412" y="136" letterSpacing="1.2">
          {isBrick ? 'CIHLOVÉ ZDIVO / ŘEZ' : 'MONOLITICKÝ BETON / ŘEZ'}
        </text>
      </g>
    </svg>
  );
}

export function DrillCrownScene({ material }: DrillCrownSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const materialRef = useRef<WallMaterial>(material);
  const applyMaterialRef = useRef<((m: WallMaterial) => void) | null>(null);
  const [webglReady, setWebglReady] = useState(false);

  materialRef.current = material;

  useEffect(() => {
    applyMaterialRef.current?.(material);
  }, [material]);

  useEffect(() => {
    if (!shouldUseWebGL()) return;
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let rafId = 0;
    let cleanupFn: (() => void) | null = null;

    import('three')
      .then((THREE) => {
        if (cancelled || !host) return;

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        renderer.domElement.setAttribute(
          'aria-label',
          `3D scéna diamantové vrtací korunky a otvoru ve stěně, materiál ${materialRef.current === 'beton' ? 'beton' : 'cihla'}`,
        );
        renderer.domElement.setAttribute('data-testid', 'scene-drill-crown');
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.display = 'block';
        host.appendChild(renderer.domElement);

        const scene = new THREE.Scene();

        // Procedural studio environment for crisp cool brushed-steel reflections
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x262c30);
        const softboxMat = new THREE.MeshBasicMaterial({ color: 0xf7fafb });
        const softbox = new THREE.Mesh(new THREE.PlaneGeometry(16, 4.5), softboxMat);
        softbox.position.set(1.5, 6.5, 4.5);
        softbox.lookAt(0, 0, 0);
        envScene.add(softbox);

        const silverStripMat = new THREE.MeshBasicMaterial({ color: 0xcbd4d8 });
        const silverStrip = new THREE.Mesh(new THREE.PlaneGeometry(8, 5), silverStripMat);
        silverStrip.position.set(-7.5, 2.2, 2.0);
        silverStrip.lookAt(0, 0, 0);
        envScene.add(silverStrip);

        const coolFillMat = new THREE.MeshBasicMaterial({ color: 0x8d9aa1 });
        const coolFill = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), coolFillMat);
        coolFill.position.set(6, -3.5, 5);
        coolFill.lookAt(0, 0, 0);
        envScene.add(coolFill);

        const envTarget = pmrem.fromScene(envScene, 0.04);
        scene.environment = envTarget.texture;
        pmrem.dispose();

        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
        camera.position.set(-3.05, 1.38, 5.15);
        camera.lookAt(0.28, -0.05, 0.25);

        // Lighting
        const ambient = new THREE.AmbientLight(0xdce2e5, 0.62);
        scene.add(ambient);

        const keyLight = new THREE.DirectionalLight(0xfcfaf6, 2.25);
        keyLight.position.set(3.2, 4.8, 5.4);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 16;
        const d = 3.2;
        keyLight.shadow.camera.left = -d;
        keyLight.shadow.camera.right = d;
        keyLight.shadow.camera.top = d;
        keyLight.shadow.camera.bottom = -d;
        keyLight.shadow.bias = -0.0005;
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xd5e0e6, 0.9);
        rimLight.position.set(-4.5, 2.4, -2.0);
        scene.add(rimLight);

        const fillLight = new THREE.DirectionalLight(0xa3b3bc, 0.85);
        fillLight.position.set(-3.4, -2.2, 3.4);
        scene.add(fillLight);

        // Textures
        const concreteTex = createConcreteTextures(THREE);
        const brickTex = createBrickTextures(THREE);
        const steelTex = createBrushedSteelTexture(THREE);
        const shadowTex = createContactShadowTexture(THREE);

        // Master assembly rotated slightly for an authentic three-quarter hero composition
        const rig = new THREE.Group();
        rig.position.set(0.05, 0.08, -0.15);
        rig.rotation.y = 0.24;
        rig.rotation.x = 0.04;
        scene.add(rig);

        // --- 1. WALL SLAB WITH REAL CIRCULAR HOLE ---
        const HOLE_RADIUS = 0.72;
        const WALL_DEPTH = 0.88;
        const wallShape = new THREE.Shape();
        wallShape.moveTo(-1.55, -1.35);
        wallShape.lineTo(1.55, -1.35);
        wallShape.lineTo(1.55, 1.35);
        wallShape.lineTo(-1.55, 1.35);
        wallShape.closePath();

        const holePath = new THREE.Path();
        holePath.absarc(0, 0, HOLE_RADIUS, 0, Math.PI * 2, true);
        wallShape.holes.push(holePath);

        const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
          depth: WALL_DEPTH,
          bevelEnabled: true,
          bevelThickness: 0.018,
          bevelSize: 0.015,
          bevelSegments: 2,
          curveSegments: 64,
        });
        // Normalize UVs so textures tile neatly across the 3.1x2.7 slab
        const posAttr = wallGeo.attributes.position;
        const uvAttr = wallGeo.attributes.uv;
        for (let i = 0; i < posAttr.count; i++) {
          uvAttr.setXY(i, (posAttr.getX(i) + 1.55) / 3.1, (posAttr.getY(i) + 1.35) / 2.7);
        }
        uvAttr.needsUpdate = true;

        const wallFaceMat = new THREE.MeshStandardMaterial({
          map: concreteTex.map,
          bumpMap: concreteTex.bump,
          bumpScale: 0.028,
          roughness: 0.86,
          metalness: 0.04,
        });
        const wallCutMat = new THREE.MeshStandardMaterial({
          map: concreteTex.cutMap,
          bumpMap: concreteTex.cutMap,
          bumpScale: 0.015,
          roughness: 0.72,
          metalness: 0.05,
        });

        const wallMesh = new THREE.Mesh(wallGeo, [wallFaceMat, wallCutMat]);
        wallMesh.position.z = -WALL_DEPTH;
        wallMesh.receiveShadow = true;
        wallMesh.castShadow = true;
        rig.add(wallMesh);

        // Dark backstop behind the hole so the bore looks deeply drilled
        const boreBackMat = new THREE.MeshStandardMaterial({
          color: 0x0d1012,
          roughness: 0.95,
        });
        const boreBack = new THREE.Mesh(new THREE.CircleGeometry(HOLE_RADIUS + 0.04, 48), boreBackMat);
        boreBack.position.z = -WALL_DEPTH + 0.03;
        rig.add(boreBack);

        // Contact shadow disc on wall face around the bore
        const contactShadowMat = new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        });
        const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), contactShadowMat);
        contactShadow.position.set(0.05, -0.05, 0.022);
        rig.add(contactShadow);

        // --- 2. DRILLED CYLINDRICAL CORE (VYVRTANÉ JÁDRO) ---
        const CORE_RADIUS = 0.61;
        const CORE_LENGTH = 0.78;
        const coreGeo = new THREE.CylinderGeometry(CORE_RADIUS, CORE_RADIUS, CORE_LENGTH, 56);
        coreGeo.rotateX(Math.PI / 2);
        const coreMesh = new THREE.Mesh(coreGeo, [wallCutMat, wallFaceMat, wallFaceMat]);
        coreMesh.position.z = -CORE_LENGTH * 0.5 - 0.04;
        coreMesh.castShadow = true;
        coreMesh.receiveShadow = true;
        rig.add(coreMesh);

        // --- 3. HOLLOW STEEL CYLINDRICAL CROWN WITH DIAMOND SEGMENTS ---
        const crownGroup = new THREE.Group();
        rig.add(crownGroup);

        const OUTER_R = 0.705;
        const INNER_R = 0.635;
        const BARREL_LEN = 1.95;

        const barrelShape = new THREE.Shape();
        barrelShape.absarc(0, 0, OUTER_R, 0, Math.PI * 2, false);
        const barrelHole = new THREE.Path();
        barrelHole.absarc(0, 0, INNER_R, 0, Math.PI * 2, true);
        barrelShape.holes.push(barrelHole);

        const barrelGeo = new THREE.ExtrudeGeometry(barrelShape, {
          depth: BARREL_LEN,
          bevelEnabled: true,
          bevelThickness: 0.01,
          bevelSize: 0.008,
          bevelSegments: 2,
          curveSegments: 64,
        });

        const steelMat = new THREE.MeshStandardMaterial({
          map: steelTex,
          color: 0xdce2e4,
          metalness: 0.86,
          roughness: 0.24,
        });
        const darkSteelMat = new THREE.MeshStandardMaterial({
          color: 0x3b4246,
          metalness: 0.82,
          roughness: 0.38,
        });

        const barrelMesh = new THREE.Mesh(barrelGeo, steelMat);
        barrelMesh.position.z = 0.12;
        barrelMesh.castShadow = true;
        barrelMesh.receiveShadow = true;
        crownGroup.add(barrelMesh);

        // Subtle safety-orange laser-etched measurement band near rear of barrel
        const bandGeo = new THREE.CylinderGeometry(OUTER_R + 0.004, OUTER_R + 0.004, 0.07, 56, 1, true);
        bandGeo.rotateX(Math.PI / 2);
        const bandMat = new THREE.MeshStandardMaterial({
          color: 0xe95716,
          metalness: 0.25,
          roughness: 0.42,
        });
        const bandMesh = new THREE.Mesh(bandGeo, bandMat);
        bandMesh.position.z = BARREL_LEN - 0.12;
        crownGroup.add(bandMesh);

        // Rear closed cap & threaded spindle adapter
        const capGeo = new THREE.CylinderGeometry(OUTER_R - 0.01, OUTER_R - 0.01, 0.08, 48);
        capGeo.rotateX(Math.PI / 2);
        const capMesh = new THREE.Mesh(capGeo, darkSteelMat);
        capMesh.position.z = BARREL_LEN + 0.14;
        capMesh.castShadow = true;
        crownGroup.add(capMesh);

        const spindleGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.34, 32);
        spindleGeo.rotateX(Math.PI / 2);
        const spindleMesh = new THREE.Mesh(spindleGeo, steelMat);
        spindleMesh.position.z = BARREL_LEN + 0.34;
        spindleMesh.castShadow = true;
        crownGroup.add(spindleMesh);

        // 12 individual diamond segments around the front cutting rim
        const SEG_COUNT = 12;
        const segMat = new THREE.MeshStandardMaterial({
          color: 0xd96b27,
          metalness: 0.68,
          roughness: 0.32,
        });
        const segTipMat = new THREE.MeshStandardMaterial({
          color: 0xb7bdc0,
          metalness: 0.78,
          roughness: 0.36,
        });

        const segArc = (Math.PI * 2) / SEG_COUNT;
        const segWidth = OUTER_R * segArc * 0.66;
        const segThickness = (OUTER_R - INNER_R) + 0.036;
        const segDepth = 0.14;

        const segGeo = new THREE.BoxGeometry(segWidth, segThickness, segDepth);
        const weldGeo = new THREE.BoxGeometry(segWidth * 0.96, segThickness * 0.85, 0.024);

        for (let i = 0; i < SEG_COUNT; i++) {
          const angle = i * segArc;
          const rMid = (OUTER_R + INNER_R) * 0.5;
          const segHolder = new THREE.Group();
          segHolder.rotation.z = angle;

          const seg = new THREE.Mesh(segGeo, segTipMat);
          seg.position.set(0, rMid, 0.055);
          seg.castShadow = true;
          seg.receiveShadow = true;
          segHolder.add(seg);

          // Sintered bond / laser weld collar
          const weld = new THREE.Mesh(weldGeo, segMat);
          weld.position.set(0, rMid, 0.125);
          segHolder.add(weld);

          crownGroup.add(segHolder);
        }

        // Material switching function
        const applyMaterial = (mat: WallMaterial) => {
          const src = mat === 'cihla' ? brickTex : concreteTex;
          wallFaceMat.map = src.map;
          wallFaceMat.bumpMap = src.bump;
          wallFaceMat.bumpScale = mat === 'cihla' ? 0.048 : 0.028;
          wallFaceMat.roughness = mat === 'cihla' ? 0.82 : 0.88;
          wallFaceMat.needsUpdate = true;

          wallCutMat.map = src.cutMap;
          wallCutMat.bumpMap = src.cutMap;
          wallCutMat.needsUpdate = true;

          renderer.domElement.setAttribute(
            'aria-label',
            `3D scéna diamantové vrtací korunky a otvoru ve stěně, materiál ${mat === 'beton' ? 'beton' : 'cihla'}`,
          );
        };
        applyMaterialRef.current = applyMaterial;
        applyMaterial(materialRef.current);

        // Resize observer
        const updateSize = () => {
          const rect = host.getBoundingClientRect();
          const w = Math.max(1, Math.round(rect.width));
          const h = Math.max(1, Math.round(rect.height));
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        updateSize();
        const resizeObserver = new ResizeObserver(updateSize);
        resizeObserver.observe(host);

        // Scroll tracking (passive, never blocks native scrolling)
        let targetProgress = 0;
        let smoothProgress = 0;
        const onScroll = () => {
          const heroHeight = Math.max(480, window.innerHeight * 0.95);
          targetProgress = Math.min(1, Math.max(0, window.scrollY / heroHeight));
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        let firstFrame = true;
        let lastTime = performance.now();

        const animate = (now: number) => {
          if (cancelled) return;
          const dt = Math.min(0.05, (now - lastTime) / 1000);
          lastTime = now;

          // Smooth scroll interpolation
          smoothProgress += (targetProgress - smoothProgress) * Math.min(1, dt * 7);

          // Slow rotation of the drill crown around its own longitudinal axis
          crownGroup.rotation.z -= dt * 0.42;

          // Smooth retraction from wall on scroll, revealing bore + drilled core
          crownGroup.position.z = 0.22 + smoothProgress * 1.32;

          // Core subtly eases forward slightly out of the bore as crown retracts
          coreMesh.position.z = -CORE_LENGTH * 0.5 - 0.04 + smoothProgress * 0.34;

          // Contact shadow softens as crown pulls away from the wall
          contactShadowMat.opacity = 0.62 * (1 - smoothProgress * 0.78);

          // Subtle camera angle shift to show the revealed bore clearly
          camera.position.x = -3.05 + smoothProgress * 0.45;
          camera.position.y = 1.38 - smoothProgress * 0.1;
          camera.position.z = 5.15 + smoothProgress * 0.28;
          camera.lookAt(0.28, -0.05, 0.25 + smoothProgress * 0.24);

          renderer.render(scene, camera);

          if (firstFrame) {
            firstFrame = false;
            setWebglReady(true);
          }

          rafId = requestAnimationFrame(animate);
        };

        rafId = requestAnimationFrame(animate);

        cleanupFn = () => {
          cancelAnimationFrame(rafId);
          window.removeEventListener('scroll', onScroll);
          resizeObserver.disconnect();
          applyMaterialRef.current = null;
          wallGeo.dispose();
          coreGeo.dispose();
          barrelGeo.dispose();
          bandGeo.dispose();
          capGeo.dispose();
          spindleGeo.dispose();
          segGeo.dispose();
          weldGeo.dispose();
          wallFaceMat.dispose();
          wallCutMat.dispose();
          boreBackMat.dispose();
          contactShadowMat.dispose();
          steelMat.dispose();
          darkSteelMat.dispose();
          bandMat.dispose();
          segMat.dispose();
          segTipMat.dispose();
          concreteTex.map.dispose();
          concreteTex.bump.dispose();
          concreteTex.cutMap.dispose();
          brickTex.map.dispose();
          brickTex.bump.dispose();
          brickTex.cutMap.dispose();
          steelTex.dispose();
          shadowTex.dispose();
          envTarget.dispose();
          renderer.dispose();
          if (renderer.domElement.parentNode === host) {
            host.removeChild(renderer.domElement);
          }
        };
      })
      .catch(() => {
        // Keep static illustration visible on any WebGL/import error
      });

    return () => {
      cancelled = true;
      cleanupFn?.();
    };
  }, []);

  return (
    <div className="scene-shell">
      <div className={`scene-fallback ${webglReady ? 'is-hidden' : ''}`} aria-hidden={webglReady}>
        <StaticDrillIllustration material={material} />
      </div>
      <div ref={hostRef} className={`scene-canvas-host ${webglReady ? 'is-ready' : ''}`} />
    </div>
  );
}
