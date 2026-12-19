import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Level } from "../../../shared/types";
import type { Device3DId } from "../data/devices3d";
import {
  createCyberRenderer,
  layoutClampedLabels,
  loadOfficialWLogoTexture,
  makeContactShadowTexture,
  makeCyberStitchTexture,
  makeDenimFabricTexture,
  makeHexWallTexture,
  makeLaptopKeyboardTexture,
  makeLaptopScreenTexture,
  makeMonitorScreenTexture,
  makePhoneScreenTexture,
  makePosterTexture,
  makeSpeakerGrilleTexture,
  makeTransparentWDecalTexture,
  makeWEmblemTileTexture,
  makeWMugTexture,
  scheduleNextTick,
  type ProjectedLabelItem,
} from "../lib/threeSetup";
import RubiksCubeModal from "./RubiksCubeModal";
import WaveLogo from "./WaveLogo";
import { addExtraRoomObjects } from "../lib/addExtraRoomObjects";
import {
  TOTAL_DEVICES_COUNT,
  XP_UPDATED_EVENT,
  calculateTotalXP,
  getXPLevelInfo,
  loadXPState,
} from "../data/xpStore";
import { speakText } from "../lib/speech";

type RoomHotspotId =
  | "chair"
  | "holoW"
  | "laptop"
  | "tower"
  | "keyboard"
  | "mouse"
  | "monitor"
  | "headphones"
  | "speakers"
  | "phone"
  | "vrheadset"
  | "tablet"
  | "smartwatch"
  | "router"
  | "ps5"
  | "drone"
  | "printer"
  | "tv"
  | "buddy"
  | "cube"
  | "book"
  | "plant"
  | "lamp";

interface RoomHotspotMeta {
  id: RoomHotspotId;
  color: string;
  anchorLocal: [number, number, number];
  labels: Record<Level, string>;
  mobilePriority: number;
}

const ROOM_HOTSPOTS: RoomHotspotMeta[] = [
  {
    id: "chair",
    color: "#00F0FF",
    anchorLocal: [0.0, 0.72, 1.72],
    mobilePriority: 1,
    labels: {
      beginner: "Gaming Chair → See Inside Chair 3D",
      intermediate: "Gaming Chair → /3d-chair",
      expert: "Wavelord Denim Chair → /3d-chair",
    },
  },
  {
    id: "tower",
    color: "#B78AFF",
    anchorLocal: [2.05, 1.08, -0.32],
    mobilePriority: 2,
    labels: {
      beginner: "CPU → See Inside CPU 3D",
      intermediate: "CPU Tower → /3d-cpu",
      expert: "Glass Rig CPU → /3d-cpu",
    },
  },
  {
    id: "laptop",
    color: "#00FF88",
    anchorLocal: [1.22, 0.3, 0.28],
    mobilePriority: 3,
    labels: {
      beginner: "Laptop → Open Laptop 3D",
      intermediate: "Laptop → /3d-laptop",
      expert: "15W U-SoC Laptop → /3d-laptop",
    },
  },
  {
    id: "phone",
    color: "#00F0FF",
    anchorLocal: [1.94, 0.26, 0.72],
    mobilePriority: 4,
    labels: {
      beginner: "Phone → See Inside Phone 3D",
      intermediate: "Android Phone → /3d-phone",
      expert: "Galaxy SoC/AMOLED → /3d-phone",
    },
  },
  {
    id: "monitor",
    color: "#00F0FF",
    anchorLocal: [-0.08, 1.38, -0.4],
    mobilePriority: 5,
    labels: {
      beginner: "Monitor → Open PC Health",
      intermediate: "Monitor → PC Health Suite",
      expert: "Monitor → Diagnostics",
    },
  },
  {
    id: "cube",
    color: "#FF2D95",
    anchorLocal: [-0.95, 0.28, 0.56],
    mobilePriority: 6,
    labels: {
      beginner: "Rubik's Cube → Play",
      intermediate: "Rubik's Cube → 3D Puzzle",
      expert: "3×3 Cube → Interactive Modal",
    },
  },
  {
    id: "holoW",
    color: "#00F0FF",
    anchorLocal: [-1.42, 0.56, 0.12],
    mobilePriority: 7,
    labels: {
      beginner: "Holographic W → About Wavelord",
      intermediate: "Holo W → About Wavelord Tech",
      expert: "Wavelord Hologram → Brand Info",
    },
  },
  {
    id: "keyboard",
    color: "#FF2D95",
    anchorLocal: [-0.22, 0.18, 0.58],
    mobilePriority: 8,
    labels: {
      beginner: "Keyboard → Keys & Numpad 3D",
      intermediate: "RGB Keyboard → /3d-keyboard",
      expert: "NKRO Keyboard → /3d-keyboard",
    },
  },
  {
    id: "mouse",
    color: "#D4AF37",
    anchorLocal: [0.68, 0.18, 0.58],
    mobilePriority: 9,
    labels: {
      beginner: "Mouse → Sensor & Scroll 3D",
      intermediate: "Wireless Mouse → /3d-mouse",
      expert: "Optical Mouse → /3d-mouse",
    },
  },
  {
    id: "headphones",
    color: "#00FF88",
    anchorLocal: [-2.12, 0.72, -0.08],
    mobilePriority: 10,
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
    mobilePriority: 11,
    labels: {
      beginner: "Speakers → Tweeter & Bass 3D",
      intermediate: "Stereo Speakers → /3d-speakers",
      expert: "2-Way Class-D → /3d-speakers",
    },
  },
  {
    id: "book",
    color: "#D4AF37",
    anchorLocal: [1.88, 2.08, -1.35],
    mobilePriority: 12,
    labels: {
      beginner: "Book → Read Poem",
      intermediate: 'Book → "The Wave Builds"',
      expert: "Shelf Book → Read Poem",
    },
  },
  {
    id: "plant",
    color: "#00FF88",
    anchorLocal: [-2.35, 0.48, -0.52],
    mobilePriority: 13,
    labels: {
      beginner: "Flower Pot → Desk Tip",
      intermediate: "Flower Pot → Focus Tip",
      expert: "Flower Pot → Clean Desk Tip",
    },
  },
  {
    id: "lamp",
    color: "#F3D778",
    anchorLocal: [-2.32, 0.62, -0.34],
    mobilePriority: 14,
    labels: {
      beginner: "Desk Lamp → Warm Light",
      intermediate: "Desk Lamp → Eye Comfort",
      expert: "Desk Lamp → Warm Ambient Tip",
    },
  },
  {
    id: "vrheadset",
    color: "#00F0FF",
    anchorLocal: [0.08, 0.56, 1.56],
    mobilePriority: 15,
    labels: {
      beginner: "VR Headset → See Inside 3D",
      intermediate: "Quest 3 Style → /3d-vrheadset",
      expert: "XR2 Gen 2 / Pancake → /3d-vrheadset",
    },
  },
  {
    id: "tablet",
    color: "#00F0FF",
    anchorLocal: [0.95, 0.34, 0.78],
    mobilePriority: 16,
    labels: {
      beginner: "Tablet → See Inside 3D",
      intermediate: "Tab A9+ → /3d-tablet",
      expert: "7,040mAh / SD695 → /3d-tablet",
    },
  },
  {
    id: "smartwatch",
    color: "#38BDF8",
    anchorLocal: [1.48, 0.32, 0.74],
    mobilePriority: 17,
    labels: {
      beginner: "Smartwatch → See Inside 3D",
      intermediate: "Watch SE 2 → /3d-smartwatch",
      expert: "S8 SiP / ~296mAh → /3d-smartwatch",
    },
  },
  {
    id: "router",
    color: "#22C55E",
    anchorLocal: [0.92, 2.28, -1.4],
    mobilePriority: 18,
    labels: {
      beginner: "WiFi Router → Fix Slow WiFi 3D",
      intermediate: "Archer AX23 → /3d-router",
      expert: "Wi-Fi 6 AX1800 → /3d-router",
    },
  },
  {
    id: "ps5",
    color: "#00F0FF",
    anchorLocal: [2.58, -0.18, -0.15],
    mobilePriority: 19,
    labels: {
      beginner: "PS5 Slim → See Inside 3D",
      intermediate: "PS5 CFI-2000 → /3d-ps5",
      expert: "Liquid Metal / 1TB → /3d-ps5",
    },
  },
  {
    id: "drone",
    color: "#D946EF",
    anchorLocal: [2.26, 2.26, -1.36],
    mobilePriority: 20,
    labels: {
      beginner: "Drone → Camera & Gimbal 3D",
      intermediate: "DJI Mini 4K → /3d-drone",
      expert: "249g / 3-Axis → /3d-drone",
    },
  },
  {
    id: "printer",
    color: "#F59E0B",
    anchorLocal: [-3.32, 0.48, -0.22],
    mobilePriority: 21,
    labels: {
      beginner: "Printer → Why Ink Ends Fast 3D",
      intermediate: "DeskJet 2720 → /3d-printer",
      expert: "HP 305/67 Inkjet → /3d-printer",
    },
  },
  {
    id: "tv",
    color: "#7B2CFF",
    anchorLocal: [-1.35, 2.35, -1.62],
    mobilePriority: 22,
    labels: {
      beginner: "Smart TV → HDMI 2.1 Guide 3D",
      intermediate: '55" QLED → /3d-tv',
      expert: "Q70D 120Hz / Q60D → /3d-tv",
    },
  },
  {
    id: "buddy",
    color: "#D946EF",
    anchorLocal: [-2.62, 1.9, 0.65],
    mobilePriority: 23,
    labels: {
      beginner: "Wave Buddy → Tap to Talk!",
      intermediate: "3D Buddy → Voice + Chat",
      expert: "Wave Buddy → Ask Anything",
    },
  },
];

