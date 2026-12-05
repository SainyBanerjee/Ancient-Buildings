/**
 * Universal Parametric Historical Building 3D Geometry & PBR Material Builder
 * (`model/parametric_building_builder.js`)
 *
 * Constructs high-craft, composite multi-part Three.js architectural models with:
 *   - Procedural PBR CanvasTextures (ashlar stone, veined marble, brick, timber, iron, roof seams)
 *   - Strict zero-emissive compliance (`emissive = 0x000000`, `emissiveIntensity = 0.0`)
 *   - Authentic architectural geometry (`LatheGeometry`, `ExtrudeGeometry`, `TubeGeometry`, `InstancedMesh`)
 *   - Bottom-center grounding on Y = 0 with contextual historic plaza & subtle horizon silhouettes
 *   - Phased construction metadata (`buildStart`, `buildEnd`, temporary timber scaffolding & cranes)
 */

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const s = String(hex || '#ccc5b8').replace('#', '');
  const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16);
  if (!Number.isFinite(n)) return { r: 204, g: 197, b: 184 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbStr(r, g, b, a = 1) {
  const rr = Math.round(clamp(r, 0, 255));
  const gg = Math.round(clamp(g, 0, 255));
  const bb = Math.round(clamp(b, 0, 255));
  return a < 1 ? `rgba(${rr},${gg},${bb},${a})` : `rgb(${rr},${gg},${bb})`;
}

/**
 * Generates paired albedo + bump/roughness CanvasTextures for authentic architectural surfaces.
 */
function createArchitecturalTextureSet(THREE, { baseHex, kind = 'limestone', repeatX = 4, repeatY = 4, maxAniso = 8 }) {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  const { r, g, b } = hexToRgb(baseHex);
  const rand = mulberry32(r * 73856093 ^ g * 19349663 ^ b * 83492791);

  ctx.fillStyle = rgbStr(r, g, b);
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = 'rgb(140,140,140)';
  bctx.fillRect(0, 0, size, size);

  if (kind === 'marble') {
    // Subtle luminous marble slab coursing + delicate mineral veining
    const rows = 4;
    const rh = size / rows;
    for (let row = 0; row < rows; row++) {
      const cols = 2;
      const cw = size / cols;
      const off = (row % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const delta = (rand() - 0.5) * 10;
        ctx.fillStyle = rgbStr(r + delta, g + delta, b + delta);
        ctx.fillRect(col * cw + off + 1, row * rh + 1, cw - 2, rh - 2);
      }
      ctx.fillStyle = rgbStr(r - 22, g - 22, b - 20, 0.35);
      ctx.fillRect(0, row * rh, size, 1.5);
      bctx.fillStyle = 'rgb(85,85,85)';
      bctx.fillRect(0, row * rh, size, 1.5);
    }
    ctx.strokeStyle = rgbStr(r - 24, g - 23, b - 20, 0.14);
    ctx.lineWidth = 1.1;
    for (let v = 0; v < 18; v++) {
      ctx.beginPath();
      let vx = rand() * size;
      let vy = rand() * size;
      ctx.moveTo(vx, vy);
      for (let s = 0; s < 5; s++) {
        vx += (rand() - 0.35) * 34;
        vy += (rand() - 0.5) * 24;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }
  } else if (kind === 'brick' || kind === 'sandstone') {
    const rows = kind === 'brick' ? 16 : 8;
    const cols = kind === 'brick' ? 8 : 4;
    const rh = size / rows;
    const cw = size / cols;
    for (let row = 0; row < rows; row++) {
      const off = (row % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const d = (rand() - 0.5) * 26;
        ctx.fillStyle = rgbStr(r + d, g + d * 0.9, b + d * 0.8);
        ctx.fillRect(col * cw + off + 1, row * rh + 1, cw - 2, rh - 2);
        const bd = 140 + (rand() - 0.5) * 36;
        bctx.fillStyle = rgbStr(bd, bd, bd);
        bctx.fillRect(col * cw + off + 1, row * rh + 1, cw - 2, rh - 2);
      }
      ctx.fillStyle = rgbStr(r - 36, g - 34, b - 30, 0.55);
      ctx.fillRect(0, row * rh, size, 1.5);
      bctx.fillStyle = 'rgb(70,70,70)';
      bctx.fillRect(0, row * rh, size, 1.5);
    }
  } else if (kind === 'iron' || kind === 'roof') {
    // Standing-seam metal / lead roof or riveted iron panels
    const panels = 8;
    const pw = size / panels;
    for (let i = 0; i < panels; i++) {
      const d = (rand() - 0.5) * 14;
      ctx.fillStyle = rgbStr(r + d, g + d, b + d);
      ctx.fillRect(i * pw, 0, pw - 2, size);
      ctx.fillStyle = rgbStr(r - 28, g - 28, b - 26);
      ctx.fillRect(i * pw + pw - 2, 0, 2, size);
      bctx.fillStyle = 'rgb(200,200,200)';
      bctx.fillRect(i * pw + pw - 2, 0, 2, size);
    }
  } else if (kind === 'timber') {
    const planks = 10;
    const ph = size / planks;
    for (let i = 0; i < planks; i++) {
      const d = (rand() - 0.5) * 20;
      ctx.fillStyle = rgbStr(r + d, g + d * 0.9, b + d * 0.75);
      ctx.fillRect(0, i * ph + 1, size, ph - 1.5);
      bctx.fillStyle = 'rgb(90,90,90)';
      bctx.fillRect(0, i * ph, size, 1.5);
    }
  } else {
    // Cut ashlar limestone / travertine / granite masonry blocks
    const rows = 8;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;
    for (let row = 0; row < rows; row++) {
      const off = (row % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const d = (rand() - 0.5) * 20;
        ctx.fillStyle = rgbStr(r + d, g + d, b + d * 0.95);
        ctx.fillRect(col * cw + off + 1.2, row * rh + 1.2, cw - 2.4, rh - 2.4);
        const bd = 148 + (rand() - 0.5) * 32;
        bctx.fillStyle = rgbStr(bd, bd, bd);
        bctx.fillRect(col * cw + off + 1.2, row * rh + 1.2, cw - 2.4, rh - 2.4);
      }
      ctx.fillStyle = rgbStr(r - 32, g - 30, b - 28, 0.52);
      ctx.fillRect(0, row * rh, size, 1.6);
      bctx.fillStyle = 'rgb(75,75,75)';
      bctx.fillRect(0, row * rh, size, 1.6);
    }
  }

  // Fine mineral grain speckle
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const d = (rand() - 0.5) * 22;
    ctx.fillStyle = rgbStr(r + d, g + d, b + d, 0.28);
    ctx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/**
 * Creates calibrated PBR material bank for any historical monument.
 */
export function createMonumentMaterials(THREE, spec, maxAniso = 8) {
  const pal = spec.palette || {};
  const kind = pal.materialKind || 'limestone';
  const isMetal = kind === 'iron';
  const isMarble = kind === 'marble';

  const primaryTex = createArchitecturalTextureSet(THREE, {
    baseHex: pal.primaryHex || '#d4ccc0',
    kind,
    repeatX: 4,
    repeatY: 4,
    maxAniso,
  });
  const secondaryTex = createArchitecturalTextureSet(THREE, {
    baseHex: pal.secondaryHex || '#b6ac9c',
    kind: kind === 'marble' ? 'limestone' : kind,
    repeatX: 3,
    repeatY: 3,
    maxAniso,
  });
  const roofTex = createArchitecturalTextureSet(THREE, {
    baseHex: pal.roofHex || '#646b67',
    kind: isMarble ? 'marble' : 'roof',
    repeatX: 4,
    repeatY: 4,
    maxAniso,
  });
  const groundTex = createArchitecturalTextureSet(THREE, {
    baseHex: pal.groundHex || '#c6bfb2',
    kind: 'limestone',
    repeatX: 16,
    repeatY: 16,
    maxAniso,
  });
  const timberTex = createArchitecturalTextureSet(THREE, {
    baseHex: '#927959',
    kind: 'timber',
    repeatX: 2,
    repeatY: 6,
    maxAniso,
  });

  const baseMat = (opts) =>
    new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0.0,
      ...opts,
    });

  const primary = baseMat({
    map: primaryTex.map,
    bumpMap: primaryTex.bumpMap,
    bumpScale: isMarble ? 0.14 : 0.34,
    roughness: isMetal ? 0.42 : isMarble ? 0.34 : 0.78,
    metalness: isMetal ? 0.72 : 0.04,
  });

  const secondary = baseMat({
    map: secondaryTex.map,
    bumpMap: secondaryTex.bumpMap,
    bumpScale: 0.38,
    roughness: isMetal ? 0.5 : 0.84,
    metalness: isMetal ? 0.62 : 0.05,
  });

  const accent = baseMat({
    color: new THREE.Color(pal.accentHex || '#8d754b'),
    roughness: 0.32,
    metalness: 0.76,
  });

  const roof = baseMat({
    map: roofTex.map,
    bumpMap: roofTex.bumpMap,
    bumpScale: 0.24,
    roughness: isMarble ? 0.32 : 0.56,
    metalness: isMarble ? 0.06 : 0.32,
  });

  const darkRecess = baseMat({
    color: new THREE.Color('#2c2925'),
    roughness: 0.92,
    metalness: 0.04,
  });

  const glass = baseMat({
    color: new THREE.Color('#475257'),
    roughness: 0.18,
    metalness: 0.55,
  });

  const ground = baseMat({
    map: groundTex.map,
    bumpMap: groundTex.bumpMap,
    bumpScale: 0.18,
    roughness: 0.9,
    metalness: 0.02,
  });

  const water = baseMat({
    color: new THREE.Color('#6b7779'),
    roughness: 0.14,
    metalness: 0.42,
  });

  const foliage = baseMat({
    color: new THREE.Color('#4a5448'),
    roughness: 0.88,
    metalness: 0.02,
  });

  const scaffold = baseMat({
    map: timberTex.map,
    bumpMap: timberTex.bumpMap,
    bumpScale: 0.26,
    roughness: 0.86,
    metalness: 0.04,
  });

  const contextSilhouette = baseMat({
    color: new THREE.Color('#cbc6bc'),
    roughness: 0.92,
    metalness: 0.0,
  });

  const textures = [
    primaryTex.map,
    primaryTex.bumpMap,
    secondaryTex.map,
    secondaryTex.bumpMap,
    roofTex.map,
    roofTex.bumpMap,
    groundTex.map,
    groundTex.bumpMap,
    timberTex.map,
    timberTex.bumpMap,
  ];

  return {
    primary,
    secondary,
    accent,
    roof,
    darkRecess,
    glass,
    ground,
    water,
    foliage,
    scaffold,
    contextSilhouette,
    _textures: textures,
    _allMaterials: [
      primary,
      secondary,
      accent,
      roof,
      darkRecess,
      glass,
      ground,
      water,
      foliage,
      scaffold,
      contextSilhouette,
    ],
  };
}

/**
 * Helper to create a bottom-anchored Box mesh (`y = 0` sits at `baseY`).
 */
function makeBox(THREE, w, h, d, mat, x = 0, baseY = 0, z = 0) {
  const g = new THREE.BoxGeometry(Math.max(0.05, w), Math.max(0.05, h), Math.max(0.05, d));
  g.translate(0, Math.max(0.05, h) * 0.5, 0);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, baseY, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Helper to create a bottom-anchored Cylinder / tapered shaft (`y = 0` sits at `baseY`).
 */
function makeCyl(THREE, rTop, rBot, h, segs, mat, x = 0, baseY = 0, z = 0) {
  const g = new THREE.CylinderGeometry(Math.max(0.02, rTop), Math.max(0.02, rBot), Math.max(0.05, h), segs);
  g.translate(0, Math.max(0.05, h) * 0.5, 0);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, baseY, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Creates a Doric/Classical fluted column with entasis, echinus, and square abacus.
 */
function createClassicalColumnGeometry(THREE, radius, height) {
  const pts = [];
  const shaftH = height * 0.92;
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const entasis = Math.sin(t * Math.PI) * 0.045;
    const r = radius * (1.0 - 0.17 * t + entasis);
    pts.push(new THREE.Vector2(r, t * shaftH));
  }
  // Necking + Echinus flare + Abacus
  pts.push(new THREE.Vector2(radius * 0.80, shaftH * 1.01));
  pts.push(new THREE.Vector2(radius * 1.18, height * 0.965));
  pts.push(new THREE.Vector2(radius * 1.24, height * 0.965));
  pts.push(new THREE.Vector2(radius * 1.24, height));
  pts.push(new THREE.Vector2(0.01, height));
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates an authentic Mughal bulbous onion dome profile via LatheGeometry.
 */
function createOnionDomeGeometry(THREE, radius, height) {
  const pts = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r;
    if (t < 0.18) {
      // Slight inward neck above drum then swelling belly
      r = radius * (0.88 + 0.16 * Math.sin((t / 0.18) * Math.PI * 0.5));
    } else if (t < 0.72) {
      const u = (t - 0.18) / 0.54;
      r = radius * (1.04 * Math.cos(u * Math.PI * 0.44));
    } else {
      const u = (t - 0.72) / 0.28;
      // Graceful ogee curve to point
      r = radius * (0.20 * Math.pow(1 - u, 1.45));
    }
    pts.push(new THREE.Vector2(Math.max(0.02, r), t * height));
  }
  pts.push(new THREE.Vector2(0.01, height));
  const geo = new THREE.LatheGeometry(pts, 36);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates an extruded pointed or semicircular arch wall panel (`ExtrudeGeometry`).
 */
function createArchPanelGeometry(THREE, width, height, depth, archW, archH, pointed = false) {
  const hw = width * 0.5;
  const ahw = Math.min(archW * 0.5, hw * 0.86);
  const springY = Math.min(archH * (pointed ? 0.58 : 0.62), height * 0.72);
  const apexY = Math.min(archH, height * 0.9);

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, height);
  shape.lineTo(-hw, height);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-ahw, 0);
  hole.lineTo(-ahw, springY);
  if (pointed) {
    hole.quadraticCurveTo(-ahw * 0.82, apexY * 0.92, 0, apexY);
    hole.quadraticCurveTo(ahw * 0.82, apexY * 0.92, ahw, springY);
  } else {
    const segs = 12;
    const rx = ahw;
    const ry = Math.max(0.2, apexY - springY);
    for (let i = 1; i <= segs; i++) {
      const a = Math.PI - (i / segs) * Math.PI;
      hole.lineTo(Math.cos(a) * rx, springY + Math.sin(a) * ry);
    }
  }
  hole.lineTo(ahw, 0);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: Math.min(0.18, depth * 0.08),
    bevelSize: Math.min(0.14, width * 0.02),
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/**
 * Creates a triangular pediment gable (`ExtrudeGeometry`).
 */
function createPedimentGeometry(THREE, width, height, depth) {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.12,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/**
 * Builds temporary timber construction scaffolding & rotating hoist cranes around a monument
 * that automatically appear during construction steps and dismantle before completion!
 */
function buildConstructionScaffoldingAndCranes(THREE, mats, dims, addPiece) {
  const { W, H, D } = dims;
  const scaffoldGroup = new THREE.Group();
  scaffoldGroup.name = 'monument_temp_scaffolding';

  const ringCount = 4;
  const rx = W * 0.54;
  const rz = D * 0.54;
  const scaffH = H * 0.72;

  for (let i = 0; i < ringCount; i++) {
    const ang = (i / ringCount) * Math.PI * 2 + Math.PI * 0.25;
    const tx = Math.cos(ang) * rx;
    const tz = Math.sin(ang) * rz;
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);

    const span = Math.max(2.2, Math.min(W, D) * 0.06);
    const postR = Math.max(0.16, span * 0.07);
    const corners = [
      [-span * 0.5, -span * 0.5],
      [span * 0.5, -span * 0.5],
      [span * 0.5, span * 0.5],
      [-span * 0.5, span * 0.5],
    ];
    for (const [cx, cz] of corners) {
      tower.add(makeCyl(THREE, postR, postR * 1.1, scaffH, 6, mats.scaffold, cx, 0, cz));
    }
    const decks = Math.max(3, Math.min(7, Math.round(scaffH / 8)));
    for (let d = 1; d <= decks; d++) {
      const dy = (d / decks) * scaffH;
      tower.add(makeBox(THREE, span * 1.15, postR * 1.4, span * 1.15, mats.scaffold, 0, dy, 0));
    }

    // Swinging wooden hoist crane jib at top of alternating towers
    if (i % 2 === 0) {
      const cranePivot = new THREE.Group();
      cranePivot.position.set(0, scaffH, 0);
      cranePivot.userData.isAnimatedCrane = true;
      cranePivot.userData.cranePhase = i * 1.7;

      const mastH = Math.max(5.0, H * 0.16);
      cranePivot.add(makeCyl(THREE, postR * 1.3, postR * 1.6, mastH, 8, mats.scaffold, 0, 0, 0));
      const jibLen = Math.max(6.5, Math.min(W, D) * 0.22);
      const jib = makeBox(THREE, jibLen, postR * 1.6, postR * 1.6, mats.scaffold, -jibLen * 0.35, mastH * 0.72, 0);
      jib.rotation.z = -0.22;
      cranePivot.add(jib);

      const cableLen = Math.max(4.0, H * 0.14);
      cranePivot.add(makeCyl(THREE, postR * 0.28, postR * 0.28, cableLen, 5, mats.accent, -jibLen * 0.78, mastH * 0.88 - cableLen, 0));
      tower.add(cranePivot);
    }

    scaffoldGroup.add(tower);
  }

  addPiece(scaffoldGroup, {
    mode: 'temporary',
    buildStart: 1.2,
    buildEnd: 2.6,
    tempEndStart: 8.6,
    tempEnd: 10.1,
  });
}

/**
 * Builds the calm archival stone plaza + subtle monochrome context silhouettes fading into mist.
 */
function buildContextEnvironment(THREE, mats, dims, hasWaterFeature) {
  const envGroup = new THREE.Group();
  envGroup.name = 'monument_context_environment';

  const maxSpan = Math.max(dims.W, dims.D, dims.H);
  const groundRadius = Math.max(950, maxSpan * 8);

  // Broad horizon ground disc (`y = -0.04` so plinths sit crisply at `y = 0`)
  const groundGeo = new THREE.CircleGeometry(groundRadius, 64);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMesh = new THREE.Mesh(groundGeo, mats.ground);
  groundMesh.position.y = -0.05;
  groundMesh.receiveShadow = true;
  envGroup.add(groundMesh);

  // Formal paved stone esplanade / parvis around the monument
  const parvisW = dims.W * 2.3;
  const parvisD = dims.D * 2.5;
  const parvis = makeBox(THREE, parvisW, 0.16, parvisD, mats.secondary, 0, -0.04, dims.D * 0.15);
  parvis.castShadow = false;
  envGroup.add(parvis);

  // Optional reflecting pool / river water axis
  if (hasWaterFeature) {
    const poolW = Math.max(10, dims.W * 0.22);
    const poolD = Math.max(36, dims.D * 1.45);
    const poolZ = dims.D * 0.56 + poolD * 0.5 + 4;
    envGroup.add(makeBox(THREE, poolW + 2.4, 0.42, poolD + 2.4, mats.primary, 0, 0, poolZ));
    const waterMesh = makeBox(THREE, poolW, 0.24, poolD, mats.water, 0, 0.12, poolZ);
    waterMesh.castShadow = false;
    envGroup.add(waterMesh);
  }

  // Subtle low-contrast archival city / terrain silhouettes around distant perimeter
  const rand = mulberry32(Math.round(dims.W * 97 + dims.H * 31));
  const ringRMin = Math.max(dims.W, dims.D) * 1.85 + 32;
  const ringRMax = ringRMin + 135;
  const blockCount = 46;
  const blockGeo = new THREE.BoxGeometry(1, 1, 1);
  blockGeo.translate(0, 0.5, 0);
  const inst = new THREE.InstancedMesh(blockGeo, mats.contextSilhouette, blockCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < blockCount; i++) {
    const ang = (i / blockCount) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    // Keep front axial sightline clean
    const dist = ringRMin + rand() * (ringRMax - ringRMin);
    const x = Math.sin(ang) * dist;
    const z = Math.cos(ang) * dist;
    const bw = 14 + rand() * 26;
    const bd = 14 + rand() * 26;
    const bh = 6 + rand() * Math.min(22, dims.H * 0.26);
    dummy.position.set(x, -0.04, z);
    dummy.rotation.set(0, ang + (rand() - 0.5) * 0.4, 0);
    dummy.scale.set(bw, bh, bd);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.computeBoundingSphere();
  inst.receiveShadow = true;
  envGroup.add(inst);

  return envGroup;
}

// ============================================================================
// Archetype Builders
// ============================================================================

function buildAmphitheatre(THREE, mats, dims, addPiece) {
  const { W, H, D } = dims;
  const rx = W * 0.5;
  const rz = D * 0.5;

  // 1. Concrete Foundation Ring & Subterranean Hypogeum Walls (step 0.2 -> 2.1)
  const foundGroup = new THREE.Group();
  const baseRingPts = [];
  const segs = 64;
  const outerShape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const px = Math.cos(a) * (rx * 1.03);
    const py = Math.sin(a) * (rz * 1.03);
    if (i === 0) outerShape.moveTo(px, py);
    else outerShape.lineTo(px, py);
  }
  const innerHole = new THREE.Path();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const px = Math.cos(a) * (rx * 0.44);
    const py = Math.sin(a) * (rz * 0.44);
    if (i === 0) innerHole.moveTo(px, py);
    else innerHole.lineTo(px, py);
  }
  outerShape.holes.push(innerHole);
  const plinthGeo = new THREE.ExtrudeGeometry(outerShape, { depth: H * 0.055, bevelEnabled: false });
  plinthGeo.rotateX(-Math.PI / 2);
  const plinthMesh = new THREE.Mesh(plinthGeo, mats.secondary);
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  foundGroup.add(plinthMesh);

  // Hypogeum elliptical labyrinth walls inside arena
  for (let r = 0; r < 3; r++) {
    const scale = 0.2 + r * 0.09;
    const wallPts = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      wallPts.push(new THREE.Vector3(Math.cos(a) * rx * scale, H * 0.03, Math.sin(a) * rz * scale));
    }
    const curve = new THREE.CatmullRomCurve3(wallPts, true);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, Math.max(0.4, rx * 0.009), 6, true), mats.secondary);
    foundGroup.add(tube);
  }
  addPiece(foundGroup, { buildStart: 0.15, buildEnd: 2.0 });

  // 2. Radial Travertine Piers & Concentric Inner Ring (step 1.8 -> 4.2)
  const bayCount = 48;
  const tierH = H * 0.235;
  const innerWallGroup = new THREE.Group();
  const pierGeo = new THREE.BoxGeometry(Math.max(1.2, rx * 0.035), tierH * 2.8, Math.max(2.4, rx * 0.095));
  pierGeo.translate(0, tierH * 1.4, 0);
  const pierInst = new THREE.InstancedMesh(pierGeo, mats.secondary, bayCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < bayCount; i++) {
    const a = (i / bayCount) * Math.PI * 2;
    const ex = Math.cos(a) * rx * 0.82;
    const ez = Math.sin(a) * rz * 0.82;
    const tx = -Math.sin(a) * rx;
    const tz = Math.cos(a) * rz;
    dummy.position.set(ex, H * 0.05, ez);
    dummy.rotation.set(0, Math.atan2(tx, tz) + Math.PI * 0.5, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pierInst.setMatrixAt(i, dummy.matrix);
  }
  pierInst.instanceMatrix.needsUpdate = true;
  pierInst.computeBoundingSphere();
  pierInst.castShadow = true;
  pierInst.receiveShadow = true;
  innerWallGroup.add(pierInst);
  addPiece(innerWallGroup, { buildStart: 1.7, buildEnd: 4.1 });

  // 3. Three Superimposed Open-Arch Exterior Arcade Tiers (step 3.2 -> 7.2)
  const arcPerim = Math.PI * (3 * (rx + rz) - Math.sqrt((3 * rx + rz) * (rx + 3 * rz)));
  const bayW = (arcPerim / bayCount) * 1.04;
  const bayDepth = Math.max(1.8, rx * 0.04);
  const archPanelGeo = createArchPanelGeometry(THREE, bayW, tierH, bayDepth, bayW * 0.62, tierH * 0.78, false);
  const colGeo = new THREE.CylinderGeometry(bayDepth * 0.24, bayDepth * 0.28, tierH * 0.9, 10);
  colGeo.translate(0, tierH * 0.45, 0);

  for (let tier = 0; tier < 3; tier++) {
    const tierGroup = new THREE.Group();
    const yBase = H * 0.05 + tier * tierH;
    const archInst = new THREE.InstancedMesh(archPanelGeo, mats.primary, bayCount);
    const colInst = new THREE.InstancedMesh(colGeo, mats.secondary, bayCount);
    for (let i = 0; i < bayCount; i++) {
      const a = (i / bayCount) * Math.PI * 2;
      const ex = Math.cos(a) * rx;
      const ez = Math.sin(a) * rz;
      const tx = -Math.sin(a) * rx;
      const tz = Math.cos(a) * rz;
      const yaw = Math.atan2(tx, tz);

      dummy.position.set(ex, yBase, ez);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      archInst.setMatrixAt(i, dummy.matrix);

      // Engaged half-column on outer pier seam
      const aMid = ((i + 0.5) / bayCount) * Math.PI * 2;
      const cx = Math.cos(aMid) * (rx + bayDepth * 0.48);
      const cz = Math.sin(aMid) * (rz + bayDepth * 0.48);
      dummy.position.set(cx, yBase, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      colInst.setMatrixAt(i, dummy.matrix);
    }
    archInst.instanceMatrix.needsUpdate = true;
    archInst.computeBoundingSphere();
    archInst.castShadow = true;
    archInst.receiveShadow = true;

    colInst.instanceMatrix.needsUpdate = true;
    colInst.computeBoundingSphere();
    colInst.castShadow = true;

    // Continuous cornice belt molding between stories
    const cornicePts = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      cornicePts.push(new THREE.Vector3(Math.cos(a) * (rx + bayDepth * 0.52), yBase + tierH, Math.sin(a) * (rz + bayDepth * 0.52)));
    }
    const corniceCurve = new THREE.CatmullRomCurve3(cornicePts, true);
    const corniceMesh = new THREE.Mesh(
      new THREE.TubeGeometry(corniceCurve, 72, Math.max(0.45, tierH * 0.08), 6, true),
      mats.secondary
    );
    corniceMesh.castShadow = true;

    tierGroup.add(archInst, colInst, corniceMesh);
    addPiece(tierGroup, { buildStart: 3.1 + tier * 1.15, buildEnd: 4.9 + tier * 1.15 });
  }

  // 4. Stepped Marble Cavea Seating Bowl + Timber/Sand Arena Floor (step 5.6 -> 8.2)
  const caveaGroup = new THREE.Group();
  const seatingTiers = 7;
  for (let s = 0; s < seatingTiers; s++) {
    const u = s / (seatingTiers - 1);
    const rOuterX = rx * (0.50 + u * 0.41);
    const rOuterZ = rz * (0.50 + u * 0.41);
    const rInnerX = rx * (0.45 + u * 0.41);
    const rInnerZ = rz * (0.45 + u * 0.41);
    const sh = new THREE.Shape();
    for (let i = 0; i <= 56; i++) {
      const a = (i / 56) * Math.PI * 2;
      const px = Math.cos(a) * rOuterX;
      const py = Math.sin(a) * rOuterZ;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    const hl = new THREE.Path();
    for (let i = 0; i <= 56; i++) {
      const a = (i / 56) * Math.PI * 2;
      const px = Math.cos(a) * rInnerX;
      const py = Math.sin(a) * rInnerZ;
      if (i === 0) hl.moveTo(px, py);
      else hl.lineTo(px, py);
    }
    sh.holes.push(hl);
    const stepH = H * 0.09;
    const g = new THREE.ExtrudeGeometry(sh, { depth: stepH, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, s % 2 === 0 ? mats.primary : mats.secondary);
    m.position.y = H * 0.09 + u * H * 0.62;
    m.receiveShadow = true;
    caveaGroup.add(m);
  }

  // Timber arena deck with sand surface
  const arenaShape = new THREE.Shape();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const px = Math.cos(a) * rx * 0.45;
    const py = Math.sin(a) * rz * 0.45;
    if (i === 0) arenaShape.moveTo(px, py);
    else arenaShape.lineTo(px, py);
  }
  const arenaGeo = new THREE.ExtrudeGeometry(arenaShape, { depth: H * 0.025, bevelEnabled: false });
  arenaGeo.rotateX(-Math.PI / 2);
  const arenaMesh = new THREE.Mesh(arenaGeo, mats.ground);
  arenaMesh.position.y = H * 0.08;
  arenaMesh.receiveShadow = true;
  caveaGroup.add(arenaMesh);
  addPiece(caveaGroup, { buildStart: 5.8, buildEnd: 8.1 });

  // 5. Fourth-Story Attic Wall, Pilasters & 240 Velarium Masts (step 7.6 -> 10.2)
  const atticGroup = new THREE.Group();
  const atticY = H * 0.05 + tierH * 3;
  const atticH = H * 0.245;
  const atticWallGeo = new THREE.BoxGeometry(bayW * 1.02, atticH, bayDepth * 0.92);
  atticWallGeo.translate(0, atticH * 0.5, 0);
  const atticInst = new THREE.InstancedMesh(atticWallGeo, mats.primary, bayCount);

  const mastCount = 72;
  const mastGeo = new THREE.CylinderGeometry(0.18, 0.24, H * 0.14, 6);
  mastGeo.translate(0, H * 0.07, 0);
  const mastInst = new THREE.InstancedMesh(mastGeo, mats.scaffold, mastCount);

  for (let i = 0; i < bayCount; i++) {
    const a = (i / bayCount) * Math.PI * 2;
    const ex = Math.cos(a) * rx;
    const ez = Math.sin(a) * rz;
    const tx = -Math.sin(a) * rx;
    const tz = Math.cos(a) * rz;
    dummy.position.set(ex, atticY, ez);
    dummy.rotation.set(0, Math.atan2(tx, tz), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    atticInst.setMatrixAt(i, dummy.matrix);
  }
  atticInst.instanceMatrix.needsUpdate = true;
  atticInst.computeBoundingSphere();
  atticInst.castShadow = true;
  atticInst.receiveShadow = true;

  for (let i = 0; i < mastCount; i++) {
    const a = (i / mastCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * (rx + bayDepth * 0.3), atticY + atticH * 0.72, Math.sin(a) * (rz + bayDepth * 0.3));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mastInst.setMatrixAt(i, dummy.matrix);
  }
  mastInst.instanceMatrix.needsUpdate = true;
  mastInst.computeBoundingSphere();

  const crownPts = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    crownPts.push(new THREE.Vector3(Math.cos(a) * (rx + bayDepth * 0.55), atticY + atticH, Math.sin(a) * (rz + bayDepth * 0.55)));
  }
  const crownCurve = new THREE.CatmullRomCurve3(crownPts, true);
  atticGroup.add(
    atticInst,
    mastInst,
    new THREE.Mesh(new THREE.TubeGeometry(crownCurve, 72, Math.max(0.55, atticH * 0.08), 6, true), mats.secondary)
  );
  addPiece(atticGroup, { buildStart: 7.5, buildEnd: 9.8 });
}

function buildMausoleumDome(THREE, mats, dims, spec, addPiece) {
  const { W, H, D } = dims;
  const plinthH = H * clamp(spec.architecture?.plinthHeightRatio || 0.1, 0.06, 0.16);
  const bodyW = W * 0.58;
  const bodyD = D * 0.58;
  const bodyH = H * 0.42;

  // 1. Red Sandstone River Terrace + White Marble Plinth (step 0.2 -> 2.4)
  const plinthGroup = new THREE.Group();
  plinthGroup.add(makeBox(THREE, W * 1.48, plinthH * 0.36, D * 1.24, mats.ground, 0, 0, 0));
  plinthGroup.add(makeBox(THREE, W, plinthH, D, mats.primary, 0, plinthH * 0.3, 0));
  // Perimeter blind-arch plinth trim band
  plinthGroup.add(makeBox(THREE, W * 1.015, plinthH * 0.16, D * 1.015, mats.secondary, 0, plinthH * 1.15, 0));
  addPiece(plinthGroup, { buildStart: 0.15, buildEnd: 2.3 });

  const baseTopY = plinthH * 1.3;

  // 2. Main Chamfered Octagonal-Corner Mausoleum Core + 4 Grand Pishtaq Iwans (step 2.2 -> 5.6)
  const bodyGroup = new THREE.Group();
  const c = bodyW * 0.16;
  const hw = bodyW * 0.5;
  const hd = bodyD * 0.5;
  const octShape = new THREE.Shape();
  octShape.moveTo(-hw + c, -hd);
  octShape.lineTo(hw - c, -hd);
  octShape.lineTo(hw, -hd + c);
  octShape.lineTo(hw, hd - c);
  octShape.lineTo(hw - c, hd);
  octShape.lineTo(-hw + c, hd);
  octShape.lineTo(-hw, hd - c);
  octShape.lineTo(-hw, -hd + c);
  octShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(octShape, { depth: bodyH, bevelEnabled: false });
  bodyGeo.rotateX(-Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, mats.primary);
  bodyMesh.position.y = baseTopY;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyGroup.add(bodyMesh);

  // 4 Grand Pointed Pishtaq Portal Facades with recessed shadow chambers
  const pishtaqW = bodyW * 0.44;
  const pishtaqH = bodyH * 1.16;
  const pishtaqDepth = Math.max(2.2, bodyW * 0.08);
  const archGeo = createArchPanelGeometry(THREE, pishtaqW, pishtaqH, pishtaqDepth, pishtaqW * 0.68, pishtaqH * 0.78, true);

  for (let side = 0; side < 4; side++) {
    const ang = (side * Math.PI) / 2;
    const holder = new THREE.Group();
    holder.rotation.y = ang;
    const portal = new THREE.Mesh(archGeo, mats.primary);
    portal.position.set(0, baseTopY, hd + pishtaqDepth * 0.25);
    portal.castShadow = true;
    portal.receiveShadow = true;
    holder.add(portal);

    // Dark recessed arch interior shadow backing
    holder.add(makeBox(THREE, pishtaqW * 0.64, pishtaqH * 0.74, 0.8, mats.darkRecess, 0, baseTopY, hd - 0.1));

    // Twin flanking recessed side arches (upper & lower)
    for (const sx of [-1, 1]) {
      holder.add(makeBox(THREE, bodyW * 0.14, bodyH * 0.34, 0.7, mats.darkRecess, sx * bodyW * 0.31, baseTopY + bodyH * 0.06, hd + 0.05));
      holder.add(makeBox(THREE, bodyW * 0.14, bodyH * 0.32, 0.7, mats.darkRecess, sx * bodyW * 0.31, baseTopY + bodyH * 0.50, hd + 0.05));
    }

    // Slender corner guldasta pinnacles framing pishtaq
    for (const sx of [-1, 1]) {
      holder.add(makeCyl(THREE, 0.45, 0.55, pishtaqH * 1.12, 8, mats.secondary, sx * pishtaqW * 0.51, baseTopY, hd + pishtaqDepth * 0.3));
    }
    bodyGroup.add(holder);
  }

  // Roof parapet balustrade
  bodyGroup.add(makeBox(THREE, bodyW * 0.96, bodyH * 0.06, bodyD * 0.96, mats.secondary, 0, baseTopY + bodyH, 0));
  addPiece(bodyGroup, { buildStart: 2.2, buildEnd: 5.4 });

  // 3. Cylindrical Drum, Bulbous Onion Dome, Lotus Finial & 4 Chhatri Kiosks (step 5.2 -> 8.2)
  const domeGroup = new THREE.Group();
  const roofY = baseTopY + bodyH;
  const drumR = bodyW * clamp(spec.architecture?.domeRadiusRatio || 0.25, 0.18, 0.34);
  const drumH = H * 0.12;
  const domeH = H * clamp(spec.architecture?.domeHeightRatio || 0.32, 0.22, 0.40);

  domeGroup.add(makeCyl(THREE, drumR, drumR * 1.03, drumH, 32, mats.primary, 0, roofY, 0));
  domeGroup.add(makeCyl(THREE, drumR * 1.06, drumR * 1.06, drumH * 0.14, 32, mats.secondary, 0, roofY + drumH * 0.88, 0));

  const onionGeo = createOnionDomeGeometry(THREE, drumR * 1.12, domeH);
  const onionMesh = new THREE.Mesh(onionGeo, mats.roof);
  onionMesh.position.y = roofY + drumH;
  onionMesh.castShadow = true;
  onionMesh.receiveShadow = true;
  domeGroup.add(onionMesh);

  // Gilded lotus & crescent finial
  const finialBaseY = roofY + drumH + domeH * 0.98;
  const finialH = H * 0.11;
  domeGroup.add(makeCyl(THREE, 0.18, 0.45, finialH, 10, mats.accent, 0, finialBaseY, 0));
  const orb1 = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.7, drumR * 0.08), 14, 12), mats.accent);
  orb1.position.y = finialBaseY + finialH * 0.35;
  const orb2 = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.5, drumR * 0.06), 14, 12), mats.accent);
  orb2.position.y = finialBaseY + finialH * 0.65;
  domeGroup.add(orb1, orb2);

  // 4 Octagonal Chhatri Kiosks framing the central dome
  const chhatriOffset = bodyW * 0.31;
  const chhatriR = bodyW * 0.095;
  const chhatriH = H * 0.13;
  const smallDomeGeo = createOnionDomeGeometry(THREE, chhatriR * 1.06, chhatriH * 0.62);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const ch = new THREE.Group();
      ch.position.set(sx * chhatriOffset, roofY, sz * chhatriOffset);
      for (let p = 0; p < 8; p++) {
        const pa = (p / 8) * Math.PI * 2;
        ch.add(makeCyl(THREE, chhatriR * 0.12, chhatriR * 0.14, chhatriH * 0.56, 6, mats.primary, Math.cos(pa) * chhatriR * 0.78, 0, Math.sin(pa) * chhatriR * 0.78));
      }
      ch.add(makeCyl(THREE, chhatriR * 1.15, chhatriR * 1.05, chhatriH * 0.1, 8, mats.secondary, 0, chhatriH * 0.52, 0));
      const sd = new THREE.Mesh(smallDomeGeo, mats.roof);
      sd.position.y = chhatriH * 0.6;
      sd.castShadow = true;
      ch.add(sd);
      ch.add(makeCyl(THREE, 0.12, 0.25, chhatriH * 0.28, 8, mats.accent, 0, chhatriH * 1.18, 0));
      domeGroup.add(ch);
    }
  }
  addPiece(domeGroup, { buildStart: 5.2, buildEnd: 8.0 });

  // 4. Four Tapered Corner Minarets with Triple Balconies (step 6.2 -> 9.4)
  const minaretCount = Math.max(0, Math.min(4, spec.architecture?.towerCount ?? 4));
  if (minaretCount > 0) {
    const minGroup = new THREE.Group();
    const minH = H * clamp(spec.architecture?.towerHeightRatio || 0.58, 0.45, 0.76);
    const minR = Math.max(1.8, W * 0.036);
    const corners = [
      [-W * 0.45, -D * 0.45],
      [W * 0.45, -D * 0.45],
      [W * 0.45, D * 0.45],
      [-W * 0.45, D * 0.45],
    ].slice(0, minaretCount);
    const minDomeGeo = createOnionDomeGeometry(THREE, minR * 0.92, minH * 0.14);

    for (const [mx, mz] of corners) {
      const mt = new THREE.Group();
      mt.position.set(mx, baseTopY, mz);
      mt.add(makeCyl(THREE, minR * 1.28, minR * 1.32, minH * 0.08, 8, mats.secondary, 0, 0, 0));
      mt.add(makeCyl(THREE, minR * 0.66, minR, minH * 0.82, 20, mats.primary, 0, minH * 0.08, 0));
      // 3 cantilevered balcony rings
      for (const frac of [0.34, 0.62, 0.88]) {
        const br = minR * (1.28 - frac * 0.34);
        mt.add(makeCyl(THREE, br * 1.12, br * 0.92, minH * 0.032, 20, mats.secondary, 0, minH * frac, 0));
      }
      // Open crown cupola
      const crownY = minH * 0.9;
      for (let p = 0; p < 8; p++) {
        const pa = (p / 8) * Math.PI * 2;
        mt.add(makeCyl(THREE, minR * 0.08, minR * 0.09, minH * 0.1, 6, mats.primary, Math.cos(pa) * minR * 0.62, crownY, Math.sin(pa) * minR * 0.62));
      }
      const md = new THREE.Mesh(minDomeGeo, mats.roof);
      md.position.y = crownY + minH * 0.095;
      md.castShadow = true;
      mt.add(md);
      mt.add(makeCyl(THREE, 0.08, 0.18, minH * 0.07, 6, mats.accent, 0, crownY + minH * 0.22, 0));
      minGroup.add(mt);
    }
    addPiece(minGroup, { buildStart: 6.0, buildEnd: 9.2 });
  }

  // 5. Flanking Red Sandstone Pavilions & Cypress Garden Avenues (step 8.2 -> 10.4)
  const gardenGroup = new THREE.Group();
  for (const sx of [-1, 1]) {
    const px = sx * W * 0.92;
    gardenGroup.add(makeBox(THREE, W * 0.24, H * 0.24, D * 0.56, mats.ground, px, 0, 0));
    const sideDome = new THREE.Mesh(createOnionDomeGeometry(THREE, W * 0.085, H * 0.14), mats.primary);
    sideDome.position.set(px, H * 0.24, 0);
    sideDome.castShadow = true;
    gardenGroup.add(sideDome);
  }
  // Cypress avenues bordering reflecting pool
  const treeCount = 16;
  const cypressGeo = new THREE.ConeGeometry(1.4, 9.5, 8);
  cypressGeo.translate(0, 4.75, 0);
  const cypressInst = new THREE.InstancedMesh(cypressGeo, mats.foliage, treeCount);
  const dummy = new THREE.Object3D();
  let ti = 0;
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 8; k++) {
      dummy.position.set(sx * (W * 0.16 + 3), 0, D * 0.62 + k * 14);
      const sc = 0.88 + (k % 3) * 0.12;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      cypressInst.setMatrixAt(ti++, dummy.matrix);
    }
  }
  cypressInst.instanceMatrix.needsUpdate = true;
  cypressInst.computeBoundingSphere();
  cypressInst.castShadow = true;
  gardenGroup.add(cypressInst);
  addPiece(gardenGroup, { buildStart: 8.2, buildEnd: 10.3 });
}

