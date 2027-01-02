import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { sound } from '../lib/sound';

interface OpeningIntroProps {
  bootKey: number;
  onSkip: () => void;
  onToneChange: (tone: 'dark' | 'light') => void;
  onSelectProject?: (index: number) => void;
}

const WORD_ROWS = [
  { text: 'ZEFA', theme: 'foxback', dir: -1 },
  { text: 'SEVEN', theme: 'lynxpace', dir: 1 },
  { text: 'SEVEN', theme: 'ghostcheck', dir: -1 },
  { text: 'GRETZKY', theme: 'vocab', dir: 1 },
] as const;

interface WorldSpec {
  id: string;
  bg: string;
  word: string;
  wordColor: string;
  wordFont: string;
  tone: 'dark' | 'light';
  posterKind: 'foxback' | 'lynxpace' | 'ghostcheck' | 'vocab';
}

const WORLDS: WorldSpec[] = [
  {
    id: 'foxback',
    bg: '#F97316',
    word: 'foxback',
    wordColor: 'rgba(124, 45, 18, 0.34)',
    wordFont: '800 132px "Geist Mono", monospace',
    tone: 'light',
    posterKind: 'foxback',
  },
  {
    id: 'lynxpace',
    bg: '#56B4FF',
    word: 'LYNXPACE',
    wordColor: 'rgba(255, 255, 255, 0.36)',
    wordFont: '900 136px "Anybody", system-ui, sans-serif',
    tone: 'light',
    posterKind: 'lynxpace',
  },
  {
    id: 'ghostcheck',
    bg: '#14B8A6',
    word: 'ghostcheck',
    wordColor: 'rgba(4, 47, 46, 0.34)',
    wordFont: '700 128px "Space Grotesk", system-ui, sans-serif',
    tone: 'light',
    posterKind: 'ghostcheck',
  },
  {
    id: 'vocab',
    bg: '#7C3AED',
    word: 'VOCAB AI',
    wordColor: 'rgba(245, 243, 255, 0.26)',
    wordFont: '800 132px "Fraunces", Georgia, serif',
    tone: 'dark',
    posterKind: 'vocab',
  },
];

const KEYCAP_SPECS = [
  { icon: 'flame', side: '#FF6B35', face: '#1A1A1E', ink: '#FFFFFF', deckIdx: 0 },
  { icon: 'gauge', side: '#60A5FA', face: '#FFFFFF', ink: '#0F2942', deckIdx: 1 },
  { icon: 'radar', side: '#34D399', face: '#13111C', ink: '#00F5D4', deckIdx: 2 },
  { icon: 'spark', side: '#F472B6', face: '#FFFDF8', ink: '#9D174D', deckIdx: 3 },
  { icon: 'code', side: '#A78BFA', face: '#FFFFFF', ink: '#2E1065', deckIdx: 0 },
  { icon: 'wave', side: '#FBBF24', face: '#18181B', ink: '#FDE047', deckIdx: 1 },
  { icon: 'node', side: '#2DD4BF', face: '#0B1320', ink: '#5EEAD4', deckIdx: 2 },
  { icon: 'grid', side: '#FB7185', face: '#FFFFFF', ink: '#881337', deckIdx: 3 },
];

