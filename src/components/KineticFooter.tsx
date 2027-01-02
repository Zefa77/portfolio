import { useCallback, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ArrowUpRight, Radio, RotateCcw } from 'lucide-react';
import { sound } from '../lib/sound';

interface KineticFooterProps {
  onReplayBoot: () => void;
}

/**
 * Original Three.js 3D Interactive Kinetic Wave Field Footer (NO falling blocks!).
 * Features a 3,600-vertex 3D undulating particle + wireframe ribbon surface colored
 * across your 4 project worlds. Hovering pulls the field magnetically; clicking
 * fires an expanding radial 3D shockwave ripple. Pauses automatically when offscreen.
 */
export function KineticFooter({ onReplayBoot }: KineticFooterProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pulseFnRef = useRef<(() => void) | null>(null);

  const handlePulse = useCallback(() => {
    pulseFnRef.current?.();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const disposables: Array<{ dispose: () => void }> = [];

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

    let inViewport = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        inViewport = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 80);
    camera.position.set(0, 4.4, 9.8);
    camera.lookAt(0, -0.4, 0);

    // 60x60 kinetic 3D wave terrain
    const segX = 64;
    const segZ = 44;
    const planeGeo = new THREE.PlaneGeometry(18, 12, segX, segZ);
    planeGeo.rotateX(-Math.PI / 2);
    disposables.push(planeGeo);

    const posAttr = planeGeo.attributes.position as THREE.BufferAttribute;
    const count = posAttr.count;
    const baseX = new Float32Array(count);
    const baseZ = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#FF9F0A'), // Foxback amber
      new THREE.Color('#38BDF8'), // Lynxpace cyan
      new THREE.Color('#00F5D4'), // Ghostcheck mint
      new THREE.Color('#F472B6'), // Vocab AI rose
    ];

    for (let i = 0; i < count; i++) {
      baseX[i] = posAttr.getX(i);
      baseZ[i] = posAttr.getZ(i);
      const t = (baseX[i] + 9) / 18;
      const idx = Math.min(2, Math.floor(t * 3));
      const local = t * 3 - idx;
      const c = palette[idx].clone().lerp(palette[idx + 1], local);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    planeGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const wireMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });
    const pointsMat = new THREE.PointsMaterial({
      size: 0.095,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      sizeAttenuation: true,
    });
    disposables.push(wireMat, pointsMat);

    const wireMesh = new THREE.Mesh(planeGeo, wireMat);
    const pointsMesh = new THREE.Points(planeGeo, pointsMat);
    scene.add(wireMesh);
    scene.add(pointsMesh);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(300, rect.width);
      const h = Math.max(300, rect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();

    const pointer = { x: 0, z: 0, tx: 0, tz: 0, active: false };
    const shockwave = { radius: 99, strength: 0, ox: 0, oz: 0 };

    const fireShockwave = (ox = 0, oz = 0) => {
      shockwave.ox = ox;
      shockwave.oz = oz;
      shockwave.radius = 0.2;
      shockwave.strength = 1.6;
      sound.playTick(540);
    };

    pulseFnRef.current = () => fireShockwave(0, 0);

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointer.tx = nx * 7.5;
      pointer.tz = ny * 4.5;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      fireShockwave(nx * 7.5, ny * 4.5);
    };

    let rafId = 0;
    let time = 0;

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (!inViewport) return;

      time += prefersReduced ? 0 : 0.022;
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.z += (pointer.tz - pointer.z) * 0.08;

      if (shockwave.strength > 0.01) {
        shockwave.radius += 0.22;
        shockwave.strength *= 0.965;
      }

      for (let i = 0; i < count; i++) {
        const x = baseX[i];
        const z = baseZ[i];

        // Layered harmonic ocean wave
        let y =
          Math.sin(x * 0.45 + time) * 0.55 +
          Math.cos(z * 0.55 - time * 0.85) * 0.42 +
          Math.sin((x + z) * 0.32 + time * 1.2) * 0.24;

        // Magnetic pointer lift
        if (pointer.active) {
          const pd = Math.hypot(x - pointer.x, z - pointer.z);
          if (pd < 3.6) {
            y += Math.cos((pd / 3.6) * (Math.PI / 2)) * 1.25;
          }
        }

        // Expanding radial shockwave ring
        if (shockwave.strength > 0.01) {
          const sd = Math.hypot(x - shockwave.ox, z - shockwave.oz);
          const ringDist = Math.abs(sd - shockwave.radius);
          if (ringDist < 1.8) {
            y += Math.cos((ringDist / 1.8) * (Math.PI / 2)) * shockwave.strength;
          }
        }

        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;

      camera.position.x += (pointer.x * 0.16 - camera.position.x) * 0.04;
      camera.lookAt(0, -0.2, 0);

      renderer.render(scene, camera);
    };

    tick();
    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', resize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <footer id="contact" className="kinetic-footer">
      <div className="footer-body">
        <div className="footer-bar">
          <div className="footer-links">
            <a
              href="https://github.com/Zefa77"
              target="_blank"
              rel="noreferrer"
              className="footer-link"
              onClick={() => sound.playTick(680)}
            >
              <span>GitHub</span>
              <ArrowUpRight size={14} strokeWidth={2.3} />
            </a>
            <a
              href="https://zefa77.github.io/"
              target="_blank"
              rel="noreferrer"
              className="footer-link"
              onClick={() => sound.playTick(680)}
            >
              <span>zefa77.github.io</span>
              <ArrowUpRight size={14} strokeWidth={2.3} />
            </a>
          </div>

          <div className="footer-controls">
            <button
              type="button"
              className="footer-pill pressable"
              onClick={handlePulse}
            >
              <Radio size={13} strokeWidth={2.2} />
              <span>Send shockwave</span>
            </button>
            <button
              type="button"
              className="footer-pill pressable"
              onClick={() => {
                sound.playTick(560);
                onReplayBoot();
              }}
            >
              <RotateCcw size={13} strokeWidth={2.2} />
              <span>Replay intro</span>
            </button>
          </div>
        </div>

        <div className="footer-stage">
          <canvas
            ref={canvasRef}
            className="footer-canvas"
            aria-label="Interactive 3D kinetic wave field — move pointer to bend, click to send a shockwave"
          />
          <div className="footer-wordmark" aria-hidden="true">
            ZEFA77
          </div>
          <p className="footer-hint">
            Move to bend the 3D field · Click anywhere to send a shockwave · Gretzky
          </p>
        </div>
      </div>
    </footer>
  );
}