function buildClassicalTemple(THREE, mats, dims, spec, addPiece) {
  const { W, H, D } = dims;
  const colX = Math.max(4, Math.min(12, spec.architecture?.bayCountX || 8));
  const colZ = Math.max(6, Math.min(20, spec.architecture?.bayCountZ || 17));

  const crepH = H * 0.14;
  const colH = H * 0.54;
  const entabH = H * 0.16;
  const pedH = H * 0.16;

  // 1. Acropolis Bedrock Shelf + 3-Step Marble Crepidoma & Stylobate (step 0.2 -> 2.4)
  const baseGroup = new THREE.Group();
  baseGroup.add(makeBox(THREE, W * 1.24, crepH * 0.35, D * 1.14, mats.ground, 0, 0, 0));
  for (let s = 0; s < 3; s++) {
    const pad = (2 - s) * 1.25;
    baseGroup.add(makeBox(THREE, W + pad * 2, crepH * 0.28, D + pad * 2, mats.primary, 0, crepH * (0.28 + s * 0.24), 0));
  }
  addPiece(baseGroup, { buildStart: 0.15, buildEnd: 2.3 });

  const stylobateY = crepH * 1.02;

  // 2. Fluted Doric Peristyle Colonnade (step 2.2 -> 5.4)
  const colGroup = new THREE.Group();
  const colR = Math.min(W / (colX * 2.7), D / (colZ * 2.7));
  const colGeo = createClassicalColumnGeometry(THREE, colR, colH);
  const positions = [];
  const xSpan = W - colR * 3.0;
  const zSpan = D - colR * 3.0;

  for (let ix = 0; ix < colX; ix++) {
    const x = -xSpan * 0.5 + (ix / (colX - 1)) * xSpan;
    positions.push([x, -zSpan * 0.5]);
    positions.push([x, zSpan * 0.5]);
  }
  for (let iz = 1; iz < colZ - 1; iz++) {
    const z = -zSpan * 0.5 + (iz / (colZ - 1)) * zSpan;
    positions.push([-xSpan * 0.5, z]);
    positions.push([xSpan * 0.5, z]);
  }
  // Inner prostyle porch columns (front & back)
  for (let ix = 1; ix < colX - 1; ix++) {
    const x = -xSpan * 0.5 + (ix / (colX - 1)) * xSpan;
    positions.push([x, zSpan * 0.36]);
    positions.push([x, -zSpan * 0.36]);
  }

  const colInst = new THREE.InstancedMesh(colGeo, mats.primary, positions.length);
  const dummy = new THREE.Object3D();
  positions.forEach(([x, z], i) => {
    dummy.position.set(x, stylobateY, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    colInst.setMatrixAt(i, dummy.matrix);
  });
  colInst.instanceMatrix.needsUpdate = true;
  colInst.computeBoundingSphere();
  colInst.castShadow = true;
  colInst.receiveShadow = true;
  colGroup.add(colInst);
  addPiece(colGroup, { buildStart: 2.2, buildEnd: 5.2 });

  // 3. Inner Cella Sanctuary Walls (step 4.6 -> 7.0)
  const cellaGroup = new THREE.Group();
  const cellaW = W * 0.64;
  const cellaD = D * 0.62;
  const wallT = Math.max(1.0, W * 0.045);
  cellaGroup.add(makeBox(THREE, wallT, colH * 0.98, cellaD, mats.secondary, -cellaW * 0.5, stylobateY, 0));
  cellaGroup.add(makeBox(THREE, wallT, colH * 0.98, cellaD, mats.secondary, cellaW * 0.5, stylobateY, 0));
  // Cross divider wall between Naos and Treasury
  cellaGroup.add(makeBox(THREE, cellaW, colH * 0.96, wallT, mats.secondary, 0, stylobateY, -cellaD * 0.18));
  // Front & rear portal walls with dark doorway recesses
  const frontPortalGeo = createArchPanelGeometry(THREE, cellaW, colH * 0.98, wallT, cellaW * 0.32, colH * 0.72, false);
  const frontPortal = new THREE.Mesh(frontPortalGeo, mats.secondary);
  frontPortal.position.set(0, stylobateY, cellaD * 0.5);
  frontPortal.castShadow = true;
  const rearPortal = new THREE.Mesh(frontPortalGeo, mats.secondary);
  rearPortal.position.set(0, stylobateY, -cellaD * 0.5);
  rearPortal.castShadow = true;
  cellaGroup.add(frontPortal, rearPortal);
  cellaGroup.add(makeBox(THREE, cellaW * 0.32, colH * 0.7, 0.5, mats.darkRecess, 0, stylobateY, cellaD * 0.48));
  addPiece(cellaGroup, { buildStart: 4.5, buildEnd: 6.9 });

  // 4. Entablature, Triglyphs, Cornice & Sculpted Triangular Pediments (step 6.6 -> 9.0)
  const entabGroup = new THREE.Group();
  const entabY = stylobateY + colH;
  // Architrave + Frieze + Projecting Geison Cornice
  entabGroup.add(makeBox(THREE, W * 0.98, entabH * 0.45, D * 0.98, mats.primary, 0, entabY, 0));
  entabGroup.add(makeBox(THREE, W * 0.99, entabH * 0.4, D * 0.99, mats.secondary, 0, entabY + entabH * 0.44, 0));
  entabGroup.add(makeBox(THREE, W * 1.04, entabH * 0.18, D * 1.03, mats.primary, 0, entabY + entabH * 0.84, 0));

  // Rhythmic Triglyph blocks along frieze perimeter
  const triglyphs = [];
  for (let i = 0; i < colX * 2 - 1; i++) {
    const x = -W * 0.47 + (i / (colX * 2 - 2)) * W * 0.94;
    triglyphs.push([x, D * 0.498, 0]);
    triglyphs.push([x, -D * 0.498, 0]);
  }
  for (let i = 1; i < colZ * 2 - 2; i++) {
    const z = -D * 0.48 + (i / (colZ * 2 - 2)) * D * 0.96;
    triglyphs.push([W * 0.498, z, Math.PI * 0.5]);
    triglyphs.push([-W * 0.498, z, Math.PI * 0.5]);
  }
  const trigGeo = new THREE.BoxGeometry(colR * 0.65, entabH * 0.36, 0.45);
  const trigInst = new THREE.InstancedMesh(trigGeo, mats.primary, triglyphs.length);
  triglyphs.forEach(([x, z, ry], idx) => {
    dummy.position.set(x, entabY + entabH * 0.64, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    trigInst.setMatrixAt(idx, dummy.matrix);
  });
  trigInst.instanceMatrix.needsUpdate = true;
  trigInst.computeBoundingSphere();
  entabGroup.add(trigInst);

  // East & West Pediments
  const pedY = entabY + entabH;
  const pedGeo = createPedimentGeometry(THREE, W * 1.03, pedH, Math.max(1.8, D * 0.04));
  const frontPed = new THREE.Mesh(pedGeo, mats.primary);
  frontPed.position.set(0, pedY, D * 0.485);
  frontPed.castShadow = true;
  const rearPed = new THREE.Mesh(pedGeo, mats.primary);
  rearPed.position.set(0, pedY, -D * 0.485);
  rearPed.castShadow = true;
  entabGroup.add(frontPed, rearPed);
  addPiece(entabGroup, { buildStart: 6.6, buildEnd: 8.9 });

  // 5. Pitched Marble-Tiled Roof (step 8.5 -> 10.4)
  const roofGroup = new THREE.Group();
  const roofSlopeLen = Math.hypot(W * 0.53, pedH * 1.02);
  const slopeAngle = Math.atan2(pedH, W * 0.51);
  for (const sx of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(roofSlopeLen, Math.max(0.6, H * 0.028), D * 1.02), mats.roof);
    slab.position.set(sx * W * 0.26, pedY + pedH * 0.52, 0);
    slab.rotation.z = -sx * slopeAngle;
    slab.castShadow = true;
    slab.receiveShadow = true;
    roofGroup.add(slab);
  }
  // Ridge beam & acroteria ornaments
  roofGroup.add(makeBox(THREE, Math.max(0.8, W * 0.03), Math.max(0.7, pedH * 0.14), D * 1.03, mats.primary, 0, pedY + pedH * 0.96, 0));
  addPiece(roofGroup, { buildStart: 8.5, buildEnd: 10.3 });
}

function buildGothicCathedral(THREE, mats, dims, spec, addPiece) {
  const { W, H, D } = dims;
  const naveW = W * 0.54;
  const aisleW = W * 0.94;
  const naveH = H * 0.44;
  const aisleH = H * 0.24;
  const towerH = H * clamp(spec.architecture?.towerHeightRatio || 0.72, 0.58, 0.85);
  const towerW = W * 0.34;
  const towerD = D * 0.15;
  const frontZ = D * 0.42;

  // 1. Foundation Plinth & Choir Apse (step 0.2 -> 2.4)
  const foundGroup = new THREE.Group();
  foundGroup.add(makeBox(THREE, aisleW * 1.06, H * 0.035, D * 0.98, mats.secondary, 0, 0, 0));
  // Semicircular Eastern Apse
  foundGroup.add(makeCyl(THREE, aisleW * 0.46, aisleW * 0.48, aisleH, 18, mats.primary, 0, H * 0.03, -D * 0.42));
  foundGroup.add(makeCyl(THREE, naveW * 0.48, naveW * 0.49, naveH, 18, mats.primary, 0, H * 0.03, -D * 0.41));
  addPiece(foundGroup, { buildStart: 0.15, buildEnd: 2.4 });

  // 2. Nave, Side Aisles, Transept & Flying Buttresses (step 2.2 -> 5.8)
  const naveGroup = new THREE.Group();
  naveGroup.add(makeBox(THREE, aisleW, aisleH, D * 0.78, mats.secondary, 0, H * 0.03, -D * 0.02));
  naveGroup.add(makeBox(THREE, naveW, naveH, D * 0.80, mats.primary, 0, H * 0.03, -D * 0.02));
  // Crossing Transept Arms
  naveGroup.add(makeBox(THREE, W * 1.16, naveH * 1.02, D * 0.17, mats.primary, 0, H * 0.03, -D * 0.04));

  // Clerestory lancet windows along nave flanks
  const bays = Math.max(6, Math.min(12, spec.architecture?.bayCountZ || 10));
  for (let i = 0; i < bays; i++) {
    const z = frontZ - towerD * 1.15 - (i / Math.max(1, bays - 1)) * (D * 0.68);
    if (Math.abs(z + D * 0.04) < D * 0.1) continue; // skip transept intersection
    for (const sx of [-1, 1]) {
      // Dark tall Gothic window lancet
      naveGroup.add(makeBox(THREE, 0.6, naveH * 0.34, D * 0.034, mats.glass, sx * (naveW * 0.5 + 0.1), aisleH + naveH * 0.1, z));

      // Outer Buttress Pier + Pinnacle
      const pierX = sx * (aisleW * 0.53);
      naveGroup.add(makeBox(THREE, W * 0.065, naveH * 0.88, D * 0.032, mats.secondary, pierX, H * 0.03, z));
      const pinnacle = new THREE.Mesh(new THREE.ConeGeometry(W * 0.035, H * 0.085, 4), mats.primary);
      pinnacle.position.set(pierX, H * 0.03 + naveH * 0.88 + H * 0.042, z);
      pinnacle.rotation.y = Math.PI * 0.25;
      pinnacle.castShadow = true;
      naveGroup.add(pinnacle);

      // Iconic Double-Tier Flying Buttress Arches (`TubeGeometry`)
      for (const tierY of [0.58, 0.82]) {
        const p0 = new THREE.Vector3(sx * (aisleW * 0.52), naveH * (tierY - 0.16), z);
        const p1 = new THREE.Vector3(sx * (naveW * 0.5 + aisleW * 0.5) * 0.5, naveH * (tierY - 0.01), z);
        const p2 = new THREE.Vector3(sx * (naveW * 0.49), naveH * (tierY + 0.06), z);
        const flyerCurve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
        const flyer = new THREE.Mesh(
          new THREE.TubeGeometry(flyerCurve, 10, Math.max(0.42, W * 0.014), 6, false),
          mats.primary
        );
        flyer.castShadow = true;
        naveGroup.add(flyer);
      }
    }
  }
  addPiece(naveGroup, { buildStart: 2.3, buildEnd: 5.7 });

  // 3. Monumental West Facade: Triple Portals, Gallery of Kings & Rose Window (step 4.8 -> 7.4)
  const facadeGroup = new THREE.Group();
  const facW = W * 0.96;
  const portalH = H * 0.22;
  const portalGeo = createArchPanelGeometry(THREE, facW / 3, portalH, towerD * 0.32, (facW / 3) * 0.62, portalH * 0.8, true);
  for (let p = -1; p <= 1; p++) {
    const portal = new THREE.Mesh(portalGeo, mats.primary);
    portal.position.set(p * (facW / 3), H * 0.03, frontZ + towerD * 0.45);
    portal.castShadow = true;
    facadeGroup.add(portal);
    facadeGroup.add(makeBox(THREE, (facW / 3) * 0.58, portalH * 0.76, 0.7, mats.darkRecess, p * (facW / 3), H * 0.03, frontZ + towerD * 0.34));
  }
  // Gallery of Kings horizontal sculpted frieze
  facadeGroup.add(makeBox(THREE, facW * 1.02, H * 0.055, towerD * 0.42, mats.secondary, 0, H * 0.03 + portalH, frontZ + towerD * 0.36));
  // Central West Rose Wall & Sculpted Tracery Rose Window
  const roseY = H * 0.03 + portalH + H * 0.145;
  const roseR = Math.min(facW * 0.13, H * 0.078);
  facadeGroup.add(makeBox(THREE, facW * 0.96, H * 0.22, towerD * 0.65, mats.primary, 0, H * 0.03 + portalH + H * 0.05, frontZ + towerD * 0.14));
  const roseBack = new THREE.Mesh(new THREE.CylinderGeometry(roseR, roseR, 0.8, 24), mats.glass);
  roseBack.rotation.x = Math.PI / 2;
  roseBack.position.set(0, roseY, frontZ + towerD * 0.47);
  const roseRim = new THREE.Mesh(new THREE.TorusGeometry(roseR, roseR * 0.12, 8, 24), mats.secondary);
  roseRim.position.set(0, roseY, frontZ + towerD * 0.5);
  facadeGroup.add(roseBack, roseRim);
  for (let spoke = 0; spoke < 12; spoke++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(roseR * 1.92, roseR * 0.07, 0.5), mats.secondary);
    sp.position.set(0, roseY, frontZ + towerD * 0.5);
    sp.rotation.z = (spoke / 12) * Math.PI;
    facadeGroup.add(sp);
  }
  // Open Arcade Gallery bridging the two towers
  facadeGroup.add(makeBox(THREE, facW * 1.01, H * 0.07, towerD * 0.5, mats.secondary, 0, H * 0.03 + portalH + H * 0.27, frontZ + towerD * 0.25));
  addPiece(facadeGroup, { buildStart: 4.8, buildEnd: 7.4 });

  // 4. Twin 69 m West Bell Towers with Tall Louvered Lancets (step 6.8 -> 9.1)
  const towerGroup = new THREE.Group();
  const towerStartY = H * 0.03 + portalH + H * 0.27;
  const upperTowerH = Math.max(8, towerH - towerStartY);
  for (const sx of [-1, 1]) {
    const tx = sx * (facW * 0.33);
    towerGroup.add(makeBox(THREE, towerW, upperTowerH, towerD, mats.primary, tx, towerStartY, frontZ));
    // Twin vertical louvered belfry windows on front & sides
    for (const bx of [-0.22, 0.22]) {
      towerGroup.add(makeBox(THREE, towerW * 0.22, upperTowerH * 0.68, 0.6, mats.darkRecess, tx + bx * towerW, towerStartY + upperTowerH * 0.12, frontZ + towerD * 0.5 + 0.1));
      towerGroup.add(makeBox(THREE, 0.6, upperTowerH * 0.68, towerD * 0.24, mats.darkRecess, tx + sx * (towerW * 0.5 + 0.1), towerStartY + upperTowerH * 0.12, frontZ + bx * towerD));
    }
    // Crown balustrade cornice
    towerGroup.add(makeBox(THREE, towerW * 1.07, H * 0.025, towerD * 1.07, mats.secondary, tx, towerH, frontZ));
  }
  addPiece(towerGroup, { buildStart: 6.7, buildEnd: 9.0 });

  // 5. Steep Lead Roof ("La Forêt") & 96 m Crossing Flèche Spire (step 8.2 -> 10.4)
  const roofGroup = new THREE.Group();
  const roofH = H * 0.16;
  const roofBaseY = H * 0.03 + naveH;
  const slopeLen = Math.hypot(naveW * 0.54, roofH);
  const slopeAng = Math.atan2(roofH, naveW * 0.5);
  for (const sx of [-1, 1]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.7, D * 0.8), mats.roof);
    s.position.set(sx * naveW * 0.26, roofBaseY + roofH * 0.48, -D * 0.03);
    s.rotation.z = -sx * slopeAng;
    s.castShadow = true;
    roofGroup.add(s);
  }
  // Transept pitched roofs & pointed gables
  const transGableGeo = createPedimentGeometry(THREE, D * 0.18, roofH * 1.08, 1.4);
  for (const sx of [-1, 1]) {
    const g = new THREE.Mesh(transGableGeo, mats.primary);
    g.rotation.y = Math.PI * 0.5;
    g.position.set(sx * W * 0.58, roofBaseY, -D * 0.04);
    roofGroup.add(g);
  }
  // Crossing Flèche Spire rising to full H
  if (spec.architecture?.hasSpire !== false) {
    const spireBaseY = roofBaseY + roofH * 0.85;
    const spireH = Math.max(10, H - spireBaseY);
    const spireR = Math.max(1.8, naveW * 0.13);
    roofGroup.add(makeCyl(THREE, spireR * 0.82, spireR, spireH * 0.26, 8, mats.roof, 0, spireBaseY, -D * 0.04));
    const needle = new THREE.Mesh(new THREE.ConeGeometry(spireR * 0.78, spireH * 0.72, 8), mats.roof);
    needle.position.set(0, spireBaseY + spireH * 0.26 + spireH * 0.36, -D * 0.04);
    needle.castShadow = true;
    roofGroup.add(needle);
    roofGroup.add(makeCyl(THREE, 0.12, 0.22, spireH * 0.14, 6, mats.accent, 0, spireBaseY + spireH * 0.9, -D * 0.04));
  }
  addPiece(roofGroup, { buildStart: 8.2, buildEnd: 10.4 });
}

