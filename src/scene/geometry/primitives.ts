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

/** Creates a sculpted mechanical keycap (normalized X width = 1.0, depth = 0.144, height = 0.056)
 *  with tapered skirts, beveled upper shoulders, and a subtle concave finger dish on top. */
export function createSculptedKeycapGeometry(): THREE.BufferGeometry {
  // Perimeter profile helper: 16-point rounded rectangle around XZ plane
  const buildRing = (w: number, d: number, r: number): Array<[number, number]> => {
    const hw = w / 2;
    const hd = d / 2;
    const cr = Math.min(r, hw * 0.45, hd * 0.45);
    const pts: Array<[number, number]> = [];
    const corners: Array<[number, number, number]> = [
      [hw - cr, hd - cr, 0],
      [-hw + cr, hd - cr, Math.PI / 2],
      [-hw + cr, -hd + cr, Math.PI],
      [hw - cr, -hd + cr, (Math.PI * 3) / 2],
    ];
    const segs = 3; // 4 corners * 4 pts = 16 perimeter points
    for (const [cx, cz, startA] of corners) {
      for (let s = 0; s <= segs; s++) {
        const a = startA + (s / segs) * (Math.PI / 2);
        pts.push([cx + Math.cos(a) * cr, cz + Math.sin(a) * cr]);
      }
    }
    return pts;
  };

  // 4 stacked loft rings from bottom skirt (-0.028) up to dished top rim (+0.028)
  // Modest X taper (0.93) keeps wide spacebars sleek; realistic Z taper (0.144 -> 0.114) gives crisp OEM profile
  const rings: Array<{ y: number; pts: Array<[number, number]>; dish: number }> = [
    { y: -0.028, pts: buildRing(1.0, 0.144, 0.024), dish: 0 },
    { y: -0.014, pts: buildRing(0.985, 0.138, 0.023), dish: 0 },
    { y: 0.021, pts: buildRing(0.935, 0.118, 0.02), dish: 0 },
    { y: 0.028, pts: buildRing(0.905, 0.110, 0.018), dish: 0.0012 },
  ];

  // Inner dished top plateau ring for smooth cylindrical/spherical finger scoop
  const innerDishPts = buildRing(0.62, 0.068, 0.012);
  const ringLen = rings[0]!.pts.length;

  const positions: number[] = [];
  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
  ) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };

  // Side walls lofted between consecutive rings (outward CCW winding)
  for (let r = 0; r < rings.length - 1; r++) {
    const low = rings[r]!;
    const high = rings[r + 1]!;
    for (let i = 0; i < ringLen; i++) {
      const next = (i + 1) % ringLen;
      const [x0, z0] = low.pts[i]!;
      const [x1, z1] = low.pts[next]!;
      const [x2, z2] = high.pts[next]!;
      const [x3, z3] = high.pts[i]!;
      // Slight concave scoop along Z edges at top rim
      const y3 = high.y - high.dish * (1 - Math.min(1, Math.abs(z3) / 0.055));
      const y2 = high.y - high.dish * (1 - Math.min(1, Math.abs(z2) / 0.055));
      const y0 = low.y - low.dish * (1 - Math.min(1, Math.abs(z0) / 0.055));
      const y1 = low.y - low.dish * (1 - Math.min(1, Math.abs(z1) / 0.055));
      pushTri(x0, y0, z0, x3, y3, z3, x2, y2, z2);
      pushTri(x0, y0, z0, x2, y2, z2, x1, y1, z1);
    }
  }

  // Top dished shoulder: outer top rim -> subtle ergonomic finger scoop
  const topRing = rings[rings.length - 1]!;
  const innerY = 0.0268;
  const centerY = 0.0263;
  for (let i = 0; i < ringLen; i++) {
    const next = (i + 1) % ringLen;
    const [ox0, oz0] = topRing.pts[i]!;
    const [ox1, oz1] = topRing.pts[next]!;
    const [ix0, iz0] = innerDishPts[i]!;
    const [ix1, iz1] = innerDishPts[next]!;
    const oy0 = topRing.y - topRing.dish * (1 - Math.min(1, Math.abs(oz0) / 0.055));
    const oy1 = topRing.y - topRing.dish * (1 - Math.min(1, Math.abs(oz1) / 0.055));

    pushTri(ox0, oy0, oz0, ix0, innerY, iz0, ix1, innerY, iz1);
    pushTri(ox0, oy0, oz0, ix1, innerY, iz1, ox1, oy1, oz1);
    // Fan inner dish to center concave trough
    pushTri(ix0, innerY, iz0, 0, centerY, 0, ix1, innerY, iz1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Creates an axial cooling fan rotor with 7 curved blades and brushed center hub medallion */
export function createFanRotor(
  radius: number,
  hubMat: THREE.Material,
  bladeMat: THREE.Material,
  trackGeo?: (g: THREE.BufferGeometry) => THREE.BufferGeometry,
): THREE.Group {
  const rotor = new THREE.Group();
  const rawHubGeo = new THREE.CylinderGeometry(radius * 0.3, radius * 0.32, 0.055, 16);
  const hubGeo = trackGeo ? trackGeo(rawHubGeo) : rawHubGeo;
  const hub = new THREE.Mesh(hubGeo, bladeMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  // Machined brushed-aluminum center hub medallion cap
  const rawCapGeo = new THREE.CylinderGeometry(radius * 0.23, radius * 0.25, 0.016, 16);
  const capGeo = trackGeo ? trackGeo(rawCapGeo) : rawCapGeo;
  const cap = new THREE.Mesh(capGeo, hubMat);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.025;
  rotor.add(cap);

  // Concentric stepped center jewel pip for crisp specular spin catch
  const rawPipGeo = new THREE.CylinderGeometry(radius * 0.085, radius * 0.1, 0.008, 12);
  const pipGeo = trackGeo ? trackGeo(rawPipGeo) : rawPipGeo;
  const pip = new THREE.Mesh(pipGeo, bladeMat);
  pip.rotation.x = Math.PI / 2;
  pip.position.z = 0.034;
  rotor.add(pip);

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
