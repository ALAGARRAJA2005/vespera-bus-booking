import * as THREE from 'three';
import { BusRoute, CabinId, SeatData } from '../data/busData';

export interface BusLightSettings {
  headlights: boolean;
  exteriorMarkers: boolean;
  cabinMood: boolean;
}

export interface SeatVisualRef {
  seat: SeatData;
  group: THREE.Group;
  cushionMats: THREE.MeshStandardMaterial[];
  accentMat: THREE.MeshStandardMaterial;
  hitMeshes: THREE.Mesh[];
  baseCushionColor: THREE.Color;
  baseAccentColor: THREE.Color;
}

export interface SeatScreenRef {
  mesh: THREE.Mesh;
  width: number;
  height: number;
}

export interface BusSceneHandles {
  busGroup: THREE.Group;
  roofGroup: THREE.Group;
  treesGroup: THREE.Group;
  streetLightsGroup: THREE.Group;
  cloudsGroup: THREE.Group;
  roadMarkers: THREE.Mesh[];
  wheels: THREE.Group[];
  seatRefs: Map<string, SeatVisualRef>;
  seatScreenRefs: Map<string, SeatScreenRef>;
  hitMeshToSeatId: Map<THREE.Object3D, string>;
  cabinHitZones: Map<THREE.Object3D, CabinId>;
  updateRouteTexture: (route: BusRoute) => void;
  updateSeatStates: (selectedSeatIds: string[], hoveredSeatId: string | null) => void;
  syncSeatOccupancy: (seats: SeatData[]) => void;
  updateLights: (settings: BusLightSettings) => void;
}