function buildSteppedPyramid(THREE, mats, dims, spec, addPiece) {
  const { W, H, D } = dims;
  const tiers = Math.max(4, Math.min(12, spec.architecture?.tierCount || 9));
  const hasSanctuary = spec.architecture?.taperRatio > 0.14;
  const pyramidH = hasSanctuary ? H * 0.84 : H;

  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers;
    const t1 = (i + 1) / tiers;
    const wBot = W * (1 - t0 * (hasSanctuary ? 0.78 : 0.96));
    const wTop = W * (1 - t1 * (hasSanctuary ? 0.78 : 0.96));
    const dBot = D * (1 - t0 * (hasSanctuary ? 0.78 : 0.96));
    const tierH = pyramidH / tiers;
    const g = new THREE.Group();
    // Sloped frustum stone tier (4-sided cylinder rotated 45 deg)
    const rBot = Math.hypot(wBot, dBot) * 0.5;
    const rTop = Math.hypot(wTop, dBot * (wTop / Math.max(1, wBot))) * 0.5;
    const frustum = makeCyl(THREE, rTop, rBot, tierH * 1.01, 4, i % 2 === 0 ? mats.primary : mats.secondary, 0, t0 * pyramidH, 0);
    frustum.rotation.y = Math.PI * 0.25;
    g.add(frustum);
    addPiece(g, { buildStart: 0.2 + t0 * 7.8, buildEnd: 1.4 + t0 * 7.8 });
  }

  // Grand monumental axial staircases on all 4 faces if stepped temple
  if (hasSanctuary) {
    const stairGroup = new THREE.Group();
    const stairW = W * 0.15;
    const run = W * 0.42;
    const len = Math.hypot(run, pyramidH);
    const ang = Math.atan2(pyramidH, run);
    for (let s = 0; s < 4; s++) {
      const h = new THREE.Group();
      h.rotation.y = (s * Math.PI) / 2;
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(stairW, 2.2, len), mats.secondary);
      ramp.position.set(0, pyramidH * 0.5, W * 0.31);
      ramp.rotation.x = ang;
      ramp.castShadow = true;
      h.add(ramp);
      stairGroup.add(h);
    }
    // Summit sanctuary temple
    const topW = W * 0.22;
    stairGroup.add(makeBox(THREE, topW, H * 0.16, topW, mats.primary, 0, pyramidH, 0));
    stairGroup.add(makeBox(THREE, topW * 0.4, H * 0.1, 0.8, mats.darkRecess, 0, pyramidH, topW * 0.51));
    addPiece(stairGroup, { buildStart: 7.4, buildEnd: 10.2 });
  } else {
    // Gilded capstone pyramidion
    const cap = new THREE.Mesh(new THREE.ConeGeometry(W * 0.06, H * 0.07, 4), mats.accent);
    cap.position.y = pyramidH + H * 0.03;
    cap.rotation.y = Math.PI * 0.25;
    addPiece(cap, { buildStart: 8.6, buildEnd: 10.4 });
  }
}

