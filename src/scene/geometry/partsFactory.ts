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
} from '../textures/proceduralPbr';
import {
  createBeveledBoxGeometry,
  createFanRotor,
  createHexScrewGeometry,
  createWindowFrameGeometry,
} from './primitives';
import { createMechanicalKeyboard } from './keyboardMesh';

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

  const siliconDieMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1D1F24',
      roughness: 0.42,
      metalness: 0.24,
    }),
  );

  // Fast smoked glass without extra refraction render pass (0% extra GPU overhead)
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#171B22',
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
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

    // Crisp CAD signal-amber perimeter highlight frame shown only while hovered
    const edgesGeo = trackGeo(new THREE.EdgesGeometry(boxGeo));
    const lineMat = trackMat(
      new THREE.LineBasicMaterial({
        color: palette.accentPrimary,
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

  // 4 brass corner mounting ears
  const earGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.018));
  const earPositions: Array<[number, number]> = [
    [-1.49, 0.86],
    [1.49, 0.86],
    [-1.49, -0.86],
    [1.49, -0.86],
  ];
  earPositions.forEach(([ex, ey]) => {
    const ear = new THREE.Mesh(earGeo, brassMat);
    ear.position.set(ex, ey, 0);
    display_module.add(ear);
  });

  // Bottom T-CON driver strip + kapton FPC ribbon (recessed cleanly behind bezel chin)
  const tconGeo = trackGeo(new THREE.BoxGeometry(1.5, 0.08, 0.018));
  const tcon = new THREE.Mesh(tconGeo, brassMat);
  tcon.position.set(0, -0.89, -0.024);
  display_module.add(tcon);

  // Active OLED glass quad (anti-glare matte carbon coating)
  const screenMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: screenTexture ? 0xffffff : 0x0d0e11,
      map: screenTexture ?? undefined,
      emissive: new THREE.Color(screenTexture ? '#ffffff' : '#18140d'),
      emissiveMap: screenTexture ?? undefined,
      emissiveIntensity: screenTexture ? 0.96 : 0.2,
      roughness: 0.62,
      metalness: 0.0,
    }),
  );
  const screenQuadGeo = trackGeo(new THREE.PlaneGeometry(2.84, 1.66));
  const screenQuadMesh = new THREE.Mesh(screenQuadGeo, screenMaterial);
  screenQuadMesh.position.z = 0.015;
  display_module.add(screenQuadMesh);

  attachInteractiveBounds(display_module, 'display_module', 'foxback', 0.3, [3.16, 1.94, 0.24]);
  root.add(display_module);

  // ═══════════════════════════════════════════════════════════════════
  // 2. MONITOR FRONT BEZEL & REAR CNC SHELL + CANTILEVER STAND
  // ═══════════════════════════════════════════════════════════════════
  const monitor_front_bezel = new THREE.Group();
  monitor_front_bezel.name = 'monitor_front_bezel';

  const bezelGeo = trackGeo(
    createWindowFrameGeometry(3.22, 2.02, 2.86, 1.68, 0.088, 0.13, 0.07, 0.022),
  );
  const bezelMesh = new THREE.Mesh(bezelGeo, chassisMat);
  bezelMesh.castShadow = true;
  bezelMesh.receiveShadow = true;
  monitor_front_bezel.add(bezelMesh);

  // Hairline anodized aluminum inner trim bezel
  const trimGeo = trackGeo(
    createWindowFrameGeometry(2.94, 1.76, 2.84, 1.66, 0.03, 0.09, 0.06, 0.008),
  );
  const trimMesh = new THREE.Mesh(trimGeo, aluminumMat);
  trimMesh.position.z = 0.038;
  monitor_front_bezel.add(trimMesh);

  // Top sensor camera pill
  const camGeo = trackGeo(new THREE.CapsuleGeometry(0.018, 0.09, 4, 8));
  const camPill = new THREE.Mesh(camGeo, darkMetalMat);
  camPill.rotation.z = Math.PI / 2;
  camPill.position.set(0, 0.92, 0.044);
  monitor_front_bezel.add(camPill);

  // Subtle status LED on bezel bottom right
  const dispLedGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 10));
  const dispLed = new THREE.Mesh(dispLedGeo, accentMat);
  dispLed.rotation.x = Math.PI / 2;
  dispLed.position.set(1.24, -0.92, 0.042);
  monitor_front_bezel.add(dispLed);
  root.add(monitor_front_bezel);

  // Monitor back shell + collision-free machined aluminum rear L-stand
  const monitor_back_shell = new THREE.Group();
  monitor_back_shell.name = 'monitor_back_shell';

  const backShellGeo = trackGeo(createBeveledBoxGeometry(3.22, 2.02, 0.2, 0.13, 0.03));
  const backShellMesh = new THREE.Mesh(backShellGeo, chassisMat);
  backShellMesh.castShadow = true;
  backShellMesh.receiveShadow = true;
  monitor_back_shell.add(backShellMesh);

  // Rear cooling vent ribs
  const ventGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.56, 0.03));
  for (let i = -6; i <= 6; i++) {
    const vent = new THREE.Mesh(ventGeo, darkMetalMat);
    vent.position.set(i * 0.09, 0.48, -0.098);
    monitor_back_shell.add(vent);
  }

  // VESA tilt hub + anodized aluminum hinge barrel pins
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

  // Rear horizontal CNC cantilever bridge clearing well behind chassis rear wall
  const armBridgeGeo = trackGeo(createBeveledBoxGeometry(0.34, 0.13, 0.66, 0.04, 0.012));
  const armBridge = new THREE.Mesh(armBridgeGeo, aluminumMat);
  armBridge.position.set(0, -0.04, -0.5);
  armBridge.castShadow = true;
  armBridge.receiveShadow = true;
  monitor_back_shell.add(armBridge);

  // Vertical machined aluminum spine dropping cleanly behind chassis wallBack (world Z[-1.19, -1.09])
  const armSpineGeo = trackGeo(createBeveledBoxGeometry(0.36, 2.1, 0.1, 0.04, 0.014));
  const armSpine = new THREE.Mesh(armSpineGeo, aluminumMat);
  armSpine.position.set(0, -1.031, -0.857);
  armSpine.rotation.x = 0.05;
  armSpine.castShadow = true;
  armSpine.receiveShadow = true;
  monitor_back_shell.add(armSpine);

  // Weighted machined aluminum base foot resting flush on desk floor (world Y[0.000, 0.056])
  const armFootGeo = trackGeo(createBeveledBoxGeometry(1.26, 0.056, 0.34, 0.05, 0.012));
  const armFoot = new THREE.Mesh(armFootGeo, aluminumMat);
  armFoot.position.set(0, -2.096, -1.02);
  armFoot.rotation.x = 0.05;
  armFoot.castShadow = true;
  armFoot.receiveShadow = true;
  monitor_back_shell.add(armFoot);

  // Rear chassis docking gusset (2mm precision seam behind chassis wallBack)
  const armClampGeo = trackGeo(createBeveledBoxGeometry(0.44, 0.24, 0.048, 0.03, 0.008));
  const armClamp = new THREE.Mesh(armClampGeo, darkMetalMat);
  armClamp.position.set(0, -1.694, -0.826);
  armClamp.rotation.x = 0.05;
  monitor_back_shell.add(armClamp);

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

  // Central brushed aluminum CPU IHS with Lynxpace laser etch
  const cpuTex = trackTex(createCpuIhsTexture());
  const cpuTopMat = trackMat(
    new THREE.MeshStandardMaterial({ map: cpuTex, roughness: 0.28, metalness: 0.72 }),
  );
  const cpuBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.54, 0.04, 0.54)),
    siliconDieMat,
  );
  cpuBase.position.set(0, 0.04, -0.06);
  motherboard_module.add(cpuBase);

  const cpuIhs = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.075, 0.46)), [
    aluminumMat,
    aluminumMat,
    cpuTopMat,
    aluminumMat,
    aluminumMat,
    aluminumMat,
  ]);
  cpuIhs.position.set(0, 0.078, -0.06);
  cpuIhs.castShadow = true;
  motherboard_module.add(cpuIhs);

  // 2 Slotted DDR5 RAM DIMMs to the right of CPU
  const ramGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.15, 0.64));
  [0.44, 0.55].forEach((rx) => {
    const dimm = new THREE.Mesh(ramGeo, darkMetalMat);
    dimm.position.set(rx, 0.095, -0.06);
    dimm.castShadow = true;
    motherboard_module.add(dimm);

    const bar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.057, 0.022, 0.62)),
      accentMat,
    );
    bar.position.set(rx, 0.175, -0.06);
    motherboard_module.add(bar);
  });

  // Left VRM finned heatsink
  const vrmBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.2, 0.12, 0.52)),
    matteBlackMat,
  );
  vrmBase.position.set(-0.54, 0.08, -0.14);
  vrmBase.castShadow = true;
  motherboard_module.add(vrmBase);

  // CMOS coin cell battery + brass retainer clip
  const cmos = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.036, 16)),
    aluminumMat,
  );
  cmos.position.set(-0.52, 0.038, 0.25);
  motherboard_module.add(cmos);
  const clip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.014, 0.03)), brassMat);
  clip.position.set(-0.52, 0.058, 0.25);
  clip.rotation.y = 0.55;
  motherboard_module.add(clip);

  // 3 Front labeled warm-bone I/O connector sockets (CLAUDE, CODEX, GEMINI)
  const socketShellMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#EFECE5', roughness: 0.44, metalness: 0.04 }),
  );
  const socketGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.1, 0.14));
  const pinRowGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.05, 0.05));
  [-0.46, 0, 0.46].forEach((sx) => {
    const sock = new THREE.Mesh(socketGeo, socketShellMat);
    sock.position.set(sx, 0.07, 0.52);
    sock.castShadow = true;
    motherboard_module.add(sock);

    const pins = new THREE.Mesh(pinRowGeo, brassMat);
    pins.position.set(sx, 0.085, 0.52);
    motherboard_module.add(pins);
  });

  // Instanced SMD capacitors (1 draw call)
  const capCylGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.072, 10));
  const smdPositions: Array<[number, number]> = [
    [-0.36, -0.34], [-0.36, -0.22], [-0.36, -0.1], [-0.36, 0.02], [-0.36, 0.14],
    [-0.66, 0.12], [-0.66, 0.28], [0.32, -0.42], [0.42, -0.42], [0.68, 0.22],
    [0.68, 0.34], [0.34, 0.32], [-0.24, 0.34], [0.16, -0.44], [-0.14, -0.44],
  ];
  const smdCaps = new THREE.InstancedMesh(capCylGeo, aluminumMat, smdPositions.length);
  const dummy = new THREE.Object3D();
  smdPositions.forEach(([cx, cz], i) => {
    dummy.position.set(cx, 0.055, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    smdCaps.setMatrixAt(i, dummy.matrix);
  });
  smdCaps.instanceMatrix.needsUpdate = true;
  motherboard_module.add(smdCaps);

  // 4 Brass M3 corner mounting standoffs
  const standoffGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.052, 6));
  const standoffCorners: Array<[number, number]> = [
    [-0.71, -0.58],
    [0.71, -0.58],
    [-0.71, 0.58],
    [0.71, 0.58],
  ];
  standoffCorners.forEach(([sx, sz]) => {
    const st = new THREE.Mesh(standoffGeo, brassMat);
    st.position.set(sx, 0.008, sz);
    motherboard_module.add(st);
  });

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

  // Twin recessed circular fan bays + live spinning 7-blade axial rotors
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

  // Signal amber light bar along GPU front edge
  const gpuLedBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.38, 0.026, 0.02)),
    accentMat,
  );
  gpuLedBar.position.set(0, 0.03, 0.422);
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
    new THREE.MeshStandardMaterial({ map: rfPcbTex, roughness: 0.48, metalness: 0.28 }),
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

  // Stamped brushed-nickel EMI shield can
  const rfShieldTex = trackTex(createRfShieldTexture());
  const rfShieldTopMat = trackMat(
    new THREE.MeshStandardMaterial({ map: rfShieldTex, roughness: 0.26, metalness: 0.76 }),
  );
  const shieldCan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.08, 0.44)), [
    aluminumMat,
    aluminumMat,
    rfShieldTopMat,
    aluminumMat,
    aluminumMat,
    aluminumMat,
  ]);
  shieldCan.position.set(0, 0.056, 0.04);
  shieldCan.castShadow = true;
  rf_module.add(shieldCan);

  // Pulsing TX/RX LED (warm amber signal)
  const txLedMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.accentPrimary,
      emissive: new THREE.Color(palette.accentGlow),
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
  );
  const txLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.03, 0.03)), txLedMaterial);
  txLed.position.set(0.22, 0.03, 0.3);
  rf_module.add(txLed);

  // Brass SMA coaxial bulkhead nut
  const smaNut = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.09, 6)),
    brassMat,
  );
  smaNut.position.set(0.2, 0.06, -0.38);
  rf_module.add(smaNut);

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

  const antRod = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.034, 1.48, 10)),
    aluminumMat,
  );
  antRod.position.y = 0.84;
  antRod.castShadow = true;
  rf_antenna.add(antRod);

  const antTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 10, 10)), accentMat);
  antTip.position.y = 1.6;
  rf_antenna.add(antTip);
  root.add(rf_antenna);

  // ═══════════════════════════════════════════════════════════════════
  // 6. 65% MECHANICAL CONTROL DECK (-> Vocab AI)
  // ═══════════════════════════════════════════════════════════════════
  const keyboard = createMechanicalKeyboard(palette, chassisMat, darkMetalMat, brassMat);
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

  // 4 silicone feet
  const footGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12));
  const footCoords: Array<[number, number]> = [
    [-1.08, -0.58],
    [1.08, -0.58],
    [-1.08, 0.58],
    [1.08, 0.58],
  ];
  footCoords.forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, matteBlackMat);
    foot.position.set(fx, 0.025, fz);
    chassis_tub.add(foot);
  });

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

  // Front I/O detail: serial plate, dual USB-C, knurled rotary dial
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

  // Tactile knurled rotary encoder dial
  const dialBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.135, 0.145, 0.06, 20)),
    aluminumMat,
  );
  dialBase.rotation.x = Math.PI / 2;
  dialBase.position.set(0.28, 0.42, 0.82);
  dialBase.castShadow = true;
  chassis_tub.add(dialBase);

  const dialIndicator = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.022, 0.06, 0.02)),
    accentMat,
  );
  dialIndicator.position.set(0.28, 0.48, 0.855);
  chassis_tub.add(dialIndicator);

  // Dual USB-C recessed slots + power LED
  [-0.22, -0.06].forEach((ux) => {
    const usb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.09, 0.036, 0.02)),
      matteBlackMat,
    );
    usb.position.set(ux, 0.42, 0.802);
    chassis_tub.add(usb);
  });

  const pwrLed = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 10)),
    accentMat,
  );
  pwrLed.rotation.x = Math.PI / 2;
  pwrLed.position.set(0.06, 0.42, 0.803);
  chassis_tub.add(pwrLed);

  // Side ventilation louver slots (right side visible in hero 3/4 view)
  const louverGeo = trackGeo(new THREE.BoxGeometry(0.02, 0.024, 0.54));
  for (let i = 0; i < 6; i++) {
    const slot = new THREE.Mesh(louverGeo, darkMetalMat);
    slot.position.set(1.302, 0.28 + i * 0.056, -0.08);
    chassis_tub.add(slot);
  }

  // Rear 80mm Exhaust Fan mounted inside rear right wall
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

  // Recessed rear IEC power inlet boot on wallBack outer face
  const iecBoot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.13, 0.04)),
    matteBlackMat,
  );
  iecBoot.position.set(0.96, 0.24, -0.805);
  chassis_tub.add(iecBoot);
  root.add(chassis_tub);

  // Smoked tempered-glass top lid with perimeter anodized bezel
  const glass_panel = new THREE.Group();
  glass_panel.name = 'glass_panel';

  const glassSheet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.44, 0.03, 1.44)),
    glassMat,
  );
  glass_panel.add(glassSheet);

  const glassFrame = new THREE.Mesh(
    trackGeo(createWindowFrameGeometry(2.54, 1.54, 2.28, 1.28, 0.042, 0.08, 0.04, 0.01)),
    darkMetalMat,
  );
  glassFrame.rotation.x = Math.PI / 2;
  glass_panel.add(glassFrame);
  root.add(glass_panel);

  // Compact GaN PSU block + braided cables (clears motherboard & floor cleanly)
  const psu_block = new THREE.Group();
  psu_block.name = 'psu_block';
  const psuBody = new THREE.Mesh(
    trackGeo(createBeveledBoxGeometry(0.54, 0.36, 0.38, 0.04, 0.012)),
    aluminumMat,
  );
  psuBody.castShadow = true;
  psu_block.add(psuBody);
  for (let i = 0; i < 4; i++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.27, -0.05 + i * 0.035, -0.07 + i * 0.045),
      new THREE.Vector3(-0.33, -0.09 + i * 0.03, -0.04 + i * 0.042),
      new THREE.Vector3(-0.36, -0.15, -0.02 + i * 0.035),
    ]);
    const wire = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 10, 0.014, 6, false)),
      i === 0 ? accentMat : matteBlackMat,
    );
    psu_block.add(wire);
  }
  root.add(psu_block);

  // Finned NVMe Neural Storage Blade (clears glass lid cleanly)
  const nvme_blade = new THREE.Group();
  nvme_blade.name = 'nvme_blade';
  const nvmeBody = new THREE.Mesh(
    trackGeo(createBeveledBoxGeometry(0.36, 0.42, 0.07, 0.04, 0.01)),
    darkMetalMat,
  );
  nvmeBody.castShadow = true;
  nvme_blade.add(nvmeBody);

  const nvmeTab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.06, 0.028)),
    accentMat,
  );
  nvmeTab.position.y = 0.235;
  nvme_blade.add(nvmeTab);

  const nvmeGold = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.26, 0.055, 0.036)),
    brassMat,
  );
  nvmeGold.position.y = -0.23;
  nvme_blade.add(nvmeGold);
  root.add(nvme_blade);

  // 8 Hex-Socket Thumbscrews (1 InstancedMesh — tilted flush on bezel & centered on glass rail)
  const screwGeo = trackGeo(createHexScrewGeometry());
  const screwsMesh = new THREE.InstancedMesh(screwGeo, aluminumMat, 8);
  screwsMesh.castShadow = true;

  const quatBezel = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.05, 0, 0));
  const bezelAxis = new THREE.Vector3(0, Math.sin(0.05), Math.cos(0.05));
  const quatY = new THREE.Quaternion();
  const screwBaseTransforms = [
    // 4 Monitor Bezel corner screws (exact flush extraction along tilted bezel normal)
    { pos: new THREE.Vector3(-1.5, 3.08, -0.208), axis: bezelAxis.clone(), quat: quatBezel.clone() },
    { pos: new THREE.Vector3(1.5, 3.08, -0.208), axis: bezelAxis.clone(), quat: quatBezel.clone() },
    { pos: new THREE.Vector3(-1.5, 1.282, -0.118), axis: bezelAxis.clone(), quat: quatBezel.clone() },
    { pos: new THREE.Vector3(1.5, 1.282, -0.118), axis: bezelAxis.clone(), quat: quatBezel.clone() },
    // 4 Glass Top Lid corner screws (centered in bezel frame rail, +Y extraction)
    { pos: new THREE.Vector3(-1.205, 0.795, -0.955), axis: new THREE.Vector3(0, 1, 0), quat: quatY.clone() },
    { pos: new THREE.Vector3(1.205, 0.795, -0.955), axis: new THREE.Vector3(0, 1, 0), quat: quatY.clone() },
    { pos: new THREE.Vector3(-1.205, 0.795, 0.455), axis: new THREE.Vector3(0, 1, 0), quat: quatY.clone() },
    { pos: new THREE.Vector3(1.205, 0.795, 0.455), axis: new THREE.Vector3(0, 1, 0), quat: quatY.clone() },
  ];
  root.add(screwsMesh);

  // Braided Power Cable exiting rear IEC boot & resting tangent to desk floor (y = 0.036)
  const power_cable = new THREE.Group();
  power_cable.name = 'power_cable';
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.96, 0.24, -1.06),
    new THREE.Vector3(1.38, 0.1, -1.12),
    new THREE.Vector3(2.05, 0.036, -0.92),
    new THREE.Vector3(3.4, 0.036, -0.62),
    new THREE.Vector3(5.8, 0.036, -0.45),
    new THREE.Vector3(7.5, 0.036, -0.38),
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