function createScreenTexture(route: BusRoute): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 300;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 300);
  grad.addColorStop(0, '#07060d');
  grad.addColorStop(1, '#120f1e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 300);

  ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, 496, 284);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 17px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VESPERA TAMIL NADU', 26, 40);

  ctx.fillStyle = '#c084fc';
  ctx.font = '600 13px JetBrains Mono, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`● LIVE ${route.liveSpeedKmh} KM/H`, 486, 40);

  // Curved Route Arc
  ctx.beginPath();
  ctx.moveTo(96, 160);
  ctx.quadraticCurveTo(256, 82, 416, 160);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 6]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.moveTo(96, 160);
  ctx.quadraticCurveTo(185, 114, 268, 122);
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 3.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(268, 122, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(268, 122, 13, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(route.originCode, 96, 200);
  ctx.fillText(route.destCode, 416, 200);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '400 13px Inter, sans-serif';
  ctx.fillText(`${route.originCity} (${route.originTamil})`, 96, 222);
  ctx.fillText(`${route.destCity} (${route.destTamil})`, 416, 222);

  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '500 12px JetBrains Mono, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`DEP ${route.departure}`, 26, 268);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#c084fc';
  ctx.fillText(`${route.highway} • ${route.distance}`, 256, 268);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText(`ARR ${route.arrival}`, 486, 268);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createDestinationBoardTexture(route: BusRoute): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#07060d';
  ctx.fillRect(0, 0, 512, 96);

  ctx.strokeStyle = '#7c3aed';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 92);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 25px JetBrains Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${route.originCity.toUpperCase()} ➔ ${route.destCity.toUpperCase()}`, 256, 44);

  ctx.fillStyle = '#c084fc';
  ctx.font = '600 18px Inter, sans-serif';
  ctx.fillText(`${route.originTamil} → ${route.destTamil}  •  AC SLEEPER`, 256, 76);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPlateTexture(regNumber: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 28, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IND', 14, 42);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 25px JetBrains Mono, monospace';
  ctx.fillText(regNumber, 142, 41);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createVesperaFloorCarpetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#151922';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 16) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 24);
  return tex;
}

function buildCoconutPalmTree(
  trunkMat: THREE.Material,
  frondMat: THREE.Material,
  coconutMat: THREE.Material
): THREE.Group {
  const tree = new THREE.Group();
  const segments = 6;
  const heightPerSeg = 1.05;
  const lean = (Math.random() - 0.5) * 0.16;

  let curX = 0;
  let curY = 0;
  for (let i = 0; i < segments; i++) {
    const rBottom = 0.24 - i * 0.024;
    const rTop = 0.21 - i * 0.024;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBottom, heightPerSeg + 0.06, 8),
      trunkMat
    );
    curX += lean * (i * 0.28);
    curY += heightPerSeg;
    seg.position.set(curX, curY - heightPerSeg * 0.5, 0);
    seg.rotation.z = -lean * 0.3;
    seg.castShadow = true;
    tree.add(seg);
  }

  // Coconuts cluster at crown
  for (let c = 0; c < 3; c++) {
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), coconutMat);
    const a = (c / 3) * Math.PI * 2;
    nut.position.set(curX + Math.cos(a) * 0.2, curY - 0.18, Math.sin(a) * 0.2);
    tree.add(nut);
  }

  // Arching Palm Fronds
  const frondGeo = new THREE.ConeGeometry(0.45, 2.9, 5);
  frondGeo.scale(1, 1, 0.22);
  const frondCount = 8;
  for (let f = 0; f < frondCount; f++) {
    const angle = (f / frondCount) * Math.PI * 2 + Math.random() * 0.25;
    const frondPivot = new THREE.Group();
    frondPivot.position.set(curX, curY, 0);
    frondPivot.rotation.y = angle;

    const frond = new THREE.Mesh(frondGeo, frondMat);
    frond.rotation.z = -Math.PI / 2 - 0.28;
    frond.position.set(1.35, -0.15, 0);
    frondPivot.add(frond);
    tree.add(frondPivot);
  }

  return tree;
}

function buildHighwayShadeTree(
  trunkMat: THREE.Material,
  canopyMat: THREE.Material,
  canopyLightMat: THREE.Material
): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.8, 8), trunkMat);
  trunk.position.y = 1.4;
  trunk.castShadow = true;
  tree.add(trunk);

  const puffs = [
    { x: 0, y: 3.4, z: 0, r: 1.55, light: false },
    { x: 0.9, y: 3.0, z: 0.5, r: 1.1, light: true },
    { x: -0.95, y: 3.1, z: -0.4, r: 1.15, light: false },
    { x: 0.2, y: 4.15, z: -0.3, r: 1.05, light: true },
  ];
  puffs.forEach((p) => {
    const sphere = new THREE.Mesh(
      new THREE.DodecahedronGeometry(p.r, 1),
      p.light ? canopyLightMat : canopyMat
    );
    sphere.position.set(p.x, p.y, p.z);
    sphere.castShadow = true;
    tree.add(sphere);
  });

  return tree;
}

export function buildBusScene(
  scene: THREE.Scene,
  seats: SeatData[],
  initialRoute: BusRoute
): BusSceneHandles {
  const busGroup = new THREE.Group();
  const roofGroup = new THREE.Group();
  const treesGroup = new THREE.Group();
  const streetLightsGroup = new THREE.Group();
  const cloudsGroup = new THREE.Group();
  const roadMarkers: THREE.Mesh[] = [];
  const wheels: THREE.Group[] = [];
  const seatRefs = new Map<string, SeatVisualRef>();
  const seatScreenRefs = new Map<string, SeatScreenRef>();
  const podBackScreens = new Map<string, SeatScreenRef>();
  const hitMeshToSeatId = new Map<THREE.Object3D, string>();
  const cabinHitZones = new Map<THREE.Object3D, CabinId>();

  // Dynamic Route Textures
  let screenTexture = createScreenTexture(initialRoute);
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTexture });

  let destBoardTexture = createDestinationBoardTexture(initialRoute);
  const destBoardMat = new THREE.MeshBasicMaterial({ map: destBoardTexture });

  let plateTexture = createPlateTexture(initialRoute.regNumber);
  const plateMat = new THREE.MeshBasicMaterial({ map: plateTexture });

  // Core Materials — Pure White, Royal Violet & Jet Black
  const bodyWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.16,
    metalness: 0.22,
  });
  const bodyNavyMat = new THREE.MeshStandardMaterial({
    color: 0x09090d,
    roughness: 0.28,
    metalness: 0.45,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    emissive: 0x3b0764,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.78,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x161421,
    roughness: 0.38,
    metalness: 0.25,
  });
  const creamPanelMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.45,
    metalness: 0.05,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x111118,
    roughness: 0.35,
    metalness: 0.65,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe9d5ff,
    transparent: true,
    opacity: 0.2,
    roughness: 0.06,
    metalness: 0.1,
    transmission: 0.38,
    side: THREE.DoubleSide,
  });
  const carpetMat = new THREE.MeshStandardMaterial({
    map: createVesperaFloorCarpetTexture(),
    color: 0x14121d,
    roughness: 0.82,
    metalness: 0.08,
  });
  const lampShadeMat = new THREE.MeshStandardMaterial({
    color: 0xf5f3ff,
    emissive: 0xa855f7,
    emissiveIntensity: 1.85,
    roughness: 0.35,
  });

  // Original Coach Light Materials (toggled dynamically)
  const headlightLensMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const headlightBeamMat = new THREE.MeshBasicMaterial({
    color: 0xf3e8ff,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const roofAmberMarkerMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
  const roofGreenMarkerMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const tailRedMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const sideAmberMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
  const aisleMoodMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.78,
  });
  const ceilingLedMat = new THREE.MeshBasicMaterial({ color: 0xf5f3ff });

  // =========================================================
  // 1. TAMIL NADU NH-45 HIGHWAY, ROAD MARKERS & ROADSIDE TREES
  // =========================================================
  // Rich bright green roadside terrain
  const groundMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 220),
    new THREE.MeshStandardMaterial({ color: 0x1d3b2c, roughness: 0.88, metalness: 0.0 })
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = -0.62;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Crisp Bright Slate Asphalt Highway Surface
  const roadMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(11.6, 220),
    new THREE.MeshStandardMaterial({ color: 0x2c3247, roughness: 0.72, metalness: 0.1 })
  );
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.y = -0.56;
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);

  // Concrete Highway Curbs / Shoulders
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  [-5.95, 5.95].forEach((x) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 220), curbMat);
    curb.position.set(x, -0.5, 0);
    scene.add(curb);
  });

  // Edge White Highway Lines
  const edgeLineMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.55,
  });
  [-4.9, 4.9].forEach((x) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 220), edgeLineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, -0.55, 0);
    scene.add(line);
  });

  // Moving Center Dashed Lane Lines & Cat's-Eye Reflectors
  const dashGeo = new THREE.PlaneGeometry(0.18, 3.4);
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.65,
  });
  const studMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (let z = -95; z <= 95; z += 10) {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, -0.545, z);
    roadMarkers.push(dash);
    scene.add(dash);

    // Reflective cat's-eye studs on shoulders
    [-4.9, 4.9].forEach((sx) => {
      const stud = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.14), studMat);
      stud.position.set(sx, -0.54, z);
      roadMarkers.push(stud);
      scene.add(stud);
    });
  }

  // Roadside Tamil Nadu Trees (Lush Emerald Coconut Palms & Shade Trees) on BOTH sides
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.85 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.75 });
  const shadeCanopyMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.72 });
  const shadeCanopyLightMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.7 });

  for (let i = 0; i < 42; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const zPos = -92 + i * 4.5 + (Math.random() - 0.5) * 1.4;
    const xPos = side * (7.8 + Math.random() * 6.5);

    const tree =
      i % 3 === 0
        ? buildHighwayShadeTree(palmTrunkMat, shadeCanopyMat, shadeCanopyLightMat)
        : buildCoconutPalmTree(palmTrunkMat, palmFrondMat, coconutMat);

    const s = 0.82 + Math.random() * 0.45;
    tree.scale.setScalar(s);
    tree.position.set(xPos, -0.6, zPos);
    tree.rotation.y = Math.random() * Math.PI * 2;
    treesGroup.add(tree);
  }
  scene.add(treesGroup);

  // Highway Streetlight Poles & Warm LED Pools along the road
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.4 });
  const streetLampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const lampPoolMat = new THREE.MeshBasicMaterial({
    color: 0xfcd34d,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });

  for (let z = -84; z <= 84; z += 24) {
    [-6.1, 6.1].forEach((x) => {
      const poleGroup = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.4, 8), poleMat);
      post.position.y = 2.1;
      poleGroup.add(post);

      const armDir = x < 0 ? 1 : -1;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.09, 0.09), poleMat);
      arm.position.set(armDir * 0.65, 4.75, 0);
      poleGroup.add(arm);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.24), streetLampGlowMat);
      bulb.position.set(armDir * 1.25, 4.68, 0);
      poleGroup.add(bulb);

      const pool = new THREE.Mesh(new THREE.CircleGeometry(3.2, 16), lampPoolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(armDir * 1.6, -0.54, 0);
      poleGroup.add(pool);

      poleGroup.position.set(x, 0, z);
      streetLightsGroup.add(poleGroup);
    });
  }
  scene.add(streetLightsGroup);

  // Subtle High-Altitude Dusk Clouds in the distance
  const cloudGeo = new THREE.SphereGeometry(1, 10, 8);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.95,
    transparent: true,
    opacity: 0.32,
  });
  for (let i = 0; i < 18; i++) {
    const cluster = new THREE.Group();
    const side = i % 2 === 0 ? -1 : 1;
    const puff = new THREE.Mesh(cloudGeo, cloudMat);
    puff.scale.set(4.5 + Math.random() * 3, 0.8, 3 + Math.random() * 2);
    cluster.add(puff);
    cluster.position.set(side * (20 + Math.random() * 14), 4 + Math.random() * 4, -80 + i * 9);
    cloudsGroup.add(cluster);
  }
  scene.add(cloudsGroup);

  // =========================================================
  // 2. LUXURY TAMIL NADU MULTI-AXLE COACH CHASSIS & LIGHTS
  // =========================================================
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, 24.4), carpetMat);
  floorMesh.position.set(0, 0.36, 0);
  floorMesh.receiveShadow = true;
  busGroup.add(floorMesh);

  const chassisMesh = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.65, 24.6), bodyNavyMat);
  chassisMesh.position.set(0, 0.02, 0);
  chassisMesh.castShadow = true;
  busGroup.add(chassisMesh);

  // Glowing Aisle Night-Coach LED Strips
  [-0.36, 0.36].forEach((x) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 20.5), aisleMoodMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(x, 0.486, 0.8);
    busGroup.add(strip);
  });

  // 6 Touring Wheels (Rotating Group per Wheel)
  const tireGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.38, 24);
  const rimGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.4, 14);
  const spokeGeo = new THREE.BoxGeometry(0.46, 0.41, 0.07);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.86 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.88 });

  const axleZs = [-8.6, 7.2, 9.0];
  axleZs.forEach((z) => {
    [-2.16, 2.16].forEach((x) => {
      const wheelGrp = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.rotation.z = Math.PI / 2;
      wheelGrp.add(tire);

      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.rotation.z = Math.PI / 2;
      wheelGrp.add(rim);

      const spoke1 = new THREE.Mesh(spokeGeo, darkMetalMat);
      spoke1.rotation.z = Math.PI / 2;
      wheelGrp.add(spoke1);

      const spoke2 = new THREE.Mesh(spokeGeo, darkMetalMat);
      spoke2.rotation.z = Math.PI / 2;
      spoke2.rotation.x = Math.PI / 2;
      wheelGrp.add(spoke2);

      wheelGrp.position.set(x, -0.02, z);
      wheels.push(wheelGrp);
      busGroup.add(wheelGrp);
    });
  });

  // Side Hulls, Livery Stripes, Side Amber Marker Lights & Windows
  [-2.2, 2.2].forEach((x) => {
    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 24.4), bodyWhiteMat);
    lowerWall.position.set(x, 0.82, 0);
    lowerWall.castShadow = true;
    busGroup.add(lowerWall);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 23.6), goldTrimMat);
    stripe.position.set(x, 0.72, 0);
    busGroup.add(stripe);

    const innerLiner = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 21.8), creamPanelMat);
    innerLiner.position.set(x > 0 ? x - 0.08 : x + 0.08, 0.84, 0.4);
    busGroup.add(innerLiner);

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 24.0), bodyWhiteMat);
    topRail.position.set(x, 2.95, 0);
    busGroup.add(topRail);

    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(22.0, 1.65), glassMat);
    winPane.rotation.y = Math.PI / 2;
    winPane.position.set(x > 0 ? x - 0.02 : x + 0.02, 2.05, 0.3);
    busGroup.add(winPane);

    for (let z = -10.2; z <= 11.4; z += 1.8) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.72, 0.14), bodyNavyMat);
      mullion.position.set(x, 2.08, z);
      busGroup.add(mullion);
    }

    // Side Amber Marker LEDs along lower skirt!
    for (let z = -10.5; z <= 10.5; z += 3.5) {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.26), sideAmberMat);
      marker.position.set(x > 0 ? x + 0.08 : x - 0.08, 0.26, z);
      busGroup.add(marker);
    }
  });

  // =========================================================
  // 3. ORIGINAL BUS FRONT LIGHTS, ROOF MARKERS & DESTINATION LED BOARD
  // =========================================================
  const noseLower = new THREE.Mesh(new THREE.BoxGeometry(4.42, 1.05, 1.5), bodyWhiteMat);
  noseLower.position.set(0, 0.72, -12.35);
  busGroup.add(noseLower);

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(4.46, 0.42, 0.45), bodyNavyMat);
  frontBumper.position.set(0, 0.22, -13.02);
  busGroup.add(frontBumper);

  // Front TN Registration Plate
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.22), plateMat);
  frontPlate.position.set(0, 0.24, -13.26);
  frontPlate.rotation.y = Math.PI;
  busGroup.add(frontPlate);

  // Dual Projector LED Headlights + DRLs + Fog Lamps + Real SpotLights & Beams!
  const headlightSpots: THREE.SpotLight[] = [];
  [-1.62, 1.62].forEach((x) => {
    // Main Projector Headlight Housing
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.24, 0.12), darkMetalMat);
    housing.position.set(x, 0.56, -13.09);
    busGroup.add(housing);

    // Bright LED Headlight Lenses
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.1), headlightLensMat);
    lens.position.set(x, 0.56, -13.14);
    busGroup.add(lens);

    // Lower Fog Lamp
    const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), headlightLensMat);
    fog.rotation.x = Math.PI / 2;
    fog.position.set(x * 0.92, 0.25, -13.24);
    busGroup.add(fog);

    // Volumetric-style Ground Light Beam Cone projecting onto the NH highway!
    const beamCone = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 16, 20, 1, true),
      headlightBeamMat
    );
    beamCone.rotation.x = -Math.PI / 2 + 0.06;
    beamCone.position.set(x * 0.9, 0.05, -21.0);
    busGroup.add(beamCone);

    // Actual Three.js SpotLight casting light onto the asphalt road & trees ahead!
    const spot = new THREE.SpotLight(0xfffbeb, 55, 36, Math.PI / 4.2, 0.65, 1.2);
    spot.position.set(x, 0.65, -13.15);
    const targetObj = new THREE.Object3D();
    targetObj.position.set(x * 1.15, -0.5, -28);
    busGroup.add(targetObj);
    spot.target = targetObj;
    busGroup.add(spot);
    headlightSpots.push(spot);
  });

  // Iconic Tamil Nadu Front Roof Clearance / Marker Lights (5 Crown LEDs)
  const frontRoofBar = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.18, 0.4), bodyNavyMat);
  frontRoofBar.position.set(0, 3.04, -11.95);
  busGroup.add(frontRoofBar);

  [-1.7, -0.85, 0, 0.85, 1.7].forEach((x, idx) => {
    const marker = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.08, 0.08),
      idx === 2 ? roofGreenMarkerMat : roofAmberMarkerMat
    );
    marker.position.set(x, 3.06, -12.16);
    busGroup.add(marker);
  });

  // Sloped Front Windshield + Illuminated Destination LED Matrix Board
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(4.15, 2.05), glassMat);
  windshield.position.set(0, 2.08, -12.1);
  windshield.rotation.x = -0.22;
  busGroup.add(windshield);

  const destBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.44), destBoardMat);
  destBoard.position.set(0, 2.7, -11.88);
  destBoard.rotation.y = Math.PI;
  busGroup.add(destBoard);

  // Driver Cockpit
  const dashConsole = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.75, 0.8), darkMetalMat);
  dashConsole.position.set(0, 0.85, -11.45);
  busGroup.add(dashConsole);

  const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.05, 0.55), bodyNavyMat);
  driverSeat.position.set(-1.25, 1.0, -10.55);
  busGroup.add(driverSeat);

  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 10, 24), darkMetalMat);
  steeringWheel.position.set(-1.25, 1.32, -11.08);
  steeringWheel.rotation.x = 0.55;
  busGroup.add(steeringWheel);

  // Rear Tail Cap, Signature C-Shaped LED Tail Lamps, Roof Brake Bar & TN Plate
  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(4.44, 2.9, 0.45), bodyWhiteMat);
  rearWall.position.set(0, 1.65, 12.2);
  busGroup.add(rearWall);

  // Rear Upper Roof Brake / Marker Strip
  [-1.6, 0, 1.6].forEach((x, idx) => {
    const rm = new THREE.Mesh(
      new THREE.BoxGeometry(idx === 1 ? 1.1 : 0.25, 0.08, 0.08),
      tailRedMat
    );
    rm.position.set(x, 3.0, 12.44);
    busGroup.add(rm);
  });

  // Left & Right Signature Vertical Red LED Tail Lamps + Amber Indicators
  [-1.85, 1.85].forEach((x) => {
    const tailRed = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.88, 0.09), tailRedMat);
    tailRed.position.set(x, 0.86, 12.44);
    busGroup.add(tailRed);

    const indicator = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.09), sideAmberMat);
    indicator.position.set(x > 0 ? x - 0.28 : x + 0.28, 0.56, 12.44);
    busGroup.add(indicator);
  });

  // Rear Plate
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.22), plateMat);
  rearPlate.position.set(0, 0.58, 12.44);
  busGroup.add(rearPlate);

  // =========================================================
  // 4. ENCLOSED CEILING & OVERHEAD LUGGAGE RACKS (Visible in Seat POV)
  // =========================================================
  const ceilingShell = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.16, 24.4), creamPanelMat);
  ceilingShell.position.set(0, 3.08, 0);
  roofGroup.add(ceilingShell);

  [-1.55, 1.55].forEach((x) => {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 21.5), creamPanelMat);
    rack.position.set(x, 2.68, 0.4);
    roofGroup.add(rack);

    const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 21.2), ceilingLedMat);
    led.position.set(x > 0 ? x - 0.46 : x + 0.46, 2.52, 0.4);
    roofGroup.add(led);
  });

  const centerLed = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, 21.0), ceilingLedMat);
  centerLed.position.set(0, 2.98, 0.4);
  roofGroup.add(centerLed);

  roofGroup.visible = false;
  busGroup.add(roofGroup);

  // =========================================================
  // 5. CABIN CLICK HIT ZONES & BULKHEADS
  // =========================================================
  const cabinZones: Array<{ id: CabinId; z: number; depth: number }> = [
    { id: 'first', z: -6.4, depth: 6.4 },
    { id: 'business', z: 0.3, depth: 6.2 },
    { id: 'economy', z: 7.5, depth: 7.6 },
  ];
  const invisibleZoneMat = new THREE.MeshBasicMaterial({ visible: false });
  cabinZones.forEach((cz) => {
    const zoneMesh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, cz.depth), invisibleZoneMat);
    zoneMesh.position.set(0, 0.5, cz.z);
    cabinHitZones.set(zoneMesh, cz.id);
    busGroup.add(zoneMesh);
  });

  [-1.35, 1.35].forEach((x) => {
    const bulkhead1 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 0.12), walnutMat);
    bulkhead1.position.set(x, 1.55, -9.85);
    busGroup.add(bulkhead1);

    const bulkhead2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.75, 0.12), walnutMat);
    bulkhead2.position.set(x, 1.35, -3.2);
    busGroup.add(bulkhead2);

    const bulkhead3 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 0.1), darkMetalMat);
    bulkhead3.position.set(x, 1.15, 3.75);
    busGroup.add(bulkhead3);
  });

  // =========================================================
  // 6. SEATS & SLEEPER SUITES
  // =========================================================
  seats.forEach((seat) => {
    const group = new THREE.Group();
    group.position.set(seat.position.x, seat.position.y, seat.position.z);
    group.rotation.y = seat.yaw;

    const cushionMats: THREE.MeshStandardMaterial[] = [];
    const hitMeshes: THREE.Mesh[] = [];

    const isOccupied = seat.occupied;
    const baseCushionColor = new THREE.Color(
      isOccupied
        ? 0x1e1d26
        : seat.cabin === 'first'
        ? 0xffffff
        : seat.cabin === 'business'
        ? 0xe2e8f0
        : 0x5b21b6
    );
    const baseAccentColor = new THREE.Color(
      isOccupied
        ? 0x14131a
        : seat.cabin === 'first'
        ? 0xede9fe
        : seat.cabin === 'business'
        ? 0xffffff
        : 0xffffff
    );

    const cushionMat = new THREE.MeshStandardMaterial({
      color: baseCushionColor.clone(),
      roughness: 0.58,
      metalness: 0.08,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: baseAccentColor.clone(),
      roughness: 0.48,
      metalness: 0.08,
    });
    cushionMats.push(cushionMat);

    const addHit = (mesh: THREE.Mesh) => {
      hitMeshes.push(mesh);
      hitMeshToSeatId.set(mesh, seat.id);
    };

    if (seat.cabin === 'first') {
      const sideSign = seat.position.x < 0 ? -1 : 1;

      const aisleWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.48, 2.95), walnutMat);
      aisleWall.position.set(-sideSign * 0.72, 0.74, -0.6);
      group.add(aisleWall);

      const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.52, 0.1), walnutMat);
      backWall.position.set(0, 0.76, 0.85);
      group.add(backWall);

      const frontSuiteWall = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.52, 0.1), walnutMat);
      frontSuiteWall.position.set(0, 0.76, -2.02);
      group.add(frontSuiteWall);

      const suiteLiner = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.38, 0.05), creamPanelMat);
      suiteLiner.position.set(0, 0.74, -1.95);
      group.add(suiteLiner);

      const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.48, 0.04), darkMetalMat);
      tvFrame.position.set(sideSign * 0.1, 1.05, -1.91);
      group.add(tvFrame);

      const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.42), screenMat);
      tvScreen.position.set(sideSign * 0.1, 1.05, -1.885);
      group.add(tvScreen);
      seatScreenRefs.set(seat.id, { mesh: tvScreen, width: 0.78, height: 0.42 });

      const desk = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 1.35), walnutMat);
      desk.position.set(sideSign * 0.48, 0.28, -0.8);
      group.add(desk);

      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.03, 12), goldTrimMat);
      lampBase.position.set(sideSign * 0.48, 0.58, -1.15);
      group.add(lampBase);

      const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8), goldTrimMat);
      lampStem.position.set(sideSign * 0.48, 0.69, -1.15);
      group.add(lampStem);

      const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.14, 16), lampShadeMat);
      lampShade.position.set(sideSign * 0.48, 0.84, -1.15);
      group.add(lampShade);

      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.72), cushionMat);
      seatBase.position.set(-sideSign * 0.14, 0.34, 0.15);
      addHit(seatBase);
      group.add(seatBase);

      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.2), cushionMat);
      seatBack.position.set(-sideSign * 0.14, 0.76, 0.48);
      seatBack.rotation.x = 0.12;
      addHit(seatBack);
      group.add(seatBack);

      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.16), accentMat);
      headrest.position.set(-sideSign * 0.14, 1.24, 0.54);
      addHit(headrest);
      group.add(headrest);

      const ottoman = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.5), cushionMat);
      ottoman.position.set(-sideSign * 0.14, 0.32, -1.38);
      addHit(ottoman);
      group.add(ottoman);
    } else if (seat.cabin === 'business') {
      const sideSign = seat.position.x < 0 ? -1 : 1;

      const shellBack = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.18, 0.08), darkMetalMat);
      shellBack.position.set(0, 0.62, 0.48);
      group.add(shellBack);

      const shellWing = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.05, 1.15), darkMetalMat);
      shellWing.position.set(-sideSign * 0.4, 0.58, -0.06);
      group.add(shellWing);

      const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.95), walnutMat);
      consoleBox.position.set(sideSign * 0.34, 0.28, -0.22);
      group.add(consoleBox);

      const miniLamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), lampShadeMat);
      miniLamp.position.set(sideSign * 0.34, 0.58, -0.52);
      group.add(miniLamp);

      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, 0.62), cushionMat);
      seatBase.position.set(-sideSign * 0.05, 0.32, 0.04);
      addHit(seatBase);
      group.add(seatBase);

      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.16), cushionMat);
      seatBack.position.set(-sideSign * 0.05, 0.7, 0.34);
      seatBack.rotation.x = 0.14;
      addHit(seatBack);
      group.add(seatBack);

      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.14), accentMat);
      headrest.position.set(-sideSign * 0.05, 1.12, 0.41);
      addHit(headrest);
      group.add(headrest);

      const screenMount = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.03), darkMetalMat);
      screenMount.position.set(0, 0.9, 0.53);
      group.add(screenMount);

      const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.24), screenMat);
      screenPlane.position.set(0, 0.9, 0.55);
      group.add(screenPlane);
      podBackScreens.set(`biz-${seat.row}-${seat.col}`, {
        mesh: screenPlane,
        width: 0.44,
        height: 0.24,
      });
    } else {
      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.52), cushionMat);
      seatBase.position.set(0, 0.28, 0.02);
      addHit(seatBase);
      group.add(seatBase);

      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.13), cushionMat);
      seatBack.position.set(0, 0.64, 0.25);
      seatBack.rotation.x = 0.1;
      addHit(seatBack);
      group.add(seatBack);

      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.12), accentMat);
      headrest.position.set(0, 1.04, 0.29);
      addHit(headrest);
      group.add(headrest);

      const goldBadge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.02), goldTrimMat);
      goldBadge.position.set(0, 1.12, 0.36);
      group.add(goldBadge);

      [-0.29, 0.29].forEach((ax) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.42), darkMetalMat);
        arm.position.set(ax, 0.42, 0.05);
        group.add(arm);
      });

      const rearFrame = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.25, 0.03), darkMetalMat);
      rearFrame.position.set(0, 0.86, 0.33);
      rearFrame.rotation.x = 0.08;
      group.add(rearFrame);

      const rearScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.21), screenMat);
      rearScreen.position.set(0, 0.86, 0.348);
      rearScreen.rotation.x = 0.08;
      group.add(rearScreen);
      podBackScreens.set(`econ-${seat.row}-${seat.col}`, {
        mesh: rearScreen,
        width: 0.4,
        height: 0.21,
      });
    }

    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(
        seat.cabin === 'first' ? 1.45 : seat.cabin === 'business' ? 0.92 : 0.66,
        1.25,
        seat.cabin === 'first' ? 1.85 : 0.95
      ),
      invisibleZoneMat
    );
    hitProxy.position.set(0, 0.62, seat.cabin === 'first' ? -0.3 : 0.08);
    addHit(hitProxy);
    group.add(hitProxy);

    busGroup.add(group);
    seatRefs.set(seat.id, {
      seat,
      group,
      cushionMats,
      accentMat,
      hitMeshes,
      baseCushionColor,
      baseAccentColor,
    });
  });

  // Bulkhead screens for Business Row 3 (S3A, S3D, S3K)
  [
    { col: 'A', x: -1.48 },
    { col: 'D', x: 0.52 },
    { col: 'K', x: 1.56 },
  ].forEach(({ col, x }) => {
    const bizFrame = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.03), darkMetalMat);
    bizFrame.position.set(x, 1.44, -3.13);
    busGroup.add(bizFrame);

    const bizBulkScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.24), screenMat);
    bizBulkScreen.position.set(x, 1.44, -3.11);
    busGroup.add(bizBulkScreen);
    seatScreenRefs.set(`S3${col}`, { mesh: bizBulkScreen, width: 0.44, height: 0.24 });
  });

  // Bulkhead screens for Economy Row 7 (7A..7D) & link remaining rows to seatback ahead
  [
    { col: 'A', x: -1.62 },
    { col: 'B', x: -0.82 },
    { col: 'C', x: 0.82 },
    { col: 'D', x: 1.62 },
  ].forEach(({ col, x }) => {
    const bulkScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.22), screenMat);
    bulkScreen.position.set(x, 1.4, 3.81);
    busGroup.add(bulkScreen);
    seatScreenRefs.set(`7${col}`, { mesh: bulkScreen, width: 0.42, height: 0.22 });
  });

  seats.forEach((seat) => {
    if (seat.cabin === 'business' && seat.row > 3) {
      const ref = podBackScreens.get(`biz-${seat.row - 1}-${seat.col}`);
      if (ref) seatScreenRefs.set(seat.id, ref);
    } else if (seat.cabin === 'economy' && seat.row > 7) {
      const ref = podBackScreens.get(`econ-${seat.row - 1}-${seat.col}`);
      if (ref) seatScreenRefs.set(seat.id, ref);
    }
  });

  scene.add(busGroup);

  // =========================================================
  // 7. SCENE LIGHTING (Bright White + Violet Studio Contrast)
  // =========================================================
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e1b3a, 1.75);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.65);
  keyLight.position.set(14, 26, -10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xc084fc, 1.55);
  rimLight.position.set(-14, 12, 16);
  scene.add(rimLight);

  const firstWarmLight = new THREE.PointLight(0xf3e8ff, 4.2, 11);
  firstWarmLight.position.set(0, 2.4, -6.4);
  busGroup.add(firstWarmLight);

  const bizWarmLight = new THREE.PointLight(0xffffff, 3.6, 11);
  bizWarmLight.position.set(0, 2.4, 0.3);
  busGroup.add(bizWarmLight);

  const econCoolLight = new THREE.PointLight(0xd8b4fe, 3.4, 13);
  econCoolLight.position.set(0, 2.5, 7.6);
  busGroup.add(econCoolLight);

  const goldHighlight = new THREE.Color(0xc084fc);
  const goldSelected = new THREE.Color(0x9333ea);

  return {
    busGroup,
    roofGroup,
    treesGroup,
    streetLightsGroup,
    cloudsGroup,
    roadMarkers,
    wheels,
    seatRefs,
    seatScreenRefs,
    hitMeshToSeatId,
    cabinHitZones,
    updateRouteTexture: (route: BusRoute) => {
      const nextScreen = createScreenTexture(route);
      screenMat.map = nextScreen;
      screenMat.needsUpdate = true;
      screenTexture.dispose();
      screenTexture = nextScreen;

      const nextBoard = createDestinationBoardTexture(route);
      destBoardMat.map = nextBoard;
      destBoardMat.needsUpdate = true;
      destBoardTexture.dispose();
      destBoardTexture = nextBoard;

      const nextPlate = createPlateTexture(route.regNumber);
      plateMat.map = nextPlate;
      plateMat.needsUpdate = true;
      plateTexture.dispose();
      plateTexture = nextPlate;
    },
    updateSeatStates: (selectedSeatIds: string[], hoveredSeatId: string | null) => {
      const selectedSet = new Set(selectedSeatIds);
      seatRefs.forEach((ref, id) => {
        const isSelected = selectedSet.has(id);
        const isHovered = id === hoveredSeatId && !ref.seat.occupied;

        if (isSelected) {
          ref.cushionMats.forEach((m) => {
            m.color.copy(goldSelected);
            m.emissive.setHex(0x4c1d95);
            m.emissiveIntensity = 0.55;
          });
          ref.accentMat.color.setHex(0xf3e8ff);
          ref.accentMat.emissive.setHex(0x5b21b6);
          ref.accentMat.emissiveIntensity = 0.35;
        } else if (isHovered) {
          ref.cushionMats.forEach((m) => {
            m.color.copy(goldHighlight);
            m.emissive.setHex(0x3b0764);
            m.emissiveIntensity = 0.38;
          });
          ref.accentMat.color.setHex(0xffffff);
          ref.accentMat.emissive.setHex(0x4c1d95);
          ref.accentMat.emissiveIntensity = 0.25;
        } else {
          ref.cushionMats.forEach((m) => {
            m.color.copy(ref.baseCushionColor);
            m.emissive.setHex(0x000000);
            m.emissiveIntensity = 0;
          });
          ref.accentMat.color.copy(ref.baseAccentColor);
          ref.accentMat.emissive.setHex(0x000000);
          ref.accentMat.emissiveIntensity = 0;
        }
      });
    },
    syncSeatOccupancy: (latestSeats: SeatData[]) => {
      const byId = new Map(latestSeats.map((s) => [s.id, s]));
      seatRefs.forEach((ref, id) => {
        const updated = byId.get(id);
        if (!updated) return;
        ref.seat = updated;
        ref.baseCushionColor.setHex(
          updated.occupied
            ? 0x1e1d26
            : updated.cabin === 'first'
            ? 0xffffff
            : updated.cabin === 'business'
            ? 0xe2e8f0
            : 0x5b21b6
        );
        ref.baseAccentColor.setHex(
          updated.occupied
            ? 0x14131a
            : updated.cabin === 'first'
            ? 0xede9fe
            : updated.cabin === 'business'
            ? 0xffffff
            : 0xffffff
        );
      });
    },
    updateLights: (settings: BusLightSettings) => {
      headlightLensMat.color.setHex(settings.headlights ? 0xffffff : 0x27272a);
      headlightBeamMat.opacity = settings.headlights ? 0.2 : 0;
      headlightSpots.forEach((s) => {
        s.intensity = settings.headlights ? 72 : 0;
      });

      roofAmberMarkerMat.color.setHex(settings.exteriorMarkers ? 0xa855f7 : 0x27272a);
      roofGreenMarkerMat.color.setHex(settings.exteriorMarkers ? 0xffffff : 0x27272a);
      sideAmberMat.color.setHex(settings.exteriorMarkers ? 0xa855f7 : 0x27272a);
      tailRedMat.color.setHex(settings.exteriorMarkers ? 0xf43f5e : 0x450a0a);

      aisleMoodMat.opacity = settings.cabinMood ? 0.78 : 0.1;
      lampShadeMat.emissiveIntensity = settings.cabinMood ? 1.85 : 0.15;
      firstWarmLight.intensity = settings.cabinMood ? 3.6 : 1.0;
      bizWarmLight.intensity = settings.cabinMood ? 3.0 : 0.9;
      econCoolLight.intensity = settings.cabinMood ? 2.8 : 0.8;
    },
  };
}
