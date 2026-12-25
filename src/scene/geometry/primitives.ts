import * as THREE from 'three';

/** Creates a 2D rounded rectangle Shape centered at (0,0) */
export function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const radius = Math.min(r, hw * 0.9, hh * 0.9);

  shape.moveTo(-hw + radius, -hh);
  shape.lineTo(hw - radius, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  shape.lineTo(hw, hh - radius);
  shape.quadraticCurveTo(hw, hh, hw - radius, hh);
  shape.lineTo(-hw + radius, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  shape.lineTo(-hw, -hh + radius);
  shape.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);
  return shape;
}

export interface BevelSegmentOptions {
  bevelSegments?: number;
  curveSegments?: number;
}

/** Creates a centered beveled rounded box using ExtrudeGeometry */
export function createBeveledBoxGeometry(
  w: number,
  h: number,
  d: number,
  cornerRadius: number,
  bevel = 0.02,
  opts?: BevelSegmentOptions,
): THREE.ExtrudeGeometry {
  const innerD = Math.max(0.005, d - bevel * 2);
  const shape = createRoundedRectShape(w - bevel * 2, h - bevel * 2, cornerRadius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: opts?.bevelSegments ?? 2,
    curveSegments: opts?.curveSegments ?? 6,
  });
  geo.center();
  return geo;
}

/** Creates a hollow perimeter frame (monitor bezel or GPU shroud cutout) */
export function createWindowFrameGeometry(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  depth: number,
  outerR: number,
  innerR: number,
  bevel = 0.018,
  opts?: BevelSegmentOptions,
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(outerW - bevel * 2, outerH - bevel * 2, outerR);
  const hole = new THREE.Path();
  const hw = innerW / 2;
  const hh = innerH / 2;
  const r = Math.min(innerR, hw * 0.9, hh * 0.9);
  hole.moveTo(-hw + r, -hh);
  hole.lineTo(hw - r, -hh);
  hole.quadraticCurveTo(hw, -hh, hw, -hh + r);
  hole.lineTo(hw, hh - r);
  hole.quadraticCurveTo(hw, hh, hw - r, hh);
  hole.lineTo(-hw + r, hh);
  hole.quadraticCurveTo(-hw, hh, -hw, hh - r);
  hole.lineTo(-hw, -hh + r);
  hole.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.008, depth - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: opts?.bevelSegments ?? 2,
    curveSegments: opts?.curveSegments ?? 6,
  });
  geo.center();
  return geo;
}

/** Creates an axial cooling fan rotor with 7 curved blades */
export function createFanRotor(
  radius: number,
  hubMat: THREE.Material,
  bladeMat: THREE.Material,
  trackGeo?: (g: THREE.BufferGeometry) => THREE.BufferGeometry,
): THREE.Group {
  const rotor = new THREE.Group();
  const rawHubGeo = new THREE.CylinderGeometry(radius * 0.3, radius * 0.32, 0.055, 14);
  const hubGeo = trackGeo ? trackGeo(rawHubGeo) : rawHubGeo;
  const hub = new THREE.Mesh(hubGeo, hubMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.02);
  bladeShape.quadraticCurveTo(radius * 0.45, -0.045, radius * 0.92, -0.01);
  bladeShape.lineTo(radius * 0.92, 0.042);
  bladeShape.quadraticCurveTo(radius * 0.42, 0.052, 0, 0.024);
  bladeShape.closePath();

  const rawBladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.012,
    bevelEnabled: false,
    curveSegments: 4,
  });
  rawBladeGeo.center();
  const bladeGeo = trackGeo ? trackGeo(rawBladeGeo) : rawBladeGeo;

  const bladeCount = 7;
  for (let i = 0; i < bladeCount; i++) {
    const holder = new THREE.Group();
    holder.rotation.z = (i / bladeCount) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.x = radius * 0.54;
    blade.rotation.x = 0.48;
    holder.add(blade);
    rotor.add(holder);
  }
  return rotor;
}

/** Creates a precision CNC hex-socket thumbscrew geometry */
export function createHexScrewGeometry(): THREE.BufferGeometry {
  const shaft = new THREE.CylinderGeometry(0.022, 0.022, 0.14, 8);
  shaft.translate(0, -0.05, 0);
  const head = new THREE.CylinderGeometry(0.05, 0.05, 0.045, 6);
  head.translate(0, 0.04, 0);

  // Merge head + shaft manually into one non-indexed BufferGeometry
  const g1 = shaft.toNonIndexed();
  const g2 = head.toNonIndexed();
  const pos1 = g1.attributes.position as THREE.BufferAttribute;
  const pos2 = g2.attributes.position as THREE.BufferAttribute;
  const norm1 = g1.attributes.normal as THREE.BufferAttribute;
  const norm2 = g2.attributes.normal as THREE.BufferAttribute;

  const totalVerts = pos1.count + pos2.count;
  const mergedPos = new Float32Array(totalVerts * 3);
  const mergedNorm = new Float32Array(totalVerts * 3);

  mergedPos.set(pos1.array as Float32Array, 0);
  mergedPos.set(pos2.array as Float32Array, pos1.count * 3);
  mergedNorm.set(norm1.array as Float32Array, 0);
  mergedNorm.set(norm2.array as Float32Array, norm1.count * 3);

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
  shaft.dispose();
  head.dispose();
  g1.dispose();
  g2.dispose();
  return merged;
}
