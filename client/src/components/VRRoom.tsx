import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Level } from "../../../shared/types";
import type { Device3DId } from "../data/devices3d";
import {
  createCyberRenderer,
  layoutClampedLabels,
  makeContactShadowTexture,
  makeHexWallTexture,
  makeLaptopKeyboardTexture,
  makeLaptopScreenTexture,
  makeMonitorScreenTexture,
  makePosterTexture,
  makeWEmblemTileTexture,
  scheduleNextTick,
  type ProjectedLabelItem,
} from "../lib/threeSetup";

type RoomHotspotId =
  | "holoW"
  | "laptop"
  | "tower"
  | "keyboard"
  | "mouse"
  | "monitor"
  | "headphones"
  | "speakers";

interface RoomHotspotMeta {
  id: RoomHotspotId;
  color: string;
  anchorLocal: [number, number, number];
  labels: Record<Level, string>;
}

const ROOM_HOTSPOTS: RoomHotspotMeta[] = [
  {
    id: "holoW",
    color: "#00F0FF",
    anchorLocal: [-1.42, 0.56, 0.12],
    labels: {
      beginner: "Holographic W → About Wavelord",
      intermediate: "Holo W → About Wavelord Tech",
      expert: "Wavelord Hologram → Brand Info",
    },
  },
  {
    id: "laptop",
    color: "#00FF88",
    anchorLocal: [1.22, 0.22, 0.28],
    labels: {
      beginner: "Side Laptop → Open U-Series 3D",
      intermediate: '15.6" Laptop → /3d-laptop',
      expert: "15W U-SoC Laptop → /3d-laptop",
    },
  },
  {
    id: "tower",
    color: "#B78AFF",
    anchorLocal: [2.05, 1.15, -0.35],
    labels: {
      beginner: "PC Tower → Look Inside CPU",
      intermediate: "PC Tower → /3d-cpu",
      expert: "Glass Rig CPU → /3d-cpu",
    },
  },
  {
    id: "keyboard",
    color: "#FF2D95",
    anchorLocal: [-0.22, 0.16, 0.58],
    labels: {
      beginner: "Keyboard → Keys & Numpad 3D",
      intermediate: "RGB Keyboard → /3d-keyboard",
      expert: "NKRO Keyboard → /3d-keyboard",
    },
  },
  {
    id: "mouse",
    color: "#D4AF37",
    anchorLocal: [0.68, 0.16, 0.58],
    labels: {
      beginner: "Mouse → Sensor & Scroll 3D",
      intermediate: "Wireless Mouse → /3d-mouse",
      expert: "Optical Mouse → /3d-mouse",
    },
  },
  {
    id: "monitor",
    color: "#00F0FF",
    anchorLocal: [-0.08, 1.38, -0.4],
    labels: {
      beginner: "Monitor → See Inside Screen",
      intermediate: '24" Monitor → /3d-monitor',
      expert: "Curved IPS → /3d-monitor",
    },
  },
  {
    id: "headphones",
    color: "#00FF88",
    anchorLocal: [-2.12, 0.72, -0.08],
    labels: {
      beginner: "Headphones → Inspect Audio 3D",
      intermediate: "Headphones → /3d-headphones",
      expert: "40mm Headset → /3d-headphones",
    },
  },
  {
    id: "speakers",
    color: "#D4AF37",
    anchorLocal: [0.76, 0.56, -0.34],
    labels: {
      beginner: "Speakers → Tweeter & Bass 3D",
      intermediate: "Stereo Speakers → /3d-speakers",
      expert: "2-Way Class-D → /3d-speakers",
    },
  },
];