function buildSkyscraperTower(THREE, mats, dims, spec, addPiece) {
  const { W, H, D } = dims;
  const tiers = Math.max(3, Math.min(7, spec.architecture?.tierCount || 5));
  const spireH = spec.architecture?.hasSpire !== false ? H * clamp(spec.architecture?.spireHeightRatio || 0.2, 0.12, 0.32) : 0;
  const bodyH = H - spireH;

  let curY = 0;
  for (let t = 0; t < tiers; t++) {
    const u = t / tiers;
    const frac = t === 0 ? 0.16 : (1 - 0.16) / (tiers - 1);
    const th = bodyH * frac;
    const shrink = 1 - Math.pow(u, 1.15) * (1 - clamp(spec.architecture?.taperRatio || 0.28, 0.18, 0.65));
    const tw = W * shrink;
    const td = D * shrink;

    const tierG = new THREE.Group();
    tierG.add(makeBox(THREE, tw, th, td, mats.primary, 0, curY, 0));
    // Vertical stone mullions / Art Deco ribs + recessed glazing strips
    const baysX = Math.max(3, Math.round(tw / 6));
    for (let i = 0; i < baysX; i++) {
      const px = -tw * 0.44 + (i / Math.max(1, baysX - 1)) * tw * 0.88;
      tierG.add(makeBox(THREE, Math.max(0.5, tw * 0.03), th * 0.94, td * 1.02, mats.secondary, px, curY + th * 0.03, 0));
    }
    tierG.add(makeBox(THREE, tw * 0.96, th * 0.88, td * 0.96, mats.glass, 0, curY + th * 0.05, 0));
    // Setback cornice collar
    tierG.add(makeBox(THREE, tw * 1.03, Math.max(0.8, th * 0.05), td * 1.03, mats.secondary, 0, curY + th * 0.95, 0));
    addPiece(tierG, { buildStart: 0.3 + u * 7.6, buildEnd: 1.9 + u * 7.6 });
    curY += th;
  }

  if (spireH > 1) {
    const spireG = new THREE.Group();
    const baseR = Math.min(W, D) * 0.14;
    spireG.add(makeCyl(THREE, baseR * 0.62, baseR, spireH * 0.45, 16, mats.accent, 0, curY, 0));
    spireG.add(makeCyl(THREE, baseR * 0.08, baseR * 0.42, spireH * 0.56, 12, mats.accent, 0, curY + spireH * 0.44, 0));
    addPiece(spireG, { buildStart: 8.0, buildEnd: 10.4 });
  }
}

