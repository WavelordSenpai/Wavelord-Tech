import * as THREE from "three";
import { makeTransparentWDecalTexture } from "./threeSetup";

export interface ExtraRoomResult {
  buddyGroup: THREE.Group;
  buddyHomePos: THREE.Vector3;
  buddyEyes: THREE.Mesh[];
  buddyRing: THREE.Mesh;
}

function sMat(
  color: number,
  roughness = 0.45,
  metalness = 0.25,
  emissive = 0x000000,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

function mBox(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

export function addExtraRoomObjects(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  tagHotspot: (obj: THREE.Object3D, id: string) => void
): ExtraRoomResult {
  // 1. VR HEADSET resting cleanly on the Gaming Chair seat
  const vrGrp = new THREE.Group();
  vrGrp.position.set(0.08, 0.36, 1.56);
  vrGrp.rotation.y = 0.32;
  vrGrp.add(mBox(0.36, 0.17, 0.2, sMat(0xdde4ed, 0.38, 0.15)));
  vrGrp.add(mBox(0.37, 0.03, 0.04, sMat(0x00f0ff, 0.2, 0.5, 0x00f0ff, 0.5), 0, 0.09, 0.08));
  [-0.11, 0, 0.11].forEach((px) => {
    vrGrp.add(mBox(0.04, 0.08, 0.03, sMat(0x0b101b, 0.2, 0.8), px, 0, 0.1));
  });
  vrGrp.add(mBox(0.32, 0.07, 0.24, sMat(0x1f2937, 0.78, 0.05), 0, 0, -0.18));
  tagHotspot(vrGrp, "vrheadset");
  scene.add(vrGrp);

  // 2. TABLET flat/angled on desk right-center
  const tabGrp = new THREE.Group();
  tabGrp.position.set(0.95, 0.145, 0.78);
  tabGrp.rotation.set(-Math.PI / 2 + 0.06, 0, -0.22);
  tabGrp.add(mBox(0.46, 0.3, 0.022, sMat(0x1e293b, 0.28, 0.75)));
  tabGrp.add(mBox(0.41, 0.25, 0.008, sMat(0x00f0ff, 0.15, 0.2, 0x00f0ff, 0.42), 0, 0, 0.013));
  tagHotspot(tabGrp, "tablet");
  scene.add(tabGrp);

  // 3. SMARTWATCH resting on desk near mousepad
  const watchGrp = new THREE.Group();
  watchGrp.position.set(1.48, 0.145, 0.74);
  watchGrp.rotation.y = -0.35;
  watchGrp.add(mBox(0.11, 0.025, 0.13, sMat(0x0f172a, 0.2, 0.8)));
  watchGrp.add(mBox(0.09, 0.008, 0.11, sMat(0x00f0ff, 0.15, 0.2, 0x00f0ff, 0.55), 0, 0.015, 0));
  watchGrp.add(mBox(0.075, 0.014, 0.11, sMat(0x1f2937, 0.8, 0.05), 0, -0.004, 0.11));
  watchGrp.add(mBox(0.075, 0.014, 0.11, sMat(0x1f2937, 0.8, 0.05), 0, -0.004, -0.11));
  tagHotspot(watchGrp, "smartwatch");
  scene.add(watchGrp);

  // 4. ROUTER on wall shelf (left side)
  const routerGrp = new THREE.Group();
  routerGrp.position.set(0.92, 2.02, -1.4);
  routerGrp.add(mBox(0.48, 0.055, 0.28, sMat(0x161b28, 0.42, 0.25)));
  [-0.18, -0.06, 0.06, 0.18].forEach((ax) => {
    routerGrp.add(mBox(0.018, 0.26, 0.024, sMat(0x0b0f17, 0.4, 0.3), ax, 0.14, -0.12));
  });
  [-0.12, -0.04, 0.04, 0.12].forEach((lx) => {
    routerGrp.add(mBox(0.02, 0.014, 0.014, sMat(0x22c55e, 0.2, 0.1, 0x22c55e, 0.9), lx, 0.006, 0.142));
  });
  tagHotspot(routerGrp, "router");
  scene.add(routerGrp);

  // 5. PS5 SLIM standing under/next to CPU tower on floor/stand
  const ps5Grp = new THREE.Group();
  ps5Grp.position.set(2.58, -0.78, -0.15);
  ps5Grp.rotation.y = -0.35;
  ps5Grp.add(mBox(0.24, 0.86, 0.56, sMat(0x111827, 0.35, 0.4)));
  ps5Grp.add(mBox(0.04, 0.88, 0.58, sMat(0xf8fafc, 0.22, 0.08), -0.13, 0, 0));
  ps5Grp.add(mBox(0.04, 0.88, 0.58, sMat(0xf8fafc, 0.22, 0.08), 0.13, 0, 0));
  ps5Grp.add(mBox(0.02, 0.65, 0.03, sMat(0x00f0ff, 0.2, 0.5, 0x00f0ff, 0.7), -0.09, 0.08, 0.285));
  ps5Grp.add(mBox(0.02, 0.65, 0.03, sMat(0x00f0ff, 0.2, 0.5, 0x00f0ff, 0.7), 0.09, 0.08, 0.285));
  tagHotspot(ps5Grp, "ps5");
  scene.add(ps5Grp);

  // 6. DRONE sitting on wall shelf (right side)
  const droneGrp = new THREE.Group();
  droneGrp.position.set(2.26, 2.05, -1.36);
  droneGrp.rotation.y = -0.35;
  droneGrp.add(mBox(0.14, 0.08, 0.24, sMat(0xd8dee9, 0.38, 0.18)));
  droneGrp.add(mBox(0.07, 0.06, 0.07, sMat(0x1e293b, 0.25, 0.7, 0x00f0ff, 0.35), 0, -0.01, 0.13));
  [
    [-0.18, 0.14],
    [0.18, 0.14],
    [-0.18, -0.14],
    [0.18, -0.14],
  ].forEach(([x, z]) => {
    const arm = mBox(0.18, 0.022, 0.028, sMat(0xcbd5e1, 0.4, 0.2), x * 0.55, 0, z * 0.55);
    arm.rotation.y = Math.atan2(-z, x);
    droneGrp.add(arm);
    droneGrp.add(mBox(0.18, 0.012, 0.025, sMat(0x1f2937, 0.35, 0.4), x, 0.035, z));
  });
  tagHotspot(droneGrp, "drone");
  scene.add(droneGrp);

  // 7. SIDE TABLE + PRINTER next to desk (left side)
  const sideTable = new THREE.Group();
  sideTable.position.set(-3.32, -0.32, -0.22);
  sideTable.add(mBox(1.02, 0.08, 0.78, sMat(0x161b26, 0.55, 0.25), 0, 0.25, 0));
  [
    [-0.44, -0.32],
    [0.44, -0.32],
    [-0.44, 0.32],
    [0.44, 0.32],
  ].forEach(([lx, lz]) => {
    sideTable.add(mBox(0.06, 0.92, 0.06, sMat(0x0f172a, 0.45, 0.5), lx, -0.22, lz));
  });
  scene.add(sideTable);

  const printerGrp = new THREE.Group();
  printerGrp.position.set(-3.32, 0.12, -0.22);
  printerGrp.rotation.y = 0.28;
  printerGrp.add(mBox(0.76, 0.28, 0.48, sMat(0xf1f5f9, 0.38, 0.1)));
  printerGrp.add(mBox(0.62, 0.08, 0.03, sMat(0x334155, 0.45, 0.25), 0, -0.04, 0.24));
  printerGrp.add(mBox(0.62, 0.03, 0.18, sMat(0xcbd5e1, 0.45, 0.1), 0, -0.1, 0.32));
  const pRear = mBox(0.56, 0.26, 0.03, sMat(0xe2e8f0, 0.45, 0.1), 0, 0.22, -0.22);
  pRear.rotation.x = -0.35;
  printerGrp.add(pRear);
  printerGrp.add(mBox(0.14, 0.025, 0.03, sMat(0x00f0ff, 0.2, 0.4, 0x00f0ff, 0.65), -0.22, 0.15, 0.18));
  tagHotspot(printerGrp, "printer");
  scene.add(printerGrp);

  // 8. SMART TV mounted on wall behind desk (upper left-center)
  const tvGrp = new THREE.Group();
  tvGrp.position.set(-1.35, 2.08, -1.68);
  tvGrp.add(mBox(1.88, 1.06, 0.05, sMat(0x090b10, 0.25, 0.6)));
  tvGrp.add(mBox(1.78, 0.96, 0.015, sMat(0x0f172a, 0.12, 0.25, 0x7b2cff, 0.28), 0, 0, 0.03));
  // Minimal W screen accent
  const tvGlow = mBox(1.72, 0.04, 0.02, sMat(0x00f0ff, 0.2, 0.5, 0x00f0ff, 0.55), 0, -0.45, 0.034);
  tvGrp.add(tvGlow);
  tagHotspot(tvGrp, "tv");
  scene.add(tvGrp);

  // 9. 3D WAVE BUDDY (JARVIS) — Floating glowing Cyan→Purple→Magenta orb with official transparent W + eyes
  const buddyHomePos = new THREE.Vector3(-2.62, 1.48, 0.65);
  const buddyGroup = new THREE.Group();
  buddyGroup.position.copy(buddyHomePos);

  const buddyRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.024, 10, 32),
    sMat(0x00f0ff, 0.18, 0.7, 0x7b2cff, 1.05)
  );
  buddyGroup.add(buddyRing);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 16, 16),
    new THREE.MeshStandardMaterial({
      color: 0x0b1024,
      emissive: 0x2c1464,
      emissiveIntensity: 0.95,
      transparent: true,
      opacity: 0.88,
      roughness: 0.2,
    })
  );
  buddyGroup.add(core);

  // Official transparent W logo floating on front/back of Buddy
  const wTex = makeTransparentWDecalTexture(renderer);
  const wMat = new THREE.MeshBasicMaterial({
    map: wTex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const wPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), wMat);
  wPlane.position.z = 0.2;
  buddyGroup.add(wPlane);

  // Simple friendly glowing eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x7df9ff });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), eyeMat);
  eyeL.position.set(-0.075, 0.07, 0.205);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), eyeMat);
  eyeR.position.set(0.075, 0.07, 0.205);
  buddyGroup.add(eyeL, eyeR);

  // Soft outer aura ring
  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.008, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xd946ef, transparent: true, opacity: 0.65 })
  );
  aura.rotation.x = Math.PI / 2.6;
  buddyGroup.add(aura);

  tagHotspot(buddyGroup, "buddy");
  scene.add(buddyGroup);

  return {
    buddyGroup,
    buddyHomePos,
    buddyEyes: [eyeL, eyeR],
    buddyRing,
  };
}
