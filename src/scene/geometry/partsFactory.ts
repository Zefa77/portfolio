import * as THREE from 'three';
import type {
  InteractiveHighlight,
  PinnedSlotId,
  WorkstationPalette,
  WorkstationRig,
} from '../types';
import {
  createAnodizedChassisTextures,
  createCpuIhsTexture,
  createGpuPlateTexture,
  createMotherboardTextures,
  createRfPcbTexture,
  createRfShieldTexture,
  createSerialPlaqueTexture,
  createTconPcbTexture,
} from '../textures/proceduralPbr';
import {
  createBeveledBoxGeometry,
  createFanRotor,
  createHexScrewGeometry,
  createWindowFrameGeometry,
} from './primitives';
import { createMechanicalKeyboard } from './keyboardMesh';

const SLOT_HIGHLIGHT_COLORS: Record<PinnedSlotId, string> = {
  display_module: '#FF6B4A',
  motherboard_module: '#38BDF8',
  rf_module: '#34D399',
  keyboard_module: '#A78BFA',
};

/**
 * Shared procedural factory building the complete ZEFA-01 Modular Industrial Workstation.
 * Imported identically by both HeroWorkstationStage and KnollingBenchStage so every single
 * part, texture, and finish matches 1:1.
 */
export function createWorkstationRig(
  palette: WorkstationPalette,
  screenTexture: THREE.Texture | null,
): WorkstationRig {
  const root = new THREE.Group();
  root.name = 'zefa01_workstation';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // Reusable scratch Object3D for populating InstancedMeshes
  const dummy = new THREE.Object3D();

  // ─── Tactile Anodized Micro-Grain PBR Maps ───
  const chassisTex = createAnodizedChassisTextures(palette);

  // ─── Shared PBR Material Pool ───
  const chassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: chassisTex.map,
      roughnessMap: chassisTex.roughnessMap,
      bumpMap: chassisTex.bumpMap,
      bumpScale: 0.0045,
      roughness: 0.78,
      metalness: 0.22,
    }),
  );

  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.chassisSecondary,
      roughnessMap: chassisTex.roughnessMap,
      bumpMap: chassisTex.bumpMap,
      bumpScale: 0.003,
      roughness: 0.74,
      metalness: 0.42,
    }),
  );

  const aluminumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.aluminumTrim,
      roughnessMap: chassisTex.roughnessMap,
      bumpMap: chassisTex.bumpMap,
      bumpScale: 0.002,
      roughness: 0.56,
      metalness: 0.82,
    }),
  );

  const nickelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D8DCE2',
      roughness: 0.24,
      metalness: 0.88,
    }),
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D8B35A',
      roughness: 0.28,
      metalness: 0.86,
    }),
  );

  const copperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C8764C',
      roughness: 0.3,
      metalness: 0.86,
    }),
  );

  const kaptonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C77A26',
      roughness: 0.28,
      metalness: 0.36,
    }),
  );

  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.accentPrimary,
      roughness: 0.26,
      metalness: 0.18,
      emissive: new THREE.Color(palette.accentPrimary),
      emissiveIntensity: 0.32,
    }),
  );

  const matteBlackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#141518',
      roughness: 0.58,
      metalness: 0.14,
    }),
  );

  const ferriteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#262930',
      roughness: 0.66,
      metalness: 0.28,
    }),
  );

  const siliconDieMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1D1F24',
      roughness: 0.42,
      metalness: 0.24,
    }),
  );

  const ceramicCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#BA8E58',
      roughness: 0.38,
      metalness: 0.14,
    }),
  );

  const polymerCapStripeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2B5B9A',
      roughness: 0.34,
      metalness: 0.35,
    }),
  );

  const ptfeWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#EFECE6',
      roughness: 0.44,
      metalness: 0.04,
    }),
  );

  const rxLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: new THREE.Color('#38BDF8'),
      emissiveIntensity: 1.05,
      roughness: 0.2,
    }),
  );

  const linkLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#34D399',
      emissive: new THREE.Color('#34D399'),
      emissiveIntensity: 1.15,
      roughness: 0.2,
    }),
  );

  const darkTitaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#465064',
      roughness: 0.3,
      metalness: 0.86,
    }),
  );

  const cyanStripMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: new THREE.Color('#38BDF8'),
      emissiveIntensity: 1.35,
      roughness: 0.22,
      metalness: 0.1,
    }),
  );

  // Fast smoked glass without extra refraction render pass (0% extra GPU overhead)
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#0D1524',
      transparent: true,
      opacity: 0.22,
      roughness: 0.06,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      depthWrite: false,
    }),
  );

  // Invisible material for layer-2 bounding hitboxes (never rendered by layer-0 camera)
  const hitboxMat = trackMat(
    new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
    }),
  );

  const spinningFans: THREE.Object3D[] = [];
  const interactiveHitboxes: THREE.Mesh[] = [];
  const hoverHighlights = {} as Record<PinnedSlotId, InteractiveHighlight>;

  const attachInteractiveBounds = (
    parent: THREE.Group,
    slotId: PinnedSlotId,
    slug: string,
    targetT: number,
    size: [number, number, number],
    offset: [number, number, number] = [0, 0, 0],
  ) => {
    // 12-triangle raycast hitbox placed exclusively on layer 2 (0 render/shadow cost)
    const boxGeo = trackGeo(new THREE.BoxGeometry(size[0], size[1], size[2]));
    const hitbox = new THREE.Mesh(boxGeo, hitboxMat);
    hitbox.position.set(offset[0], offset[1], offset[2]);
    hitbox.layers.set(2);
    hitbox.userData.slotId = slotId;
    hitbox.userData.slug = slug;
    hitbox.userData.targetT = targetT;
    parent.add(hitbox);
    interactiveHitboxes.push(hitbox);

    // Crisp per-project CAD perimeter highlight frame shown only while hovered
    const edgesGeo = trackGeo(new THREE.EdgesGeometry(boxGeo));
    const lineMat = trackMat(
      new THREE.LineBasicMaterial({
        color: SLOT_HIGHLIGHT_COLORS[slotId],
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const outline = new THREE.LineSegments(edgesGeo, lineMat);
    outline.position.set(offset[0], offset[1], offset[2]);
    outline.visible = false;
    parent.add(outline);

    hoverHighlights[slotId] = { object: outline, material: lineMat };
  };

  // ═══════════════════════════════════════════════════════════════════
  // 1. DISPLAY MODULE (Widescreen 16:10 Telemetry OLED Panel -> Foxback)
  // ═══════════════════════════════════════════════════════════════════
  const display_module = new THREE.Group();
  display_module.name = 'display_module';

  const dispBackGeo = trackGeo(createBeveledBoxGeometry(2.96, 1.76, 0.026, 0.08, 0.008));
  const dispBack = new THREE.Mesh(dispBackGeo, darkMetalMat);
  dispBack.castShadow = true;
  dispBack.receiveShadow = true;
  display_module.add(dispBack);

  // Rear copper EMI shield foil
  const emiGeo = trackGeo(new THREE.BoxGeometry(2.6, 1.44, 0.004));
  const emiPlate = new THREE.Mesh(emiGeo, copperMat);
  emiPlate.position.z = -0.015;
  display_module.add(emiPlate);

  // Stamped structural reinforcement ribs across rear copper/dark shield (1 InstancedMesh)
  const dispRibGeo = trackGeo(new THREE.BoxGeometry(1, 1, 0.008));
  const dispRibSpecs: Array<[number, number, number, number]> = [
    [0, 0.64, 2.46, 0.032],
    [0, 0.24, 2.46, 0.024],
    [0, -0.24, 2.46, 0.024],
    [0, -0.44, 2.46, 0.026],
    [-1.12, 0.08, 0.032, 1.24],
    [-0.58, 0.08, 0.026, 1.24],
    [0.58, 0.08, 0.026, 1.24],
    [1.12, 0.08, 0.032, 1.24],
  ];
  const dispRibs = new THREE.InstancedMesh(dispRibGeo, darkMetalMat, dispRibSpecs.length);
  dispRibSpecs.forEach(([rx, ry, sx, sy], idx) => {
    dummy.position.set(rx, ry, -0.019);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sx, sy, 1);
    dummy.updateMatrix();
    dispRibs.setMatrixAt(idx, dummy.matrix);
  });
  dispRibs.instanceMatrix.needsUpdate = true;
  display_module.add(dispRibs);

  // 4 Machined brass VESA mounting bosses + recessed dark M4 threaded cores (2 InstancedMeshes)
  const vesaBossGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.048, 0.016, 12));
  const vesaHoleGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 10));
  const vesaCoords: Array<[number, number]> = [
    [-0.42, 0.42],
    [0.42, 0.42],
    [-0.42, -0.42],
    [0.42, -0.42],
  ];
  const vesaBosses = new THREE.InstancedMesh(vesaBossGeo, brassMat, 4);
  const vesaHoles = new THREE.InstancedMesh(vesaHoleGeo, matteBlackMat, 4);
  vesaCoords.forEach(([vx, vy], idx) => {
    dummy.position.set(vx, vy, -0.022);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    vesaBosses.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(vx, vy, -0.023);
    dummy.updateMatrix();
    vesaHoles.setMatrixAt(idx, dummy.matrix);
  });
  vesaBosses.instanceMatrix.needsUpdate = true;
  vesaHoles.instanceMatrix.needsUpdate = true;
  display_module.add(vesaBosses);
  display_module.add(vesaHoles);

  // 4 Brass corner mounting ears (1 InstancedMesh)
  const earGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.018));
  const earPositions: Array<[number, number]> = [
    [-1.49, 0.86],
    [1.49, 0.86],
    [-1.49, -0.86],
    [1.49, -0.86],
  ];
  const dispEars = new THREE.InstancedMesh(earGeo, brassMat, 4);
  earPositions.forEach(([ex, ey], idx) => {
    dummy.position.set(ex, ey, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dispEars.setMatrixAt(idx, dummy.matrix);
  });
  dispEars.instanceMatrix.needsUpdate = true;
  display_module.add(dispEars);

  // Rear T-CON timing driver PCB with black controller IC + ZIF header
  const tconTex = trackTex(createTconPcbTexture(palette));
  const tconMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tconTex, roughness: 0.46, metalness: 0.25 }),
  );
  const tconBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.24, 0.012)), [
    darkMetalMat,
    darkMetalMat,
    darkMetalMat,
    darkMetalMat,
    darkMetalMat,
    tconMat,
  ]);
  tconBoard.position.set(0, -0.58, -0.022);
  display_module.add(tconBoard);

  const tconIc = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.15, 0.012)),
    siliconDieMat,
  );
  tconIc.position.set(0, -0.58, -0.032);
  display_module.add(tconIc);

  const tconZif = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.036, 0.012)),
    ptfeWhiteMat,
  );
  tconZif.position.set(0, -0.68, -0.03);
  display_module.add(tconZif);

  // Gold FPC Kapton flex ribbon cable bridging lower panel edge into rear T-CON ZIF connector
  const fpcShape = new THREE.Shape();
  fpcShape.moveTo(-0.002, -0.86);
  fpcShape.lineTo(0.004, -0.86);
  fpcShape.quadraticCurveTo(0.02, -0.82, 0.018, -0.76);
  fpcShape.lineTo(0.018, -0.68);
  fpcShape.lineTo(0.012, -0.68);
  fpcShape.lineTo(0.012, -0.76);
  fpcShape.quadraticCurveTo(0.014, -0.815, -0.002, -0.854);
  fpcShape.closePath();
  const fpcGeo = trackGeo(
    new THREE.ExtrudeGeometry(fpcShape, {
      depth: 0.32,
      bevelEnabled: false,
      curveSegments: 6,
    }),
  );
  fpcGeo.translate(0, 0, -0.16);
  fpcGeo.rotateY(Math.PI / 2);
  const fpcRibbon = new THREE.Mesh(fpcGeo, kaptonMat);
  fpcRibbon.position.set(0, 0, -0.014);
  display_module.add(fpcRibbon);

  // Subtle brass lower panel flex anchor bar (recessed cleanly behind bezel chin)
  const tconStripGeo = trackGeo(new THREE.BoxGeometry(1.42, 0.055, 0.014));
  const tconStrip = new THREE.Mesh(tconStripGeo, brassMat);
  tconStrip.position.set(0, -0.87, -0.02);
  display_module.add(tconStrip);

  // Active glossy OLED glass quad (true deep OLED black + subtle studio specular sheen)
  const screenMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: screenTexture ? 0x050810 : 0x070a12,
      map: screenTexture ?? undefined,
      emissive: new THREE.Color(screenTexture ? '#ffffff' : '#0d1526'),
      emissiveMap: screenTexture ?? undefined,
      emissiveIntensity: screenTexture ? 1.18 : 0.2,
      roughness: 0.16,
      metalness: 0.08,
    }),
  );
  const screenQuadGeo = trackGeo(new THREE.PlaneGeometry(2.84, 1.66));
  const screenQuadMesh = new THREE.Mesh(screenQuadGeo, screenMaterial);
  screenQuadMesh.position.z = 0.015;
  display_module.add(screenQuadMesh);

  attachInteractiveBounds(display_module, 'display_module', 'foxback', 0.3, [3.08, 1.88, 0.22]);
  root.add(display_module);

  // ═══════════════════════════════════════════════════════════════════
  // 2. MONITOR FRONT BEZEL & REAR CNC SHELL + CANTILEVER STAND
  // ═══════════════════════════════════════════════════════════════════
  const monitor_front_bezel = new THREE.Group();
  monitor_front_bezel.name = 'monitor_front_bezel';

  // Sleek ultra-slim Pro Display anodized unibody bezel
  const bezelGeo = trackGeo(
    createWindowFrameGeometry(3.08, 1.88, 2.86, 1.68, 0.078, 0.082, 0.048, 0.016),
  );
  const bezelMesh = new THREE.Mesh(bezelGeo, chassisMat);
  bezelMesh.castShadow = true;
  bezelMesh.receiveShadow = true;
  monitor_front_bezel.add(bezelMesh);

  // Precision machined outer titanium chamfer rim (catches crisp studio rim highlights)
  const outerRimGeo = trackGeo(
    createWindowFrameGeometry(3.105, 1.905, 3.03, 1.83, 0.044, 0.086, 0.072, 0.008),
  );
  const outerRimMesh = new THREE.Mesh(outerRimGeo, aluminumMat);
  outerRimMesh.position.z = -0.006;
  monitor_front_bezel.add(outerRimMesh);

  // Recessed matte dark-titanium inner optical gasket
  const trimGeo = trackGeo(
    createWindowFrameGeometry(2.91, 1.73, 2.84, 1.66, 0.024, 0.056, 0.042, 0.005),
  );
  const trimMesh = new THREE.Mesh(trimGeo, darkTitaniumMat);
  trimMesh.position.z = 0.033;
  monitor_front_bezel.add(trimMesh);

  // Top sensor camera pill
  const camGeo = trackGeo(new THREE.CapsuleGeometry(0.015, 0.08, 4, 8));
  const camPill = new THREE.Mesh(camGeo, darkMetalMat);
  camPill.rotation.z = Math.PI / 2;
  camPill.position.set(0, 0.885, 0.038);
  monitor_front_bezel.add(camPill);

  // Subtle status LED on bezel bottom right
  const dispLedGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 10));
  const dispLed = new THREE.Mesh(dispLedGeo, cyanStripMat);
  dispLed.rotation.x = Math.PI / 2;
  dispLed.position.set(1.26, -0.885, 0.038);
  monitor_front_bezel.add(dispLed);
  root.add(monitor_front_bezel);

  // Monitor back shell + collision-free machined dark-titanium rear cantilever stand
  const monitor_back_shell = new THREE.Group();
  monitor_back_shell.name = 'monitor_back_shell';

  const backShellGeo = trackGeo(createBeveledBoxGeometry(3.08, 1.88, 0.16, 0.082, 0.024));
  const backShellMesh = new THREE.Mesh(backShellGeo, chassisMat);
  backShellMesh.castShadow = true;
  backShellMesh.receiveShadow = true;
  monitor_back_shell.add(backShellMesh);

  // Rear cooling vent ribs (1 InstancedMesh instead of 13 separate draw calls)
  const ventGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.56, 0.03));
  const ventInst = new THREE.InstancedMesh(ventGeo, darkMetalMat, 13);
  for (let i = -6; i <= 6; i++) {
    dummy.position.set(i * 0.09, 0.48, -0.098);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ventInst.setMatrixAt(i + 6, dummy.matrix);
  }
  ventInst.instanceMatrix.needsUpdate = true;
  monitor_back_shell.add(ventInst);

  // VESA tilt hub + anodized aluminum hinge barrel pins + dual hex hinge bolts
  const armJointGeo = trackGeo(createBeveledBoxGeometry(0.54, 0.38, 0.12, 0.05, 0.015));
  const armJoint = new THREE.Mesh(armJointGeo, darkMetalMat);
  armJoint.position.set(0, -0.04, -0.155);
  armJoint.castShadow = true;
  monitor_back_shell.add(armJoint);

  const hingePinGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.62, 14));
  const hingePin = new THREE.Mesh(hingePinGeo, aluminumMat);
  hingePin.rotation.z = Math.PI / 2;
  hingePin.position.set(0, -0.04, -0.155);
  monitor_back_shell.add(hingePin);

  // Dual hex bolts at VESA hinge (2 bridge clamp bolts + 2 hinge barrel end bolts = 1 InstancedMesh)
  const hingeBoltGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.028, 6));
  const hingeBolts = new THREE.InstancedMesh(hingeBoltGeo, nickelMat, 4);
  const hingeBoltTransforms: Array<{ p: [number, number, number]; r: [number, number, number] }> = [
    { p: [-0.20, 0.07, -0.218], r: [Math.PI / 2, 0, 0] },
    { p: [0.20, 0.07, -0.218], r: [Math.PI / 2, 0, 0] },
    { p: [-0.316, -0.04, -0.155], r: [0, 0, Math.PI / 2] },
    { p: [0.316, -0.04, -0.155], r: [0, 0, Math.PI / 2] },
  ];
  hingeBoltTransforms.forEach((b, idx) => {
    dummy.position.set(b.p[0], b.p[1], b.p[2]);
    dummy.rotation.set(b.r[0], b.r[1], b.r[2]);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    hingeBolts.setMatrixAt(idx, dummy.matrix);
  });
  hingeBolts.instanceMatrix.needsUpdate = true;
  monitor_back_shell.add(hingeBolts);

  // Rear horizontal CNC cantilever bridge clearing well behind chassis rear wall
  const armBridgeGeo = trackGeo(createBeveledBoxGeometry(0.24, 0.11, 0.66, 0.032, 0.01));
  const armBridge = new THREE.Mesh(armBridgeGeo, darkTitaniumMat);
  armBridge.position.set(0, -0.04, -0.5);
  armBridge.castShadow = true;
  armBridge.receiveShadow = true;
  monitor_back_shell.add(armBridge);

  // Sleek tapered dark-titanium CNC blade spine with brushed titanium chamfer side rails (no cartoon oval cutout!)
  const armSpineGeo = trackGeo(createBeveledBoxGeometry(0.22, 2.36, 0.088, 0.03, 0.012));
  const armSpine = new THREE.Mesh(armSpineGeo, darkTitaniumMat);
  armSpine.position.set(0, -1.161, -0.864);
  armSpine.rotation.x = 0.05;
  armSpine.castShadow = true;
  armSpine.receiveShadow = true;
  monitor_back_shell.add(armSpine);

  // Brushed machined aluminum flank chamfer strips + recessed dark center spine groove
  const railGeo = trackGeo(new THREE.BoxGeometry(0.018, 2.24, 0.094));
  [-0.106, 0.106].forEach((rx) => {
    const rail = new THREE.Mesh(railGeo, aluminumMat);
    rail.position.set(rx, 0, 0);
    armSpine.add(rail);
  });
  const centerGroove = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.036, 2.08, 0.012)),
    matteBlackMat,
  );
  centerGroove.position.set(0, -0.02, 0.042);
  armSpine.add(centerGroove);

  // Weighted machined dark-titanium base foot resting flush on desk floor (world Y[0.000, 0.056])
  const armFootGeo = trackGeo(createBeveledBoxGeometry(1.18, 0.048, 0.34, 0.045, 0.01));
  const armFoot = new THREE.Mesh(armFootGeo, darkTitaniumMat);
  armFoot.position.set(0, -2.36, -1.033);
  armFoot.rotation.x = 0.05;
  armFoot.castShadow = true;
  armFoot.receiveShadow = true;
  monitor_back_shell.add(armFoot);

  // Rear chassis docking gusset (2mm precision seam behind chassis wallBack)
  const armClampGeo = trackGeo(createBeveledBoxGeometry(0.44, 0.24, 0.048, 0.03, 0.008));
  const armClamp = new THREE.Mesh(armClampGeo, darkMetalMat);
  armClamp.position.set(0, -1.954, -0.839);
  armClamp.rotation.x = 0.05;
  monitor_back_shell.add(armClamp);

  // Recessed rear I/O ports under lower back lip (DisplayPort, USB-C, DC-in)
  const monIoPocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.76, 0.15, 0.018)),
    darkMetalMat,
  );
  monIoPocket.position.set(-0.84, -0.70, -0.102);
  monitor_back_shell.add(monIoPocket);

  // DisplayPort metallic shell + inner tongue
  const monDpShell = new THREE.Mesh(
    trackGeo(createWindowFrameGeometry(0.18, 0.072, 0.145, 0.044, 0.02, 0.01, 0.006, 0.003)),
    nickelMat,
  );
  monDpShell.position.set(-1.05, -0.70, -0.108);
  monitor_back_shell.add(monDpShell);

  const monDpSlot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.04, 0.016)),
    matteBlackMat,
  );
  monDpSlot.position.set(-1.05, -0.70, -0.107);
  monitor_back_shell.add(monDpSlot);

  // USB-C upstream port metallic collar + dark recess
  const monUsbcShell = new THREE.Mesh(
    trackGeo(createWindowFrameGeometry(0.135, 0.056, 0.102, 0.03, 0.02, 0.024, 0.014, 0.003)),
    nickelMat,
  );
  monUsbcShell.position.set(-0.81, -0.70, -0.108);
  monitor_back_shell.add(monUsbcShell);

  const monUsbcSlot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.1, 0.028, 0.016)),
    matteBlackMat,
  );
  monUsbcSlot.position.set(-0.81, -0.70, -0.107);
  monitor_back_shell.add(monUsbcSlot);

  // Barrel DC-in power jack + center brass pin
  const monDcRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.02, 14)),
    nickelMat,
  );
  monDcRing.rotation.x = Math.PI / 2;
  monDcRing.position.set(-0.60, -0.70, -0.108);
  monitor_back_shell.add(monDcRing);

  const monDcBore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.022, 12)),
    matteBlackMat,
  );
  monDcBore.rotation.x = Math.PI / 2;
  monDcBore.position.set(-0.60, -0.70, -0.109);
  monitor_back_shell.add(monDcBore);

  const monDcPin = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.026, 8)),
    brassMat,
  );
  monDcPin.rotation.x = Math.PI / 2;
  monDcPin.position.set(-0.60, -0.70, -0.11);
  monitor_back_shell.add(monDcPin);

  // Rear serial spec plaque
  const rearPlaqueTex = trackTex(createSerialPlaqueTexture('ZEFA-01', 'LOCAL WORKSTATION', true));
  const rearPlaqueMat = trackMat(
    new THREE.MeshStandardMaterial({ map: rearPlaqueTex, roughness: 0.42, metalness: 0.2 }),
  );
  const rearPlaque = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.76, 0.24)), rearPlaqueMat);
  rearPlaque.position.set(0.96, -0.68, -0.104);
  rearPlaque.rotation.y = Math.PI;
  monitor_back_shell.add(rearPlaque);
  root.add(monitor_back_shell);

  // ═══════════════════════════════════════════════════════════════════
  // 3. MAIN WORKSTATION MOTHERBOARD & CLOCK PCB (-> Lynxpace)
  // ═══════════════════════════════════════════════════════════════════
  const motherboard_module = new THREE.Group();
  motherboard_module.name = 'motherboard_module';

  const pcbSet = createMotherboardTextures(palette);
  const pcbTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: pcbSet.map,
      metalnessMap: pcbSet.metalnessMap,
      roughnessMap: pcbSet.roughnessMap,
      bumpMap: pcbSet.bumpMap,
      bumpScale: 0.012,
      metalness: 0.82,
      roughness: 0.58,
    }),
  );
  const pcbEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.pcbSolderMask,
      roughness: 0.65,
      metalness: 0.1,
    }),
  );

  // Box with PCB top texture mapped on +Y face (index 2)
  const pcbBoardGeo = trackGeo(new THREE.BoxGeometry(1.62, 0.04, 1.32));
  const pcbBoard = new THREE.Mesh(pcbBoardGeo, [
    pcbEdgeMat,
    pcbEdgeMat,
    pcbTopMat,
    pcbEdgeMat,
    pcbEdgeMat,
    pcbEdgeMat,
  ]);
  pcbBoard.castShadow = true;
  pcbBoard.receiveShadow = true;
  motherboard_module.add(pcbBoard);

  // Central brushed aluminum CPU IHS with Lynxpace laser etch + ILM Retention Frame + Steel Load Lever
  const cpuZ = -0.09;
  const cpuTex = trackTex(createCpuIhsTexture());
  const cpuTopMat = trackMat(
    new THREE.MeshStandardMaterial({ map: cpuTex, roughness: 0.28, metalness: 0.72 }),
  );
  const cpuBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.54, 0.04, 0.54)),
    siliconDieMat,
  );
  cpuBase.position.set(0, 0.04, cpuZ);
  motherboard_module.add(cpuBase);

  const cpuIhs = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.072, 0.45)), [
    aluminumMat,
    aluminumMat,
    cpuTopMat,
    aluminumMat,
    aluminumMat,
    aluminumMat,
  ]);
  cpuIhs.position.set(0, 0.076, cpuZ);
  cpuIhs.castShadow = true;
  motherboard_module.add(cpuIhs);

  // Brushed-nickel CPU Socket ILM Retention Frame wrapping the IHS perimeter
  const ilmFrameGeo = trackGeo(
    createWindowFrameGeometry(0.57, 0.57, 0.465, 0.465, 0.024, 0.028, 0.016, 0.004, {
      bevelSegments: 1,
      curveSegments: 4,
    }),
  );
  const ilmFrame = new THREE.Mesh(ilmFrameGeo, nickelMat);
  ilmFrame.rotation.x = Math.PI / 2;
  ilmFrame.position.set(0, 0.094, cpuZ);
  motherboard_module.add(ilmFrame);

  // Bent stainless steel CPU socket load lever arm + front retention catch tab
  const loadLeverCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.068, cpuZ - 0.285),
    new THREE.Vector3(0.308, 0.068, cpuZ - 0.275),
    new THREE.Vector3(0.308, 0.066, cpuZ + 0.0),
    new THREE.Vector3(0.308, 0.066, cpuZ + 0.245),
    new THREE.Vector3(0.335, 0.076, cpuZ + 0.28),
    new THREE.Vector3(0.285, 0.078, cpuZ + 0.295),
  ]);
  const loadLever = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(loadLeverCurve, 20, 0.009, 6, false)),
    nickelMat,
  );
  motherboard_module.add(loadLever);

  const leverCatch = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.044, 0.036, 0.046)),
    darkMetalMat,
  );
  leverCatch.position.set(0.308, 0.048, cpuZ + 0.215);
  motherboard_module.add(leverCatch);

  // 4 ILM corner Torx mounting screws (1 InstancedMesh)
  const ilmScrewGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.016, 6));
  const ilmScrews = new THREE.InstancedMesh(ilmScrewGeo, darkMetalMat, 4);
  const ilmCorners: Array<[number, number]> = [
    [-0.255, cpuZ - 0.255],
    [0.255, cpuZ - 0.255],
    [-0.255, cpuZ + 0.255],
    [0.255, cpuZ + 0.255],
  ];
  ilmCorners.forEach(([sx, sz], i) => {
    dummy.position.set(sx, 0.108, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ilmScrews.setMatrixAt(i, dummy.matrix);
  });
  ilmScrews.instanceMatrix.needsUpdate = true;
  motherboard_module.add(ilmScrews);

  // Multi-Fin Machined Anodized VRM Heatsink (left bank 12 fins + top bank 7 fins = 1 InstancedMesh) + Copper Heatpipe
  const vrmLeftBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.175, 0.042, 0.50)),
    darkMetalMat,
  );
  vrmLeftBase.position.set(-0.56, 0.041, -0.14);
  vrmLeftBase.castShadow = true;
  motherboard_module.add(vrmLeftBase);

  const vrmTopBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.038, 0.11)),
    darkMetalMat,
  );
  vrmTopBase.position.set(-0.04, 0.039, -0.525);
  motherboard_module.add(vrmTopBase);

  const vrmFinGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const leftFinCount = 12;
  const topFinCount = 7;
  const vrmFins = new THREE.InstancedMesh(vrmFinGeo, matteBlackMat, leftFinCount + topFinCount);
  vrmFins.castShadow = true;
  for (let i = 0; i < leftFinCount; i++) {
    const fz = -0.37 + i * 0.042;
    dummy.position.set(-0.56, 0.108, fz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.18, 0.112, 0.015);
    dummy.updateMatrix();
    vrmFins.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < topFinCount; i++) {
    const fx = -0.24 + i * 0.066;
    dummy.position.set(fx, 0.098, -0.525);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.016, 0.096, 0.115);
    dummy.updateMatrix();
    vrmFins.setMatrixAt(leftFinCount + i, dummy.matrix);
  }
  vrmFins.instanceMatrix.needsUpdate = true;
  motherboard_module.add(vrmFins);

  // Bent copper heatpipe bridging left VRM fin stack to top VRM fin stack
  const vrmPipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.124, 0.06),
    new THREE.Vector3(-0.56, 0.124, -0.36),
    new THREE.Vector3(-0.52, 0.12, -0.475),
    new THREE.Vector3(-0.32, 0.114, -0.525),
    new THREE.Vector3(0.16, 0.114, -0.525),
  ]);
  const vrmHeatpipe = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(vrmPipeCurve, 22, 0.017, 8, false)),
    copperMat,
  );
  motherboard_module.add(vrmHeatpipe);

  // Row of 8 instanced square ferrite power chokes (5 vertical left + 3 horizontal top)
  const chokeGeo = trackGeo(new THREE.BoxGeometry(0.066, 0.056, 0.066));
  const chokeCapGeo = trackGeo(new THREE.BoxGeometry(0.052, 0.008, 0.018));
  const chokeCoords: Array<[number, number]> = [
    [-0.38, -0.33],
    [-0.38, -0.23],
    [-0.38, -0.13],
    [-0.38, -0.03],
    [-0.38, 0.07],
    [-0.18, -0.42],
    [-0.06, -0.42],
    [0.06, -0.42],
  ];
  const chokes = new THREE.InstancedMesh(chokeGeo, ferriteMat, chokeCoords.length);
  const chokeMarks = new THREE.InstancedMesh(chokeCapGeo, aluminumMat, chokeCoords.length);
  chokeCoords.forEach(([cx, cz], idx) => {
    dummy.position.set(cx, 0.048, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    chokes.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(cx, 0.078, cz);
    dummy.updateMatrix();
    chokeMarks.setMatrixAt(idx, dummy.matrix);
  });
  chokes.instanceMatrix.needsUpdate = true;
  chokeMarks.instanceMatrix.needsUpdate = true;
  motherboard_module.add(chokes);
  motherboard_module.add(chokeMarks);

  // 2 Upgraded DDR5 RAM Modules with recessed DIMM slot housings, beveled metallic heatspreaders & side latches
  const dimmSlotGeo = trackGeo(new THREE.BoxGeometry(0.078, 0.042, 0.67));
  const ramBodyGeo = trackGeo(
    createBeveledBoxGeometry(0.052, 0.145, 0.625, 0.014, 0.006, {
      bevelSegments: 1,
      curveSegments: 3,
    }),
  );
  const ramLightGeo = trackGeo(new THREE.BoxGeometry(0.048, 0.018, 0.60));
  const dimmLatchGeo = trackGeo(new THREE.BoxGeometry(0.054, 0.062, 0.034));
  const dimmLatches = new THREE.InstancedMesh(dimmLatchGeo, ptfeWhiteMat, 4);
  let latchIdx = 0;

  [0.44, 0.55].forEach((rx) => {
    const slot = new THREE.Mesh(dimmSlotGeo, matteBlackMat);
    slot.position.set(rx, 0.041, cpuZ);
    motherboard_module.add(slot);

    const dimm = new THREE.Mesh(ramBodyGeo, darkMetalMat);
    dimm.position.set(rx, 0.114, cpuZ);
    dimm.castShadow = true;
    motherboard_module.add(dimm);

    const bar = new THREE.Mesh(ramLightGeo, accentMat);
    bar.position.set(rx, 0.19, cpuZ);
    motherboard_module.add(bar);

    for (const dir of [-1, 1]) {
      dummy.position.set(rx, 0.064, cpuZ + dir * 0.346);
      dummy.rotation.set(dir * 0.22, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dimmLatches.setMatrixAt(latchIdx++, dummy.matrix);
    }
  });
  dimmLatches.instanceMatrix.needsUpdate = true;
  motherboard_module.add(dimmLatches);

  // Metal-reinforced PCIe x16 expansion slot with locking wing latch
  const pcieArmor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.78, 0.062, 0.074)),
    nickelMat,
  );
  pcieArmor.position.set(0.04, 0.051, 0.365);
  motherboard_module.add(pcieArmor);

  const pcieSlotCavity = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.74, 0.022, 0.036)),
    matteBlackMat,
  );
  pcieSlotCavity.position.set(0.04, 0.074, 0.365);
  motherboard_module.add(pcieSlotCavity);

  const pcieKeyBridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.024, 0.028, 0.04)),
    nickelMat,
  );
  pcieKeyBridge.position.set(-0.20, 0.075, 0.365);
  motherboard_module.add(pcieKeyBridge);

  const pcieWingLatch = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.054, 0.042)),
    aluminumMat,
  );
  pcieWingLatch.position.set(0.455, 0.058, 0.365);
  pcieWingLatch.rotation.z = -0.25;
  motherboard_module.add(pcieWingLatch);

  // M.2 NVMe slot connector + brass 2280 mounting standoff
  const m2Conn = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.068, 0.044, 0.125)),
    matteBlackMat,
  );
  m2Conn.position.set(0.24, 0.042, 0.255);
  motherboard_module.add(m2Conn);

  const m2GoldEdge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.018, 0.012, 0.105)),
    brassMat,
  );
  m2GoldEdge.position.set(0.205, 0.046, 0.255);
  motherboard_module.add(m2GoldEdge);

  const m2Standoff = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.042, 6)),
    brassMat,
  );
  m2Standoff.position.set(-0.22, 0.041, 0.255);
  motherboard_module.add(m2Standoff);

  // 24-pin ATX power connector (right edge) + 8-pin EPS CPU power connector (rear-left) + instanced pin wells
  const atx24Body = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.095, 0.102, 0.44)),
    matteBlackMat,
  );
  atx24Body.position.set(0.73, 0.071, -0.08);
  motherboard_module.add(atx24Body);

  const eps8Body = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.175, 0.098, 0.092)),
    matteBlackMat,
  );
  eps8Body.position.set(-0.52, 0.069, -0.56);
  motherboard_module.add(eps8Body);

  // 32 Instanced brass pin wells (2x12 ATX + 2x4 EPS = 1 draw call)
  const pwrPinGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.018, 0.018));
  const pwrPins = new THREE.InstancedMesh(pwrPinGeo, brassMat, 32);
  let pwrPinIdx = 0;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 12; col++) {
      dummy.position.set(0.712 + row * 0.036, 0.123, -0.275 + col * 0.0355);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pwrPins.setMatrixAt(pwrPinIdx++, dummy.matrix);
    }
  }
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      dummy.position.set(-0.578 + col * 0.0385, 0.12, -0.578 + row * 0.036);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pwrPins.setMatrixAt(pwrPinIdx++, dummy.matrix);
    }
  }
  pwrPins.instanceMatrix.needsUpdate = true;
  motherboard_module.add(pwrPins);

  // Rear Aluminum I/O Shield Block with recessed Ethernet / USB / audio port cutouts
  const rearIoShield = new THREE.Mesh(
    trackGeo(createBeveledBoxGeometry(0.40, 0.15, 0.12, 0.014, 0.006, { bevelSegments: 1, curveSegments: 3 })),
    aluminumMat,
  );
  rearIoShield.position.set(0.44, 0.095, -0.585);
  rearIoShield.castShadow = true;
  motherboard_module.add(rearIoShield);

  // Recessed port cutouts on rear face of I/O shield (1 InstancedMesh)
  const ioPortGeo = trackGeo(new THREE.BoxGeometry(1, 1, 0.016));
  const ioPortSpecs: Array<[number, number, number, number]> = [
    [0.31, 0.096, 0.072, 0.068], // RJ45 Ethernet
    [0.41, 0.118, 0.068, 0.032], // USB-A upper
    [0.41, 0.072, 0.068, 0.032], // USB-A lower
    [0.50, 0.095, 0.056, 0.024], // USB-C
    [0.58, 0.12, 0.028, 0.028], // Audio 1
    [0.58, 0.072, 0.028, 0.028], // Audio 2
  ];
  const ioPorts = new THREE.InstancedMesh(ioPortGeo, matteBlackMat, ioPortSpecs.length);
  ioPortSpecs.forEach(([px, py, sx, sy], idx) => {
    dummy.position.set(px, py, -0.642);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sx, sy, 1);
    dummy.updateMatrix();
    ioPorts.setMatrixAt(idx, dummy.matrix);
  });
  ioPorts.instanceMatrix.needsUpdate = true;
  motherboard_module.add(ioPorts);

  // Metallic Crystal Oscillator (Y1 24.000M)
  const mbCrystal = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.018, 0.046, 4, 8)),
    nickelMat,
  );
  mbCrystal.rotation.z = Math.PI / 2;
  mbCrystal.position.set(0.26, 0.034, -0.44);
  motherboard_module.add(mbCrystal);

  // CMOS coin cell battery + molded black battery holder + brass retainer clip
  const cmosHolder = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.122, 0.126, 0.032, 18)),
    matteBlackMat,
  );
  cmosHolder.position.set(-0.57, 0.036, 0.28);
  motherboard_module.add(cmosHolder);

  const cmos = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.104, 0.104, 0.036, 16)),
    nickelMat,
  );
  cmos.position.set(-0.57, 0.042, 0.28);
  motherboard_module.add(cmos);

  const clip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.135, 0.012, 0.028)), brassMat);
  clip.position.set(-0.57, 0.062, 0.28);
  clip.rotation.y = 0.55;
  motherboard_module.add(clip);

  // 3 Front Labeled Shrouded Warm-Bone Box Headers (CLAUDE, CODEX, GEMINI) + 36 Instanced Gold Pins
  const socketWallGeo = trackGeo(
    createWindowFrameGeometry(0.36, 0.12, 0.30, 0.072, 0.094, 0.012, 0.006, 0.004, {
      bevelSegments: 1,
      curveSegments: 3,
    }),
  );
  const socketFloorGeo = trackGeo(new THREE.BoxGeometry(0.31, 0.024, 0.078));
  const socketPinGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.068, 6));
  const socketPins = new THREE.InstancedMesh(socketPinGeo, brassMat, 36);
  let sockPinIdx = 0;

  [-0.46, 0, 0.46].forEach((sx) => {
    const shroud = new THREE.Mesh(socketWallGeo, ptfeWhiteMat);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(sx, 0.067, 0.505);
    shroud.castShadow = true;
    motherboard_module.add(shroud);

    const floor = new THREE.Mesh(socketFloorGeo, matteBlackMat);
    floor.position.set(sx, 0.032, 0.505);
    motherboard_module.add(floor);

    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 6; col++) {
        dummy.position.set(sx - 0.115 + col * 0.046, 0.066, 0.49 + row * 0.03);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        socketPins.setMatrixAt(sockPinIdx++, dummy.matrix);
      }
    }
  });
  socketPins.instanceMatrix.needsUpdate = true;
  motherboard_module.add(socketPins);

  // Tall Solid-State Aluminum-Polymer Capacitors with blue polymer cap rings (2 InstancedMeshes)
  const capCylGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.078, 10));
  const capStripeGeo = trackGeo(new THREE.CylinderGeometry(0.027, 0.027, 0.016, 10));
  const polyCapPositions: Array<[number, number]> = [
    [-0.31, -0.34], [-0.31, -0.24], [-0.31, -0.14], [-0.31, -0.04], [-0.31, 0.06],
    [-0.68, -0.32], [-0.68, -0.20], [-0.68, -0.08], [-0.68, 0.04], [-0.68, 0.14],
    [-0.22, -0.46], [-0.10, -0.46], [0.02, -0.46], [0.14, -0.46],
    [0.34, -0.34], [0.34, -0.22], [0.64, 0.20], [0.64, 0.30],
    [0.54, 0.30], [-0.42, 0.24], [-0.42, 0.35], [0.56, 0.38],
  ];
  const smdCaps = new THREE.InstancedMesh(capCylGeo, aluminumMat, polyCapPositions.length);
  const smdCapStripes = new THREE.InstancedMesh(
    capStripeGeo,
    polymerCapStripeMat,
    polyCapPositions.length,
  );
  polyCapPositions.forEach(([cx, cz], i) => {
    dummy.position.set(cx, 0.059, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    smdCaps.setMatrixAt(i, dummy.matrix);

    dummy.position.set(cx, 0.092, cz);
    dummy.updateMatrix();
    smdCapStripes.setMatrixAt(i, dummy.matrix);
  });
  smdCaps.instanceMatrix.needsUpdate = true;
  smdCapStripes.instanceMatrix.needsUpdate = true;
  motherboard_module.add(smdCaps);
  motherboard_module.add(smdCapStripes);

  // Additional Instanced SMD MLCC Component Rows along buses & slots (1 InstancedMesh, 36 chips)
  const mbSmdGeo = trackGeo(new THREE.BoxGeometry(0.026, 0.016, 0.014));
  const mbSmdCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 10; i++) mbSmdCoords.push([-0.32 + i * 0.072, 0.425, 0]);
  for (let i = 0; i < 8; i++) mbSmdCoords.push([-0.30 + i * 0.076, 0.305, 0]);
  for (let i = 0; i < 6; i++) mbSmdCoords.push([0.365, -0.30 + i * 0.095, Math.PI / 2]);
  for (let i = 0; i < 6; i++) mbSmdCoords.push([0.625, -0.28 + i * 0.088, Math.PI / 2]);
  for (let i = 0; i < 6; i++) mbSmdCoords.push([-0.72, -0.34 + i * 0.088, Math.PI / 2]);
  const mbSmds = new THREE.InstancedMesh(mbSmdGeo, ceramicCapMat, mbSmdCoords.length);
  mbSmdCoords.forEach(([sx, sz, rotY], i) => {
    dummy.position.set(sx, 0.028, sz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mbSmds.setMatrixAt(i, dummy.matrix);
  });
  mbSmds.instanceMatrix.needsUpdate = true;
  motherboard_module.add(mbSmds);

  // 4 Brass M3 corner mounting standoffs (1 InstancedMesh)
  const standoffGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.052, 6));
  const standoffCorners: Array<[number, number]> = [
    [-0.71, -0.58],
    [0.71, -0.58],
    [-0.71, 0.58],
    [0.71, 0.58],
  ];
  const mbStandoffs = new THREE.InstancedMesh(standoffGeo, brassMat, 4);
  standoffCorners.forEach(([sx, sz], i) => {
    dummy.position.set(sx, 0.008, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mbStandoffs.setMatrixAt(i, dummy.matrix);
  });
  mbStandoffs.instanceMatrix.needsUpdate = true;
  motherboard_module.add(mbStandoffs);

  attachInteractiveBounds(
    motherboard_module,
    'motherboard_module',
    'lynxpace',
    0.45,
    [1.82, 0.32, 1.5],
    [0, 0.08, 0],
  );
  root.add(motherboard_module);

  // ═══════════════════════════════════════════════════════════════════
  // 4. DUAL-FAN LOCAL COMPUTE GPU CARD (Unpinned internal workstation core)
  // ═══════════════════════════════════════════════════════════════════
  const gpu_module = new THREE.Group();
  gpu_module.name = 'gpu_module';

  const gpuShroudGeo = trackGeo(createBeveledBoxGeometry(1.56, 0.18, 0.84, 0.07, 0.018));
  const gpuShroud = new THREE.Mesh(gpuShroudGeo, darkMetalMat);
  gpuShroud.castShadow = true;
  gpuShroud.receiveShadow = true;
  gpu_module.add(gpuShroud);

  // Top laser-etched anodized shroud / backplate accent (ZEFA-01 Local Compute)
  const gpuTex = trackTex(createGpuPlateTexture(palette));
  const gpuPlateMat = trackMat(
    new THREE.MeshStandardMaterial({ map: gpuTex, roughness: 0.34, metalness: 0.52 }),
  );
  const gpuBackPlate = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.48, 0.76)), gpuPlateMat);
  gpuBackPlate.rotation.x = Math.PI / 2;
  gpuBackPlate.position.y = -0.094;
  gpu_module.add(gpuBackPlate);

  // Twin recessed circular fan bays + live spinning 7-blade axial rotors with brushed aluminum hub medallions
  const fanWellGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 20));
  const fanRingGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.018, 8, 24));
  [-0.38, 0.38].forEach((fx, idx) => {
    const well = new THREE.Mesh(fanWellGeo, matteBlackMat);
    well.position.set(fx, 0.086, 0);
    gpu_module.add(well);

    const ring = new THREE.Mesh(fanRingGeo, aluminumMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(fx, 0.095, 0);
    gpu_module.add(ring);

    const rotor = createFanRotor(0.3, aluminumMat, matteBlackMat, trackGeo);
    rotor.rotation.x = -Math.PI / 2;
    rotor.position.set(fx, 0.1, 0);
    rotor.userData.spinDir = idx === 0 ? 1 : -1;
    rotor.userData.spinBase = 3.8;
    gpu_module.add(rotor);
    spinningFans.push(rotor);
  });

  // Chamfered shroud accent vents & machined aluminum trim strips on top face (2 InstancedMeshes)
  const gpuAccentGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.012, 0.54));
  const gpuVents = new THREE.InstancedMesh(gpuAccentGeo, aluminumMat, 4);
  const gpuVentXs = [-0.73, -0.02, 0.02, 0.73];
  gpuVentXs.forEach((vx, i) => {
    dummy.position.set(vx, 0.091, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, Math.abs(vx) > 0.5 ? 0.92 : 0.65);
    dummy.updateMatrix();
    gpuVents.setMatrixAt(i, dummy.matrix);
  });
  gpuVents.instanceMatrix.needsUpdate = true;
  gpu_module.add(gpuVents);

  // 24 Instanced exposed aluminum heatsink fins along GPU front edge (1 draw call)
  const finGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.12, 0.78));
  const finCount = 24;
  const finInst = new THREE.InstancedMesh(finGeo, aluminumMat, finCount);
  for (let i = 0; i < finCount; i++) {
    dummy.position.set(-0.66 + i * 0.057, 0, 0.02);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    finInst.setMatrixAt(i, dummy.matrix);
  }
  finInst.instanceMatrix.needsUpdate = true;
  gpu_module.add(finInst);

  // Twin Copper Heatpipes looping cleanly out of the GPU fin stack (below 8-pin power header)
  const gpuPipe1Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.64, -0.048, 0.405),
    new THREE.Vector3(0.0, -0.048, 0.405),
    new THREE.Vector3(0.68, -0.048, 0.405),
    new THREE.Vector3(0.79, -0.042, 0.31),
    new THREE.Vector3(0.79, -0.036, 0.14),
    new THREE.Vector3(0.64, -0.036, 0.08),
  ]);
  const gpuPipe2Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.64, -0.008, 0.404),
    new THREE.Vector3(0.0, -0.008, 0.404),
    new THREE.Vector3(0.65, -0.008, 0.404),
    new THREE.Vector3(0.77, -0.002, 0.27),
    new THREE.Vector3(0.77, 0.004, -0.04),
    new THREE.Vector3(0.64, 0.004, -0.10),
  ]);
  const gpuHeatpipe1 = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(gpuPipe1Curve, 26, 0.018, 8, false)),
    copperMat,
  );
  const gpuHeatpipe2 = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(gpuPipe2Curve, 26, 0.017, 8, false)),
    copperMat,
  );
  gpu_module.add(gpuHeatpipe1);
  gpu_module.add(gpuHeatpipe2);

  // 8-pin PCIe Power Header on top/front shoulder + 8 instanced pin sockets (clears heatpipes cleanly)
  const gpuPwrBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.195, 0.066, 0.072)),
    matteBlackMat,
  );
  gpuPwrBody.position.set(0.46, 0.052, 0.415);
  gpu_module.add(gpuPwrBody);

  const gpuPwrPins = new THREE.InstancedMesh(pwrPinGeo, brassMat, 8);
  let gpIdx = 0;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      dummy.position.set(0.402 + col * 0.038, 0.038 + row * 0.028, 0.45);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.85, 0.85, 0.8);
      dummy.updateMatrix();
      gpuPwrPins.setMatrixAt(gpIdx++, dummy.matrix);
    }
  }
  gpuPwrPins.instanceMatrix.needsUpdate = true;
  gpu_module.add(gpuPwrPins);

  // Signal amber light bar along GPU front edge (clear of 8-pin header)
  const gpuLedBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.92, 0.024, 0.02)),
    accentMat,
  );
  gpuLedBar.position.set(-0.22, 0.068, 0.422);
  gpu_module.add(gpuLedBar);

  // Gold PCIe x16 edge connector fingers
  const pcieGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.045, 0.07));
  const pcie = new THREE.Mesh(pcieGeo, brassMat);
  pcie.position.set(-0.22, -0.02, -0.44);
  gpu_module.add(pcie);

  // Machined aluminum rear PCIe I/O mounting bracket
  const gpuBracketGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.22, 0.14));
  const gpuBracket = new THREE.Mesh(gpuBracketGeo, aluminumMat);
  gpuBracket.position.set(-0.77, -0.01, -0.06);
  gpu_module.add(gpuBracket);

  const gpuFlangeGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.024, 0.14));
  const gpuFlange = new THREE.Mesh(gpuFlangeGeo, aluminumMat);
  gpuFlange.position.set(-0.8, 0.092, -0.06);
  gpu_module.add(gpuFlange);
  root.add(gpu_module);

  // ═══════════════════════════════════════════════════════════════════
  // 5. RF / OSINT TRANSCEIVER CARD + DIPOLE ANTENNA (-> Ghostcheck)
  // ═══════════════════════════════════════════════════════════════════
  const rf_module = new THREE.Group();
  rf_module.name = 'rf_module';

  const rfPcbTex = trackTex(createRfPcbTexture(palette));
  const rfPcbMat = trackMat(
    new THREE.MeshStandardMaterial({ map: rfPcbTex, roughness: 0.46, metalness: 0.3 }),
  );
  const rfBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.036, 0.84)), [
    pcbEdgeMat,
    pcbEdgeMat,
    rfPcbMat,
    pcbEdgeMat,
    pcbEdgeMat,
    pcbEdgeMat,
  ]);
  rfBoard.castShadow = true;
  rfBoard.receiveShadow = true;
  rf_module.add(rfBoard);

  // Upgraded Stamped Beveled Brushed-Nickel EMI Shield Can + Geometric Vent Grid + Soldered Fence Clips
  const rfShieldTex = trackTex(createRfShieldTexture());
  const rfShieldTopMat = trackMat(
    new THREE.MeshStandardMaterial({ map: rfShieldTex, roughness: 0.24, metalness: 0.78 }),
  );
  const shieldCanBody = new THREE.Mesh(
    trackGeo(createBeveledBoxGeometry(0.47, 0.072, 0.39, 0.026, 0.008, { bevelSegments: 1, curveSegments: 4 })),
    nickelMat,
  );
  shieldCanBody.position.set(0, 0.054, 0.03);
  shieldCanBody.castShadow = true;
  rf_module.add(shieldCanBody);

  // Laser-engraved Ghostcheck top plaque inset on EMI shield
  const shieldTopPlaque = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.44, 0.36)),
    rfShieldTopMat,
  );
  shieldTopPlaque.rotation.x = -Math.PI / 2;
  shieldTopPlaque.position.set(0, 0.091, 0.03);
  rf_module.add(shieldTopPlaque);

  // Geometric recessed vent perforation dimples synced 1:1 with etched shield grid (1 InstancedMesh, 44 vents)
  const shieldVentGeo = trackGeo(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 8));
  const shieldVents = new THREE.InstancedMesh(shieldVentGeo, matteBlackMat, 44);
  let svIdx = 0;
  for (const vz of [-0.0945, -0.077, 0.137, 0.1545]) {
    for (let i = 0; i < 11; i++) {
      dummy.position.set(-0.1375 + i * 0.0275, 0.0915, vz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      shieldVents.setMatrixAt(svIdx++, dummy.matrix);
    }
  }
  shieldVents.instanceMatrix.needsUpdate = true;
  rf_module.add(shieldVents);

  // 12 Soldered Perimeter EMI Fence Retention Clips (1 InstancedMesh)
  const fenceClipGeo = trackGeo(new THREE.BoxGeometry(0.034, 0.026, 0.016));
  const fenceClips = new THREE.InstancedMesh(fenceClipGeo, nickelMat, 12);
  let fcIdx = 0;
  for (let i = 0; i < 3; i++) {
    // North & South edges
    for (const dir of [-1, 1]) {
      dummy.position.set(-0.14 + i * 0.14, 0.03, 0.03 + dir * 0.198);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fenceClips.setMatrixAt(fcIdx++, dummy.matrix);
    }
    // West & East edges
    for (const dir of [-1, 1]) {
      dummy.position.set(dir * 0.238, 0.03, -0.09 + i * 0.12);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fenceClips.setMatrixAt(fcIdx++, dummy.matrix);
    }
  }
  fenceClips.instanceMatrix.needsUpdate = true;
  rf_module.add(fenceClips);

  // 17 Gold M.2 / PCIe Edge Connector Fingers along bottom edge with M.2 key notch (1 InstancedMesh)
  const rfFingerGeo = trackGeo(new THREE.BoxGeometry(0.019, 0.008, 0.068));
  const rfFingers = new THREE.InstancedMesh(rfFingerGeo, brassMat, 17);
  let rfFIdx = 0;
  for (let i = 0; i < 18; i++) {
    if (i === 5) continue; // M.2 keying gap
    dummy.position.set(-0.258 + i * 0.03, 0.02, 0.382);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rfFingers.setMatrixAt(rfFIdx++, dummy.matrix);
  }
  rfFingers.instanceMatrix.needsUpdate = true;
  rf_module.add(rfFingers);

  // 2 Black QFN IC Packages (U1 RF LNA + U2 USB Bridge) + Metallic Crystal Oscillator Can (Y1)
  const qfnU1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.098, 0.02, 0.098)),
    siliconDieMat,
  );
  qfnU1.position.set(-0.18, 0.028, -0.20);
  rf_module.add(qfnU1);

  const qfnU1Base = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.112, 0.008, 0.112)),
    nickelMat,
  );
  qfnU1Base.position.set(-0.18, 0.021, -0.20);
  rf_module.add(qfnU1Base);

  const qfnU2 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.088, 0.018, 0.088)),
    siliconDieMat,
  );
  qfnU2.position.set(-0.17, 0.027, 0.285);
  rf_module.add(qfnU2);

  const qfnU2Base = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.102, 0.008, 0.102)),
    nickelMat,
  );
  qfnU2Base.position.set(-0.17, 0.021, 0.285);
  rf_module.add(qfnU2Base);

  // Y1 Metallic 40MHz Crystal Oscillator Can
  const rfCrystalBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.072, 0.012, 0.048)),
    matteBlackMat,
  );
  rfCrystalBase.position.set(-0.02, 0.024, -0.205);
  rf_module.add(rfCrystalBase);

  const rfCrystalLid = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.066, 0.014, 0.042)),
    nickelMat,
  );
  rfCrystalLid.position.set(-0.02, 0.034, -0.205);
  rf_module.add(rfCrystalLid);

  // 28 Instanced SMD Capacitors, Resistors & Ferrite Beads neatly arrayed along traces (2 InstancedMeshes)
  const rfMlccGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.014, 0.013));
  const rfFerriteGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.018, 0.018));
  const rfMlccCoords: Array<[number, number, number]> = [
    [-0.09, -0.18, 0], [-0.09, -0.22, 0], [-0.26, -0.18, Math.PI / 2], [-0.26, -0.22, Math.PI / 2],
    [-0.18, -0.125, 0], [-0.13, -0.125, 0], [-0.05, -0.145, 0], [0.01, -0.145, 0],
    [-0.28, -0.06, Math.PI / 2], [-0.28, 0.0, Math.PI / 2], [-0.28, 0.06, Math.PI / 2], [-0.28, 0.12, Math.PI / 2],
    [0.28, -0.06, Math.PI / 2], [0.28, 0.02, Math.PI / 2], [0.28, 0.10, Math.PI / 2], [0.28, 0.18, Math.PI / 2],
  ];
  const rfFerriteCoords: Array<[number, number, number]> = [
    [-0.08, 0.26, 0], [-0.04, 0.26, 0], [0.0, 0.26, 0], [0.04, 0.26, 0],
    [-0.08, 0.305, 0], [-0.04, 0.305, 0], [0.0, 0.305, 0], [0.04, 0.305, 0],
    [0.06, -0.225, 0], [0.10, -0.225, 0], [-0.26, 0.26, Math.PI / 2], [-0.26, 0.31, Math.PI / 2],
  ];

  const rfMlccs = new THREE.InstancedMesh(rfMlccGeo, ceramicCapMat, rfMlccCoords.length);
  rfMlccCoords.forEach(([x, z, ry], i) => {
    dummy.position.set(x, 0.025, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rfMlccs.setMatrixAt(i, dummy.matrix);
  });
  rfMlccs.instanceMatrix.needsUpdate = true;
  rf_module.add(rfMlccs);

  const rfFerrites = new THREE.InstancedMesh(rfFerriteGeo, ferriteMat, rfFerriteCoords.length);
  rfFerriteCoords.forEach(([x, z, ry], i) => {
    dummy.position.set(x, 0.027, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rfFerrites.setMatrixAt(i, dummy.matrix);
  });
  rfFerrites.instanceMatrix.needsUpdate = true;
  rf_module.add(rfFerrites);

  // Miniature Brass U.FL Coax Receptacle + Curved Black Micro-Coax Jumper Tube -> Threaded Brass SMA Bulkhead
  const uflBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.026, 0.016, 12)),
    brassMat,
  );
  uflBase.position.set(0.115, 0.026, -0.185);
  rf_module.add(uflBase);

  const uflCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 10)),
    brassMat,
  );
  uflCap.position.set(0.115, 0.039, -0.185);
  rf_module.add(uflCap);

  const coaxCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.115, 0.04, -0.185),
    new THREE.Vector3(0.145, 0.068, -0.225),
    new THREE.Vector3(0.195, 0.072, -0.262),
    new THREE.Vector3(0.21, 0.058, -0.295),
  ]);
  const coaxJumper = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(coaxCurve, 18, 0.01, 7, false)),
    matteBlackMat,
  );
  rf_module.add(coaxJumper);

  // Detailed Threaded Brass SMA Bulkhead Connector (clears chassis exhaust housing when assembled!)
  const smaBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.082, 0.078, 0.072)),
    brassMat,
  );
  smaBody.position.set(0.21, 0.056, -0.315);
  rf_module.add(smaBody);

  const smaStarWasher = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.008, 12)),
    brassMat,
  );
  smaStarWasher.rotation.x = Math.PI / 2;
  smaStarWasher.position.set(0.21, 0.056, -0.355);
  rf_module.add(smaStarWasher);

  const smaNut = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.054, 0.054, 0.022, 6)),
    brassMat,
  );
  smaNut.rotation.x = Math.PI / 2;
  smaNut.position.set(0.21, 0.056, -0.37);
  rf_module.add(smaNut);

  const smaBarrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.056, 14)),
    brassMat,
  );
  smaBarrel.rotation.x = Math.PI / 2;
  smaBarrel.position.set(0.21, 0.056, -0.402);
  rf_module.add(smaBarrel);

  // 4 Concentric Brass Thread Ridges along SMA barrel (1 InstancedMesh)
  const smaThreadGeo = trackGeo(new THREE.TorusGeometry(0.038, 0.004, 6, 16));
  const smaThreads = new THREE.InstancedMesh(smaThreadGeo, brassMat, 4);
  for (let i = 0; i < 4; i++) {
    dummy.position.set(0.21, 0.056, -0.388 - i * 0.012);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    smaThreads.setMatrixAt(i, dummy.matrix);
  }
  smaThreads.instanceMatrix.needsUpdate = true;
  rf_module.add(smaThreads);

  const smaDielectric = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 12)),
    ptfeWhiteMat,
  );
  smaDielectric.rotation.x = Math.PI / 2;
  smaDielectric.position.set(0.21, 0.056, -0.428);
  rf_module.add(smaDielectric);

  const smaCenterPin = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.018, 8)),
    brassMat,
  );
  smaCenterPin.rotation.x = Math.PI / 2;
  smaCenterPin.position.set(0.21, 0.056, -0.432);
  rf_module.add(smaCenterPin);

  // 3-LED Telemetry Status Strip (TX / RX / LINK) — preserves txLedMaterial for live pulsing!
  const txLedMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.accentPrimary,
      emissive: new THREE.Color(palette.accentGlow),
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
  );
  const rfLedBaseGeo = trackGeo(new THREE.BoxGeometry(0.044, 0.014, 0.028));
  const rfLedLensGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.016, 0.02));
  const rfLedBases = new THREE.InstancedMesh(rfLedBaseGeo, matteBlackMat, 3);
  const rfLedSpecs: Array<{ x: number; mat: THREE.Material }> = [
    { x: 0.135, mat: txLedMaterial }, // TX (live pulsing)
    { x: 0.205, mat: rxLedMat }, // RX (cyan)
    { x: 0.275, mat: linkLedMat }, // LINK (emerald)
  ];
  rfLedSpecs.forEach((led, idx) => {
    dummy.position.set(led.x, 0.025, 0.305);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rfLedBases.setMatrixAt(idx, dummy.matrix);

    const lens = new THREE.Mesh(rfLedLensGeo, led.mat);
    lens.position.set(led.x, 0.036, 0.305);
    rf_module.add(lens);
  });
  rfLedBases.instanceMatrix.needsUpdate = true;
  rf_module.add(rfLedBases);

  // 4 Corner Brass Mounting Ring Standoffs (1 InstancedMesh)
  const rfStandoffGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.044, 8));
  const rfStandoffs = new THREE.InstancedMesh(rfStandoffGeo, brassMat, 4);
  const rfStandoffCorners: Array<[number, number]> = [
    [-0.29, -0.37],
    [0.29, -0.37],
    [-0.29, 0.37],
    [0.29, 0.37],
  ];
  rfStandoffCorners.forEach(([sx, sz], i) => {
    dummy.position.set(sx, 0.004, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rfStandoffs.setMatrixAt(i, dummy.matrix);
  });
  rfStandoffs.instanceMatrix.needsUpdate = true;
  rf_module.add(rfStandoffs);

  attachInteractiveBounds(rf_module, 'rf_module', 'ghostcheck', 0.6, [0.92, 0.28, 1.06], [0, 0.06, 0]);
  root.add(rf_module);

  // Articulated Dipole Antenna (separate part for dramatic exploded silhouette)
  const rf_antenna = new THREE.Group();
  rf_antenna.name = 'rf_antenna';
  const antBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.08, 0.14, 12)),
    darkMetalMat,
  );
  antBase.position.y = 0.07;
  rf_antenna.add(antBase);

  const antKnurlCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.042, 12)),
    brassMat,
  );
  antKnurlCollar.position.y = 0.155;
  rf_antenna.add(antKnurlCollar);

  const antRod = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.02, 0.032, 1.04, 10)),
    darkMetalMat,
  );
  antRod.position.y = 0.68;
  antRod.castShadow = true;
  rf_antenna.add(antRod);

  const antTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.034, 10, 10)), linkLedMat);
  antTip.position.y = 1.22;
  rf_antenna.add(antTip);
  root.add(rf_antenna);

  // ═══════════════════════════════════════════════════════════════════
  // 6. 65% MECHANICAL CONTROL DECK (-> Vocab AI)
  // ═══════════════════════════════════════════════════════════════════
  const keyboard = createMechanicalKeyboard(
    palette,
    chassisMat,
    darkMetalMat,
    brassMat,
    aluminumMat,
  );
  const keyboard_module = keyboard.group;
  attachInteractiveBounds(
    keyboard_module,
    'keyboard_module',
    'vocab-ai',
    0.75,
    [2.82, 0.32, 1.18],
    [0, 0.1, 0],
  );
  root.add(keyboard_module);

  // ═══════════════════════════════════════════════════════════════════
  // 7. STRUCTURAL SFF CHASSIS TUB + GLASS PANEL + PSU + NVME + SCREWS
  // ═══════════════════════════════════════════════════════════════════
  const chassis_tub = new THREE.Group();
  chassis_tub.name = 'chassis_tub';

  // Hollow SFF aluminum tub built from bottom slab + 4 perimeter walls
  const tubFloor = new THREE.Mesh(
    trackGeo(createBeveledBoxGeometry(2.6, 0.09, 1.6, 0.1, 0.015)),
    chassisMat,
  );
  tubFloor.position.y = 0.095;
  tubFloor.castShadow = true;
  tubFloor.receiveShadow = true;
  chassis_tub.add(tubFloor);

  // 4 silicone feet (1 InstancedMesh)
  const footGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12));
  const footCoords: Array<[number, number]> = [
    [-1.08, -0.58],
    [1.08, -0.58],
    [-1.08, 0.58],
    [1.08, 0.58],
  ];
  const chassisFeet = new THREE.InstancedMesh(footGeo, matteBlackMat, 4);
  footCoords.forEach(([fx, fz], i) => {
    dummy.position.set(fx, 0.025, fz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    chassisFeet.setMatrixAt(i, dummy.matrix);
  });
  chassisFeet.instanceMatrix.needsUpdate = true;
  chassis_tub.add(chassisFeet);

  // Front, Back, Left, Right walls (creating a real hollow interior cavity!)
  const wallFront = new THREE.Mesh(
    trackGeo(createBeveledBoxGeometry(2.6, 0.66, 0.09, 0.06, 0.012)),
    chassisMat,
  );
  wallFront.position.set(0, 0.44, 0.755);
  wallFront.castShadow = true;
  wallFront.receiveShadow = true;
  chassis_tub.add(wallFront);

  const wallBack = new THREE.Mesh(
    trackGeo(createBeveledBoxGeometry(2.6, 0.66, 0.09, 0.06, 0.012)),
    chassisMat,
  );
  wallBack.position.set(0, 0.44, -0.755);
  wallBack.castShadow = true;
  wallBack.receiveShadow = true;
  chassis_tub.add(wallBack);

  const wallLeft = new THREE.Mesh(
    trackGeo(createBeveledBoxGeometry(0.09, 0.66, 1.54, 0.04, 0.01)),
    chassisMat,
  );
  wallLeft.position.set(-1.255, 0.44, 0);
  wallLeft.castShadow = true;
  chassis_tub.add(wallLeft);

  const wallRight = new THREE.Mesh(
    trackGeo(createBeveledBoxGeometry(0.09, 0.66, 1.54, 0.04, 0.01)),
    chassisMat,
  );
  wallRight.position.set(1.255, 0.44, 0);
  wallRight.castShadow = true;
  chassis_tub.add(wallRight);

  // Dark inner floor liner
  const innerFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.38, 0.02, 1.38)),
    darkMetalMat,
  );
  innerFloor.position.set(0, 0.145, 0);
  chassis_tub.add(innerFloor);

  // Front I/O detail: serial plate, beveled USB-C collars, machined power button, knurled rotary dial, perf intake bar
  const frontPlaqueTex = trackTex(createSerialPlaqueTexture('ZEFA-01', 'Zefa77', true));
  const frontPlaqueMat = trackMat(
    new THREE.MeshStandardMaterial({ map: frontPlaqueTex, roughness: 0.36, metalness: 0.25 }),
  );
  const frontPlaque = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.56, 0.175)),
    frontPlaqueMat,
  );
  frontPlaque.position.set(-0.78, 0.42, 0.804);
  chassis_tub.add(frontPlaque);

  // Tactile Knurled Rotary Encoder Dial with 28 Real Radial Flutes + Recessed Collar + Chamfered Cap
  const dialCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.148, 0.012, 8, 24)),
    darkMetalMat,
  );
  dialCollar.position.set(0.28, 0.42, 0.802);
  chassis_tub.add(dialCollar);

  const dialBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.132, 0.14, 0.062, 24)),
    aluminumMat,
  );
  dialBase.rotation.x = Math.PI / 2;
  dialBase.position.set(0.28, 0.42, 0.822);
  dialBase.castShadow = true;
  chassis_tub.add(dialBase);

  const dialFrontCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.118, 0.132, 0.014, 24)),
    nickelMat,
  );
  dialFrontCap.rotation.x = Math.PI / 2;
  dialFrontCap.position.set(0.28, 0.42, 0.858);
  chassis_tub.add(dialFrontCap);

  // 28 Real radial knurled flutes around encoder circumference (1 InstancedMesh)
  const fluteGeo = trackGeo(new THREE.BoxGeometry(0.01, 0.012, 0.056));
  const fluteCount = 28;
  const dialFlutes = new THREE.InstancedMesh(fluteGeo, darkMetalMat, fluteCount);
  for (let i = 0; i < fluteCount; i++) {
    const angle = (i / fluteCount) * Math.PI * 2;
    dummy.position.set(
      0.28 + Math.cos(angle) * 0.135,
      0.42 + Math.sin(angle) * 0.135,
      0.822,
    );
    dummy.rotation.set(0, 0, angle);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dialFlutes.setMatrixAt(i, dummy.matrix);
  }
  dialFlutes.instanceMatrix.needsUpdate = true;
  chassis_tub.add(dialFlutes);

  const dialIndicator = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.018, 0.054, 0.014)),
    accentMat,
  );
  dialIndicator.position.set(0.28, 0.478, 0.864);
  chassis_tub.add(dialIndicator);

  // Dual USB-C Ports with Metallic Beveled Collars + Dark Slots + Brass Contact Tongues
  const usbcFrontCollarGeo = trackGeo(
    createWindowFrameGeometry(0.118, 0.052, 0.088, 0.03, 0.018, 0.022, 0.013, 0.004, {
      bevelSegments: 1,
      curveSegments: 4,
    }),
  );
  const usbcFrontSlotGeo = trackGeo(new THREE.BoxGeometry(0.086, 0.028, 0.018));
  const usbcFrontTongueGeo = trackGeo(new THREE.BoxGeometry(0.058, 0.006, 0.02));
  [-0.26, -0.09].forEach((ux) => {
    const collar = new THREE.Mesh(usbcFrontCollarGeo, aluminumMat);
    collar.position.set(ux, 0.42, 0.803);
    chassis_tub.add(collar);

    const usb = new THREE.Mesh(usbcFrontSlotGeo, matteBlackMat);
    usb.position.set(ux, 0.42, 0.802);
    chassis_tub.add(usb);

    const tongue = new THREE.Mesh(usbcFrontTongueGeo, brassMat);
    tongue.position.set(ux, 0.42, 0.804);
    chassis_tub.add(tongue);
  });

  // Recessed Machined Power Button Ring with Glowing Concentric Halo
  const pwrBezel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.044, 0.046, 0.014, 18)),
    darkMetalMat,
  );
  pwrBezel.rotation.x = Math.PI / 2;
  pwrBezel.position.set(0.055, 0.42, 0.802);
  chassis_tub.add(pwrBezel);

  const pwrButton = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16)),
    aluminumMat,
  );
  pwrButton.rotation.x = Math.PI / 2;
  pwrButton.position.set(0.055, 0.42, 0.806);
  chassis_tub.add(pwrButton);

  const pwrHalo = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.036, 0.0055, 8, 22)),
    accentMat,
  );
  pwrHalo.position.set(0.055, 0.42, 0.811);
  chassis_tub.add(pwrHalo);

  // Micro-Perforated Front Intake Bar on right front faceplate (48 instanced vents = 1 draw call)
  const intakeFrame = new THREE.Mesh(
    trackGeo(
      createWindowFrameGeometry(0.58, 0.175, 0.54, 0.135, 0.012, 0.02, 0.012, 0.003, {
        bevelSegments: 1,
        curveSegments: 3,
      }),
    ),
    darkMetalMat,
  );
  intakeFrame.position.set(0.84, 0.42, 0.803);
  chassis_tub.add(intakeFrame);

  const perfDotGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.014, 8));
  const perfGrid = new THREE.InstancedMesh(perfDotGeo, matteBlackMat, 48);
  let pIdx = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 12; col++) {
      dummy.position.set(0.605 + col * 0.0425, 0.372 + row * 0.032, 0.802);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      perfGrid.setMatrixAt(pIdx++, dummy.matrix);
    }
  }
  perfGrid.instanceMatrix.needsUpdate = true;
  chassis_tub.add(perfGrid);

  // Side ventilation louver slots (1 InstancedMesh instead of 6 draw calls)
  const louverGeo = trackGeo(new THREE.BoxGeometry(0.02, 0.024, 0.54));
  const sideLouvers = new THREE.InstancedMesh(louverGeo, darkMetalMat, 6);
  for (let i = 0; i < 6; i++) {
    dummy.position.set(1.302, 0.28 + i * 0.056, -0.08);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sideLouvers.setMatrixAt(i, dummy.matrix);
  }
  sideLouvers.instanceMatrix.needsUpdate = true;
  chassis_tub.add(sideLouvers);

  // Rear 80mm Exhaust Fan mounted inside rear right wall + Concentric Exterior Finger-Guard Grille
  const exhaustHousing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.56, 0.56, 0.08)),
    matteBlackMat,
  );
  exhaustHousing.position.set(0.84, 0.44, -0.66);
  chassis_tub.add(exhaustHousing);

  const exhaustRotor = createFanRotor(0.24, aluminumMat, aluminumMat, trackGeo);
  exhaustRotor.position.set(0.84, 0.44, -0.65);
  exhaustRotor.userData.spinDir = 1;
  exhaustRotor.userData.spinBase = 2.4;
  chassis_tub.add(exhaustRotor);
  spinningFans.push(exhaustRotor);

  // Concentric Rear Fan Finger-Guard Grille on outer face of wallBack
  const exhaustCutoutBack = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.252, 0.252, 0.012, 24)),
    matteBlackMat,
  );
  exhaustCutoutBack.rotation.x = Math.PI / 2;
  exhaustCutoutBack.position.set(0.84, 0.44, -0.801);
  chassis_tub.add(exhaustCutoutBack);

  [0.075, 0.132, 0.19, 0.246].forEach((r) => {
    const grilleRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(r, 0.0065, 6, 28)),
      nickelMat,
    );
    grilleRing.position.set(0.84, 0.44, -0.81);
    chassis_tub.add(grilleRing);
  });

  // 4 Radial Grille Struts + 4 Corner Fan Mounting Screws (2 InstancedMeshes)
  const strutGeo = trackGeo(new THREE.BoxGeometry(0.52, 0.012, 0.01));
  const grilleStruts = new THREE.InstancedMesh(strutGeo, nickelMat, 2);
  for (let i = 0; i < 2; i++) {
    dummy.position.set(0.84, 0.44, -0.812);
    dummy.rotation.set(0, 0, Math.PI / 4 + i * (Math.PI / 2));
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    grilleStruts.setMatrixAt(i, dummy.matrix);
  }
  grilleStruts.instanceMatrix.needsUpdate = true;
  chassis_tub.add(grilleStruts);

  const fanScrewGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 8));
  const fanScrews = new THREE.InstancedMesh(fanScrewGeo, darkMetalMat, 4);
  const fanScrewOffsets: Array<[number, number]> = [
    [-0.22, -0.22],
    [0.22, -0.22],
    [-0.22, 0.22],
    [0.22, 0.22],
  ];
  fanScrewOffsets.forEach(([ox, oy], i) => {
    dummy.position.set(0.84 + ox, 0.44 + oy, -0.806);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    fanScrews.setMatrixAt(i, dummy.matrix);
  });
  fanScrews.instanceMatrix.needsUpdate = true;
  chassis_tub.add(fanScrews);

  // Rear I/O Cutout Bay on outer left rear wall (Ethernet, DP/HDMI, 4 USB-A, 3 audio jacks)
  const rearChassisIoBezel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.76, 0.23, 0.014)),
    darkMetalMat,
  );
  rearChassisIoBezel.position.set(-0.68, 0.44, -0.803);
  chassis_tub.add(rearChassisIoBezel);

  const rearChassisPorts = new THREE.InstancedMesh(ioPortGeo, matteBlackMat, 8);
  const rearPortSpecs: Array<[number, number, number, number]> = [
    [-0.96, 0.44, 0.09, 0.085], // RJ45 Ethernet
    [-0.82, 0.48, 0.095, 0.036], // DisplayPort
    [-0.82, 0.40, 0.095, 0.036], // HDMI
    [-0.68, 0.48, 0.082, 0.032], // USB-A 1
    [-0.68, 0.40, 0.082, 0.032], // USB-A 2
    [-0.56, 0.48, 0.082, 0.032], // USB-A 3
    [-0.56, 0.40, 0.082, 0.032], // USB-A 4
    [-0.43, 0.44, 0.072, 0.028], // USB-C rear
  ];
  rearPortSpecs.forEach(([px, py, sx, sy], idx) => {
    dummy.position.set(px, py, -0.808);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sx, sy, 1);
    dummy.updateMatrix();
    rearChassisPorts.setMatrixAt(idx, dummy.matrix);
  });
  rearChassisPorts.instanceMatrix.needsUpdate = true;
  chassis_tub.add(rearChassisPorts);

  // Rear exterior brass SMA bulkhead stub (bridges wallBack to exterior rf_antenna)
  const smaBulkhead = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.09, 8)),
    brassMat,
  );
  smaBulkhead.rotation.x = Math.PI / 2;
  smaBulkhead.position.set(1.06, 0.54, -0.82);
  chassis_tub.add(smaBulkhead);

  const smaFlange = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.025, 6)),
    brassMat,
  );
  smaFlange.rotation.x = Math.PI / 2;
  smaFlange.position.set(1.06, 0.54, -0.805);
  chassis_tub.add(smaFlange);

  // Recessed rear IEC power inlet boot on wallBack outer face + 3 brass prong blades
  const iecBoot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.13, 0.04)),
    matteBlackMat,
  );
  iecBoot.position.set(0.96, 0.24, -0.805);
  chassis_tub.add(iecBoot);

  const iecProngGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.028, 0.026));
  const iecProngs = new THREE.InstancedMesh(iecProngGeo, brassMat, 3);
  const prongPos: Array<[number, number]> = [
    [0.92, 0.22],
    [1.00, 0.22],
    [0.96, 0.265],
  ];
  prongPos.forEach(([px, py], i) => {
    dummy.position.set(px, py, -0.822);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    iecProngs.setMatrixAt(i, dummy.matrix);
  });
  iecProngs.instanceMatrix.needsUpdate = true;
  chassis_tub.add(iecProngs);
  root.add(chassis_tub);

  // Smoked tempered-glass top lid with perimeter anodized bezel + crisp titanium edge trim & internal cyan micro-LED
  const glass_panel = new THREE.Group();
  glass_panel.name = 'glass_panel';

  const glassSheet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.44, 0.028, 1.44)),
    glassMat,
  );
  glass_panel.add(glassSheet);

  const glassFrame = new THREE.Mesh(
    trackGeo(createWindowFrameGeometry(2.56, 1.56, 2.3, 1.3, 0.042, 0.075, 0.038, 0.009)),
    darkTitaniumMat,
  );
  glassFrame.rotation.x = Math.PI / 2;
  glass_panel.add(glassFrame);

  // Subtle internal cyan accent micro-LED bar recessed along front inner lip of glass lid
  const chassisLedBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.78, 0.012, 0.016)),
    cyanStripMat,
  );
  chassisLedBar.position.set(0, -0.02, 0.655);
  glass_panel.add(chassisLedBar);
  root.add(glass_panel);

  // Compact GaN PSU block + ventilation slots + modular connector sockets + braided cables
  const psu_block = new THREE.Group();
  psu_block.name = 'psu_block';
  const psuBody = new THREE.Mesh(
    trackGeo(createBeveledBoxGeometry(0.54, 0.36, 0.38, 0.04, 0.012)),
    aluminumMat,
  );
  psuBody.castShadow = true;
  psu_block.add(psuBody);

  // Recessed dark ventilation slots on top & front faces of GaN PSU (1 InstancedMesh, 12 slots)
  const psuVentGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.012, 0.02));
  const psuVents = new THREE.InstancedMesh(psuVentGeo, darkMetalMat, 12);
  for (let i = 0; i < 6; i++) {
    // 6 top vents
    dummy.position.set(0.05, 0.181, -0.11 + i * 0.044);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    psuVents.setMatrixAt(i, dummy.matrix);

    // 6 front vents
    dummy.position.set(0.05, -0.09 + i * 0.036, 0.191);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.scale.set(0.88, 1, 1);
    dummy.updateMatrix();
    psuVents.setMatrixAt(6 + i, dummy.matrix);
  }
  psuVents.instanceMatrix.needsUpdate = true;
  psu_block.add(psuVents);

  // 4 Molded Modular Cable Connector Sockets where braided cables exit -X face (1 InstancedMesh)
  const psuSocketGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.044, 0.044));
  const psuSockets = new THREE.InstancedMesh(psuSocketGeo, matteBlackMat, 4);
  for (let i = 0; i < 4; i++) {
    const cy = -0.05 + i * 0.035;
    const cz = -0.07 + i * 0.045;
    dummy.position.set(-0.272, cy, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    psuSockets.setMatrixAt(i, dummy.matrix);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.275, cy, cz),
      new THREE.Vector3(-0.33, -0.09 + i * 0.03, -0.04 + i * 0.042),
      new THREE.Vector3(-0.36, -0.15, -0.02 + i * 0.035),
    ]);
    const wire = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 10, 0.014, 6, false)),
      i === 0 ? accentMat : matteBlackMat,
    );
    psu_block.add(wire);
  }
  psuSockets.instanceMatrix.needsUpdate = true;
  psu_block.add(psuSockets);
  root.add(psu_block);

  // Finned NVMe Neural Storage Blade with Machined Heatsink Fin Grooves (clears glass lid cleanly)
  const nvme_blade = new THREE.Group();
  nvme_blade.name = 'nvme_blade';
  const nvmeBody = new THREE.Mesh(
    trackGeo(createBeveledBoxGeometry(0.36, 0.42, 0.068, 0.04, 0.01)),
    darkMetalMat,
  );
  nvmeBody.castShadow = true;
  nvme_blade.add(nvmeBody);

  // 14 Machined Aluminum Heatsink Fin Ribs across front & back faces (1 InstancedMesh)
  const nvmeFinGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.34, 0.012));
  const nvmeFins = new THREE.InstancedMesh(nvmeFinGeo, aluminumMat, 14);
  let nfIdx = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      dummy.position.set(-0.12 + i * 0.04, 0, side * 0.036);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      nvmeFins.setMatrixAt(nfIdx++, dummy.matrix);
    }
  }
  nvmeFins.instanceMatrix.needsUpdate = true;
  nvme_blade.add(nvmeFins);

  // 2 Tiny Brass Heatsink Retention Screws on upper shoulder
  const nvmeScrewGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.082, 8));
  const nvmeScrews = new THREE.InstancedMesh(nvmeScrewGeo, brassMat, 2);
  [-0.135, 0.135].forEach((nx, i) => {
    dummy.position.set(nx, 0.165, 0);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    nvmeScrews.setMatrixAt(i, dummy.matrix);
  });
  nvmeScrews.instanceMatrix.needsUpdate = true;
  nvme_blade.add(nvmeScrews);

  const nvmeTab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.06, 0.028)),
    accentMat,
  );
  nvmeTab.position.y = 0.235;
  nvme_blade.add(nvmeTab);

  // Split M.2 Gold Contact Finger Edge (with realistic key-M notch)
  const nvmeGoldLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.175, 0.055, 0.032)),
    brassMat,
  );
  nvmeGoldLeft.position.set(-0.042, -0.23, 0);
  nvme_blade.add(nvmeGoldLeft);

  const nvmeGoldRight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.055, 0.032)),
    brassMat,
  );
  nvmeGoldRight.position.set(0.10, -0.23, 0);
  nvme_blade.add(nvmeGoldRight);
  root.add(nvme_blade);

  // 8 Precision Dark-Titanium Hex-Socket Thumbscrews (1 InstancedMesh — sleek dark anodized finish!)
  const screwGeo = trackGeo(createHexScrewGeometry());
  const screwsMesh = new THREE.InstancedMesh(screwGeo, darkTitaniumMat, 8);
  screwsMesh.castShadow = true;

  const quatBezel = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.05, 0, 0));
  const bezelAxis = new THREE.Vector3(0, Math.sin(0.05), Math.cos(0.05));
  const quatY = new THREE.Quaternion();
  const screwBaseTransforms = [
    // 4 Monitor Bezel corner screws (recessed cleanly on sleek 3.08x1.88 bezel)
    { pos: new THREE.Vector3(-1.45, 3.29, -0.535), axis: bezelAxis.clone(), quat: quatBezel.clone() },
    { pos: new THREE.Vector3(1.45, 3.29, -0.535), axis: bezelAxis.clone(), quat: quatBezel.clone() },
    { pos: new THREE.Vector3(-1.45, 1.59, -0.451), axis: bezelAxis.clone(), quat: quatBezel.clone() },
    { pos: new THREE.Vector3(1.45, 1.59, -0.451), axis: bezelAxis.clone(), quat: quatBezel.clone() },
    // 4 Glass Top Lid corner screws (shifted -0.33 Z for spaced chassis, keeping y = 0.795)
    { pos: new THREE.Vector3(-1.21, 0.795, -1.29), axis: new THREE.Vector3(0, 1, 0), quat: quatY.clone() },
    { pos: new THREE.Vector3(1.21, 0.795, -1.29), axis: new THREE.Vector3(0, 1, 0), quat: quatY.clone() },
    { pos: new THREE.Vector3(-1.21, 0.795, 0.13), axis: new THREE.Vector3(0, 1, 0), quat: quatY.clone() },
    { pos: new THREE.Vector3(1.21, 0.795, 0.13), axis: new THREE.Vector3(0, 1, 0), quat: quatY.clone() },
  ];
  root.add(screwsMesh);

  // Braided Power Cable sweeping gracefully backward into studio depth (never poking off right edge!)
  const power_cable = new THREE.Group();
  power_cable.name = 'power_cable';
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.96, 0.24, -1.39),
    new THREE.Vector3(1.18, 0.09, -1.78),
    new THREE.Vector3(1.52, 0.036, -2.35),
    new THREE.Vector3(1.88, 0.036, -3.2),
    new THREE.Vector3(2.12, 0.036, -4.4),
  ]);
  const powerCableMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#181A1F',
      roughness: 0.76,
      metalness: 0.08,
      transparent: true,
      opacity: 1,
    }),
  );
  const cableMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(cableCurve, 24, 0.036, 8, false)),
    powerCableMaterial,
  );
  cableMesh.castShadow = true;
  power_cable.add(cableMesh);

  // Molded IEC plug strain-relief collar seated cleanly at rear chassis boot (fades in sync via powerCableMaterial)
  const cablePlugBoot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.1, 0.09)),
    powerCableMaterial,
  );
  cablePlugBoot.position.set(0.96, 0.24, -1.41);
  power_cable.add(cablePlugBoot);
  root.add(power_cable);

  return {
    root,
    parts: {
      display_module,
      motherboard_module,
      gpu_module,
      rf_module,
      keyboard_module,
      monitor_front_bezel,
      monitor_back_shell,
      chassis_tub,
      glass_panel,
      psu_block,
      nvme_blade,
      rf_antenna,
      power_cable,
    },
    interactiveHitboxes,
    hoverHighlights,
    spinningFans,
    screwsMesh,
    screwBaseTransforms,
    screenMaterial,
    screenQuadMesh,
    txLedMaterial,
    keyboard,
    powerCableMaterial,
    dispose: () => {
      chassisTex.dispose();
      pcbSet.dispose();
      keyboard.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