function buildPagodaTiered(THREE, mats, dims, spec, addPiece) {
  const { W, H, D } = dims;
  const tiers = Math.max(3, Math.min(7, spec.architecture?.tierCount || 5));
  const plinthH = H * 0.12;
  const spireH = H * 0.16;
  const bodyH = H - plinthH - spireH;

  const baseG = new THREE.Group();
  baseG.add(makeBox(THREE, W * 1.15, plinthH * 0.55, D * 1.15, mats.secondary, 0, 0, 0));
  baseG.add(makeBox(THREE, W * 0.96, plinthH * 0.5, D * 0.96, mats.primary, 0, plinthH * 0.5, 0));
  addPiece(baseG, { buildStart: 0.2, buildEnd: 2.0 });

  let curY = plinthH;
  for (let t = 0; t < tiers; t++) {
    const u = t / tiers;
    const th = bodyH / tiers;
    const shrink = 1 - u * 0.45;
    const tw = W * 0.72 * shrink;
    const td = D * 0.72 * shrink;

    const g = new THREE.Group();
    g.add(makeBox(THREE, tw, th * 0.76, td, mats.primary, 0, curY, 0));
    // Sweeping projecting pagoda eaves roof
    const eaveR = Math.hypot(tw, td) * 0.72;
    const roof = makeCyl(THREE, eaveR * 0.52, eaveR, th * 0.34, 4, mats.roof, 0, curY + th * 0.7, 0);
    roof.rotation.y = Math.PI * 0.25;
    g.add(roof);
    addPiece(g, { buildStart: 1.6 + u * 6.8, buildEnd: 3.1 + u * 6.8 });
    curY += th;
  }

  const spire = makeCyl(THREE, 0.2, Math.min(W, D) * 0.05, spireH, 10, mats.accent, 0, curY, 0);
  addPiece(spire, { buildStart: 8.4, buildEnd: 10.4 });
}