export default function VRRoom({
  level,
  onOpenDevice,
  onOpenPCHealth,
  onOpenLibrary,
  onBack,
}: {
  level: Level;
  onOpenDevice: (device: Device3DId) => void;
  onOpenPCHealth: () => void;
  onOpenLibrary: () => void;
  onBack: () => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelElsRef = useRef<Record<RoomHotspotId, HTMLButtonElement | null>>({
    holoW: null,
    laptop: null,
    tower: null,
    keyboard: null,
    mouse: null,
    monitor: null,
    headphones: null,
    speakers: null,
  });
  const lineElsRef = useRef<Record<RoomHotspotId, SVGLineElement | null>>({
    holoW: null,
    laptop: null,
    tower: null,
    keyboard: null,
    mouse: null,
    monitor: null,
    headphones: null,
    speakers: null,
  });
  const dotElsRef = useRef<Record<RoomHotspotId, SVGCircleElement | null>>({
    holoW: null,
    laptop: null,
    tower: null,
    keyboard: null,
    mouse: null,
    monitor: null,
    headphones: null,
    speakers: null,
  });

  const [hovered, setHovered] = useState<RoomHotspotId | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showAllMobileLabels, setShowAllMobileLabels] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false,
  );

  const hoveredRef = useRef(hovered);
  hoveredRef.current = hovered;
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const showAllMobileLabelsRef = useRef(showAllMobileLabels);
  showAllMobileLabelsRef.current = showAllMobileLabels;
  const controlsCollapsedRef = useRef(controlsCollapsed);
  controlsCollapsedRef.current = controlsCollapsed;

  const resetCamFnRef = useRef<(() => void) | null>(null);
  const triggerHotspotFnRef = useRef<((id: RoomHotspotId) => void) | null>(null);

  const callbacksRef = useRef({ onOpenDevice, onOpenPCHealth });
  callbacksRef.current = { onOpenDevice, onOpenPCHealth };

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const bundle = createCyberRenderer(container);
    const { renderer, envTarget, isSoftwareGl, isMobileGpu } = bundle;
    const lowDetail = isSoftwareGl || isMobileGpu;
    if (isSoftwareGl) setAutoRotate(false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040510);
    scene.fog = new THREE.FogExp2(0x040510, 0.042);
    scene.environment = envTarget.texture;

    const width = Math.max(container.clientWidth || 320, 320);
    const height = Math.max(container.clientHeight || 500, 320);
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 60);
    const defaultPos = new THREE.Vector3(-0.25, 2.35, 4.9);
    const defaultTarget = new THREE.Vector3(0.0, 0.85, -0.1);
    camera.position.copy(defaultPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minAzimuthAngle = -Math.PI * 0.46;
    controls.maxAzimuthAngle = Math.PI * 0.46;
    controls.autoRotateSpeed = 0.45;
    controls.update();

    // Auto-Rotate pause on drag, resume after 2s idle
    let dragPaused = false;
    let resumeTimer = 0;
    const onStart = () => {
      dragPaused = true;
      window.clearTimeout(resumeTimer);
    };
    const onEnd = () => {
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        dragPaused = false;
      }, 2000);
    };
    controls.addEventListener("start", onStart);
    controls.addEventListener("end", onEnd);

    resetCamFnRef.current = () => {
      camera.position.copy(defaultPos);
      controls.target.copy(defaultTarget);
      controls.update();
      setHovered(null);
      setAboutOpen(false);
    };

    // Room Lighting
    scene.add(new THREE.HemisphereLight(0x3a64a8, 0x090814, 0.58));
    const keyLight = new THREE.DirectionalLight(0xc2f6ff, 1.35);
    keyLight.position.set(-2.4, 4.8, 4.2);
    if (!lowDetail) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const cyanNeonLight = new THREE.PointLight(0x00f0ff, 2.5, 8);
    cyanNeonLight.position.set(-2.0, 1.8, 0.8);
    scene.add(cyanNeonLight);

    const magentaNeonLight = new THREE.PointLight(0xff2d95, 2.3, 8);
    magentaNeonLight.position.set(2.1, 1.7, 0.5);
    scene.add(magentaNeonLight);

    // Room Floor & Walls
    const wallHexTex = makeHexWallTexture(renderer);
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 5.5),
      new THREE.MeshStandardMaterial({
        map: wallHexTex,
        color: 0x161b34,
        roughness: 0.78,
        metalness: 0.18,
      }),
    );
    backWall.position.set(0, 2.0, -1.65);
    scene.add(backWall);

    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 10),
      new THREE.MeshStandardMaterial({ color: 0x050611, roughness: 0.72, metalness: 0.2 }),
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.82;
    scene.add(floorMesh);

    const grid = new THREE.GridHelper(12, 24, 0x00f0ff, 0x1f1448);
    grid.position.y = -0.815;
    scene.add(grid);

    // Neon light bars & Shelf with W Poster & Books
    const cyanWallBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 3.8, 12),
      new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 2.2 }),
    );
    cyanWallBar.position.set(-2.65, 1.7, -1.58);
    scene.add(cyanWallBar);

    const deskBackNeon = new THREE.Mesh(
      new THREE.BoxGeometry(5.1, 0.032, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00d9ff, emissiveIntensity: 1.9 }),
    );
    deskBackNeon.position.set(0.1, 0.14, -1.04);
    scene.add(deskBackNeon);

    const shelfGrp = new THREE.Group();
    shelfGrp.position.set(1.72, 1.95, -1.42);
    shelfGrp.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.06, 0.42),
        new THREE.MeshStandardMaterial({ color: 0x101325, roughness: 0.52, metalness: 0.35 }),
      ),
    );
    const shelfLed = new THREE.Mesh(
      new THREE.BoxGeometry(2.08, 0.02, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xff2d95, emissive: 0xff2d95, emissiveIntensity: 2.1 }),
    );
    shelfLed.position.set(0, -0.04, 0.18);
    shelfGrp.add(shelfLed);

    const posterTex = makePosterTexture(renderer, "WAVELORD", "TECH • ROYAL CYBER", "#00F0FF");
    const posterFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.96),
      new THREE.MeshStandardMaterial({
        map: posterTex,
        emissiveMap: posterTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.52,
      }),
    );
    posterFace.position.set(0.2, 0.72, -0.156);
    shelfGrp.add(posterFace);
    scene.add(shelfGrp);

    // Desk + Extended RGB Mousepad + W Mug + Plant
    const deskGrp = new THREE.Group();
    const deskTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.11, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x0c0f1f, roughness: 0.5, metalness: 0.28 }),
    );
    deskGrp.add(deskTop);

    for (const sx of [-2.45, 2.45]) {
      for (const sz of [-0.88, 0.88]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.84, 0.09),
          new THREE.MeshStandardMaterial({ color: 0x151a2e, roughness: 0.4, metalness: 0.72 }),
        );
        leg.position.set(sx, -0.44, sz);
        deskGrp.add(leg);
      }
    }

    const padBorder = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.016, 1.02),
      new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00e5ff, emissiveIntensity: 1.2 }),
    );
    padBorder.position.set(-0.02, 0.06, 0.52);
    deskGrp.add(padBorder);

    const padSurface = new THREE.Mesh(
      new THREE.BoxGeometry(2.09, 0.02, 0.96),
      new THREE.MeshStandardMaterial({ color: 0x090c1a, roughness: 0.82 }),
    );
    padSurface.position.set(-0.02, 0.062, 0.52);
    deskGrp.add(padSurface);

    const wCubeTex = makeWEmblemTileTexture(renderer, "#080C22", "#00F0FF", "#FF2D95");
    const mugBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.088, 0.2, 20),
      new THREE.MeshStandardMaterial({ map: wCubeTex, color: 0x161c34, roughness: 0.35 }),
    );
    mugBody.position.set(1.62, 0.16, 0.62);
    deskGrp.add(mugBody);

    // Plant on far left behind headphones
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.1, 0.19, 16),
      new THREE.MeshStandardMaterial({ color: 0x1a2033, roughness: 0.65 }),
    );
    pot.position.set(-2.35, 0.15, -0.52);
    deskGrp.add(pot);
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(0.085, 0.3, 6),
        new THREE.MeshStandardMaterial({ color: 0x164a38, roughness: 0.58 }),
      );
      const ang = (i / 6) * Math.PI * 2;
      leaf.position.set(-2.35 + Math.cos(ang) * 0.075, 0.35, -0.52 + Math.sin(ang) * 0.075);
      leaf.rotation.z = Math.cos(ang) * 0.35;
      deskGrp.add(leaf);
    }
    scene.add(deskGrp);

    const shadowTex = makeContactShadowTexture();
    const clickableMeshes: THREE.Object3D[] = [];
    const tagHotspot = (obj: THREE.Object3D, id: RoomHotspotId) => {
      obj.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.userData.hotspot = id;
          clickableMeshes.push(c);
        }
      });
    };

    // =========================================================================
    // CENTERPIECE: HOLOGRAPHIC FLOATING W ON LEFT SIDE OF DESK
    // =========================================================================
    const holoGroup = new THREE.Group();
    holoGroup.position.set(-1.42, 0.06, 0.12);

    // Projector Base on Desk
    const projBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.26, 0.055, 28),
      new THREE.MeshStandardMaterial({ color: 0x11172a, roughness: 0.35, metalness: 0.78 }),
    );
    projBase.position.y = 0.028;
    holoGroup.add(projBase);

    const projEmitterRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.014, 10, 32),
      new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 2.2 }),
    );
    projEmitterRing.rotation.x = Math.PI / 2;
    projEmitterRing.position.y = 0.058;
    holoGroup.add(projEmitterRing);

    // Faint Cyan Cone Projection Beam Going Up To W
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beamCone = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.14, 0.56, 28, 1, true), beamMat);
    beamCone.position.y = 0.34;
    holoGroup.add(beamCone);

    // Floating Wave-W Built From Sculpted Continuous TubeGeometry (~42cm tall) matching Logo System
    const holoWSpinner = new THREE.Group();
    holoWSpinner.position.y = 0.52;

    const waveWCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.26, 0.14, 0),
      new THREE.Vector3(-0.21, 0.18, 0),
      new THREE.Vector3(-0.12, -0.17, 0),
      new THREE.Vector3(0.0, 0.08, 0),
      new THREE.Vector3(0.12, -0.17, 0),
      new THREE.Vector3(0.20, 0.15, 0),
      new THREE.Vector3(0.27, 0.23, 0),
    ]);

    const outerTubeGeo = new THREE.TubeGeometry(waveWCurve, lowDetail ? 36 : 56, 0.025, 10, false);
    const posAttr = outerTubeGeo.attributes.position;
    const vertColors = new Float32Array(posAttr.count * 3);
    const gradCyan = new THREE.Color(0x00f0ff);
    const gradPurple = new THREE.Color(0x7b2cff);
    const gradGold = new THREE.Color(0xd4af37);
    const tempCol = new THREE.Color();
    for (let i = 0; i < posAttr.count; i++) {
      const t = THREE.MathUtils.clamp((posAttr.getX(i) + 0.26) / 0.53, 0, 1);
      if (t <= 0.52) tempCol.copy(gradCyan).lerp(gradPurple, t / 0.52);
      else tempCol.copy(gradPurple).lerp(gradGold, (t - 0.52) / 0.48);
      vertColors[i * 3] = tempCol.r;
      vertColors[i * 3 + 1] = tempCol.g;
      vertColors[i * 3 + 2] = tempCol.b;
    }
    outerTubeGeo.setAttribute("color", new THREE.BufferAttribute(vertColors, 3));

    const holoWMaterials: THREE.MeshBasicMaterial[] = [];
    const outerMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    holoWMaterials.push(outerMat);
    holoWSpinner.add(new THREE.Mesh(outerTubeGeo, outerMat));

    const coreTubeGeo = new THREE.TubeGeometry(waveWCurve, lowDetail ? 36 : 56, 0.0085, 8, false);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xe8f6ff,
      transparent: true,
      opacity: 0.94,
    });
    holoWSpinner.add(new THREE.Mesh(coreTubeGeo, coreMat));

    // Gold Wave Crest Spark at Top-Right Tip
    const crestOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xd4af37 }),
    );
    crestOrb.position.set(0.27, 0.23, 0);
    holoWSpinner.add(crestOrb);

    // Orbiting scanline ring + holographic particle cloud around the W
    const scanRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.29, 0.006, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.45 }),
    );
    scanRing.rotation.x = Math.PI / 2.2;
    holoWSpinner.add(scanRing);

    const scanRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.005, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xff2d95, transparent: true, opacity: 0.42 }),
    );
    scanRing2.rotation.x = -Math.PI / 2.3;
    holoWSpinner.add(scanRing2);

    const pCount = 84;
    const pPositions = new Float32Array(pCount * 3);
    const pColors = new Float32Array(pCount * 3);
    const cCyan = new THREE.Color(0x00f0ff);
    const cPink = new THREE.Color(0xff2d95);
    for (let i = 0; i < pCount; i++) {
      const ang = (i / pCount) * Math.PI * 2 * 3;
      const rad = 0.16 + ((i * 37) % 100) / 480;
      pPositions[i * 3] = Math.cos(ang) * rad;
      pPositions[i * 3 + 1] = (((i * 53) % 100) / 100 - 0.5) * 0.48;
      pPositions[i * 3 + 2] = Math.sin(ang) * rad;
      const c = i % 2 === 0 ? cCyan : cPink;
      pColors[i * 3] = c.r;
      pColors[i * 3 + 1] = c.g;
      pColors[i * 3 + 2] = c.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(pColors, 3));
    const holoParticles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        size: 0.024,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    holoWSpinner.add(holoParticles);

    // Invisible forgiving tap sphere around Hologram W so mobile taps register easily
    const holoHitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 14, 14),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    holoWSpinner.add(holoHitSphere);

    holoGroup.add(holoWSpinner);
    tagHotspot(holoGroup, "holoW");
    scene.add(holoGroup);

    // =========================================================================
    // DEVICE 1: CURVED MONITOR (-> /3d-monitor)
    // =========================================================================
    const monitorGrp = new THREE.Group();
    monitorGrp.position.set(-0.08, 0.055, -0.44);
    const monShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.8),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
    );
    monShadow.rotation.x = -Math.PI / 2;
    monShadow.position.y = 0.004;
    monitorGrp.add(monShadow);
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1b2138, roughness: 0.38, metalness: 0.72 });
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.1), standMat);
    neck.position.set(0, 0.34, -0.14);
    neck.rotation.x = 0.08;
    monitorGrp.add(neck);
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.032, 0.08), standMat);
      foot.position.set(s * 0.24, 0.02, -0.02);
      foot.rotation.y = s * -0.45;
      monitorGrp.add(foot);
    }
    const curveRadius = 3.2;
    const arcSpan = 0.74;
    const panelH = 1.06;
    const screenPivot = new THREE.Group();
    screenPivot.position.set(0, 0.88, 3.06);
    screenPivot.add(
      new THREE.Mesh(
        new THREE.CylinderGeometry(curveRadius + 0.03, curveRadius + 0.03, panelH + 0.08, 28, 1, true, Math.PI - arcSpan / 2, arcSpan),
        new THREE.MeshStandardMaterial({ color: 0x0c1020, roughness: 0.42, metalness: 0.65, side: THREE.DoubleSide }),
      ),
    );
    const monTex = makeMonitorScreenTexture(renderer);
    const screenGeo = new THREE.CylinderGeometry(curveRadius, curveRadius, panelH, 28, 1, true, Math.PI - (arcSpan - 0.03) / 2, arcSpan - 0.03);
    const uv = screenGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    uv.needsUpdate = true;
    screenPivot.add(
      new THREE.Mesh(
        screenGeo,
        new THREE.MeshStandardMaterial({
          map: monTex,
          emissiveMap: monTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.82,
          roughness: 0.28,
          side: THREE.BackSide,
        }),
      ),
    );
    monitorGrp.add(screenPivot);
    tagHotspot(monitorGrp, "monitor");
    scene.add(monitorGrp);

    // =========================================================================
    // DEVICE 2: TEMPERED-GLASS PC TOWER (-> /3d-cpu)
    // =========================================================================
    const towerGrp = new THREE.Group();
    towerGrp.position.set(2.05, 0.055, -0.38);
    towerGrp.rotation.y = -0.26;
    const metalDark = new THREE.MeshStandardMaterial({ color: 0x0d1122, roughness: 0.42, metalness: 0.72 });
    const tBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.18, 0.04), metalDark);
    tBack.position.set(0, 0.59, -0.45);
    towerGrp.add(tBack);
    const tRight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.18, 0.94), metalDark);
    tRight.position.set(0.27, 0.59, 0);
    towerGrp.add(tRight);
    const tTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.96), metalDark);
    tTop.position.set(0, 1.18, 0);
    towerGrp.add(tTop);
    const tPsu = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.92), metalDark);
    tPsu.position.set(0, 0.12, 0);
    towerGrp.add(tPsu);
    const tMobo = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.78, 0.62),
      new THREE.MeshStandardMaterial({ color: 0x111a2e, roughness: 0.55 }),
    );
    tMobo.position.set(0.2, 0.68, -0.06);
    towerGrp.add(tMobo);
    const spinningFans: THREE.Group[] = [];
    const addFan = (x: number, y: number, z: number, ry: number, col: number) => {
      const fGrp = new THREE.Group();
      fGrp.position.set(x, y, z);
      fGrp.rotation.y = ry;
      fGrp.add(
        new THREE.Mesh(
          new THREE.TorusGeometry(0.135, 0.016, 10, 24),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.0 }),
        ),
      );
      const sp = new THREE.Group();
      for (let b = 0; b < 7; b++) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.035, 0.11, 0.008),
          new THREE.MeshStandardMaterial({ color: 0x90d8ff, roughness: 0.4 }),
        );
        const a = (b / 7) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0);
        blade.rotation.z = a + 0.35;
        sp.add(blade);
      }
      fGrp.add(sp);
      spinningFans.push(sp);
      towerGrp.add(fGrp);
    };
    addFan(0.11, 0.82, -0.4, 0, 0x00f0ff);
    addFan(0.06, 0.72, 0.02, Math.PI / 2, 0xa855f7);
    addFan(0, 0.86, 0.43, 0, 0x00f0ff);
    addFan(0, 0.48, 0.43, 0, 0xff2d95);

    const glassPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 1.12, 0.9),
      isSoftwareGl
        ? new THREE.MeshStandardMaterial({ color: 0x7ac7ff, transparent: true, opacity: 0.28 })
        : new THREE.MeshPhysicalMaterial({
            color: 0x99d9ff,
            transmission: 0.68,
            transparent: true,
            opacity: 0.42,
            roughness: 0.1,
            ior: 1.5,
          }),
    );
    glassPanel.position.set(-0.26, 0.59, 0);
    towerGrp.add(glassPanel);
    tagHotspot(towerGrp, "tower");
    scene.add(towerGrp);

    // =========================================================================
    // DEVICE 3: SEPARATE PHYSICAL CLOSED SIDE LAPTOP (NEXT TO TOWER -> /3d-laptop)
    // =========================================================================
    const sideLaptopGrp = new THREE.Group();
    sideLaptopGrp.position.set(1.22, 0.06, 0.28);
    sideLaptopGrp.rotation.y = -0.32;

    const lapMat = new THREE.MeshStandardMaterial({ color: 0x9fb0c7, roughness: 0.28, metalness: 0.82 });
    const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.026, 0.52), lapMat);
    lapBase.position.y = 0.013;
    sideLaptopGrp.add(lapBase);

    const lapKbTex = makeLaptopKeyboardTexture(renderer);
    const lapKb = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.24),
      new THREE.MeshStandardMaterial({
        map: lapKbTex,
        emissiveMap: lapKbTex,
        emissive: new THREE.Color(0x88e8ff),
        emissiveIntensity: 0.45,
      }),
    );
    lapKb.rotation.x = -Math.PI / 2;
    lapKb.position.set(0, 0.028, -0.05);
    sideLaptopGrp.add(lapKb);

    // Hinged Lid Pivot (0 = closed flat on base; -1.75 rad = 100 deg open!)
    const sideLidPivot = new THREE.Group();
    sideLidPivot.position.set(0, 0.028, -0.255);
    const lidOuter = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.018, 0.52), lapMat);
    lidOuter.position.set(0, 0.012, 0.255);
    sideLidPivot.add(lidOuter);

    const lapScreenTex = makeLaptopScreenTexture(renderer);
    const lidInnerScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.44),
      new THREE.MeshStandardMaterial({
        map: lapScreenTex,
        emissiveMap: lapScreenTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.65,
      }),
    );
    lidInnerScreen.rotation.x = Math.PI / 2;
    lidInnerScreen.position.set(0, 0.001, 0.255);
    sideLidPivot.add(lidInnerScreen);

    // Subtle W accent bar on closed laptop lid
    const lidGlowTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.004, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x00ff88, emissive: 0x00ff88, emissiveIntensity: 1.5 }),
    );
    lidGlowTrim.position.set(0, 0.023, 0.255);
    sideLidPivot.add(lidGlowTrim);

    sideLaptopGrp.add(sideLidPivot);
    tagHotspot(sideLaptopGrp, "laptop");
    scene.add(sideLaptopGrp);

    // =========================================================================
    // DEVICE 4: RGB KEYBOARD (-> /3d-keyboard)
    // =========================================================================
    const keyboardGrp = new THREE.Group();
    keyboardGrp.position.set(-0.26, 0.078, 0.55);
    const kbDeck = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 0.042, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x101426, roughness: 0.45, metalness: 0.5 }),
    );
    kbDeck.position.y = 0.022;
    keyboardGrp.add(kbDeck);
    const wrist = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 0.026, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x0b0e1b, roughness: 0.78 }),
    );
    wrist.position.set(0, 0.014, 0.31);
    keyboardGrp.add(wrist);
    const keyColors = [0x00f0ff, 0x3b82f6, 0x9333ea, 0xff2d95];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 13; c++) {
        const km = new THREE.Mesh(
          new THREE.BoxGeometry(0.065, 0.024, 0.058),
          new THREE.MeshStandardMaterial({
            color: 0x1a2038,
            emissive: keyColors[Math.min(3, Math.floor((c / 13) * 4))],
            emissiveIntensity: 0.75,
          }),
        );
        km.position.set(-0.46 + c * 0.076, 0.052, -0.14 + r * 0.068);
        keyboardGrp.add(km);
      }
    }
    tagHotspot(keyboardGrp, "keyboard");
    scene.add(keyboardGrp);

    // =========================================================================
    // DEVICE 5: WIRELESS RGB MOUSE (-> /3d-mouse)
    // =========================================================================
    const mouseGrp = new THREE.Group();
    mouseGrp.position.set(0.68, 0.09, 0.58);
    const mBody = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.085, 0.15, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0x14182b, roughness: 0.35, metalness: 0.45 }),
    );
    mBody.rotation.x = Math.PI / 2;
    mBody.scale.set(1, 1, 0.65);
    mouseGrp.add(mBody);
    const mGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.092, 0.009, 8, 22),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, emissive: 0x00f0ff, emissiveIntensity: 1.8 }),
    );
    mGlow.rotation.x = Math.PI / 2;
    mGlow.position.y = -0.02;
    mouseGrp.add(mGlow);
    tagHotspot(mouseGrp, "mouse");
    scene.add(mouseGrp);

    // =========================================================================
    // DEVICE 6: HEADPHONES & STAND (-> /3d-headphones)
    // =========================================================================
    const headphonesGrp = new THREE.Group();
    headphonesGrp.position.set(-2.12, 0.06, -0.08);
    headphonesGrp.rotation.y = 0.45;
    const sBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.2, 0.03, 24),
      new THREE.MeshStandardMaterial({ color: 0x141a2e, roughness: 0.4, metalness: 0.65 }),
    );
    sBase.position.y = 0.015;
    headphonesGrp.add(sBase);
    const sPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.026, 0.62, 12),
      new THREE.MeshStandardMaterial({ color: 0x242c47, roughness: 0.35, metalness: 0.78 }),
    );
    sPole.position.y = 0.32;
    headphonesGrp.add(sPole);
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.026, 10, 28, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x171d32, roughness: 0.5 }),
    );
    band.position.y = 0.48;
    headphonesGrp.add(band);
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.075, 22),
        new THREE.MeshStandardMaterial({ color: 0x111528, roughness: 0.45 }),
      );
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.19, 0.35, 0);
      headphonesGrp.add(cup);
      const nRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.084, 0.01, 8, 22),
        new THREE.MeshStandardMaterial({
          color: side < 0 ? 0x00f0ff : 0xff2d95,
          emissive: side < 0 ? 0x00f0ff : 0xff2d95,
          emissiveIntensity: 2.0,
        }),
      );
      nRing.rotation.y = Math.PI / 2;
      nRing.position.set(side * 0.23, 0.35, 0);
      headphonesGrp.add(nRing);
    }
    tagHotspot(headphonesGrp, "headphones");
    scene.add(headphonesGrp);

    // =========================================================================
    // DEVICE 7: STEREO DESKTOP SPEAKERS (-> /3d-speakers)
    // =========================================================================
    const speakersPairGrp = new THREE.Group();
    const spkCabMat = new THREE.MeshStandardMaterial({ color: 0x0e1326, roughness: 0.45, metalness: 0.35 });
    const spkNeonMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.4 });
    const spkTweeterMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.85 });
    const spkSeg = lowDetail ? 12 : 20;
    const spkConfigs: [number, number][] = [
      [-0.98, 0.18],
      [0.76, -0.18],
    ];
    for (const [sx, srot] of spkConfigs) {
      const unit = new THREE.Group();
      unit.position.set(sx, 0.06, -0.34);
      unit.rotation.y = srot;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.22), spkCabMat);
      box.position.y = 0.19;
      unit.add(box);
      const baseNeon = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.015, 0.2), spkNeonMat);
      baseNeon.position.y = 0.012;
      unit.add(baseNeon);
      const tw = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, spkSeg), spkTweeterMat);
      tw.position.set(0, 0.3, 0.112);
      unit.add(tw);
      const wf = new THREE.Mesh(
        new THREE.TorusGeometry(0.072, 0.012, 6, spkSeg),
        new THREE.MeshStandardMaterial({ color: 0x7b2cff, emissive: 0x00f0ff, emissiveIntensity: 0.65 }),
      );
      wf.position.set(0, 0.14, 0.112);
      unit.add(wf);
      speakersPairGrp.add(unit);
    }
    tagHotspot(speakersPairGrp, "speakers");
    scene.add(speakersPairGrp);

    // Interaction state for Holographic W burst + Side Laptop open animation
    let holoBoostUntil = 0;
    let laptopOpeningTarget = 0; // 0 = closed, -1.75 rad (~100 deg open)
    let laptopLaunchTimer = 0;

    const triggerHotspot = (id: RoomHotspotId) => {
      if (id === "holoW") {
        holoBoostUntil = performance.now() + 2000;
        setAboutOpen(true);
        return;
      }
      if (id === "laptop") {
        if (laptopLaunchTimer) return;
        laptopOpeningTarget = -1.75; // Animate open 100 degrees
        laptopLaunchTimer = window.setTimeout(() => {
          callbacksRef.current.onOpenDevice("laptop");
        }, 520);
        return;
      }
      if (id === "tower") callbacksRef.current.onOpenDevice("cpu");
      else if (id === "monitor") callbacksRef.current.onOpenDevice("monitor");
      else if (id === "keyboard") callbacksRef.current.onOpenDevice("keyboard");
      else if (id === "mouse") callbacksRef.current.onOpenDevice("mouse");
      else if (id === "headphones") callbacksRef.current.onOpenDevice("headphones");
      else if (id === "speakers") callbacksRef.current.onOpenDevice("speakers");
    };
    triggerHotspotFnRef.current = triggerHotspot;

    // Raycaster
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const hitHotspot = (cx: number, cy: number): RoomHotspotId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointer.x = ((cx - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((cy - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      return hits.length ? ((hits[0].object.userData.hotspot as RoomHotspotId) ?? null) : null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = hitHotspot(e.clientX, e.clientY);
      setHovered((prev) => (prev === hit ? prev : hit));
      renderer.domElement.style.cursor = hit ? "pointer" : "grab";
    };
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;
      const hit = hitHotspot(e.clientX, e.clientY);
      if (hit) triggerHotspot(hit);
      else setHovered(null);
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const ro = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth || 320, 320);
      const h = Math.max(container.clientHeight || 480, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    ro.observe(container);

    const worldVec = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    let lastTime = performance.now();
    let avgFrameMs = 16;
    let slowFrames = 0;
    let fpsDowngraded = false;
    let currentLidAngle = 0;
    let disposed = false;
    let tickHandle = 0;

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const rawMs = now - lastTime;
      const dt = Math.min(0.05, rawMs / 1000);
      lastTime = now;

      // Adaptive runtime GPU quality protection on budget Android/Mali devices
      avgFrameMs = avgFrameMs * 0.9 + Math.min(rawMs, 120) * 0.1;
      if (!isSoftwareGl && isMobileGpu && !fpsDowngraded && renderer.getPixelRatio() > 1) {
        if (avgFrameMs > 42) slowFrames += 1;
        else slowFrames = Math.max(0, slowFrames - 1);
        if (slowFrames > 26) {
          fpsDowngraded = true;
          renderer.setPixelRatio(1);
          const wNow = Math.max(container.clientWidth || 320, 320);
          const hNow = Math.max(container.clientHeight || 480, 320);
          renderer.setSize(wNow, hNow, false);
        }
      }

      // Spin PC Tower RGB fans
      for (const fan of spinningFans) fan.rotation.z -= 0.08;

      // Holographic W continuous 360 rotation + bob + pulse/fast spin on tap
      const isBoosted = now < holoBoostUntil;
      const spinSpeed = isBoosted ? 6.8 : 0.95;
      holoWSpinner.rotation.y += spinSpeed * dt;
      holoWSpinner.position.y = 0.52 + Math.sin(now * 0.0024) * 0.042;
      const targetScale = isBoosted ? 1.18 + Math.sin(now * 0.02) * 0.06 : 1.0;
      const s = THREE.MathUtils.damp(holoWSpinner.scale.x, targetScale, 8, dt);
      holoWSpinner.scale.setScalar(s);
      scanRing.rotation.z += dt * 1.1;
      scanRing2.rotation.z -= dt * 0.9;
      beamMat.opacity = isBoosted ? 0.34 : 0.16;
      for (const hm of holoWMaterials) {
        hm.opacity = isBoosted ? 0.96 : 0.72;
      }

      // Animate side laptop lid open 100 deg when tapped
      currentLidAngle = THREE.MathUtils.damp(currentLidAngle, laptopOpeningTarget, 9, dt);
      sideLidPivot.rotation.x = currentLidAngle;

      controls.target.y = defaultTarget.y;

      controls.autoRotate = !isSoftwareGl && autoRotateRef.current && !dragPaused;
      controls.update();

      // Project + clamp + de-collide labels & leader lines
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (showLabelsRef.current && w > 0 && h > 0) {
        const projected = ROOM_HOTSPOTS.map((hs) => {
          worldVec.set(hs.anchorLocal[0], hs.anchorLocal[1], hs.anchorLocal[2]);
          const distSq = camera.position.distanceToSquared(worldVec);
          projVec.copy(worldVec).project(camera);
          const visible = projVec.z <= 1;
          const rawX = (projVec.x * 0.5 + 0.5) * w;
          const rawY = (-projVec.y * 0.5 + 0.5) * h;
          const el = labelElsRef.current[hs.id];
          const hw = el ? Math.min(130, el.offsetWidth / 2) : w < 640 ? 95 : 115;
          return { id: hs.id, rawX, rawY, visible, halfWidth: hw, distSq };
        });

        // Mobile <640px readability budget: max 5 nearest/hovered labels unless "Show All" toggled
        let allowedIds: Set<string> | null = null;
        if (w < 640 && !showAllMobileLabelsRef.current && projected.length > 5) {
          const ranked = projected
            .filter((p) => p.visible)
            .sort((a, b) => {
              if (a.id === hoveredRef.current) return -1;
              if (b.id === hoveredRef.current) return 1;
              return a.distSq - b.distSq;
            })
            .slice(0, 5);
          allowedIds = new Set(ranked.map((r) => r.id));
        }

        const inputs: ProjectedLabelItem[] = projected.map((p) => ({
          id: p.id,
          rawX: p.rawX,
          rawY: p.rawY,
          visible: p.visible && (!allowedIds || allowedIds.has(p.id)),
          halfWidth: p.halfWidth,
        }));

        const layout = layoutClampedLabels(inputs, w, h);
        for (const hs of ROOM_HOTSPOTS) {
          const pos = layout[hs.id];
          const el = labelElsRef.current[hs.id];
          const line = lineElsRef.current[hs.id];
          const dot = dotElsRef.current[hs.id];
          if (!pos || !pos.visible) {
            if (el) {
              el.style.opacity = "0";
              el.style.pointerEvents = "none";
            }
            if (line) line.style.opacity = "0";
            if (dot) dot.style.opacity = "0";
          } else {
            if (el) {
              el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
              el.style.opacity = "1";
              el.style.pointerEvents = "auto";
            }
            if (line) {
              line.setAttribute("x1", pos.anchorX.toFixed(1));
              line.setAttribute("y1", pos.anchorY.toFixed(1));
              line.setAttribute("x2", pos.x.toFixed(1));
              line.setAttribute("y2", pos.y.toFixed(1));
              line.style.opacity = "0.75";
            }
            if (dot) {
              dot.setAttribute("cx", pos.anchorX.toFixed(1));
              dot.setAttribute("cy", pos.anchorY.toFixed(1));
              dot.style.opacity = "0.95";
            }
          }
        }
      }

      renderer.render(scene, camera);
      tickHandle = scheduleNextTick(renderer, isSoftwareGl, () => disposed, animate);
    };

    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(tickHandle);
      window.clearTimeout(tickHandle);
      window.clearTimeout(resumeTimer);
      window.clearTimeout(laptopLaunchTimer);
      ro.disconnect();
      controls.removeEventListener("start", onStart);
      controls.removeEventListener("end", onEnd);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      bundle.dispose(scene);
    };
  }, []);

  return (
    <div className="container-page" style={{ display: "grid", gap: 14, paddingTop: 14 }}>
      {/* Top Bar */}
      <div
        className="card vr-hud-panel"
        style={{
          padding: "12px 14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="ghost" onClick={onBack} style={{ minHeight: isMobile ? 44 : 38, fontSize: 13 }}>
            ← Home
          </button>
          <div>
            <strong style={{ color: "#00F0FF", fontSize: 15 }}>VR Battlestation (/vr-room)</strong>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              Tap Holographic W or any of the 7 physical devices to pull them apart in 3D
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button type="button" className="gold" style={{ minHeight: isMobile ? 44 : 36, fontSize: 12.5 }} onClick={onOpenPCHealth}>
            ⚡ Open PC Health
          </button>
          <button type="button" className="ghost" style={{ minHeight: isMobile ? 44 : 36, fontSize: 12.5 }} onClick={onOpenLibrary}>
            Fix Library
          </button>
          <button type="button" className="primary" style={{ minHeight: isMobile ? 44 : 36, fontSize: 12.5 }} onClick={() => onOpenDevice("laptop")}>
            3D Inspector
          </button>
        </div>
      </div>

      {/* Main 3D VR Viewport (Flex Column: Unobstructed Canvas Zone + Docked Controls) */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          borderRadius: 18,
          overflow: "hidden",
          border: "1px solid rgba(0, 240, 255, 0.38)",
          background: "#040510",
          boxShadow: "0 14px 44px rgba(0,0,0,0.65)",
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: controlsCollapsed
              ? isMobile
                ? "clamp(420px, 65vh, 600px)"
                : "clamp(470px, 68vh, 660px)"
              : isMobile
                ? "clamp(340px, 50vh, 470px)"
                : "clamp(390px, 56vh, 540px)",
            overflow: "hidden",
          }}
        >
          <div ref={mountRef} style={{ position: "absolute", inset: 0 }} />

          {/* Thin SVG Leader Lines */}
          {showLabels && (
            <svg
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
                zIndex: 48,
              }}
            >
              {ROOM_HOTSPOTS.map((hs) => (
                <g key={hs.id}>
                  <line
                    ref={(el) => {
                      lineElsRef.current[hs.id] = el;
                    }}
                    stroke={hovered === hs.id ? "#FF7A00" : hs.color}
                    strokeWidth={hovered === hs.id ? 1.8 : 1.1}
                    strokeDasharray="3 3"
                  />
                  <circle
                    ref={(el) => {
                      dotElsRef.current[hs.id] = el;
                    }}
                    r={3.5}
                    fill={hovered === hs.id ? "#FF7A00" : hs.color}
                  />
                </g>
              ))}
            </svg>
          )}

          {/* Non-overlapping Clamped Hotspot Labels (z-index 50 > WaveBuddy 40) */}
          {showLabels &&
            ROOM_HOTSPOTS.map((hs) => {
              const isActive = hovered === hs.id;
              return (
                <button
                  key={hs.id}
                  ref={(el) => {
                    labelElsRef.current[hs.id] = el;
                  }}
                  type="button"
                  onClick={() => triggerHotspotFnRef.current?.(hs.id)}
                  onMouseEnter={() => setHovered(hs.id)}
                  onMouseLeave={() => setHovered(null)}
                  className="vr-hud-panel"
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    zIndex: isActive ? 52 : 50,
                    maxWidth: isMobile ? 210 : 260,
                    whiteSpace: "normal",
                    wordBreak: "break-word",
                    textAlign: "center",
                    lineHeight: 1.3,
                    fontSize: isMobile ? 11 : 13,
                    fontWeight: 700,
                    padding: "6px 8px",
                    minHeight: 0,
                    borderRadius: 10,
                    background: "rgba(5, 5, 16, 0.88)",
                    border: `1px solid ${isActive ? "#FF7A00" : hs.color}`,
                    color: isActive ? "#FFB366" : hs.color,
                    boxShadow: isActive ? "0 0 16px rgba(255,122,0,0.65)" : "0 4px 12px rgba(0,0,0,0.7)",
                  }}
                >
                  {hs.labels[level]}
                </button>
              );
            })}

          {/* Monitor Quick Overlay CTA ("Open PC Health button INSIDE the monitor UI") */}
          <button
            type="button"
            className="gold vr-hud-panel"
            onClick={onOpenPCHealth}
            style={{
              position: "absolute",
              top: 12,
              left: 12,
              zIndex: 49,
              minHeight: isMobile ? 40 : 32,
              padding: "4px 10px",
              fontSize: 11.5,
            }}
          >
            ⚡ Monitor UI: Open PC Health
          </button>

          {controlsCollapsed && (
            <button
              type="button"
              className="ghost vr-hud-panel"
              onClick={() => setControlsCollapsed(false)}
              style={{
                position: "absolute",
                left: 12,
                bottom: 10,
                zIndex: 55,
                minHeight: isMobile ? 42 : 32,
                padding: "4px 12px",
                fontSize: 12,
                background: "rgba(7, 9, 24, 0.94)",
                borderColor: "rgba(212, 175, 55, 0.55)",
                color: "#F3D778",
              }}
            >
              ▲ Show Controls
            </button>
          )}
        </div>

        {/* Collapsible Docked Controls Footer */}
        {!controlsCollapsed && (
          <div
            className="vr-hud-panel"
            style={{
              width: "100%",
              background: "rgba(5, 5, 16, 0.96)",
              borderTop: "1px solid rgba(0, 240, 255, 0.28)",
              padding: "10px 12px",
              display: "flex",
              gap: 6,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <button
              type="button"
              className="primary"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => triggerHotspotFnRef.current?.("holoW")}
            >
              W Hologram
            </button>
            <button
              type="button"
              className="success"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => triggerHotspotFnRef.current?.("laptop")}
            >
              1. Laptop 3D
            </button>
            <button
              type="button"
              className="purple"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => triggerHotspotFnRef.current?.("tower")}
            >
              2. Tower → CPU 3D
            </button>
            <button
              type="button"
              className="ghost"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => triggerHotspotFnRef.current?.("keyboard")}
            >
              3. Keyboard 3D
            </button>
            <button
              type="button"
              className="ghost"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => triggerHotspotFnRef.current?.("mouse")}
            >
              4. Mouse 3D
            </button>
            <button
              type="button"
              className="ghost"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => triggerHotspotFnRef.current?.("monitor")}
            >
              5. Monitor 3D
            </button>
            <button
              type="button"
              className="ghost"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => triggerHotspotFnRef.current?.("headphones")}
            >
              6. Headphones 3D
            </button>
            <button
              type="button"
              className="gold"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => triggerHotspotFnRef.current?.("speakers")}
            >
              7. Speakers 3D
            </button>

            <button
              type="button"
              className={autoRotate ? "purple" : "ghost"}
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => setAutoRotate((v) => !v)}
            >
              {autoRotate ? "Auto-Orbit: ON" : "Auto-Orbit: OFF"}
            </button>
            <button
              type="button"
              className={showLabels ? "primary" : "ghost"}
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => setShowLabels((v) => !v)}
            >
              {showLabels ? "Labels: ON" : "Labels: OFF"}
            </button>
            {isMobile && showLabels && (
              <button
                type="button"
                className={showAllMobileLabels ? "gold" : "ghost"}
                style={{ minHeight: 44, fontSize: 11.5, padding: "4px 9px" }}
                onClick={() => setShowAllMobileLabels((v) => !v)}
              >
                {showAllMobileLabels ? "Labels: All" : "Show All (8)"}
              </button>
            )}
            <button
              type="button"
              className="ghost"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => resetCamFnRef.current?.()}
            >
              Reset View
            </button>
            <button
              type="button"
              className="ghost"
              style={{
                minHeight: isMobile ? 44 : 34,
                padding: "4px 10px",
                fontSize: 11.5,
                borderColor: "rgba(212, 175, 55, 0.45)",
                color: "#F3D778",
              }}
              onClick={() => setControlsCollapsed(true)}
            >
              ▼ Hide Controls
            </button>
          </div>
        )}
      </div>

      {/* About Wavelord Tech Popup Modal (opens when tapping Holographic W!) */}
      {aboutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="About Wavelord Tech"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            background: "rgba(3, 4, 14, 0.78)",
            display: "grid",
            placeItems: "center",
            padding: 16,
          }}
          onClick={() => setAboutOpen(false)}
        >
          <div
            className="card vr-hud-panel"
            style={{
              maxWidth: 460,
              width: "100%",
              border: "1px solid #00F0FF",
              boxShadow: "0 0 36px rgba(0,240,255,0.38), 0 0 28px rgba(255,45,149,0.28)",
              display: "grid",
              gap: 12,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="badge badge-gold">Holographic Core • About Wavelord Tech</span>
              <button
                type="button"
                className="ghost"
                style={{ minHeight: 32, padding: "4px 10px" }}
                onClick={() => setAboutOpen(false)}
              >
                ✕
              </button>
            </div>
            <h2 style={{ margin: 0, fontSize: 22 }}>
              Wavelord <span className="cyber-text">Tech</span>
            </h2>
            <p style={{ margin: 0, fontSize: 14, color: "#D6EAFF" }}>
              <strong>Tap. Fix. Done.</strong> — Built so anyone can understand computers inside-out, keep U-series laptops cool &amp; healthy, check used hardware before buying, and fix real tech problems without scammy cleaners.
            </p>
            <div className="code-block" style={{ borderColor: "#FF2D95" }}>
              <strong style={{ color: "#00F0FF", display: "block", marginBottom: 4 }}>
                Interactive VR Lab Guide
              </strong>
              <span style={{ color: "#E8F6FF", fontFamily: "inherit" }}>
                Touch any of the 7 physical devices on the desk — Side Laptop, Glass Tower (CPU), Keyboard, Mouse, Monitor, Headphones, or Stereo Speakers — to pull every part apart in 3D.
              </span>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
              <button type="button" className="gold" onClick={onOpenPCHealth}>
                ⚡ Open PC Health
              </button>
              <button type="button" className="primary" onClick={() => setAboutOpen(false)}>
                Keep Exploring VR
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