const BUDDY_LINES: Partial<Record<RoomHotspotId, string>> = {
  laptop: "Yo, that's your Laptop — U-series keeps it cool and quiet!",
  tower: "Check inside the CPU tower — the cooler stops it from overheating!",
  router: "Keep that WiFi router high and open, not hidden in a corner!",
  ps5: "PS5 Slim uses liquid metal — give those back vents space to breathe!",
  drone: "Remember Trinidad TTCAA rules before flying that drone near crowds!",
  printer: "Cheap inkjet printers trap you with pricey tiny cartridges!",
  tv: "Turn OFF Motion Smoothing and use HDMI 2.1 if you play PS5!",
  vrheadset: "Never leave VR lenses facing sunlight — it burns the screens!",
  tablet: "Stop charging around 80% to make that 7,040mAh battery last longer!",
  smartwatch: "Water resistant does NOT mean waterproof forever — watch saltwater!",
  chair: "Denim fabric chair stays way cooler in Trinidad heat than sticky PU leather!",
  buddy: "Yo! I'm Wave Buddy — tap any device or ask me anything!",
};

export default function VRRoom({
  level,
  onOpenDevice,
  onOpenPCHealth,
  onOpenLibrary,
  onOpenPhotoCheck,
  onOpenAchievements,
  onBack,
}: {
  level: Level;
  onOpenDevice: (device: Device3DId) => void;
  onOpenPCHealth: () => void;
  onOpenLibrary: () => void;
  onOpenPhotoCheck?: () => void;
  onOpenAchievements?: () => void;
  onBack: () => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelElsRef = useRef<Partial<Record<RoomHotspotId, HTMLButtonElement | null>>>({});
  const lineElsRef = useRef<Partial<Record<RoomHotspotId, SVGLineElement | null>>>({});
  const dotElsRef = useRef<Partial<Record<RoomHotspotId, SVGCircleElement | null>>>({});

  const [hovered, setHovered] = useState<RoomHotspotId | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [poemOpen, setPoemOpen] = useState(false);
  const [plantTipOpen, setPlantTipOpen] = useState(false);
  const [cubeOpen, setCubeOpen] = useState(false);
  const [lampTipOpen, setLampTipOpen] = useState(false);
  const [xpState, setXpState] = useState(() => loadXPState());
  const [buddyCaption, setBuddyCaption] = useState("");
  useEffect(() => {
    const sync = () => setXpState(loadXPState());
    window.addEventListener(XP_UPDATED_EVENT, sync);
    return () => window.removeEventListener(XP_UPDATED_EVENT, sync);
  }, []);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showLabels, setShowLabels] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem("wavelordtech_show_labels");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });
  const toggleShowLabels = () => {
    setShowLabels((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("wavelordtech_show_labels", next ? "true" : "false");
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };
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
    const defaultPos = new THREE.Vector3(-1.35, 2.48, 5.65);
    const defaultTarget = new THREE.Vector3(0.0, 0.72, 0.25);
    camera.position.copy(defaultPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 9.0;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI * 0.485;
    // Allow full 360 orbit so user can inspect both front & rear embroidered W on the Gaming Chair
    controls.autoRotateSpeed = 0.42;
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
      setPoemOpen(false);
      setPlantTipOpen(false);
      setCubeOpen(false);
      setLampTipOpen(false);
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

    const cyanNeonLight = new THREE.PointLight(0x00e5ff, 3.2, 9);
    cyanNeonLight.position.set(-2.2, 1.85, 0.85);
    scene.add(cyanNeonLight);

    const magentaNeonLight = new THREE.PointLight(0xff1493, 3.0, 9);
    magentaNeonLight.position.set(2.2, 1.75, 0.65);
    scene.add(magentaNeonLight);

    const warmLampLight = new THREE.PointLight(0xffc97d, 1.1, 3.6);
    warmLampLight.position.set(-2.35, 0.72, -0.32);
    scene.add(warmLampLight);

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

    const wCubeTex = makeWEmblemTileTexture(renderer, "#050610", "#00E5FF", "#FF1493");
    const wMugTex = makeWMugTexture(renderer);
    const phoneScreenTex = makePhoneScreenTexture(renderer);
    const hotspotMeshesMap = new Map<RoomHotspotId, THREE.Mesh[]>();
    const clickableMeshes: THREE.Object3D[] = [];
    const tagHotspot = (obj: THREE.Object3D, id: RoomHotspotId) => {
      const list = hotspotMeshesMap.get(id) ?? [];
      obj.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mesh = c as THREE.Mesh;
          mesh.userData.hotspot = id;
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (mat && "emissive" in mat) {
            mesh.userData.origEmissiveHex = mat.emissive.getHex();
            mesh.userData.origEmissiveInt = mat.emissiveIntensity ?? 1;
          }
          clickableMeshes.push(mesh);
          list.push(mesh);
        }
      });
      hotspotMeshesMap.set(id, list);
    };
    const applyRoomHoverGlow = (activeId: RoomHotspotId | null) => {
      hotspotMeshesMap.forEach((meshes, id) => {
        const isOn = activeId === id;
        for (const m of meshes) {
          if (m.userData.isDecal) continue;
          const mat = m.material as THREE.MeshStandardMaterial;
          if (!mat || !("emissive" in mat)) continue;
          if (isOn) {
            mat.emissive.setHex(
              id === "book" || id === "lamp" ? 0xd4af37 : id === "plant" ? 0x00ff88 : id === "cube" ? 0xff2d95 : 0x00f0ff,
            );
            mat.emissiveIntensity = Math.max(0.45, Number(m.userData.origEmissiveInt ?? 0.4) * 1.15);
          } else {
            mat.emissive.setHex(Number(m.userData.origEmissiveHex ?? 0x000000));
            mat.emissiveIntensity = Number(m.userData.origEmissiveInt ?? 1);
          }
        }
      });
    };

    // Neon light bars & Top-Right Shelf with W Poster, Glowing W Cube, Plant, Books & Candle (Image 2)
    const cyanWallBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 3.85, 12),
      new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 2.5 }),
    );
    cyanWallBar.position.set(-2.65, 1.72, -1.58);
    scene.add(cyanWallBar);

    const deskBackCyan = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, 0.032, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 2.1 }),
    );
    deskBackCyan.position.set(-1.2, 0.14, -1.04);
    scene.add(deskBackCyan);

    const deskBackMagenta = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, 0.032, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xff1493, emissive: 0xff1493, emissiveIntensity: 2.1 }),
    );
    deskBackMagenta.position.set(1.45, 0.14, -1.04);
    scene.add(deskBackMagenta);

    const shelfGrp = new THREE.Group();
    shelfGrp.position.set(1.62, 1.92, -1.42);
    shelfGrp.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(2.25, 0.06, 0.44),
        new THREE.MeshStandardMaterial({ color: 0x0d1020, roughness: 0.52, metalness: 0.35 }),
      ),
    );
    const shelfLedL = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.022, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 2.2 }),
    );
    shelfLedL.position.set(-0.56, -0.04, 0.19);
    shelfGrp.add(shelfLedL);
    const shelfLedR = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.022, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xff1493, emissive: 0xff1493, emissiveIntensity: 2.2 }),
    );
    shelfLedR.position.set(0.56, -0.04, 0.19);
    shelfGrp.add(shelfLedR);

    // Small potted plant on shelf left
    const shelfPot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.07, 0.13, 14),
      new THREE.MeshStandardMaterial({ color: 0x151a2a, roughness: 0.6 }),
    );
    shelfPot.position.set(-0.78, 0.095, 0.04);
    shelfGrp.add(shelfPot);
    for (let i = 0; i < 5; i++) {
      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.2, 6),
        new THREE.MeshStandardMaterial({ color: 0x16523c, roughness: 0.58 }),
      );
      const ang = (i / 5) * Math.PI * 2;
      leaf.position.set(-0.78 + Math.cos(ang) * 0.045, 0.21, 0.04 + Math.sin(ang) * 0.045);
      leaf.rotation.z = Math.cos(ang) * 0.35;
      shelfGrp.add(leaf);
    }

    // Glowing W Cube on shelf (Image 2: exact official W logo!)
    const wCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 0.24),
      new THREE.MeshStandardMaterial({
        map: wCubeTex,
        emissiveMap: wCubeTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.9,
        roughness: 0.22,
        metalness: 0.35,
      }),
    );
    wCube.position.set(-0.34, 0.15, 0.05);
    wCube.rotation.y = 0.28;
    shelfGrp.add(wCube);

    // Stacked books on shelf — clickable! Opens "The Wave Builds" poem modal
    const booksGrp = new THREE.Group();
    const bookColors = [0x1b2342, 0x2b1846, 0x122638];
    bookColors.forEach((col, bi) => {
      const bk = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.08, 0.36),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.56, metalness: 0.14 }),
      );
      bk.position.set(0.26, 0.072 + bi * 0.084, 0.04);
      booksGrp.add(bk);
      const spineGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.016, 0.012),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, emissive: 0xd4af37, emissiveIntensity: 0.95 }),
      );
      spineGlow.position.set(0.26, 0.072 + bi * 0.084, 0.224);
      booksGrp.add(spineGlow);
    });
    tagHotspot(booksGrp, "book");
    shelfGrp.add(booksGrp);

    // Warm small candle on right end of shelf
    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.11, 14),
      new THREE.MeshStandardMaterial({ color: 0xffd28a, emissive: 0xff9f38, emissiveIntensity: 1.5 }),
    );
    candle.position.set(0.84, 0.085, 0.05);
    shelfGrp.add(candle);

    // Framed Top-Right W Poster (exact official W logo!)
    const posterTex = makePosterTexture(renderer, "WAVELORD", "TECH", "#00E5FF");
    const posterFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 1.14),
      new THREE.MeshStandardMaterial({
        map: posterTex,
        emissiveMap: posterTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.62,
      }),
    );
    posterFace.position.set(0.18, 0.86, -0.156);
    shelfGrp.add(posterFace);
    scene.add(shelfGrp);

    // Desk + Extended RGB Mousepad (cyan left -> magenta right) + W Mug + Phone + Notebook
    const deskGrp = new THREE.Group();
    const deskTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.11, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x0b0e1c, roughness: 0.48, metalness: 0.28 }),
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

    const padBorderL = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.016, 1.02),
      new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 1.35 }),
    );
    padBorderL.position.set(-0.58, 0.06, 0.52);
    deskGrp.add(padBorderL);

    const padBorderR = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.016, 1.02),
      new THREE.MeshStandardMaterial({ color: 0xff1493, emissive: 0xff1493, emissiveIntensity: 1.35 }),
    );
    padBorderR.position.set(0.54, 0.06, 0.52);
    deskGrp.add(padBorderR);

    const padSurface = new THREE.Mesh(
      new THREE.BoxGeometry(2.18, 0.02, 0.96),
      new THREE.MeshStandardMaterial({ color: 0x090c1a, roughness: 0.82 }),
    );
    padSurface.position.set(-0.02, 0.062, 0.52);
    deskGrp.add(padSurface);

    // Black ceramic Mug with exact official W logo (right side near tower)
    const mugBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.098, 0.22, 24),
      new THREE.MeshStandardMaterial({
        map: wMugTex,
        emissiveMap: wMugTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.35,
        roughness: 0.28,
        metalness: 0.2,
      }),
    );
    mugBody.position.set(1.66, 0.165, 0.56);
    mugBody.rotation.y = -0.35;
    deskGrp.add(mugBody);

    const mugHandle = new THREE.Mesh(
      new THREE.TorusGeometry(0.065, 0.014, 8, 18, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x111524, roughness: 0.3 }),
    );
    mugHandle.rotation.z = -Math.PI / 2;
    mugHandle.position.set(1.76, 0.165, 0.56);
    deskGrp.add(mugHandle);

    // Modern Android Phone (Samsung Galaxy-style) — clearly visible & tappable (-> /3d-phone)
    const phoneGrp = new THREE.Group();
    phoneGrp.position.set(1.94, 0.075, 0.72);
    phoneGrp.rotation.y = -0.34;
    const phoneBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.026, 0.54),
      new THREE.MeshStandardMaterial({ color: 0x141a2e, roughness: 0.24, metalness: 0.85 }),
    );
    phoneGrp.add(phoneBody);
    const phoneDisp = new THREE.Mesh(
      new THREE.PlaneGeometry(0.25, 0.5),
      new THREE.MeshStandardMaterial({
        map: phoneScreenTex,
        emissiveMap: phoneScreenTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.82,
        roughness: 0.14,
      }),
    );
    phoneDisp.rotation.x = -Math.PI / 2;
    phoneDisp.position.y = 0.015;
    phoneGrp.add(phoneDisp);
    const phoneGlowRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.295, 0.008, 0.555),
      new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.9 }),
    );
    phoneGlowRim.position.y = -0.008;
    phoneGrp.add(phoneGlowRim);
    // Subtle stand prop so phone tilts slightly toward user & reads clearly from afar
    phoneGrp.rotation.x = -0.18;
    phoneGrp.position.y = 0.12;
    tagHotspot(phoneGrp, "phone");
    deskGrp.add(phoneGrp);

    // Dark W Notebook + Pen bottom-left (Image 2)
    const notebook = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.026, 0.76),
      new THREE.MeshStandardMaterial({ color: 0x0c0f1d, roughness: 0.72 }),
    );
    notebook.position.set(-1.68, 0.068, 0.62);
    notebook.rotation.y = 0.14;
    deskGrp.add(notebook);

    const notebookLogo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.38, 0.38),
      new THREE.MeshBasicMaterial({ map: wCubeTex }),
    );
    notebookLogo.rotation.x = -Math.PI / 2;
    notebookLogo.rotation.z = 0.14;
    notebookLogo.position.set(-1.68, 0.083, 0.62);
    deskGrp.add(notebookLogo);

    const deskPen = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.36, 10),
      new THREE.MeshStandardMaterial({ color: 0x3a4258, metalness: 0.85, roughness: 0.25 }),
    );
    deskPen.rotation.x = Math.PI / 2;
    deskPen.rotation.z = 0.25;
    deskPen.position.set(-1.26, 0.068, 0.66);
    deskGrp.add(deskPen);

    // Real Desk Lamp (base + angled arm + conical shade + warm glowing bulb inside — NO floating ball!)
    const lampGrp = new THREE.Group();
    lampGrp.position.set(-2.32, 0.055, -0.34);
    const lampMetal = new THREE.MeshStandardMaterial({ color: 0x1e2433, roughness: 0.36, metalness: 0.78 });
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.145, 0.028, 20), lampMetal);
    lampBase.position.y = 0.014;
    lampGrp.add(lampBase);
    const lampLowerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.34, 10), lampMetal);
    lampLowerArm.position.set(-0.04, 0.18, -0.02);
    lampLowerArm.rotation.z = 0.24;
    lampGrp.add(lampLowerArm);
    const lampJoint = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.85 }));
    lampJoint.position.set(-0.08, 0.34, -0.02);
    lampGrp.add(lampJoint);
    const lampUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.28, 10), lampMetal);
    lampUpperArm.position.set(0.02, 0.44, 0.01);
    lampUpperArm.rotation.z = -0.78;
    lampGrp.add(lampUpperArm);
    const shadeGrp = new THREE.Group();
    shadeGrp.position.set(0.12, 0.51, 0.04);
    shadeGrp.rotation.z = -0.45;
    const lampShade = new THREE.Mesh(
      new THREE.ConeGeometry(0.125, 0.16, 20, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x161c28, roughness: 0.4, metalness: 0.68, side: THREE.DoubleSide }),
    );
    shadeGrp.add(lampShade);
    const lampBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.044, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe4b0, emissive: 0xffc66d, emissiveIntensity: 1.9 }),
    );
    lampBulb.position.y = -0.045;
    shadeGrp.add(lampBulb);
    lampGrp.add(shadeGrp);
    tagHotspot(lampGrp, "lamp");
    deskGrp.add(lampGrp);

    // Flower Pot on desk — terracotta/white ceramic pot, green rounded leaves, 5 small pink/purple/cyan flowers
    const plantGrp = new THREE.Group();
    plantGrp.position.set(-2.35, 0.055, -0.72);
    const plantSeg = lowDetail ? 12 : 18;
    const potBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.1, 0.18, plantSeg),
      new THREE.MeshStandardMaterial({ color: 0xe6e0d8, roughness: 0.62 }),
    );
    potBody.position.y = 0.09;
    plantGrp.add(potBody);
    const potRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.148, 0.142, 0.036, plantSeg),
      new THREE.MeshStandardMaterial({ color: 0xc26e4d, roughness: 0.72 }),
    );
    potRim.position.y = 0.175;
    plantGrp.add(potRim);
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.128, 0.128, 0.015, plantSeg),
      new THREE.MeshStandardMaterial({ color: 0x2b1e16, roughness: 0.92 }),
    );
    soil.position.y = 0.17;
    plantGrp.add(soil);
    // Rounded lush green leaves
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x228b5b, roughness: 0.56 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), leafMat);
      leaf.scale.set(0.85, 0.35, 1.65);
      leaf.position.set(Math.cos(ang) * 0.08, 0.215, Math.sin(ang) * 0.08);
      leaf.rotation.y = -ang + Math.PI / 2;
      leaf.rotation.x = -0.35;
      plantGrp.add(leaf);
    }
    // 5 small flowers matching official W palette (pink, purple, cyan)
    const flowerSpecs: [number, number, number, number][] = [
      [0.0, 0.34, 0.0, 0xff2d95],
      [-0.07, 0.29, 0.05, 0xa855f7],
      [0.07, 0.3, 0.04, 0x00f0ff],
      [-0.05, 0.28, -0.06, 0x00f0ff],
      [0.06, 0.285, -0.055, 0xff2d95],
    ];
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x1d6f46, roughness: 0.7 });
    const centerMat = new THREE.MeshStandardMaterial({ color: 0xf6c945, emissive: 0xd4af37, emissiveIntensity: 0.3 });
    for (const [fx, fy, fz, fcol] of flowerSpecs) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, fy - 0.16, 6), stemMat);
      stem.position.set(fx * 0.7, (fy + 0.16) / 2, fz * 0.7);
      plantGrp.add(stem);
      const petalMat = new THREE.MeshStandardMaterial({ color: fcol, emissive: fcol, emissiveIntensity: 0.38, roughness: 0.45 });
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), petalMat);
        petal.position.set(fx + Math.cos(pa) * 0.024, fy, fz + Math.sin(pa) * 0.024);
        plantGrp.add(petal);
      }
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), centerMat);
      center.position.set(fx, fy + 0.006, fz);
      plantGrp.add(center);
    }
    tagHotspot(plantGrp, "plant");
    deskGrp.add(plantGrp);

    // Playable 3×3 Rubik's Cube prop right next to keyboard (tap -> opens RubiksCubeModal!)
    const cubeGrp = new THREE.Group();
    cubeGrp.position.set(-0.95, 0.175, 0.56);
    cubeGrp.rotation.y = 0.42;
    const cubeCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.205, 0.205, 0.205),
      new THREE.MeshStandardMaterial({ color: 0x0b0c12, roughness: 0.5 }),
    );
    cubeGrp.add(cubeCore);
    const faceColors = [0xff2d95, 0x00f0ff, 0xf8fafc, 0xfacc15, 0x22c55e, 0xff7a00];
    const stickerSize = 0.056;
    const gap = 0.064;
    const addFaceStickers = (normal: [number, number, number], colHex: number) => {
      const sMat = new THREE.MeshBasicMaterial({ color: colHex });
      for (let a = -1; a <= 1; a++) {
        for (let b = -1; b <= 1; b++) {
          const tile = new THREE.Mesh(new THREE.PlaneGeometry(stickerSize, stickerSize), sMat);
          const off = 0.105;
          if (normal[0] !== 0) {
            tile.position.set(normal[0] * off, a * gap, b * gap);
            tile.rotation.y = normal[0] > 0 ? Math.PI / 2 : -Math.PI / 2;
          } else if (normal[1] !== 0) {
            tile.position.set(a * gap, normal[1] * off, b * gap);
            tile.rotation.x = normal[1] > 0 ? -Math.PI / 2 : Math.PI / 2;
          } else {
            tile.position.set(a * gap, b * gap, normal[2] * off);
            if (normal[2] < 0) tile.rotation.y = Math.PI;
          }
          cubeGrp.add(tile);
        }
      }
    };
    addFaceStickers([1, 0, 0], faceColors[0]);
    addFaceStickers([-1, 0, 0], faceColors[1]);
    addFaceStickers([0, 1, 0], faceColors[2]);
    addFaceStickers([0, -1, 0], faceColors[3]);
    addFaceStickers([0, 0, 1], faceColors[4]);
    addFaceStickers([0, 0, -1], faceColors[5]);
    tagHotspot(cubeGrp, "cube");
    deskGrp.add(cubeGrp);

    scene.add(deskGrp);

    const shadowTex = makeContactShadowTexture();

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

    // Floating Holographic Official W Logo (EXACT image from assets/logo/wavelord-W-logo.png)
    const holoWSpinner = new THREE.Group();
    holoWSpinner.position.y = 0.52;

    const officialLogoTex = loadOfficialWLogoTexture(renderer);
    const holoWMaterials: THREE.MeshBasicMaterial[] = [];
    const holoPlateMat = new THREE.MeshBasicMaterial({
      map: officialLogoTex,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    holoWMaterials.push(holoPlateMat);
    const holoPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), holoPlateMat);
    holoWSpinner.add(holoPlate);

    // Subtle secondary echo plane for volumetric depth when rotating
    const holoEchoMat = new THREE.MeshBasicMaterial({
      map: officialLogoTex,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    holoWMaterials.push(holoEchoMat);
    const holoEcho = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), holoEchoMat);
    holoEcho.position.z = -0.028;
    holoWSpinner.add(holoEcho);

    // Orbiting scanline ring + holographic particle cloud around the W
    const scanRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.29, 0.006, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.45 }),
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
    // DEVICE 2: TEMPERED-GLASS PC TOWER (-> /3d-cpu) — Zero Z-Fighting Offsets
    // =========================================================================
    const towerGrp = new THREE.Group();
    towerGrp.position.set(2.05, 0.055, -0.38);
    towerGrp.rotation.y = -0.26;
    const metalDark = new THREE.MeshStandardMaterial({ color: 0x0d1122, roughness: 0.42, metalness: 0.72 });
    const fanRadial = lowDetail ? 14 : 24;
    const tBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.18, 0.04), metalDark);
    tBack.position.set(0, 0.61, -0.49);
    towerGrp.add(tBack);
    const tRight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.18, 0.94), metalDark);
    tRight.position.set(0.3, 0.61, 0);
    towerGrp.add(tRight);
    const tTop = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 1.02), metalDark);
    tTop.position.set(0, 1.225, 0);
    towerGrp.add(tTop);
    const tPsu = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.9), metalDark);
    tPsu.position.set(0, 0.14, 0);
    towerGrp.add(tPsu);
    const tMobo = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.76, 0.62),
      new THREE.MeshStandardMaterial({ color: 0x111a2e, roughness: 0.55 }),
    );
    tMobo.position.set(0.22, 0.68, -0.06);
    towerGrp.add(tMobo);
    // Visible glowing CPU cooler block right on motherboard so "CPU" reads unmistakably
    const cpuBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.2, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.15 }),
    );
    cpuBlock.position.set(0.14, 0.78, -0.06);
    towerGrp.add(cpuBlock);

    const spinningFans: THREE.Group[] = [];
    const addFan = (x: number, y: number, z: number, ry: number, col: number) => {
      const fGrp = new THREE.Group();
      fGrp.position.set(x, y, z);
      fGrp.rotation.y = ry;
      fGrp.add(
        new THREE.Mesh(
          new THREE.TorusGeometry(0.132, 0.015, 8, fanRadial),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.9 }),
        ),
      );
      const sp = new THREE.Group();
      for (let b = 0; b < 7; b++) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.034, 0.105, 0.008),
          new THREE.MeshStandardMaterial({ color: 0x90d8ff, roughness: 0.4 }),
        );
        const a = (b / 7) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 0.072, Math.sin(a) * 0.072, 0);
        blade.rotation.z = a + 0.35;
        sp.add(blade);
      }
      fGrp.add(sp);
      spinningFans.push(sp);
      towerGrp.add(fGrp);
    };
    // Explicitly separated coordinates — zero coplanar overlap
    addFan(0.08, 0.84, -0.43, 0, 0x00f0ff);
    addFan(0.02, 0.74, 0.14, Math.PI / 2, 0xa855f7);
    addFan(0, 0.88, 0.47, 0, 0x00f0ff);
    addFan(0, 0.48, 0.47, 0, 0xff2d95);

    // Crisp tempered-glass side panel offset cleanly outward with depthWrite=false (eliminates mobile flicker!)
    const glassPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 1.12, 0.9),
      new THREE.MeshStandardMaterial({
        color: 0x7ac7ff,
        transparent: true,
        opacity: lowDetail ? 0.18 : 0.22,
        roughness: 0.12,
        metalness: 0.2,
        depthWrite: false,
      }),
    );
    glassPanel.renderOrder = 2;
    glassPanel.position.set(-0.31, 0.61, 0);
    towerGrp.add(glassPanel);

    // Slim anodized edge trim around glass window
    const glassEdge = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.026, 0.94),
      new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.65 }),
    );
    glassEdge.position.set(-0.31, 1.175, 0);
    towerGrp.add(glassEdge);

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
    // DEVICE 5: WIRELESS MATTE-BLACK OVAL MOUSE (FLUSH ON PAD -> /3d-mouse)
    // =========================================================================
    const mouseGrp = new THREE.Group();
    mouseGrp.position.set(0.68, 0.072, 0.58);
    const mShape = new THREE.Shape();
    mShape.moveTo(0, -0.14);
    mShape.bezierCurveTo(0.075, -0.14, 0.088, -0.055, 0.084, 0.02);
    mShape.bezierCurveTo(0.08, 0.105, 0.052, 0.145, 0, 0.145);
    mShape.bezierCurveTo(-0.052, 0.145, -0.08, 0.105, -0.084, 0.02);
    mShape.bezierCurveTo(-0.088, -0.055, -0.075, -0.14, 0, -0.14);
    const mGeo = new THREE.ExtrudeGeometry(mShape, {
      depth: 0.044,
      bevelEnabled: true,
      bevelSegments: lowDetail ? 2 : 4,
      bevelSize: 0.014,
      bevelThickness: 0.022,
    });
    mGeo.rotateX(Math.PI / 2);
    const mp = mGeo.attributes.position;
    for (let i = 0; i < mp.count; i++) {
      const y = mp.getY(i);
      if (y < 0) mp.setY(i, 0); // Flat bottom sits flush on mousepad
      else {
        const t = THREE.MathUtils.clamp((mp.getZ(i) + 0.15) / 0.3, 0, 1);
        mp.setY(i, y * (0.72 + Math.sin(t * Math.PI) * 0.4));
      }
    }
    mGeo.computeVertexNormals();
    const mBody = new THREE.Mesh(
      mGeo,
      new THREE.MeshStandardMaterial({ color: 0x151821, roughness: 0.52, metalness: 0.18 }),
    );
    mouseGrp.add(mBody);
    const mSeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.005, 0.008, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 0.9 }),
    );
    mSeam.position.set(0, 0.04, -0.08);
    mouseGrp.add(mSeam);
    const mWheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.016, 12),
      new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.4 }),
    );
    mWheel.rotation.z = Math.PI / 2;
    mWheel.position.set(0, 0.048, -0.075);
    mouseGrp.add(mWheel);
    const mThumb = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.014, 0.045),
      new THREE.MeshStandardMaterial({ color: 0x2b3345, roughness: 0.45 }),
    );
    mThumb.position.set(-0.086, 0.025, 0.0);
    mouseGrp.add(mThumb);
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
    // DEVICE 7: MODERN STEREO DESKTOP SPEAKERS (-> /3d-speakers)
    // =========================================================================
    const speakersPairGrp = new THREE.Group();
    const spkGrilleTex = makeSpeakerGrilleTexture(renderer);
    const spkCabMat = new THREE.MeshStandardMaterial({ color: 0x11141c, roughness: 0.52, metalness: 0.25 });
    const spkMeshMat = new THREE.MeshStandardMaterial({ map: spkGrilleTex, color: 0x1a1e28, roughness: 0.88, metalness: 0.1 });
    const spkSilverMat = new THREE.MeshStandardMaterial({ color: 0xc2cbd6, roughness: 0.22, metalness: 0.9 });
    const spkSeg = lowDetail ? 14 : 22;
    const spkConfigs: [number, number][] = [
      [-0.98, 0.18],
      [0.76, -0.18],
    ];
    for (const [sx, srot] of spkConfigs) {
      const unit = new THREE.Group();
      unit.position.set(sx, 0.055, -0.34);
      unit.rotation.y = srot;
      // Matte-black cabinet with crisp thickness
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.39, 0.23), spkCabMat);
      box.position.y = 0.195;
      unit.add(box);
      // Front acoustic woven mesh panel offset cleanly outward (zero overlap/flicker)
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.34, 0.012), spkMeshMat);
      face.position.set(0, 0.2, 0.118);
      unit.add(face);
      // Small round silver tweeter on top
      const twCollar = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.005, 8, spkSeg), spkSilverMat);
      twCollar.position.set(0, 0.305, 0.128);
      unit.add(twCollar);
      const twCenter = new THREE.Mesh(new THREE.SphereGeometry(0.022, spkSeg, 10, 0, Math.PI * 2, 0, Math.PI / 2), spkSilverMat);
      twCenter.rotation.x = Math.PI / 2;
      twCenter.position.set(0, 0.305, 0.124);
      unit.add(twCenter);
      // Large black woofer cone + surround below
      const wfRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.008, 8, spkSeg), new THREE.MeshStandardMaterial({ color: 0x202632, roughness: 0.72 }));
      wfRing.position.set(0, 0.16, 0.128);
      unit.add(wfRing);
      const wfCone = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.022, 0.018, spkSeg), new THREE.MeshStandardMaterial({ color: 0x0c0f16, roughness: 0.6 }));
      wfCone.rotation.x = Math.PI / 2;
      wfCone.position.set(0, 0.16, 0.124);
      unit.add(wfCone);
      // Front volume knob + tiny LED on lower right
      const volKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 12), spkSilverMat);
      volKnob.rotation.x = Math.PI / 2;
      volKnob.position.set(0.072, 0.058, 0.128);
      unit.add(volKnob);
      const spkLed = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.006, 0.008), new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.4 }));
      spkLed.position.set(-0.055, 0.058, 0.126);
      unit.add(spkLed);
      speakersPairGrp.add(unit);
    }
    tagHotspot(speakersPairGrp, "speakers");
    scene.add(speakersPairGrp);

    // =========================================================================
    // DEVICE 9 (HERO OBJECT CENTER): WAVELORD GAMING CHAIR (-> /3d-chair)
    // Black Denim-Style Fabric + Cyan->Purple->Magenta Piping + Dual W Logo
    // =========================================================================
    const chairGrp = new THREE.Group();
    chairGrp.position.set(0.0, -0.82, 1.72);
    chairGrp.rotation.y = Math.PI - 0.34; // Faces monitor w/ slight angle showing hero silhouette & W
    chairGrp.scale.setScalar(0.84);

    const chDenimTex = makeDenimFabricTexture(renderer);
    const chStitchTex = makeCyberStitchTexture(renderer);
    const chWDecalTex = makeTransparentWDecalTexture(renderer);
    const chDenimMat = new THREE.MeshStandardMaterial({ map: chDenimTex, color: 0xffffff, roughness: 0.92, metalness: 0.05 });
    const chDenimDarkMat = new THREE.MeshStandardMaterial({ map: chDenimTex, color: 0xc2cbd8, roughness: 0.94, metalness: 0.04 });
    const chStitchMat = new THREE.MeshStandardMaterial({ map: chStitchTex, emissiveMap: chStitchTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.45, roughness: 0.6 });
    const chAlumMat = new THREE.MeshStandardMaterial({ color: 0x3b4456, roughness: 0.32, metalness: 0.85 });
    const chSteelMat = new THREE.MeshStandardMaterial({ color: 0x161a24, roughness: 0.46, metalness: 0.7 });
    const chWMat = new THREE.MeshBasicMaterial({ map: chWDecalTex, transparent: true, alphaTest: 0.03, depthWrite: false });

    // 5-Star ADC12 Aluminum Base + 5× 60mm PU Casters (bottoms flush at y=0)
    const chHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 16), chAlumMat);
    chHub.position.y = 0.21;
    chairGrp.add(chHub);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Group();
      spoke.rotation.y = ang;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.56), chAlumMat);
      arm.position.set(0, 0.19, 0.28);
      arm.rotation.x = 0.09;
      spoke.add(arm);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.75 }));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.065, 0.54);
      spoke.add(wheel);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.09, 8), chAlumMat);
      stem.position.set(0, 0.12, 0.54);
      spoke.add(stem);
      chairGrp.add(spoke);
    }

    // Class 4 Gas Lift + Tilt Mechanism
    const chGas = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.44, 14), chSteelMat);
    chGas.position.y = 0.44;
    chairGrp.add(chGas);
    const chTilt = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.34), chSteelMat);
    chTilt.position.set(0, 0.68, 0);
    chairGrp.add(chTilt);

    // Wide Cold-Cure Denim Seat Cushion + Piping
    const chSeatShape = new THREE.Shape();
    chSeatShape.moveTo(-0.42, -0.4);
    chSeatShape.lineTo(0.42, -0.4);
    chSeatShape.quadraticCurveTo(0.49, 0, 0.44, 0.4);
    chSeatShape.quadraticCurveTo(0, 0.44, -0.44, 0.4);
    chSeatShape.quadraticCurveTo(-0.49, 0, -0.42, -0.4);
    const chSeatGeo = new THREE.ExtrudeGeometry(chSeatShape, { depth: 0.13, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.025, bevelThickness: 0.028 });
    chSeatGeo.rotateX(Math.PI / 2);
    chSeatGeo.center();
    const chSeat = new THREE.Mesh(chSeatGeo, chDenimMat);
    chSeat.position.set(0, 0.81, 0.04);
    chairGrp.add(chSeat);
    const chSeatPipe = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.02, 0.02), chStitchMat);
    chSeatPipe.position.set(0, 0.86, 0.44);
    chairGrp.add(chSeatPipe);

    // 4D Full-Metal Armrests
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.4, 0.075), chAlumMat);
      post.position.set(sx * 0.54, 0.96, 0.04);
      chairGrp.add(post);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.048, 0.42), new THREE.MeshStandardMaterial({ color: 0x181c26, roughness: 0.6 }));
      pad.position.set(sx * 0.54, 1.18, 0.06);
      chairGrp.add(pad);
    }

    // Tall Winged Denim Backrest + Side Bolsters + Cyan->Purple->Magenta Piping + Dual W Logo
    const chBackShape = new THREE.Shape();
    chBackShape.moveTo(-0.38, -0.62);
    chBackShape.lineTo(0.38, -0.62);
    chBackShape.quadraticCurveTo(0.5, -0.32, 0.51, 0.08);
    chBackShape.quadraticCurveTo(0.52, 0.34, 0.3, 0.56);
    chBackShape.quadraticCurveTo(0.2, 0.65, 0, 0.65);
    chBackShape.quadraticCurveTo(-0.2, 0.65, -0.3, 0.56);
    chBackShape.quadraticCurveTo(-0.52, 0.34, -0.51, 0.08);
    chBackShape.quadraticCurveTo(-0.5, -0.32, -0.38, -0.62);
    const chBackGeo = new THREE.ExtrudeGeometry(chBackShape, { depth: 0.12, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.025, bevelThickness: 0.03 });
    chBackGeo.center();
    const chBack = new THREE.Mesh(chBackGeo, chDenimMat);
    chBack.position.set(0, 1.48, -0.36);
    chBack.rotation.x = -0.06;
    chairGrp.add(chBack);
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.72, 0.14), chDenimDarkMat);
      wing.position.set(sx * 0.43, 1.42, -0.28);
      wing.rotation.y = sx * -0.4;
      wing.rotation.z = sx * -0.09;
      chairGrp.add(wing);
      const bPipe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.74, 0.02), chStitchMat);
      bPipe.position.set(sx * 0.4, 1.42, -0.22);
      bPipe.rotation.z = sx * -0.09;
      chairGrp.add(bPipe);
    }
    // Large W on FRONT backrest
    const chWFront = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.48), chWMat);
    chWFront.position.set(0, 1.54, -0.265);
    chWFront.rotation.x = -0.06;
    chWFront.userData.isDecal = true;
    chairGrp.add(chWFront);
    // Large W on REAR backrest (so camera facing chair back immediately sees the iconic W!)
    const chWBack = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.54), chWMat);
    chWBack.position.set(0, 1.52, -0.456);
    chWBack.rotation.y = Math.PI;
    chWBack.rotation.x = 0.06;
    chWBack.userData.isDecal = true;
    chairGrp.add(chWBack);

    // Magnetic Headrest Pillow + Small Official W Centered
    const chPillow = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 4, 12), chDenimDarkMat);
    chPillow.rotation.z = Math.PI / 2;
    chPillow.scale.set(0.95, 0.75, 0.72);
    chPillow.position.set(0, 1.98, -0.24);
    chairGrp.add(chPillow);
    const chPillowW = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), chWMat);
    chPillowW.position.set(0, 1.98, -0.155);
    chPillowW.userData.isDecal = true;
    chairGrp.add(chPillowW);

    tagHotspot(chairGrp, "chair");
    scene.add(chairGrp);

    // Add 8 new researched devices + side table + 3D Wave Buddy (JARVIS)
    const { buddyGroup, buddyHomePos, buddyRing } = addExtraRoomObjects(
      scene,
      renderer,
      (obj, id) => tagHotspot(obj, id as RoomHotspotId)
    );
    const buddyTargetPos = buddyHomePos.clone();

    // Interaction state for Holographic W burst + Side Laptop open animation
    let holoBoostUntil = 0;
    let laptopOpeningTarget = 0; // 0 = closed, -1.75 rad (~100 deg open)
    let laptopLaunchTimer = 0;

    const triggerHotspot = (id: RoomHotspotId) => {
      applyRoomHoverGlow(id);
      if (id === "holoW") {
        holoBoostUntil = performance.now() + 2000;
        setAboutOpen(true);
        return;
      }
      if (id === "book") {
        setPoemOpen(true);
        return;
      }
      if (id === "plant") {
        setPlantTipOpen(true);
        return;
      }
      if (id === "cube") {
        setCubeOpen(true);
        return;
      }
      if (id === "lamp") {
        setLampTipOpen(true);
        return;
      }
      if (id === "laptop") {
        if (laptopLaunchTimer) return;
        laptopOpeningTarget = -1.75; // Animate open 100 degrees
        laptopLaunchTimer = window.setTimeout(() => {
          callbacksRef.current.onOpenDevice("laptop");
        }, 480);
        return;
      }
      if (id === "buddy") {
        const line = "Yo! I'm Wave Buddy — tap any device to inspect inside, or chat with me!";
        setBuddyCaption(line);
        speakText(line);
        window.dispatchEvent(new CustomEvent("wavelord:open-wavebuddy"));
        return;
      }
      if (id === "chair") callbacksRef.current.onOpenDevice("chair");
      else if (id === "tower") callbacksRef.current.onOpenDevice("cpu");
      else if (id === "monitor") callbacksRef.current.onOpenPCHealth();
      else if (id === "keyboard") callbacksRef.current.onOpenDevice("keyboard");
      else if (id === "mouse") callbacksRef.current.onOpenDevice("mouse");
      else if (id === "headphones") callbacksRef.current.onOpenDevice("headphones");
      else if (id === "speakers") callbacksRef.current.onOpenDevice("speakers");
      else if (id === "phone") callbacksRef.current.onOpenDevice("phone");
      else if (id === "vrheadset") callbacksRef.current.onOpenDevice("vrheadset");
      else if (id === "tablet") callbacksRef.current.onOpenDevice("tablet");
      else if (id === "smartwatch") callbacksRef.current.onOpenDevice("smartwatch");
      else if (id === "router") callbacksRef.current.onOpenDevice("router");
      else if (id === "ps5") callbacksRef.current.onOpenDevice("ps5");
      else if (id === "drone") callbacksRef.current.onOpenDevice("drone");
      else if (id === "printer") callbacksRef.current.onOpenDevice("printer");
      else if (id === "tv") callbacksRef.current.onOpenDevice("tv");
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
      applyRoomHoverGlow(hit);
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
      else {
        setHovered(null);
        applyRoomHoverGlow(null);
      }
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

      // Animate 3D Wave Buddy (JARVIS) — floats softly, drifts toward hovered device
      const activeHs = hoveredRef.current
        ? ROOM_HOTSPOTS.find((hs) => hs.id === hoveredRef.current)
        : null;
      if (activeHs && activeHs.id !== "buddy") {
        buddyTargetPos.set(
          activeHs.anchorLocal[0] * 0.55 - 0.6,
          Math.max(1.15, Math.min(2.2, activeHs.anchorLocal[1] + 0.55)),
          activeHs.anchorLocal[2] * 0.45 + 0.55
        );
      } else {
        buddyTargetPos.copy(buddyHomePos);
      }
      buddyTargetPos.y += Math.sin(now * 0.0026) * 0.09;
      buddyGroup.position.lerp(buddyTargetPos, Math.min(1, dt * 2.2));
      buddyGroup.lookAt(camera.position);
      buddyRing.rotation.z += dt * 1.4;

      controls.target.y = defaultTarget.y;

      controls.autoRotate = !isSoftwareGl && autoRotateRef.current && !dragPaused;
      controls.update();

      // Project + clamp + de-collide labels & leader lines
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (showLabelsRef.current && w > 0 && h > 0) {
        const projected = ROOM_HOTSPOTS.map((hs) => {
          worldVec.set(
            hs.id === "buddy" ? buddyGroup.position.x : hs.anchorLocal[0],
            hs.id === "buddy" ? buddyGroup.position.y + 0.42 : hs.anchorLocal[1],
            hs.id === "buddy" ? buddyGroup.position.z : hs.anchorLocal[2]
          );
          const distSq = camera.position.distanceToSquared(worldVec);
          projVec.copy(worldVec).project(camera);
          const visible = projVec.z <= 1;
          const rawX = (projVec.x * 0.5 + 0.5) * w;
          const rawY = (-projVec.y * 0.5 + 0.5) * h;
          const el = labelElsRef.current[hs.id];
          const hw = el ? Math.min(130, el.offsetWidth / 2) : w < 640 ? 95 : 115;
          return { id: hs.id, rawX, rawY, visible, halfWidth: hw, distSq };
        });

        // Mobile <640px readability budget: 6 nearest visible labels unless "Show All" is active
        let allowedIds: Set<string> | null = null;
        if (w < 640 && !showAllMobileLabelsRef.current && projected.length > 6) {
          const ranked = projected
            .filter((p) => p.visible)
            .sort((a, b) => {
              if (a.id === hoveredRef.current) return -1;
              if (b.id === hoveredRef.current) return 1;
              return a.distSq - b.distSq;
            })
            .slice(0, 6);
          allowedIds = new Set(ranked.map((r) => r.id));
        }

        const inputs: ProjectedLabelItem[] = projected.map((p) => ({
          id: p.id,
          rawX: p.rawX,
          rawY: p.rawY,
          visible: p.visible && (!allowedIds || allowedIds.has(p.id)),
          halfWidth: p.halfWidth,
        }));

        const layout = layoutClampedLabels(inputs, w, h, {
          top: 44,
          bottom: 38,
          left: 16,
          right: 16,
          minSpacing: 44,
        });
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
            <strong style={{ color: "#00F0FF", fontSize: 15 }}>VR Battlestation (/vr-room) — 17 Devices</strong>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              Tap any of the 17 devices (incl. VR Headset, PS5, Router, Drone, Printer, Smart TV), 3D Wave Buddy, Chair, Cube, or Book
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          {onOpenPhotoCheck && (
            <button
              type="button"
              className="primary"
              style={{ minHeight: isMobile ? 44 : 36, fontSize: 12.5 }}
              onClick={onOpenPhotoCheck}
            >
              📸 Ask Buddy by Photo
            </button>
          )}
          {onOpenAchievements && (
            <button
              type="button"
              className="gold"
              style={{ minHeight: isMobile ? 44 : 36, fontSize: 12.5 }}
              onClick={onOpenAchievements}
            >
              🏆 {calculateTotalXP(xpState)} XP
            </button>
          )}
          <button type="button" className="ghost" style={{ minHeight: isMobile ? 44 : 36, fontSize: 12.5 }} onClick={onOpenPCHealth}>
            ⚡ PC Health
          </button>
          <button type="button" className="ghost" style={{ minHeight: isMobile ? 44 : 36, fontSize: 12.5 }} onClick={onOpenLibrary}>
            Fix Library
          </button>
        </div>

        {/* Compact XP Progress Bar */}
        <div style={{ width: "100%", display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#B9E9FF", whiteSpace: "nowrap" }}>
            Lv.{getXPLevelInfo(calculateTotalXP(xpState)).level} • {xpState.exploredDevices.length}/{TOTAL_DEVICES_COUNT} Explored
          </span>
          <div style={{ flex: 1, height: 6, borderRadius: 999, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
            <div
              style={{
                width: `${getXPLevelInfo(calculateTotalXP(xpState)).pct}%`,
                height: "100%",
                background: "linear-gradient(90deg, #00F0FF, #7B2CFF, #D946EF)",
                transition: "width 0.4s ease",
              }}
            />
          </div>
          {(hovered && BUDDY_LINES[hovered]) || buddyCaption ? (
            <span style={{ fontSize: 11, color: "#E9D5FF", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              Buddy: {(hovered && BUDDY_LINES[hovered]) || buddyCaption}
            </span>
          ) : null}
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
                ? "clamp(430px, 66vh, 660px)"
                : "clamp(480px, 70vh, 680px)"
              : isMobile
                ? "clamp(380px, 56vh, 560px)"
                : "clamp(410px, 56vh, 560px)",
            minHeight: isMobile ? "55vh" : undefined,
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

          {/* Monitor Quick Overlay CTA — hidden when Labels OFF so room renders 100% clean */}
          {showLabels && (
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
          )}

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
              onClick={() => onOpenDevice("monitor")}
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
              className="primary"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => triggerHotspotFnRef.current?.("phone")}
            >
              8. Phone 3D
            </button>
            <button
              type="button"
              className="purple"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => triggerHotspotFnRef.current?.("chair")}
            >
              9. Chair 3D
            </button>
            <button
              type="button"
              className="gold"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
              onClick={() => setCubeOpen(true)}
            >
              Rubik&apos;s Cube
            </button>
            <button
              type="button"
              className="ghost"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px", borderColor: "rgba(212,175,55,0.45)" }}
              onClick={() => setPoemOpen(true)}
            >
              Book: Poem
            </button>
            <button
              type="button"
              className="ghost"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px", borderColor: "rgba(0,255,136,0.45)" }}
              onClick={() => setPlantTipOpen(true)}
            >
              Flower Pot Tip
            </button>
            <button
              type="button"
              className="ghost"
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px", borderColor: "rgba(243,215,120,0.45)" }}
              onClick={() => setLampTipOpen(true)}
            >
              Desk Lamp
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
              style={{
                minHeight: isMobile ? 44 : 36,
                fontSize: isMobile ? 13 : 12,
                fontWeight: 800,
                padding: isMobile ? "6px 14px" : "5px 12px",
                flex: isMobile ? "1 1 130px" : undefined,
              }}
              onClick={toggleShowLabels}
              aria-pressed={showLabels}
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
                {showAllMobileLabels ? "Labels: All" : `Show All (${ROOM_HOTSPOTS.length})`}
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
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <WaveLogo size={42} />
              <h2 style={{ margin: 0, fontSize: 22 }}>
                Wavelord <span className="cyber-text">Tech</span>
              </h2>
            </div>
            <p style={{ margin: 0, fontSize: 14, color: "#D6EAFF" }}>
              <strong>Tap. Fix. Done.</strong> — Built so anyone can understand computers inside-out, keep U-series laptops cool &amp; healthy, check used hardware before buying, and fix real tech problems without scammy cleaners.
            </p>
            <div className="code-block" style={{ borderColor: "#FF2D95" }}>
              <strong style={{ color: "#00F0FF", display: "block", marginBottom: 4 }}>
                Interactive VR Lab Guide
              </strong>
              <span style={{ color: "#E8F6FF", fontFamily: "inherit" }}>
                Touch any of the 9 physical devices in the room — Laptop, Glass Tower (CPU), Keyboard, Mouse, Monitor (PC Health), Headphones, Stereo Speakers, Android Phone, or Gaming Chair — plus the Rubik&apos;s Cube, Book, Flower Pot, and Desk Lamp!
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

      {/* Book Modal — "The Wave Builds" Poem */}
      {poemOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="The Wave Builds poem"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 82,
            background: "rgba(3, 4, 14, 0.8)",
            display: "grid",
            placeItems: "center",
            padding: 16,
          }}
          onClick={() => setPoemOpen(false)}
        >
          <div
            className="card vr-hud-panel"
            style={{
              maxWidth: 420,
              width: "100%",
              border: "1px solid #D4AF37",
              boxShadow: "0 0 32px rgba(212,175,55,0.3), 0 0 24px rgba(0,240,255,0.2)",
              display: "grid",
              gap: 12,
              textAlign: "center",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="badge badge-gold">Shelf Book • Poem</span>
              <button
                type="button"
                className="ghost"
                style={{ minHeight: 34, padding: "4px 10px" }}
                onClick={() => setPoemOpen(false)}
                aria-label="Close poem"
              >
                ✕
              </button>
            </div>
            <h2 style={{ margin: 0, fontSize: 22, color: "#F3D778" }}>
              The Wave Builds
            </h2>
            <div
              style={{
                fontSize: 15,
                lineHeight: 1.75,
                color: "#E8F6FF",
                fontStyle: "italic",
                padding: "10px 6px",
                whiteSpace: "pre-line",
              }}
            >
              {"Every screen starts blank at night,\nEvery skill begins unsure.\nRead one page, adjust one light,\nTest the break until it's pure.\n\nSmall steps stack like glowing lines,\nMistakes just teach the better way.\nBuild with patience, take your time —\nThe wave builds stronger every day."}
            </div>
            <button type="button" className="gold" onClick={() => setPoemOpen(false)} style={{ width: "100%" }}>
              Close
            </button>
          </div>
        </div>
      )}

      {/* Plant Desk Tip Modal / Toast */}
      {plantTipOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Desk tip"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 82,
            background: "rgba(3, 4, 14, 0.7)",
            display: "grid",
            placeItems: "center",
            padding: 16,
          }}
          onClick={() => setPlantTipOpen(false)}
        >
          <div
            className="card vr-hud-panel"
            style={{
              maxWidth: 360,
              width: "100%",
              border: "1px solid #00FF88",
              boxShadow: "0 0 28px rgba(0,255,136,0.28)",
              display: "grid",
              gap: 10,
              textAlign: "center",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="badge badge-green" style={{ justifySelf: "center" }}>Desk Tip</span>
            <strong style={{ fontSize: 17, color: "#E8F6FF" }}>
              Plants + clean desk = clear mind
            </strong>
            <span style={{ fontSize: 13, color: "var(--muted)" }}>
              A tidy workspace keeps stress low while you learn, trade, or fix hardware.
            </span>
            <button type="button" className="success" onClick={() => setPlantTipOpen(false)} style={{ width: "100%" }}>
              Got it
            </button>
          </div>
        </div>
      )}
      {/* Desk Lamp Warm Lighting Tip Modal */}
      {lampTipOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Desk lamp tip"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 82,
            background: "rgba(3, 4, 14, 0.72)",
            display: "grid",
            placeItems: "center",
            padding: 16,
          }}
          onClick={() => setLampTipOpen(false)}
        >
          <div
            className="card vr-hud-panel"
            style={{
              maxWidth: 360,
              width: "100%",
              border: "1px solid #F3D778",
              boxShadow: "0 0 28px rgba(243,215,120,0.28)",
              display: "grid",
              gap: 10,
              textAlign: "center",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="badge badge-gold" style={{ justifySelf: "center" }}>Desk Lamp • Warm Light</span>
            <strong style={{ fontSize: 17, color: "#E8F6FF" }}>
              Warm desk light protects your eyes at night
            </strong>
            <span style={{ fontSize: 13, color: "var(--muted)" }}>
              Soft warm light behind or beside your monitor cuts harsh glare during late trading or study sessions.
            </span>
            <button type="button" className="gold" onClick={() => setLampTipOpen(false)} style={{ width: "100%" }}>
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Playable 3D Rubik's Cube Modal */}
      {cubeOpen && <RubiksCubeModal onClose={() => setCubeOpen(false)} />}
    </div>
  );
}