function buildSuspensionBridge(THREE, mats, dims, spec, addPiece) {
  const { W, H, D } = dims;
  const span = Math.max(W, D);
  const deckY = H * 0.28;
  const deckW = Math.max(12, Math.min(W, D) * 0.32);
  const towerX = span * 0.27;

  // 1. Foundations & Piers in Water (step 0.2 -> 2.4)
  const pierG = new THREE.Group();
  for (const sx of [-1, 1]) {
    pierG.add(makeBox(THREE, deckW * 0.55, deckY * 0.45, deckW * 1.45, mats.secondary, sx * towerX, 0, 0));
  }
  addPiece(pierG, { buildStart: 0.2, buildEnd: 2.3 });

  // 2. Twin Monumental Pylon Towers with Cross Struts (step 2.0 -> 6.0)
  const towersG = new THREE.Group();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      towersG.add(makeBox(THREE, deckW * 0.22, H, deckW * 0.22, mats.primary, sx * towerX, deckY * 0.4, sz * deckW * 0.52));
    }
    for (const frac of [0.34, 0.56, 0.76, 0.94]) {
      towersG.add(makeBox(THREE, deckW * 0.18, H * 0.045, deckW * 1.08, mats.secondary, sx * towerX, H * frac, 0));
    }
  }
  addPiece(towersG, { buildStart: 2.0, buildEnd: 5.8 });

  // 3. Catenary Main Cables & Vertical Suspenders (step 5.4 -> 8.2)
  const cableG = new THREE.Group();
  for (const sz of [-1, 1]) {
    const zPos = sz * deckW * 0.52;
    const pts = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = -span * 0.5 + u * span;
      let y;
      if (Math.abs(x) <= towerX) {
        const s = x / towerX;
        y = deckY + (H - deckY) * (s * s);
      } else {
        const s = (Math.abs(x) - towerX) / (span * 0.5 - towerX);
        y = H * (1 - s * 0.72) + deckY * (s * 0.72);
      }
      pts.push(new THREE.Vector3(x, y, zPos));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    cableG.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, Math.max(0.45, deckW * 0.032), 8, false), mats.accent));

    // Vertical suspender cables
    for (let k = 1; k < 24; k++) {
      const x = -span * 0.48 + (k / 24) * span * 0.96;
      if (Math.abs(Math.abs(x) - towerX) < deckW * 0.22) continue;
      let y;
      if (Math.abs(x) <= towerX) {
        const s = x / towerX;
        y = deckY + (H - deckY) * (s * s);
      } else {
        const s = (Math.abs(x) - towerX) / (span * 0.5 - towerX);
        y = H * (1 - s * 0.72) + deckY * (s * 0.72);
      }
      cableG.add(makeCyl(THREE, 0.14, 0.14, Math.max(1, y - deckY), 5, mats.secondary, x, deckY, zPos));
    }
  }
  addPiece(cableG, { buildStart: 5.4, buildEnd: 8.2 });

  // 4. Suspended Roadway Truss Deck (step 7.2 -> 10.2)
  const deckG = new THREE.Group();
  deckG.add(makeBox(THREE, span * 1.02, H * 0.04, deckW, mats.roof, 0, deckY - H * 0.02, 0));
  addPiece(deckG, { buildStart: 7.0, buildEnd: 10.2 });
}