/** Draws ONE unified 4-panel curved ribbon texture (4 poster cards side-by-side around the cylinder) */
function createRibbonPosterTexture(): THREE.CanvasTexture {
  const W = 2560;
  const H = 640;
  const panelW = W / 4;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Clear transparent gaps between the 4 curved poster cards
  ctx.clearRect(0, 0, W, H);

  const gap = 36;
  const cardW = panelW - gap;
  const cardH = H - 28;

  // --- PANEL 0: FOXBACK (Dark CRT number matrix + crisp white headline) ---
  {
    const ox = gap / 2;
    const oy = 14;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ox, oy, cardW, cardH, 24);
    ctx.clip();

    ctx.fillStyle = '#090B10';
    ctx.fillRect(ox, oy, cardW, cardH);

    // Glowing multicolored number grid on the right half (inspired by flexrouter)
    ctx.font = '700 22px "Geist Mono", monospace';
    const colors = ['#38BDF8', '#A78BFA', '#F59E0B', '#EF4444', '#10B981'];
    for (let r = 0; r < 18; r++) {
      for (let c = 0; c < 11; c++) {
        const digit = (r * 7 + c * 3 + 5) % 10;
        ctx.fillStyle = colors[(r + c) % colors.length];
        ctx.globalAlpha = 0.25 + ((r * c) % 5) * 0.14;
        ctx.fillText(String(digit), ox + 250 + c * 31, oy + 46 + r * 32);
      }
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#FF9F0A';
    ctx.font = '700 24px "Geist Mono", monospace';
    ctx.fillText('foxback', ox + 36, oy + 62);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 46px "Geist Mono", monospace';
    const lines = ['Terminal smoke', 'detector for', 'AI coding', 'agents.'];
    lines.forEach((l, i) => ctx.fillText(l, ox + 36, oy + 205 + i * 58));

    ctx.restore();
  }

  // --- PANEL 1: LYNXPACE (Bright white/ice card + vibrant cyan halftone burst) ---
  {
    const ox = panelW + gap / 2;
    const oy = 14;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ox, oy, cardW, cardH, 24);
    ctx.clip();

    const grad = ctx.createLinearGradient(ox, oy, ox + cardW, oy + cardH);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(1, '#E0F2FE');
    ctx.fillStyle = grad;
    ctx.fillRect(ox, oy, cardW, cardH);

    // Vibrant blue/cyan halftone dots in top-right
    for (let x = 0; x < cardW; x += 20) {
      for (let y = 0; y < cardH * 0.56; y += 20) {
        const d = Math.hypot(x - cardW * 0.78, y - cardH * 0.18);
        const r = Math.max(0, 7.5 - d * 0.022);
        if (r > 0.8) {
          ctx.fillStyle = d < 120 ? '#0284C7' : '#38BDF8';
          ctx.beginPath();
          ctx.arc(ox + x, oy + y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.fillStyle = '#0284C7';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText('LYNXPACE', ox + 38, oy + 66);

    ctx.fillStyle = '#0B2545';
    ctx.font = '700 48px "Instrument Sans", sans-serif';
    const lines = ['Local flight', 'tracker & ETA', 'speedometer.'];
    lines.forEach((l, i) => ctx.fillText(l, ox + 38, oy + 350 + i * 58));

    ctx.restore();
  }

  // --- PANEL 2: GHOSTCHECK (Deep midnight violet + glowing phosphor-mint radar rings) ---
  {
    const ox = panelW * 2 + gap / 2;
    const oy = 14;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ox, oy, cardW, cardH, 24);
    ctx.clip();

    ctx.fillStyle = '#110B1F';
    ctx.fillRect(ox, oy, cardW, cardH);

    // Concentric glowing orbital rings
    const rcx = ox + cardW * 0.74;
    const rcy = oy + cardH * 0.34;
    ctx.strokeStyle = '#00F5D4';
    ctx.lineWidth = 3;
    for (let r = 38; r <= 230; r += 38) {
      ctx.globalAlpha = 0.45 - r * 0.0014;
      ctx.beginPath();
      ctx.arc(rcx, rcy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#00F5D4';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText('GHOSTCHECK', ox + 38, oy + 66);

    ctx.fillStyle = '#F5F3FF';
    ctx.font = '700 46px "Space Grotesk", sans-serif';
    const lines = ['Audit your', 'footprint across', '550+ sites.'];
    lines.forEach((l, i) => ctx.fillText(l, ox + 38, oy + 350 + i * 58));

    ctx.restore();
  }

  // --- PANEL 3: VOCAB AI (Bright white paper + colorful pixel-dither mosaic burst like STUDIO/0!) ---
  {
    const ox = panelW * 3 + gap / 2;
    const oy = 14;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ox, oy, cardW, cardH, 24);
    ctx.clip();

    const grad = ctx.createLinearGradient(ox, oy, ox + cardW, oy + cardH);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.65, '#FDF8F3');
    grad.addColorStop(1, '#FCE7F3');
    ctx.fillStyle = grad;
    ctx.fillRect(ox, oy, cardW, cardH);

    // Colorful pixel-dither mosaic cluster (exact STUDIO/0 tactile joy!)
    const mosaicPalette = ['#F59E0B', '#EC4899', '#6366F1', '#10B981', '#38BDF8'];
    for (let x = 0; x < cardW; x += 16) {
      for (let y = 0; y < cardH * 0.52; y += 16) {
        const hash = Math.sin(x * 0.09 + y * 0.13) + Math.cos(x * 0.04 - y * 0.08);
        if (hash > 0.35) {
          ctx.fillStyle = mosaicPalette[Math.abs(Math.floor((x + y) / 16)) % mosaicPalette.length];
          ctx.globalAlpha = 0.25 + (hash - 0.35) * 0.55;
          ctx.fillRect(ox + x + 2, oy + y + 2, 12, 12);
        }
      }
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#9D174D';
    ctx.font = '700 24px "Geist Mono", monospace';
    ctx.fillText('VOCAB / 0.8B', ox + 38, oy + 66);

    ctx.fillStyle = '#180E16';
    ctx.font = '700 46px "Inter Tight", sans-serif';
    const lines = ['Sharpen vague', 'prompts with a', 'local 0.8B AI.'];
    lines.forEach((l, i) => ctx.fillText(l, ox + 38, oy + 350 + i * 58));

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Creates a chunky rounded 3D keycap mesh with extruded rounded silhouette */
function createRoundedKeycapGeometry(size = 0.82, depth = 0.34, radius = 0.16): THREE.ExtrudeGeometry {
  const s = size / 2;
  const r = radius;
  const shape = new THREE.Shape();
  shape.moveTo(-s + r, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.05,
    bevelThickness: 0.05,
  });
  geo.center();
  return geo;
}

/** Draws crisp geometric icon face for each chunky rounded 3D keycap */
function createKeycapFaceTexture(face: string, ink: string, icon: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.roundRect(14, 14, 228, 228, 38);
  ctx.fill();

  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (icon === 'flame') {
    // 4 equalizer/smoke bars
    [82, 112, 142, 172].forEach((x, i) => {
      const h = [44, 86, 62, 34][i];
      ctx.beginPath();
      ctx.moveTo(x, 128 - h / 2);
      ctx.lineTo(x, 128 + h / 2);
      ctx.stroke();
    });
  } else if (icon === 'gauge') {
    ctx.beginPath();
    ctx.arc(128, 142, 54, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(128, 142);
    ctx.lineTo(164, 102);
    ctx.stroke();
  } else if (icon === 'radar') {
    ctx.beginPath();
    ctx.arc(128, 128, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 128, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(154, 102, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'spark') {
    ctx.beginPath();
    ctx.moveTo(128, 66);
    ctx.quadraticCurveTo(128, 128, 190, 128);
    ctx.quadraticCurveTo(128, 128, 128, 190);
    ctx.quadraticCurveTo(128, 128, 66, 128);
    ctx.quadraticCurveTo(128, 128, 128, 66);
    ctx.fill();
  } else if (icon === 'node') {
    ctx.fillRect(108, 72, 40, 28);
    ctx.fillRect(66, 152, 32, 28);
    ctx.fillRect(112, 152, 32, 28);
    ctx.fillRect(158, 152, 32, 28);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 100);
    ctx.lineTo(128, 152);
    ctx.moveTo(82, 130);
    ctx.lineTo(174, 130);
    ctx.moveTo(82, 130);
    ctx.lineTo(82, 152);
    ctx.moveTo(174, 130);
    ctx.lineTo(174, 152);
    ctx.stroke();
  } else {
    // Crisp geometric monogram dots
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.beginPath();
        ctx.arc(98 + c * 60, 98 + r * 60, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function OpeningIntro({
  bootKey,
  onSkip,
  onToneChange,
  onSelectProject,
}: OpeningIntroProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const glCanvasRef = useRef<HTMLCanvasElement>(null);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const callbacksRef = useRef({ onSkip, onToneChange, onSelectProject });
  callbacksRef.current = { onSkip, onToneChange, onSelectProject };

  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);

  const dragRef = useRef({
    dragging: false,
    lastX: 0,
    spinOffset: 0,
    spinVelocity: 0,
    px: 0,
    py: 0,
    tx: 0,
    ty: 0,
  });

  useEffect(() => {
    const track = trackRef.current;
    const bgCanvas = bgCanvasRef.current;
    const glCanvas = glCanvasRef.current;
    if (!track || !bgCanvas || !glCanvas) return;

    const bgCtx = bgCanvas.getContext('2d');
    if (!bgCtx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let inViewport = true;

    const io = new IntersectionObserver(
      ([entry]) => {
        inViewport = entry.isIntersecting;
      },
      { threshold: 0 }
    );
    io.observe(glCanvas);

    // --- Setup Three.js WebGL ---
    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let ribbonMesh: THREE.Mesh | null = null;
    let keycapGroup: THREE.Group | null = null;
    const keycapMeshes: THREE.Mesh[] = [];
    const disposables: Array<{ dispose: () => void }> = [];

    const resizeAll = () => {
      const w = Math.max(300, window.innerWidth);
      const h = Math.max(300, window.innerHeight);
      const dpr2d = Math.min(window.devicePixelRatio || 1, 1.5);
      bgCanvas.width = Math.floor(w * dpr2d);
      bgCanvas.height = Math.floor(h * dpr2d);

      if (renderer && camera) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    };

    if (!prefersReduced) {
      try {
        renderer = new THREE.WebGLRenderer({
          canvas: glCanvas,
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 100);
        camera.position.set(0, 0, 8.8);

        // Clean bright studio lights so keycaps pop like tactile objects (no dark muddy shadows)
        const ambient = new THREE.AmbientLight(0xffffff, 1.35);
        scene.add(ambient);

        const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
        keyLight.position.set(5, 8, 10);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.9);
        rimLight.position.set(-7, -3, 6);
        scene.add(rimLight);

        // 1. SINGLE tall curved 4-poster 3D cylinder ribbon (exact notnotnotnoone hero geometry!)
        const ribbonTex = createRibbonPosterTexture();
        disposables.push(ribbonTex);
        const ribbonGeo = new THREE.CylinderGeometry(2.55, 2.55, 2.25, 72, 1, true);
        disposables.push(ribbonGeo);
        // MeshBasicMaterial keeps the curved posters razor-bright, vivid, and never grey/clay!
        const ribbonMat = new THREE.MeshBasicMaterial({
          map: ribbonTex,
          transparent: true,
          side: THREE.DoubleSide,
        });
        disposables.push(ribbonMat);
        ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
        ribbonMesh.rotation.z = -0.06;
        scene.add(ribbonMesh);

        // 2. Chunky rounded 3D keycaps orbiting around the ribbon
        keycapGroup = new THREE.Group();
        const capBodyGeo = createRoundedKeycapGeometry(0.76, 0.3, 0.16);
        const capFaceGeo = new THREE.PlaneGeometry(0.68, 0.68);
        disposables.push(capBodyGeo, capFaceGeo);

        KEYCAP_SPECS.forEach((cap, idx) => {
          const angle = (idx / KEYCAP_SPECS.length) * Math.PI * 2;
          const bodyMat = new THREE.MeshStandardMaterial({
            color: cap.side,
            roughness: 0.28,
            metalness: 0.08,
          });
          const faceTex = createKeycapFaceTexture(cap.face, cap.ink, cap.icon);
          const faceMat = new THREE.MeshBasicMaterial({
            map: faceTex,
            transparent: true,
          });
          disposables.push(bodyMat, faceTex, faceMat);

          const bodyMesh = new THREE.Mesh(capBodyGeo, bodyMat);
          const frontFace = new THREE.Mesh(capFaceGeo, faceMat);
          frontFace.position.z = 0.205;
          bodyMesh.add(frontFace);

          const backFace = new THREE.Mesh(capFaceGeo, faceMat);
          backFace.position.z = -0.205;
          backFace.rotation.y = Math.PI;
          bodyMesh.add(backFace);

          const orbitR = 3.55 + (idx % 2) * 0.6;
          bodyMesh.position.set(
            Math.cos(angle) * orbitR,
            Math.sin(angle * 2.1) * 1.55,
            Math.sin(angle) * orbitR
          );
          bodyMesh.rotation.set(
            ((idx % 3) - 1) * 0.32,
            -angle + Math.PI / 2,
            ((idx % 2 === 0 ? 1 : -1) * 0.2)
          );
          bodyMesh.userData = { deckIdx: cap.deckIdx };
          keycapMeshes.push(bodyMesh);
          keycapGroup!.add(bodyMesh);
        });
        scene.add(keycapGroup);
      } catch (err) {
        console.error('OpeningIntro WebGL error:', err);
        renderer = null;
      }
    }

    resizeAll();

    // Helper: draw one full-screen horizontal repeating project-name wallpaper
    const drawWorldLayer = (world: WorldSpec, W: number, H: number, time: number, dpr: number) => {
      bgCtx.fillStyle = world.bg;
      bgCtx.fillRect(0, 0, W, H);

      bgCtx.fillStyle = world.wordColor;
      bgCtx.font = world.wordFont.replace(/(\d+)px/, (_, n) => `${Math.round(Number(n) * dpr * 0.82)}px`);
      bgCtx.textBaseline = 'middle';

      const rows = 5;
      const rowH = H / rows;
      const label = `${world.word}   `;
      const tw = Math.max(120 * dpr, bgCtx.measureText(label).width);

      for (let r = 0; r < rows; r++) {
        const y = rowH * (r + 0.5);
        const dir = r % 2 === 0 ? 1 : -1;
        const offset = ((time * 28 * dir * dpr) % tw + tw) % tw;
        for (let x = -tw + offset; x < W + tw; x += tw) {
          bgCtx.fillText(label, x, y);
        }
      }
    };

    // Draw the wavy vertical liquid wipe between World A (left) and World B (right) — exact notnotnotnoone magic!
    const drawWavyBackdrop = (p: number, time: number) => {
      const W = bgCanvas.width;
      const H = bgCanvas.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      // Phase 0..0.15: Electric Cobalt Boot canvas -> smoothly waves into World 0 (Foxback)
      if (p < 0.16) {
        const t = Math.min(1, Math.max(0, (p - 0.04) / 0.12));
        // Base cobalt
        bgCtx.fillStyle = '#183DFF';
        bgCtx.fillRect(0, 0, W, H);

        if (t > 0.005) {
          bgCtx.save();
          bgCtx.beginPath();
          const splitX = W * (1 - t);
          bgCtx.moveTo(W, 0);
          bgCtx.lineTo(W, H);
          for (let y = H; y >= 0; y -= 24) {
            const wave = Math.sin(y * 0.008 + time * 2.2) * 38 * dpr * Math.sin(t * Math.PI);
            bgCtx.lineTo(splitX + wave, y);
          }
          bgCtx.closePath();
          bgCtx.clip();
          drawWorldLayer(WORLDS[0], W, H, time, dpr);
          bgCtx.restore();
        }
        callbacksRef.current.onToneChange(t < 0.5 ? 'dark' : WORLDS[0].tone);
        return;
      }

      // Phase 0.16..0.88: Smooth wavy vertical liquid sweeps across all 4 project worlds!
      const ribbonP = Math.min(0.9999, Math.max(0, (p - 0.16) / 0.72));
      const scaled = ribbonP * (WORLDS.length - 1);
      const idxA = Math.floor(scaled);
      const idxB = Math.min(WORLDS.length - 1, idxA + 1);
      const localT = scaled - idxA;

      const worldA = WORLDS[idxA];
      const worldB = WORLDS[idxB];

      // Draw incoming/right world B first, then clip outgoing/left world A with organic wavy vertical edge
      drawWorldLayer(worldB, W, H, time, dpr);

      const splitX = W * (1 - localT);
      bgCtx.save();
      bgCtx.beginPath();
      bgCtx.moveTo(0, 0);
      for (let y = 0; y <= H; y += 22) {
        const wave =
          (Math.sin(y * 0.0075 + time * 2.1) * 34 + Math.cos(y * 0.015 - time * 1.4) * 14) *
          dpr;
        bgCtx.lineTo(splitX + wave, y);
      }
      bgCtx.lineTo(0, H);
      bgCtx.closePath();
      bgCtx.clip();
      drawWorldLayer(worldA, W, H, time, dpr);
      bgCtx.restore();

      const activeWorld = localT < 0.5 ? worldA : worldB;
      callbacksRef.current.onToneChange(activeWorld.tone);
    };

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button')) return;
      dragRef.current.dragging = true;
      dragRef.current.lastX = e.clientX;

      if (camera && keycapGroup && keycapGroup.visible) {
        ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
        ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObjects(keycapMeshes, true);
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && obj.userData.deckIdx === undefined) {
            obj = obj.parent;
          }
          if (obj && typeof obj.userData.deckIdx === 'number') {
            sound.playPanelSwitch(obj.userData.deckIdx);
            callbacksRef.current.onSelectProject?.(obj.userData.deckIdx);
            callbacksRef.current.onSkip();
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      dragRef.current.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      dragRef.current.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (dragRef.current.dragging) {
        const dx = e.clientX - dragRef.current.lastX;
        dragRef.current.lastX = e.clientX;
        dragRef.current.spinVelocity = dx * 0.008;
        dragRef.current.spinOffset += dx * 0.0065;
      }
    };

    const onPointerUp = () => {
      dragRef.current.dragging = false;
    };

    const onScroll = () => {
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      targetProgressRef.current = Math.min(1, Math.max(0, -rect.top / scrollable));
    };

    let rafId = 0;
    let time = 0;

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (!inViewport) return;

      time += 0.012;

      // Butter-smooth damped scroll interpolation (this is what makes notnotnotnoone feel silky!)
      smoothProgressRef.current += (targetProgressRef.current - smoothProgressRef.current) * 0.085;
      const p = smoothProgressRef.current;

      // 1. Wordmark boot split (0..0.15)
      const wordFade = Math.min(1, Math.max(0, (p - 0.02) / 0.13));
      rowRefs.current.forEach((rowEl, idx) => {
        if (!rowEl) return;
        const dir = WORD_ROWS[idx].dir;
        rowEl.style.transform = `translate3d(${dir * wordFade * 180}px, ${-wordFade * 24}px, 0) scale(${1 - wordFade * 0.14})`;
        rowEl.style.opacity = `${Math.max(0, 1 - wordFade * 1.15)}`;
      });

      // 2. Final smooth shutter reveal into the Flagship Deck (0.88..1.0)
      if (stageRef.current) {
        const exitWipe = Math.min(1, Math.max(0, (p - 0.88) / 0.12));
        stageRef.current.style.clipPath =
          exitWipe > 0.002 ? `inset(0 0 ${(exitWipe * 100).toFixed(2)}% 0)` : 'none';
      }

      // 3. Draw wavy vertical liquid project-name backdrop
      drawWavyBackdrop(p, time);

      // 4. Render 3D curved poster ribbon + chunky rounded orbiting keycaps
      if (renderer && scene && camera && ribbonMesh && keycapGroup) {
        const d = dragRef.current;
        d.px += (d.tx - d.px) * 0.06;
        d.py += (d.ty - d.py) * 0.06;
        if (!d.dragging) {
          d.spinOffset += d.spinVelocity;
          d.spinVelocity *= 0.94;
        }

        camera.position.x = d.px * 0.7;
        camera.position.y = -d.py * 0.45;
        camera.lookAt(0, 0, 0);

        const appear = Math.min(1, Math.max(0, (p - 0.05) / 0.14));
        const exit = Math.min(1, Math.max(0, (p - 0.86) / 0.14));
        const vis = appear * (1 - exit);

        ribbonMesh.visible = vis > 0.01;
        keycapGroup.visible = vis > 0.01;

        if (vis > 0.01) {
          const s = 0.65 + appear * 0.42 - exit * 0.2;
          ribbonMesh.scale.setScalar(s);
          // Rotate 270deg across the 4 worlds so each curved poster sweeps smoothly through center
          const ribbonProgress = Math.min(1, Math.max(0, (p - 0.16) / 0.72));
          ribbonMesh.rotation.y = -0.35 + ribbonProgress * Math.PI * 1.65 + time * 0.14 + d.spinOffset;
          ribbonMesh.rotation.x = 0.1 + Math.sin(ribbonProgress * Math.PI) * 0.14 + d.py * 0.12;

          keycapGroup.rotation.y = -ribbonProgress * Math.PI * 1.4 - time * 0.22 + d.spinOffset * 0.65;
          keycapGroup.rotation.x = 0.18 + ribbonProgress * 0.35;
          keycapGroup.scale.setScalar(0.75 + appear * 0.28);

          // Gentle float on each chunky keycap
          keycapMeshes.forEach((m, idx) => {
            m.rotation.x += 0.004 * (idx % 2 === 0 ? 1 : -1);
            m.rotation.y += 0.005;
          });
        }

        renderer.render(scene, camera);
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', resizeAll);
    track.addEventListener('pointerdown', onPointerDown);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', resizeAll);
      track.removeEventListener('pointerdown', onPointerDown);
      disposables.forEach((d) => d.dispose());
      renderer?.dispose();
    };
  }, []);

  return (
    <section
      ref={trackRef}
      className="intro-track"
      aria-label="Zefa77 interactive 3D opening sequence"
    >
      <div className="intro-sticky">
        <div ref={stageRef} className="intro-stage">
          <canvas ref={bgCanvasRef} className="intro-bg-canvas" aria-hidden="true" />
          <canvas ref={glCanvasRef} className="intro-gl-canvas" aria-hidden="true" />

          <div key={bootKey} className="intro-wordmark">
            {WORD_ROWS.map((row, idx) => (
              <div
                key={`${row.text}-${idx}`}
                ref={(el) => {
                  rowRefs.current[idx] = el;
                }}
                className={`intro-row intro-row--${row.theme}`}
                style={{ '--row-idx': idx } as React.CSSProperties}
              >
                <span className="intro-row__text">{row.text}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="intro-skip pressable"
            onClick={() => {
              sound.playTick(600);
              onSkip();
            }}
          >
            Skip intro
          </button>
        </div>
      </div>
    </section>
  );
}