function buildBasilicaOrPalace(THREE, mats, dims, spec, addPiece) {
  const { W, H, D } = dims;
  const arch = spec.architecture || {};
  const plinthH = H * clamp(arch.plinthHeightRatio || 0.08, 0.04, 0.16);
  const hasDome = arch.hasCentralDome || spec.archetype === 'basilica_dome';
  const bodyH = hasDome ? H * 0.48 : H * 0.66;

  // 1. Stepped Plinth & Substructure
  const baseG = new THREE.Group();
  baseG.add(makeBox(THREE, W * 1.06, plinthH, D * 1.06, mats.secondary, 0, 0, 0));
  addPiece(baseG, { buildStart: 0.15, buildEnd: 2.2 });

  // 2. Main Architectural Body + Colonnaded Portico / Wings
  const bodyG = new THREE.Group();
  bodyG.add(makeBox(THREE, W * 0.88, bodyH, D * 0.82, mats.primary, 0, plinthH, 0));

  // Front Portico Colonnade + Optional Pediment
  const portCols = Math.max(4, Math.min(10, arch.bayCountX || 6));
  const portW = W * 0.56;
  const portH = bodyH * 0.84;
  const colR = Math.min(portW / (portCols * 3.1), 1.6);
  const colGeo = createClassicalColumnGeometry(THREE, colR, portH);
  for (let i = 0; i < portCols; i++) {
    const cx = -portW * 0.45 + (i / Math.max(1, portCols - 1)) * portW * 0.9;
    const cm = new THREE.Mesh(colGeo, mats.primary);
    cm.position.set(cx, plinthH, D * 0.47);
    cm.castShadow = true;
    bodyG.add(cm);
  }
  bodyG.add(makeBox(THREE, portW * 1.04, bodyH * 0.16, D * 0.16, mats.secondary, 0, plinthH + portH, D * 0.44));
  if (arch.hasPediment || spec.archetype === 'basilica_dome') {
    const ped = new THREE.Mesh(createPedimentGeometry(THREE, portW * 1.04, bodyH * 0.24, D * 0.16), mats.primary);
    ped.position.set(0, plinthH + portH + bodyH * 0.16, D * 0.44);
    ped.castShadow = true;
    bodyG.add(ped);
  }

  // Facade window arcades
  const bays = Math.max(4, Math.min(12, arch.bayCountZ || 8));
  for (let i = 0; i < bays; i++) {
    const z = -D * 0.34 + (i / Math.max(1, bays - 1)) * D * 0.68;
    for (const sx of [-1, 1]) {
      bodyG.add(makeBox(THREE, 0.7, bodyH * 0.34, D * 0.04, mats.glass, sx * (W * 0.44 + 0.1), plinthH + bodyH * 0.22, z));
      bodyG.add(makeBox(THREE, 0.7, bodyH * 0.22, D * 0.035, mats.glass, sx * (W * 0.44 + 0.1), plinthH + bodyH * 0.64, z));
    }
  }
  addPiece(bodyG, { buildStart: 2.0, buildEnd: 5.8 });

  // 3. Central Drum, Dome & Lantern (or Pitched Palace Roof)
  const crownG = new THREE.Group();
  const roofY = plinthH + bodyH;
  if (hasDome) {
    const domeR = Math.min(W, D) * clamp(arch.domeRadiusRatio || 0.28, 0.18, 0.42);
    const drumH = H * 0.14;
    const domeH = H * clamp(arch.domeHeightRatio || 0.24, 0.14, 0.36);

    crownG.add(makeCyl(THREE, domeR, domeR * 1.04, drumH, 32, mats.secondary, 0, roofY, 0));
    const domeMesh =
      arch.domeStyle === 'onion'
        ? new THREE.Mesh(createOnionDomeGeometry(THREE, domeR * 1.04, domeH), mats.roof)
        : new THREE.Mesh(new THREE.SphereGeometry(domeR, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.roof);
    if (arch.domeStyle !== 'onion') {
      domeMesh.scale.set(1, domeH / Math.max(1, domeR), 1);
    }
    domeMesh.position.y = roofY + drumH;
    domeMesh.castShadow = true;
    crownG.add(domeMesh);

    // Lantern cupola + finial
    const lanY = roofY + drumH + domeH * 0.94;
    crownG.add(makeCyl(THREE, domeR * 0.22, domeR * 0.24, H * 0.08, 12, mats.primary, 0, lanY, 0));
    crownG.add(makeCyl(THREE, 0.15, domeR * 0.24, H * 0.07, 12, mats.accent, 0, lanY + H * 0.08, 0));
  } else {
    // Hip / Mansard Palace Roof
    const r = Math.hypot(W * 0.48, D * 0.45);
    const mansard = makeCyl(THREE, r * 0.72, r, H * 0.24, 4, mats.roof, 0, roofY, 0);
    mansard.rotation.y = Math.PI * 0.25;
    crownG.add(mansard);
  }
  addPiece(crownG, { buildStart: 5.5, buildEnd: 8.8 });

  // 4. Optional Corner Towers / Minarets (e.g. Hagia Sophia, St. Basil's, Baroque churches)
  const towerCount = Math.max(0, Math.min(4, arch.towerCount || 0));
  if (towerCount > 0) {
    const tGroup = new THREE.Group();
    const th = H * clamp(arch.towerHeightRatio || 0.85, 0.55, 1.0);
    const tr = Math.max(1.8, Math.min(W, D) * 0.065);
    const locs =
      towerCount === 1
        ? [[W * 0.48, D * 0.42]]
        : towerCount === 2
        ? [[-W * 0.42, D * 0.42], [W * 0.42, D * 0.42]]
        : [[-W * 0.46, -D * 0.44], [W * 0.46, -D * 0.44], [W * 0.46, D * 0.44], [-W * 0.46, D * 0.44]];
    for (const [tx, tz] of locs) {
      tGroup.add(makeCyl(THREE, tr * 0.72, tr, th * 0.84, 14, mats.primary, tx, plinthH, tz));
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tr * 0.82, th * 0.2, 12), mats.roof);
      cone.position.set(tx, plinthH + th * 0.84 + th * 0.1, tz);
      cone.castShadow = true;
      tGroup.add(cone);
    }
    addPiece(tGroup, { buildStart: 6.8, buildEnd: 9.8 });
  }
}

function buildIronLatticeTower(THREE, mats, dims, addPiece) {
  const { W, H, D } = dims;
  const baseHalf = Math.min(W, D) * 0.45;
  // 4 inclined piers rising to 2 decks + upper shaft + lantern
  const p1Y = H * 0.2;
  const p2Y = H * 0.42;
  const piersG = new THREE.Group();
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * baseHalf, 0, sz * baseHalf),
        new THREE.Vector3(sx * baseHalf * 0.52, p1Y, sz * baseHalf * 0.52),
        new THREE.Vector3(sx * baseHalf * 0.26, p2Y, sz * baseHalf * 0.26),
        new THREE.Vector3(sx * baseHalf * 0.1, H * 0.88, sz * baseHalf * 0.1),
      ]);
      piersG.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, Math.max(0.8, baseHalf * 0.06), 6, false), mats.primary));
    }
  }
  addPiece(piersG, { buildStart: 0.5, buildEnd: 6.5 });

  const decksG = new THREE.Group();
  decksG.add(makeBox(THREE, baseHalf * 1.12, H * 0.04, baseHalf * 1.12, mats.secondary, 0, p1Y, 0));
  decksG.add(makeBox(THREE, baseHalf * 0.62, H * 0.035, baseHalf * 0.62, mats.secondary, 0, p2Y, 0));
  decksG.add(makeBox(THREE, baseHalf * 0.28, H * 0.03, baseHalf * 0.28, mats.accent, 0, H * 0.88, 0));
  decksG.add(makeCyl(THREE, 0.25, baseHalf * 0.12, H * 0.12, 12, mats.accent, 0, H * 0.9, 0));
  addPiece(decksG, { buildStart: 4.5, buildEnd: 10.2 });
}

/**
 * Adds Gemini-generated custom `architecture.extraParts[]` so any unique building
 * gets its distinctive additional domes, towers, obelisks, or wings.
 */
function buildExtraParts(THREE, mats, dims, extraParts, addPiece) {
  if (!Array.isArray(extraParts) || extraParts.length === 0) return;
  const { W, H, D } = dims;
  const matForTone = (tone) =>
    tone === 'secondary' ? mats.secondary : tone === 'accent' ? mats.accent : tone === 'roof' ? mats.roof : mats.primary;

  extraParts.slice(0, 6).forEach((p) => {
    const x = clamp(Number(p.x) || 0, -0.8, 0.8) * W;
    const y = clamp(Number(p.y) || 0, 0, 0.92) * H;
    const z = clamp(Number(p.z) || 0, -0.8, 0.8) * D;
    const pw = clamp(Number(p.w) || 0.12, 0.04, 0.9) * W;
    const ph = clamp(Number(p.h) || 0.18, 0.04, 0.75) * H;
    const pd = clamp(Number(p.d) || 0.12, 0.04, 0.9) * D;
    const mat = matForTone(p.tone);
    const g = new THREE.Group();

    if (p.kind === 'cylinder') {
      g.add(makeCyl(THREE, pw * 0.45, pw * 0.5, ph, 18, mat, x, y, z));
    } else if (p.kind === 'dome') {
      const dm = new THREE.Mesh(new THREE.SphereGeometry(pw * 0.5, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), mat);
      dm.scale.set(1, ph / Math.max(1, pw * 0.5), pd / Math.max(1, pw));
      dm.position.set(x, y, z);
      dm.castShadow = true;
      g.add(dm);
    } else if (p.kind === 'cone' || p.kind === 'obelisk') {
      const segs = p.kind === 'obelisk' ? 4 : 14;
      g.add(makeCyl(THREE, pw * 0.08, pw * 0.45, ph, segs, mat, x, y, z));
    } else if (p.kind === 'pyramid') {
      const py = makeCyl(THREE, 0.15, Math.hypot(pw, pd) * 0.5, ph, 4, mat, x, y, z);
      py.rotation.y = Math.PI * 0.25;
      g.add(py);
    } else if (p.kind === 'arch_gate') {
      const ag = new THREE.Mesh(createArchPanelGeometry(THREE, pw, ph, Math.max(1.5, pd), pw * 0.52, ph * 0.72, false), mat);
      ag.position.set(x, y, z);
      ag.castShadow = true;
      g.add(ag);
    } else {
      g.add(makeBox(THREE, pw, ph, pd, mat, x, y, z));
    }

    addPiece(g, {
      buildStart: clamp(Number(p.buildStart) || 4.0, 0.4, 8.8),
      buildEnd: clamp(Number(p.buildEnd) || 8.5, 1.5, 10.6),
    });
  });
}

/**
 * Main entry point: builds the full 3D monument + contextual environment for any HistoricalBuildingSpec.
 */
export function buildParametricMonument({ THREE, spec, maxAniso = 8 }) {
  // Normalize physical dimensions into a comfortable museum scale (max span ~110..190 scene units)
  // while preserving exact real-world aspect ratios!
  const realW = Math.max(14, Number(spec.widthMeters) || 60);
  const realH = Math.max(12, Number(spec.heightMeters) || 55);
  const realD = Math.max(14, Number(spec.depthMeters) || 60);
  const maxDim = Math.max(realW, realH, realD);
  const scaleFactor = clamp(148 / maxDim, 0.35, 3.2);

  const dims = {
    W: realW * scaleFactor,
    H: realH * scaleFactor,
    D: realD * scaleFactor,
    scaleFactor,
    realW,
    realH,
    realD,
  };

  const materials = createMonumentMaterials(THREE, spec, maxAniso);
  const rootGroup = new THREE.Group();
  rootGroup.name = `monument_${spec.id || 'custom'}`;

  const pieces = [];
  const addPiece = (obj, cfg = {}) => {
    const buildStart = Number.isFinite(cfg.buildStart) ? cfg.buildStart : 0.0;
    const buildEnd = Number.isFinite(cfg.buildEnd) ? cfg.buildEnd : Math.min(10.5, buildStart + 2.0);
    obj.userData.baseY = obj.position.y;
    pieces.push({
      object: obj,
      mode: cfg.mode || 'rise',
      buildStart,
      buildEnd: Math.max(buildStart + 0.15, buildEnd),
      tempEndStart: cfg.tempEndStart ?? 8.8,
      tempEnd: cfg.tempEnd ?? 10.2,
    });
    rootGroup.add(obj);
  };

  // Build contextual environment (always visible)
  const envGroup = buildContextEnvironment(THREE, materials, dims, Boolean(spec.palette?.hasWaterFeature));
  rootGroup.add(envGroup);

  // Dispatch to authentic archetype builder
  const archetype = spec.archetype || 'basilica_dome';
  switch (archetype) {
    case 'amphitheatre':
      buildAmphitheatre(THREE, materials, dims, addPiece);
      break;
    case 'mausoleum_dome':
      buildMausoleumDome(THREE, materials, dims, spec, addPiece);
      break;
    case 'classical_temple':
      buildClassicalTemple(THREE, materials, dims, spec, addPiece);
      break;
    case 'gothic_cathedral':
      buildGothicCathedral(THREE, materials, dims, spec, addPiece);
      break;
    case 'stepped_pyramid':
      buildSteppedPyramid(THREE, materials, dims, spec, addPiece);
      break;
    case 'skyscraper_tower':
      buildSkyscraperTower(THREE, materials, dims, spec, addPiece);
      break;
    case 'pagoda_tiered':
      buildPagodaTiered(THREE, materials, dims, spec, addPiece);
      break;
    case 'suspension_bridge':
      buildSuspensionBridge(THREE, materials, dims, spec, addPiece);
      break;
    case 'iron_lattice_tower':
      buildIronLatticeTower(THREE, materials, dims, addPiece);
      break;
    case 'palace_courtyard':
    case 'basilica_dome':
    default:
      buildBasilicaOrPalace(THREE, materials, dims, spec, addPiece);
      break;
  }

  buildExtraParts(THREE, materials, dims, spec.architecture?.extraParts, addPiece);
  buildConstructionScaffoldingAndCranes(THREE, materials, dims, addPiece);

  return {
    rootGroup,
    envGroup,
    materials,
    pieces,
    dims,
  };
}
