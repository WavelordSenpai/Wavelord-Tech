import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Level } from "../../../shared/types";
import {
  DEVICES_3D,
  DEVICE_ORDER,
  type CpuPowerProfile,
  type Device3DId,
  type ThreeFinish,
} from "../data/devices3d";
import {
  createCyberRenderer,
  layoutClampedLabels,
  makeContactShadowTexture,
  makeCpuIhsTexture,
  makeLaptopKeyboardTexture,
  makeLaptopScreenTexture,
  makeMonitor24Texture,
  makeStickerTexture,
  scheduleNextTick,
  type ProjectedLabelItem,
} from "../lib/threeSetup";

interface PartEntry {
  id: string;
  group: THREE.Group;
  basePos: THREE.Vector3;
  explodePos: THREE.Vector3;
  meshes: THREE.Mesh[];
}

export default function ThreeDInspector({
  deviceId,
  level,
  onSelectDevice,
  onBackToRoom,
  onOpenPCHealth,
  onOpenLaptopBuyer,
}: {
  deviceId: Device3DId;
  level: Level;
  onSelectDevice: (id: Device3DId) => void;
  onBackToRoom: () => void;
  onOpenPCHealth?: () => void;
  onOpenLaptopBuyer?: () => void;
}) {
  const device = DEVICES_3D[deviceId];
  const mountRef = useRef<HTMLDivElement | null>(null);
  const surfaceLabelElRef = useRef<HTMLButtonElement | null>(null);
  const labelElsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const lineElsRef = useRef<Record<string, SVGLineElement | null>>({});
  const dotElsRef = useRef<Record<string, SVGCircleElement | null>>({});
  const sheetRef = useRef<HTMLElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const [sheetDragY, setSheetDragY] = useState(0);

  const [explodeTarget, setExplodeTarget] = useState(1);
  const [finish, setFinish] = useState<ThreeFinish>("silver");
  const [powerProfile, setPowerProfile] = useState<CpuPowerProfile>("u-series");
  const [autoRotate, setAutoRotate] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showAllMobileLabels, setShowAllMobileLabels] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false,
  );
  const [isCompact, setIsCompact] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false,
  );
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) return null;
    return device.parts[0]?.id ?? null;
  });

  // Keep refs synchronized for zero-restart animation loops
  const explodeTargetRef = useRef(explodeTarget);
  explodeTargetRef.current = explodeTarget;
  const finishRef = useRef(finish);
  finishRef.current = finish;
  const powerProfileRef = useRef(powerProfile);
  powerProfileRef.current = powerProfile;
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const showAllMobileLabelsRef = useRef(showAllMobileLabels);
  showAllMobileLabelsRef.current = showAllMobileLabels;
  const controlsCollapsedRef = useRef(controlsCollapsed);
  controlsCollapsedRef.current = controlsCollapsed;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  const resetAllFnRef = useRef<(() => void) | null>(null);
  const applyAppearanceFnRef = useRef<((f: ThreeFinish, p: CpuPowerProfile) => void) | null>(null);
  const applyHighlightFnRef = useRef<((sel: string | null) => void) | null>(null);

  useEffect(() => {
    const onResize = () => {
      setIsMobile(window.innerWidth < 640);
      setIsCompact(window.innerWidth < 768);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Reset selected part cleanly when switching between the 7 devices
  useEffect(() => {
    const compact = typeof window !== "undefined" && window.innerWidth < 768;
    setSelectedId(compact ? null : DEVICES_3D[deviceId].parts[0]?.id ?? null);
    setExplodeTarget(1);
    setShowAllMobileLabels(false);
    setSheetDragY(0);
  }, [deviceId]);

  useEffect(() => {
    applyAppearanceFnRef.current?.(finish, powerProfile);
  }, [finish, powerProfile]);

  useEffect(() => {
    applyHighlightFnRef.current?.(selectedId);
  }, [selectedId]);

  const selectedPart = useMemo(
    () => (selectedId ? device.parts.find((p) => p.id === selectedId) ?? null : null),
    [device, selectedId],
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const bundle = createCyberRenderer(container);
    const { renderer, envTarget, isSoftwareGl, isMobileGpu } = bundle;
    const lowDetail = isSoftwareGl || isMobileGpu;

    // Mobile-first segment counts to stay silky smooth on Samsung A03 & tablets
    const radialSeg = lowDetail ? 14 : 26;
    const ringSeg = lowDetail ? 24 : 56;
    const tubeSeg = lowDetail ? 10 : 18;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);
    scene.environment = envTarget.texture;

    const width = Math.max(container.clientWidth || 320, 320);
    const height = Math.max(container.clientHeight || 500, 320);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);

    const camPresets: Record<Device3DId, { pos: [number, number, number]; target: [number, number, number] }> = {
      laptop: { pos: [3.2, 2.35, 3.95], target: [0, 0.15, 0] },
      cpu: { pos: [2.85, 2.0, 3.65], target: [0, 0.18, 0] },
      keyboard: { pos: [2.6, 2.25, 3.6], target: [0, 0.15, 0] },
      mouse: { pos: [2.4, 1.85, 2.9], target: [0, 0.15, 0] },
      monitor: { pos: [2.9, 1.75, 4.15], target: [0, 0.25, 0] },
      headphones: { pos: [2.75, 1.85, 3.55], target: [0, 0.15, 0] },
      speakers: { pos: [2.45, 1.55, 3.55], target: [0, 0.16, 0] },
    };
    const preset = camPresets[deviceId];
    const defaultPos = new THREE.Vector3(...preset.pos);
    const defaultTarget = new THREE.Vector3(...preset.target);
    camera.position.copy(defaultPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.minDistance = 1.7;
    controls.maxDistance = 8.8;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.autoRotateSpeed = 0.85;
    controls.update();

    // Auto-Rotate pause on drag, resume after 2 seconds idle
    let dragPaused = false;
    let resumeTimer = 0;
    const onControlStart = () => {
      dragPaused = true;
      window.clearTimeout(resumeTimer);
    };
    const onControlEnd = () => {
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        dragPaused = false;
      }, 2000);
    };
    controls.addEventListener("start", onControlStart);
    controls.addEventListener("end", onControlEnd);

    // Lighting
    scene.add(new THREE.HemisphereLight(0x70a5ff, 0x0b0a18, 0.74));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(3.4, 5.4, 3.6);
    if (!lowDetail) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);
    const rimCyan = new THREE.DirectionalLight(0x00f0ff, 1.15);
    rimCyan.position.set(-4.0, 2.2, -3.0);
    scene.add(rimCyan);
    const rimPurple = new THREE.DirectionalLight(0x7b2cff, 0.9);
    rimPurple.position.set(2.5, -1.6, -3.2);
    scene.add(rimPurple);

    // Pedestal & contact shadow (grounded below exploded layers)
    const pedestalY = -1.78;
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(2.25, 2.35, 0.06, ringSeg),
      new THREE.MeshStandardMaterial({ color: 0x090b1a, roughness: 0.54, metalness: 0.42 }),
    );
    pedestal.position.y = pedestalY;
    scene.add(pedestal);

    const pedestalRim = new THREE.Mesh(
      new THREE.TorusGeometry(2.28, 0.015, 8, ringSeg),
      new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.35 }),
    );
    pedestalRim.rotation.x = Math.PI / 2;
    pedestalRim.position.y = pedestalY + 0.03;
    scene.add(pedestalRim);

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 2.9),
      new THREE.MeshBasicMaterial({
        map: makeContactShadowTexture(),
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = pedestalY + 0.035;
    scene.add(contactShadow);

    // Finish materials (Silver vs Royal Gold)
    const chassisMetalMat = new THREE.MeshStandardMaterial({
      color: finishRef.current === "gold" ? 0xc9a33d : 0xb8c4d6,
      roughness: 0.3,
      metalness: 0.85,
    });
    const chassisTrimMat = new THREE.MeshStandardMaterial({
      color: finishRef.current === "gold" ? 0xe7c667 : 0x76859c,
      roughness: 0.28,
      metalness: 0.88,
    });

    const partsMap = new Map<string, PartEntry>();
    const clickableMeshes: THREE.Object3D[] = [];

    const registerPart = (
      id: string,
      group: THREE.Group,
      base: [number, number, number],
      explode: [number, number, number],
    ) => {
      const meshes: THREE.Mesh[] = [];
      group.position.set(base[0], base[1], base[2]);
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.userData.partId = id;
          if (m.material === chassisMetalMat || m.material === chassisTrimMat) {
            const isBody = m.material === chassisMetalMat;
            m.material = (m.material as THREE.MeshStandardMaterial).clone();
            m.userData.finishRole = isBody ? "body" : "trim";
          }
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && "emissive" in mat) {
            m.userData.origEmissive = mat.emissive.getHex();
            m.userData.origEmissiveIntensity = mat.emissiveIntensity ?? 1;
          }
          meshes.push(m);
          clickableMeshes.push(m);
        }
      });
      partsMap.set(id, {
        id,
        group,
        basePos: new THREE.Vector3(...base),
        explodePos: new THREE.Vector3(...explode),
        meshes,
      });
      scene.add(group);
    };

    // Animated sub-parts
    let laptopSpinner: THREE.Group | null = null;
    let laptopScrews: { inst: THREE.InstancedMesh; coords: [number, number][] } | null = null;
    let cpuIhsLabelMat: THREE.MeshStandardMaterial | null = null;
    let cpuDieMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial | null = null;
    let cpuCoreMat: THREE.MeshStandardMaterial | null = null;
    let cpuBracketPivot: THREE.Group | null = null;
    let cpuLeverPivot: THREE.Group | null = null;
    const dummy = new THREE.Object3D();

    // =========================================================================
    // PROCEDURAL BUILDERS FOR ALL 7 DEVICES (Zero external .glb)
    // =========================================================================
    if (deviceId === "laptop") {
      // 1. 15.6" FHD IPS Screen + Webcam
      const screenRoot = new THREE.Group();
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.04, -0.84);
      lidPivot.rotation.x = -0.34;
      const lidBack = new THREE.Mesh(new THREE.BoxGeometry(2.74, 1.62, 0.04), chassisMetalMat.clone());
      lidBack.userData.finishRole = "body";
      lidBack.position.set(0, 0.84, 0);
      lidPivot.add(lidBack);
      const bezel = new THREE.Mesh(
        new THREE.BoxGeometry(2.68, 1.56, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x0c101e, roughness: 0.48 }),
      );
      bezel.position.set(0, 0.84, 0.018);
      lidPivot.add(bezel);
      const ipsTex = makeLaptopScreenTexture(renderer);
      const ipsScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(2.54, 1.42),
        new THREE.MeshStandardMaterial({
          map: ipsTex,
          emissiveMap: ipsTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.58,
          roughness: 0.32,
        }),
      );
      ipsScreen.position.set(0, 0.83, 0.03);
      lidPivot.add(ipsScreen);
      const webcam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 0.016, 12),
        new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.4 }),
      );
      webcam.rotation.x = Math.PI / 2;
      webcam.position.set(0, 1.585, 0.028);
      lidPivot.add(webcam);
      screenRoot.add(lidPivot);
      registerPart("screen", screenRoot, [0, 0.06, 0], [0, 1.5, 0]);

      // 2. Backlit Keyboard + Numpad
      const kbGrp = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.04, 1.72), chassisMetalMat.clone());
      deck.userData.finishRole = "body";
      kbGrp.add(deck);
      const kbTex = makeLaptopKeyboardTexture(renderer);
      const kbPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(2.44, 0.78),
        new THREE.MeshStandardMaterial({
          map: kbTex,
          emissiveMap: kbTex,
          emissive: new THREE.Color(0x9beeff),
          emissiveIntensity: 0.42,
          roughness: 0.38,
        }),
      );
      kbPlate.rotation.x = -Math.PI / 2;
      kbPlate.position.set(0, 0.022, -0.2);
      kbGrp.add(kbPlate);
      const touchpad = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.01, 0.46),
        new THREE.MeshStandardMaterial({ color: 0x1a2236, roughness: 0.28, metalness: 0.4 }),
      );
      touchpad.position.set(-0.22, 0.022, 0.48);
      kbGrp.add(touchpad);
      registerPart("keyboard", kbGrp, [0, 0.04, 0], [0, 0.86, 0]);

      // 3. 1 Quiet Fan + Single Copper Heat Pipe
      const coolGrp = new THREE.Group();
      const fanHousing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.075, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x1b2236, roughness: 0.4, metalness: 0.6 }),
      );
      fanHousing.position.set(0.66, 0.04, -0.46);
      coolGrp.add(fanHousing);
      laptopSpinner = new THREE.Group();
      laptopSpinner.position.set(0.66, 0.055, -0.46);
      laptopSpinner.add(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.05, 12),
          new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.65 }),
        ),
      );
      const bladeCount = lowDetail ? 7 : 11;
      for (let i = 0; i < bladeCount; i++) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.024, 0.036, 0.16),
          new THREE.MeshStandardMaterial({ color: 0x90b4d6, roughness: 0.35 }),
        );
        const a = (i / bladeCount) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16);
        blade.rotation.y = -a + 0.4;
        laptopSpinner.add(blade);
      }
      coolGrp.add(laptopSpinner);
      const copperMat = new THREE.MeshStandardMaterial({ color: 0xd47844, roughness: 0.28, metalness: 0.88 });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.24), copperMat);
      plate.position.set(-0.08, 0.04, -0.34);
      coolGrp.add(plate);
      const pipe = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.08, 0.045, -0.34),
            new THREE.Vector3(0.26, 0.05, -0.42),
            new THREE.Vector3(0.66, 0.055, -0.68),
          ]),
          tubeSeg,
          0.028,
          8,
          false,
        ),
        copperMat,
      );
      coolGrp.add(pipe);
      const fins = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.07, 0.09),
        new THREE.MeshStandardMaterial({ color: 0x9aa8bd, roughness: 0.32, metalness: 0.82 }),
      );
      fins.position.set(0.66, 0.04, -0.71);
      coolGrp.add(fins);
      registerPart("cooling", coolGrp, [0, 0.02, 0], [0, 0.62, 0]);

      // 4. 2x 8GB DDR4 RAM = 16GB ("Counter Space")
      const ramGrp = new THREE.Group();
      const ramStickerTex = makeStickerTexture(
        renderer,
        "#111827",
        "#D4AF37",
        "COUNTER SPACE • 8GB",
        "DDR4-3200 SO-DIMM",
        "2× 8GB = 16GB TOTAL",
      );
      for (let idx = 0; idx < 2; idx++) {
        const stick = new THREE.Group();
        stick.position.set(-0.56, 0.042 + idx * 0.055, -0.06 + idx * 0.17);
        stick.add(
          new THREE.Mesh(
            new THREE.BoxGeometry(0.62, 0.014, 0.24),
            new THREE.MeshStandardMaterial({ color: 0x0b4a33, roughness: 0.45 }),
          ),
        );
        const sticker = new THREE.Mesh(
          new THREE.PlaneGeometry(0.48, 0.14),
          new THREE.MeshStandardMaterial({ map: ramStickerTex, roughness: 0.45 }),
        );
        sticker.rotation.x = -Math.PI / 2;
        sticker.position.y = 0.01;
        stick.add(sticker);
        ramGrp.add(stick);
      }
      registerPart("ram", ramGrp, [0, 0.01, 0], [0, 0.42, 0]);

      // 5. 512GB NVMe SSD ("Cupboard")
      const ssdGrp = new THREE.Group();
      ssdGrp.position.x = 0.55;
      ssdGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.014, 0.2),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 }),
        ),
      );
      const ssdTex = makeStickerTexture(renderer, "#130D2B", "#B78AFF", "CUPBOARD • 512GB", "M.2 NVMe SSD");
      const ssdSticker = new THREE.Mesh(
        new THREE.PlaneGeometry(0.58, 0.17),
        new THREE.MeshStandardMaterial({ map: ssdTex, roughness: 0.4 }),
      );
      ssdSticker.rotation.x = -Math.PI / 2;
      ssdSticker.position.y = 0.01;
      ssdGrp.add(ssdSticker);
      registerPart("ssd", ssdGrp, [0.55, 0.02, 0.08], [0.55, 0.3, 0.08]);

      // 6. WiFi 6 Card
      const wifiGrp = new THREE.Group();
      wifiGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.014, 0.28),
          new THREE.MeshStandardMaterial({ color: 0x0b3a4a, roughness: 0.42 }),
        ),
      );
      const wifiTex = makeStickerTexture(renderer, "#081C2B", "#00F0FF", "WiFi 6 AX", "802.11ax + BT");
      const wifiLbl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.2, 0.22),
        new THREE.MeshStandardMaterial({ map: wifiTex, roughness: 0.4 }),
      );
      wifiLbl.rotation.x = -Math.PI / 2;
      wifiLbl.position.y = 0.01;
      wifiGrp.add(wifiLbl);
      registerPart("wifi", wifiGrp, [-0.95, 0.02, -0.45], [-0.95, 0.24, -0.45]);

      // 7. Motherboard w/ i5 U / Ryzen 5 5500U
      const moboGrp = new THREE.Group();
      const moboPcb = new THREE.Mesh(
        new THREE.BoxGeometry(2.38, 0.026, 0.92),
        new THREE.MeshStandardMaterial({ color: 0x0a2538, roughness: 0.5, metalness: 0.25 }),
      );
      moboPcb.position.set(0, 0, -0.32);
      moboGrp.add(moboPcb);
      const soc = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.024, 0.28),
        new THREE.MeshStandardMaterial({ color: 0x134e4a, roughness: 0.38 }),
      );
      soc.position.set(-0.08, 0.022, -0.34);
      moboGrp.add(soc);
      const uTex = makeStickerTexture(
        renderer,
        "#071E2E",
        "#00F0FF",
        "i5-U / R5-5500U",
        "U = COOL, QUIET, LOW POWER",
      );
      const uBanner = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68, 0.22),
        new THREE.MeshStandardMaterial({ map: uTex, roughness: 0.4 }),
      );
      uBanner.rotation.x = -Math.PI / 2;
      uBanner.position.set(-0.08, 0.018, -0.02);
      moboGrp.add(uBanner);
      registerPart("motherboard", moboGrp, [0, -0.02, 0], [0, 0.04, 0]);

      // 8. Side I/O Ports (HDMI + USB-C + 2x USB-A + Audio Jack)
      const portsGrp = new THREE.Group();
      const pMat = new THREE.MeshStandardMaterial({ color: 0x9fb0c7, roughness: 0.28, metalness: 0.85 });
      const addPort = (x: number, z: number, w: number, h: number, d: number, col: number) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pMat.clone());
        b.position.set(x, 0, z);
        portsGrp.add(b);
        const t = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.82, h * 0.45, d * 0.68),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35 }),
        );
        t.position.set(x + (x < 0 ? -0.015 : 0.015), 0, z);
        portsGrp.add(t);
      };
      addPort(-1.26, -0.45, 0.14, 0.042, 0.18, 0xd4af37);
      addPort(-1.26, -0.22, 0.12, 0.028, 0.11, 0x00f0ff);
      addPort(-1.26, 0.0, 0.14, 0.048, 0.17, 0x00b8ff);
      addPort(1.26, -0.18, 0.14, 0.048, 0.17, 0x00b8ff);
      const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 10), pMat.clone());
      jack.rotation.z = Math.PI / 2;
      jack.position.set(1.26, 0, 0.05);
      portsGrp.add(jack);
      registerPart("ports", portsGrp, [0, -0.02, 0], [0, -0.22, 0]);

      // 9. Stereo Speakers
      const spkGrp = new THREE.Group();
      for (const s of [-1, 1]) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.055, 0.24),
          new THREE.MeshStandardMaterial({ color: 0x161d30, roughness: 0.55 }),
        );
        box.position.set(s * 1.05, 0, 0.56);
        spkGrp.add(box);
      }
      registerPart("speakers", spkGrp, [0, -0.03, 0], [0, -0.45, 0]);

      // 10. 50Wh Battery ("Gas Tank")
      const battGrp = new THREE.Group();
      const battBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.62, 0.065, 0.56),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.48 }),
      );
      battBox.position.set(0, 0, 0.48);
      battGrp.add(battBox);
      const bTex = makeStickerTexture(renderer, "#06241B", "#00FF88", "GAS TANK • 50Wh", "3-CELL Li-Ion BATTERY");
      const bLbl = new THREE.Mesh(
        new THREE.PlaneGeometry(1.42, 0.44),
        new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.4 }),
      );
      bLbl.rotation.x = -Math.PI / 2;
      bLbl.position.set(0, 0.036, 0.48);
      battGrp.add(bLbl);
      registerPart("battery", battGrp, [0, -0.03, 0], [0, -0.76, 0]);

      // 11. Bottom Cover + Screws
      const chGrp = new THREE.Group();
      const bottomShell = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.05, 1.74), chassisMetalMat.clone());
      bottomShell.userData.finishRole = "body";
      chGrp.add(bottomShell);
      const screwCoords: [number, number][] = [
        [-1.24, -0.74], [-0.4, -0.74], [0.4, -0.74], [1.24, -0.74],
        [-1.24, 0], [1.24, 0],
        [-1.24, 0.74], [-0.4, 0.74], [0.4, 0.74], [1.24, 0.74],
      ];
      const screwsInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.022, 0.016, 0.05, 8),
        chassisTrimMat.clone(),
        screwCoords.length,
      );
      screwsInst.userData.finishRole = "trim";
      screwCoords.forEach(([sx, sz], i) => {
        dummy.position.set(sx, -0.08, sz);
        dummy.updateMatrix();
        screwsInst.setMatrixAt(i, dummy.matrix);
      });
      screwsInst.instanceMatrix.needsUpdate = true;
      screwsInst.computeBoundingSphere();
      chGrp.add(screwsInst);
      laptopScrews = { inst: screwsInst, coords: screwCoords };
      registerPart("chassis", chGrp, [0, -0.06, 0], [0, -1.24, 0]);
    } else if (deviceId === "cpu") {
      // 1. IHS Metal Lid
      const ihsGrp = new THREE.Group();
      const ihsFlangeMat = chassisMetalMat.clone();
      ihsFlangeMat.color.setHex(finishRef.current === "gold" ? 0xd4af37 : 0xc2cde0);
      const ihsLower = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.055, 1.26), ihsFlangeMat);
      ihsLower.userData.finishRole = "body";
      ihsGrp.add(ihsLower);
      const ihsTop = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 1.06), ihsFlangeMat);
      ihsTop.userData.finishRole = "body";
      ihsTop.position.y = 0.055;
      ihsGrp.add(ihsTop);
      cpuIhsLabelMat = new THREE.MeshStandardMaterial({
        map: makeCpuIhsTexture(renderer, powerProfileRef.current),
        roughness: 0.3,
        metalness: 0.72,
      });
      const ihsFace = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.98), cpuIhsLabelMat);
      ihsFace.rotation.x = -Math.PI / 2;
      ihsFace.position.y = 0.097;
      ihsGrp.add(ihsFace);
      registerPart("ihs", ihsGrp, [0, 0.32, 0], [0, 1.5, 0]);

      // 2. Silicon Die ("This is the cook — does all thinking")
      const dieGrp = new THREE.Group();
      cpuDieMat = lowDetail
        ? new THREE.MeshStandardMaterial({
            color: 0x16243a,
            emissive: 0x00f0ff,
            emissiveIntensity: 0.45,
            roughness: 0.18,
            metalness: 0.85,
          })
        : new THREE.MeshPhysicalMaterial({
            color: 0x111f38,
            emissive: 0x00f0ff,
            emissiveIntensity: 0.38,
            roughness: 0.1,
            metalness: 0.82,
            clearcoat: 1.0,
          });
      dieGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.44), cpuDieMat));
      cpuCoreMat = new THREE.MeshStandardMaterial({
        color: 0x00f0ff,
        emissive: 0x00f0ff,
        emissiveIntensity: 1.35,
        roughness: 0.25,
      });
      for (let cx = -1; cx <= 1; cx++) {
        for (let cz = -1; cz <= 1; cz++) {
          if (cx === 0 && cz === 0) continue;
          const blk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.09), cpuCoreMat);
          blk.position.set(cx * 0.16, 0.032, cz * 0.12);
          dieGrp.add(blk);
        }
      }
      registerPart("die", dieGrp, [0, 0.2, 0], [0, 0.88, 0]);

      // 3. Substrate / PCB + SMD Caps
      const subGrp = new THREE.Group();
      subGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(1.42, 0.055, 1.42),
          new THREE.MeshStandardMaterial({ color: 0x0b5240, roughness: 0.44, metalness: 0.25 }),
        ),
      );
      const smdPositions: [number, number][] = [];
      for (let i = -3; i <= 3; i++) {
        smdPositions.push([i * 0.11, 0.36], [i * 0.11, -0.36], [0.42, i * 0.09], [-0.42, i * 0.09]);
      }
      const smdInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.048, 0.024, 0.028),
        new THREE.MeshStandardMaterial({ color: 0xc99c62, roughness: 0.35, metalness: 0.45 }),
        smdPositions.length,
      );
      smdPositions.forEach(([sx, sz], idx) => {
        dummy.position.set(sx, 0.036, sz);
        dummy.updateMatrix();
        smdInst.setMatrixAt(idx, dummy.matrix);
      });
      smdInst.instanceMatrix.needsUpdate = true;
      smdInst.computeBoundingSphere();
      subGrp.add(smdInst);
      registerPart("substrate", subGrp, [0, 0.08, 0], [0, 0.24, 0]);

      // 4. LGA Gold Pads / Pins
      const padsGrp = new THREE.Group();
      const padCoords: [number, number][] = [];
      for (let r = 0; r < 12; r++) {
        for (let c = 0; c < 12; c++) {
          if (r >= 4 && r <= 7 && c >= 4 && c <= 7) continue;
          padCoords.push([-0.55 + c * 0.1, -0.55 + r * 0.1]);
        }
      }
      const padsInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.068, 0.028, 0.068),
        new THREE.MeshStandardMaterial({ color: 0xe6be53, roughness: 0.25, metalness: 0.92 }),
        padCoords.length,
      );
      padCoords.forEach(([px, pz], idx) => {
        dummy.position.set(px, 0, pz);
        dummy.updateMatrix();
        padsInst.setMatrixAt(idx, dummy.matrix);
      });
      padsInst.instanceMatrix.needsUpdate = true;
      padsInst.computeBoundingSphere();
      padsGrp.add(padsInst);
      registerPart("pads", padsGrp, [0, 0.01, 0], [0, -0.35, 0]);

      // 5. Socket + Bracket & Lever
      const sockGrp = new THREE.Group();
      const moboSlice = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.08, 2.15),
        new THREE.MeshStandardMaterial({ color: 0x0b1628, roughness: 0.55 }),
      );
      moboSlice.position.y = -0.06;
      sockGrp.add(moboSlice);
      const sockWell = new THREE.Mesh(
        new THREE.BoxGeometry(1.62, 0.1, 1.62),
        new THREE.MeshStandardMaterial({ color: 0x151c2e, roughness: 0.5 }),
      );
      sockWell.position.y = 0.02;
      sockGrp.add(sockWell);
      const pinBed = new THREE.Mesh(
        new THREE.BoxGeometry(1.36, 0.03, 1.36),
        new THREE.MeshStandardMaterial({ color: 0xb68a32, roughness: 0.32, metalness: 0.85 }),
      );
      pinBed.position.y = 0.068;
      sockGrp.add(pinBed);
      cpuBracketPivot = new THREE.Group();
      cpuBracketPivot.position.set(0, 0.09, -0.82);
      const steelMat = chassisTrimMat.clone();
      const bN = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.035, 0.16), steelMat);
      bN.userData.finishRole = "trim";
      bN.position.set(0, 0, 0.08);
      cpuBracketPivot.add(bN);
      const bS = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.035, 0.16), steelMat);
      bS.userData.finishRole = "trim";
      bS.position.set(0, 0, 1.56);
      cpuBracketPivot.add(bS);
      const bW = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 1.56), steelMat);
      bW.userData.finishRole = "trim";
      bW.position.set(-0.7, 0, 0.82);
      cpuBracketPivot.add(bW);
      const bE = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 1.56), steelMat);
      bE.userData.finishRole = "trim";
      bE.position.set(0.7, 0, 0.82);
      cpuBracketPivot.add(bE);
      sockGrp.add(cpuBracketPivot);
      cpuLeverPivot = new THREE.Group();
      cpuLeverPivot.position.set(0.88, 0.08, -0.75);
      const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.72, 8), steelMat);
      lever.userData.finishRole = "trim";
      lever.rotation.x = Math.PI / 2;
      lever.position.z = 0.82;
      cpuLeverPivot.add(lever);
      sockGrp.add(cpuLeverPivot);
      registerPart("socket", sockGrp, [0, -0.18, 0], [0, -1.04, 0]);
    } else if (deviceId === "keyboard") {
      // 1. Keycaps w/ Numpad (InstancedMesh)
      const capsGrp = new THREE.Group();
      const capCoords: [number, number][] = [];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 18; c++) {
          if (c === 13) continue; // visual gap before Numpad
          capCoords.push([-1.28 + c * 0.15, -0.32 + r * 0.16]);
        }
      }
      const capsInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.125, 0.075, 0.125),
        new THREE.MeshStandardMaterial({ color: 0x1a2238, roughness: 0.38, metalness: 0.25 }),
        capCoords.length,
      );
      capCoords.forEach(([kx, kz], i) => {
        dummy.position.set(kx, 0, kz);
        dummy.updateMatrix();
        capsInst.setMatrixAt(i, dummy.matrix);
      });
      capsInst.instanceMatrix.needsUpdate = true;
      capsInst.computeBoundingSphere();
      capsGrp.add(capsInst);
      registerPart("keycaps", capsGrp, [0, 0.18, 0], [0, 1.45, 0]);

      // 2. Switches / Membrane Sheet
      const swGrp = new THREE.Group();
      swGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(2.74, 0.04, 0.86),
          new THREE.MeshStandardMaterial({ color: 0x1d2642, roughness: 0.35, metalness: 0.45 }),
        ),
      );
      const swInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.08, 0.07, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xff2d95, emissive: 0xff2d95, emissiveIntensity: 0.6 }),
        capCoords.length,
      );
      capCoords.forEach(([kx, kz], i) => {
        dummy.position.set(kx, 0.045, kz);
        dummy.updateMatrix();
        swInst.setMatrixAt(i, dummy.matrix);
      });
      swInst.instanceMatrix.needsUpdate = true;
      swInst.computeBoundingSphere();
      swGrp.add(swInst);
      registerPart("switches", swGrp, [0, 0.12, 0], [0, 0.96, 0]);

      // 3. Stabilizers
      const stabGrp = new THREE.Group();
      const wireMat = chassisTrimMat.clone();
      wireMat.color.setHex(0xd4af37);
      const spaceWire = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.02, 0.04), wireMat);
      spaceWire.userData.finishRole = "trim";
      spaceWire.position.set(-0.28, 0, 0.32);
      stabGrp.add(spaceWire);
      const enterWire = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.04), wireMat);
      enterWire.userData.finishRole = "trim";
      enterWire.position.set(0.55, 0, 0.0);
      stabGrp.add(enterWire);
      registerPart("stabilizers", stabGrp, [0, 0.09, 0], [0, 0.54, 0]);

      // 4. Backlight LEDs
      const ledGrp = new THREE.Group();
      for (let r = 0; r < 5; r++) {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(2.65, 0.015, 0.04),
          new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.7 }),
        );
        bar.position.z = -0.32 + r * 0.16;
        ledGrp.add(bar);
      }
      registerPart("backlight", ledGrp, [0, 0.06, 0], [0, 0.15, 0]);

      // 5. Keyboard PCB
      const kbPcb = new THREE.Group();
      kbPcb.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(2.74, 0.032, 0.88),
          new THREE.MeshStandardMaterial({ color: 0x0a3830, roughness: 0.48 }),
        ),
      );
      registerPart("pcb", kbPcb, [0, 0.02, 0], [0, -0.22, 0]);

      // 6. Battery / Cable
      const pwrGrp = new THREE.Group();
      pwrGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.04, 0.38),
          new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 }),
        ),
      );
      const usbPlug = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.06, 0.24),
        new THREE.MeshStandardMaterial({ color: 0xb78aff, emissive: 0xb78aff, emissiveIntensity: 0.8 }),
      );
      usbPlug.position.set(0.9, 0, -0.46);
      pwrGrp.add(usbPlug);
      registerPart("power", pwrGrp, [0, -0.02, 0], [0, -0.62, 0]);

      // 7. Bottom Case + Tilt Feet
      const caseGrp = new THREE.Group();
      const tray = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.08, 0.98), chassisMetalMat.clone());
      tray.userData.finishRole = "body";
      caseGrp.add(tray);
      for (const fx of [-1.15, 1.15]) {
        const foot = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.07, 0.14),
          new THREE.MeshStandardMaterial({ color: 0x0d1222, roughness: 0.6 }),
        );
        foot.position.set(fx, -0.06, -0.34);
        caseGrp.add(foot);
      }
      registerPart("case", caseGrp, [0, -0.08, 0], [0, -1.05, 0]);
    } else if (deviceId === "mouse") {
      // 1. Top Shell / L & R Buttons
      const shellGrp = new THREE.Group();
      const bodyShell = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.48, 0.78, lowDetail ? 5 : 8, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x161b30, roughness: 0.35, metalness: 0.4 }),
      );
      bodyShell.rotation.x = Math.PI / 2;
      bodyShell.scale.set(1, 1, 0.45);
      shellGrp.add(bodyShell);
      const clickSplit = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.14, 0.65),
        new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.4 }),
      );
      clickSplit.position.set(0, 0.16, -0.34);
      shellGrp.add(clickSplit);
      registerPart("shell", shellGrp, [0, 0.22, 0], [0, 1.35, 0]);

      // 2. Scroll Wheel + Encoder
      const wheelGrp = new THREE.Group();
      const wheelCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.1, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x222940, roughness: 0.65 }),
      );
      wheelCyl.rotation.z = Math.PI / 2;
      wheelGrp.add(wheelCyl);
      const encoderBox = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.18), chassisTrimMat.clone());
      encoderBox.userData.finishRole = "trim";
      encoderBox.position.x = -0.14;
      wheelGrp.add(encoderBox);
      registerPart("wheel", wheelGrp, [0, 0.18, -0.38], [0, 0.9, -0.38]);

      // 3. Main PCB + Switches + Side Buttons
      const pcbGrp = new THREE.Group();
      pcbGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.74, 0.04, 1.32),
          new THREE.MeshStandardMaterial({ color: 0x0b4a3c, roughness: 0.45 }),
        ),
      );
      for (const sx of [-0.2, 0.2]) {
        const sw = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.1, 0.22),
          new THREE.MeshStandardMaterial({ color: 0x161a24, roughness: 0.4 }),
        );
        sw.position.set(sx, 0.07, -0.42);
        pcbGrp.add(sw);
        const dot = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.03, 0.05),
          new THREE.MeshStandardMaterial({ color: 0x00ff88, emissive: 0x00ff88, emissiveIntensity: 1.2 }),
        );
        dot.position.set(sx, 0.13, -0.44);
        pcbGrp.add(dot);
      }
      for (const sz of [-0.14, 0.1]) {
        const thumbBtn = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.09, 0.18),
          new THREE.MeshStandardMaterial({ color: 0xff2d95, emissive: 0xff2d95, emissiveIntensity: 0.8 }),
        );
        thumbBtn.position.set(-0.4, 0.06, sz);
        pcbGrp.add(thumbBtn);
      }
      registerPart("pcb", pcbGrp, [0, 0.06, 0], [0, 0.45, 0]);

      // 4. Optical Sensor + Lens
      const sensGrp = new THREE.Group();
      sensGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.08, 0.24),
          new THREE.MeshStandardMaterial({ color: 0x111522, roughness: 0.35 }),
        ),
      );
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.04, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0xff2d95, emissive: 0xff2d95, emissiveIntensity: 1.5 }),
      );
      lens.position.y = -0.04;
      sensGrp.add(lens);
      registerPart("sensor", sensGrp, [0, 0.01, 0.06], [0, 0.05, 0.06]);

      // 5. Battery (AA / Li-Ion)
      const battGrp = new THREE.Group();
      const cell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.56, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35 }),
      );
      cell.rotation.x = Math.PI / 2;
      battGrp.add(cell);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.132, 0.132, 0.12, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x00ff88, emissive: 0x00ff88, emissiveIntensity: 0.7 }),
      );
      cap.rotation.x = Math.PI / 2;
      cap.position.z = -0.22;
      battGrp.add(cap);
      registerPart("battery", battGrp, [0, 0.02, 0.28], [0, -0.36, 0.28]);

      // 6. Bottom Shell + PTFE Feet + USB Nano Receiver
      const recGrp = new THREE.Group();
      recGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.86, 0.05, 1.48),
          new THREE.MeshStandardMaterial({ color: 0x0c1020, roughness: 0.55 }),
        ),
      );
      for (const fz of [-0.54, 0.54]) {
        const skate = new THREE.Mesh(
          new THREE.BoxGeometry(0.56, 0.02, 0.18),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22 }),
        );
        skate.position.set(0, -0.032, fz);
        recGrp.add(skate);
      }
      const dongle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.28), chassisMetalMat.clone());
      dongle.userData.finishRole = "body";
      dongle.position.set(0.32, 0.06, 0.42);
      recGrp.add(dongle);
      registerPart("receiver", recGrp, [0, -0.08, 0], [0, -0.82, 0]);
    } else if (deviceId === "monitor") {
      // Exploded front (+Z) -> back (-Z)
      const panelGrp = new THREE.Group();
      panelGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(2.68, 1.54, 0.03),
          new THREE.MeshStandardMaterial({ color: 0x0a0e1d, roughness: 0.4 }),
        ),
      );
      const mTex = makeMonitor24Texture(renderer);
      const mFace = new THREE.Mesh(
        new THREE.PlaneGeometry(2.56, 1.44),
        new THREE.MeshStandardMaterial({
          map: mTex,
          emissiveMap: mTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.65,
          roughness: 0.28,
        }),
      );
      mFace.position.z = 0.02;
      panelGrp.add(mFace);
      registerPart("panel", panelGrp, [0, 0.35, 0.12], [0, 0.35, 1.35]);

      const blGrp = new THREE.Group();
      blGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(2.54, 1.42, 0.03),
          new THREE.MeshStandardMaterial({
            color: 0xdff6ff,
            emissive: 0x90e0ff,
            emissiveIntensity: 0.55,
            roughness: 0.35,
          }),
        ),
      );
      registerPart("backlight", blGrp, [0, 0.35, 0.07], [0, 0.35, 0.85]);

      const tconGrp = new THREE.Group();
      tconGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.44, 0.035),
          new THREE.MeshStandardMaterial({ color: 0x104038, roughness: 0.45 }),
        ),
      );
      registerPart("tcon", tconGrp, [-0.45, 0.28, 0.02], [-0.45, 0.28, 0.35]);

      const pwrBrdGrp = new THREE.Group();
      pwrBrdGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.48, 0.045),
          new THREE.MeshStandardMaterial({ color: 0x261d14, roughness: 0.5 }),
        ),
      );
      const brick = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.16, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x111524, roughness: 0.5 }),
      );
      brick.position.set(0.65, -0.9, -0.15);
      pwrBrdGrp.add(brick);
      registerPart("powerboard", pwrBrdGrp, [0.55, 0.22, -0.02], [0.55, 0.22, -0.1]);

      const mPortsGrp = new THREE.Group();
      const portColors = [0xff2d95, 0x00f0ff, 0xd4af37];
      portColors.forEach((col, i) => {
        const p = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.09, 0.14),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6 }),
        );
        p.position.set(-0.35 + i * 0.35, -0.18, 0);
        mPortsGrp.add(p);
      });
      registerPart("ports", mPortsGrp, [0, 0.05, -0.05], [0, 0.05, -0.45]);

      const standGrp = new THREE.Group();
      const vesaPlate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.04), chassisTrimMat.clone());
      vesaPlate.userData.finishRole = "trim";
      vesaPlate.position.set(0, 0.35, 0);
      standGrp.add(vesaPlate);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.12), chassisMetalMat.clone());
      neck.userData.finishRole = "body";
      neck.position.set(0, -0.25, -0.08);
      standGrp.add(neck);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.68), chassisMetalMat.clone());
      base.userData.finishRole = "body";
      base.position.set(0, -0.82, 0.12);
      standGrp.add(base);
      registerPart("stand", standGrp, [0, 0.0, -0.1], [0, -0.15, -0.85]);

      const backGrp = new THREE.Group();
      const rearShell = new THREE.Mesh(
        new THREE.BoxGeometry(2.64, 1.5, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x0d1222, roughness: 0.55 }),
      );
      backGrp.add(rearShell);
      registerPart("backcover", backGrp, [0, 0.35, -0.12], [0, 0.35, -1.25]);
    } else if (deviceId === "headphones") {
      const bandGrp = new THREE.Group();
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.085, lowDetail ? 8 : 14, lowDetail ? 20 : 36, Math.PI),
        chassisMetalMat.clone(),
      );
      arch.userData.finishRole = "body";
      bandGrp.add(arch);
      const pad = new THREE.Mesh(
        new THREE.TorusGeometry(0.65, 0.055, 8, lowDetail ? 16 : 28, Math.PI * 0.72),
        new THREE.MeshStandardMaterial({ color: 0x161c2e, roughness: 0.75 }),
      );
      pad.rotation.z = Math.PI * 0.14;
      bandGrp.add(pad);
      registerPart("headband", bandGrp, [0, 0.25, 0], [0, 1.25, 0]);

      const cupsGrp = new THREE.Group();
      for (const s of [-1, 1]) {
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.42, 0.22, radialSeg),
          new THREE.MeshStandardMaterial({ color: 0x12172a, roughness: 0.45, metalness: 0.35 }),
        );
        cup.rotation.z = Math.PI / 2;
        cup.position.set(s * 0.76, 0, 0);
        cupsGrp.add(cup);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.32, 0.025, 8, lowDetail ? 16 : 28),
          new THREE.MeshStandardMaterial({
            color: s < 0 ? 0x00f0ff : 0xff2d95,
            emissive: s < 0 ? 0x00f0ff : 0xff2d95,
            emissiveIntensity: 1.5,
          }),
        );
        ring.rotation.y = Math.PI / 2;
        ring.position.set(s * 0.88, 0, 0);
        cupsGrp.add(ring);
      }
      registerPart("earcups", cupsGrp, [0, -0.02, 0], [0, 0.45, 0]);

      const drvGrp = new THREE.Group();
      for (const s of [-1, 1]) {
        const magnet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.24, 0.09, radialSeg),
          new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.88 }),
        );
        magnet.rotation.z = Math.PI / 2;
        magnet.position.set(s * 0.56, 0, 0);
        drvGrp.add(magnet);
      }
      registerPart("drivers", drvGrp, [0, -0.02, 0], [0, 0.1, 0]);

      const micGrp = new THREE.Group();
      const boomCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.78, 0, 0.16),
        new THREE.Vector3(-0.74, -0.22, 0.58),
        new THREE.Vector3(-0.36, -0.28, 0.88),
      ]);
      micGrp.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(boomCurve, tubeSeg, 0.028, 8, false),
          new THREE.MeshStandardMaterial({ color: 0x20273d, roughness: 0.45 }),
        ),
      );
      const foam = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.055, 0.09, 5, 10),
        new THREE.MeshStandardMaterial({ color: 0xff2d95, emissive: 0xff2d95, emissiveIntensity: 0.65 }),
      );
      foam.rotation.z = Math.PI / 2;
      foam.position.set(-0.34, -0.28, 0.88);
      micGrp.add(foam);
      registerPart("mic", micGrp, [0, -0.08, 0], [-0.12, -0.22, 0.45]);

      const hpBattGrp = new THREE.Group();
      hpBattGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 0.34, 0.26),
          new THREE.MeshStandardMaterial({ color: 0x00ff88, emissive: 0x00ff88, emissiveIntensity: 0.55 }),
        ),
      );
      registerPart("battery", hpBattGrp, [0.74, -0.05, 0], [0.74, -0.45, 0]);

      const hpPcbGrp = new THREE.Group();
      hpPcbGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.36, 0.32),
          new THREE.MeshStandardMaterial({ color: 0x0b4a42, roughness: 0.45 }),
        ),
      );
      for (let b = 0; b < 3; b++) {
        const btn = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 0.06, 10),
          new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.1 }),
        );
        btn.rotation.z = Math.PI / 2;
        btn.position.set(-0.06, -0.1 + b * 0.1, -0.1);
        hpPcbGrp.add(btn);
      }
      registerPart("pcb", hpPcbGrp, [-0.74, -0.08, 0], [-0.74, -0.75, 0]);

      const usbcGrp = new THREE.Group();
      usbcGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.18), chassisTrimMat.clone()));
      const tongue = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.03, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, emissive: 0xd4af37, emissiveIntensity: 0.8 }),
      );
      usbcGrp.add(tongue);
      registerPart("usbc", usbcGrp, [-0.74, -0.35, 0.08], [-0.74, -1.15, 0.08]);
    } else if (deviceId === "speakers") {
      // Exploded front (+Z) -> back (-Z) active desktop speaker stack
      // 1. Front Grille / Acoustic Mesh
      const grilleGrp = new THREE.Group();
      const gMat = new THREE.MeshStandardMaterial({
        color: 0x10172b,
        roughness: 0.72,
        transparent: true,
        opacity: 0.86,
      });
      grilleGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.38, 0.04), gMat));
      const gTrimMat = chassisTrimMat.clone();
      const gBorderTop = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.03, 0.05), gTrimMat);
      gBorderTop.position.y = 0.69;
      grilleGrp.add(gBorderTop);
      const gBorderBot = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.03, 0.05), gTrimMat);
      gBorderBot.position.y = -0.69;
      grilleGrp.add(gBorderBot);
      const gNeon = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.018, 0.055),
        new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.5 }),
      );
      gNeon.position.y = -0.64;
      grilleGrp.add(gNeon);
      registerPart("grille", grilleGrp, [0, 0.25, 0.38], [0, 0.25, 1.38]);

      // 2. Speaker Cones / Drivers (Upper Silk Dome Tweeter + Lower 3.2" Woofer)
      const driversGrp = new THREE.Group();
      const baffle = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 1.36, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x0d1222, roughness: 0.45 }),
      );
      driversGrp.add(baffle);

      // Tweeter (High Frequencies)
      const twRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.02, 8, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.85 }),
      );
      twRing.position.set(0, 0.36, 0.032);
      driversGrp.add(twRing);
      const twDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, radialSeg, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x1a2238, emissive: 0x00f0ff, emissiveIntensity: 0.28, roughness: 0.25 }),
      );
      twDome.rotation.x = Math.PI / 2;
      twDome.position.set(0, 0.36, 0.025);
      driversGrp.add(twDome);

      // Woofer Cone (Deep Bass + Midrange)
      const wfSurround = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.032, 8, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x1b2236, roughness: 0.72 }),
      );
      wfSurround.position.set(0, -0.18, 0.035);
      driversGrp.add(wfSurround);
      const wfCone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.11, 0.13, radialSeg, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x161d30, roughness: 0.4, side: THREE.DoubleSide }),
      );
      wfCone.rotation.x = Math.PI / 2;
      wfCone.position.set(0, -0.18, -0.02);
      driversGrp.add(wfCone);
      const wfCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, radialSeg, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.85 }),
      );
      wfCap.rotation.x = Math.PI / 2;
      wfCap.position.set(0, -0.18, -0.06);
      driversGrp.add(wfCap);
      const ferriteMagnet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.14, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x262e42, roughness: 0.38, metalness: 0.68 }),
      );
      ferriteMagnet.rotation.x = Math.PI / 2;
      ferriteMagnet.position.set(0, -0.18, -0.15);
      driversGrp.add(ferriteMagnet);
      registerPart("drivers", driversGrp, [0, 0.25, 0.3], [0, 0.25, 0.88]);

      // 3. Crossover Filter PCB (Coils + Capacitors)
      const xoverGrp = new THREE.Group();
      xoverGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.46, 0.035),
          new THREE.MeshStandardMaterial({ color: 0x0b4836, roughness: 0.45 }),
        ),
      );
      const inductor = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.03, 8, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0xd47844, roughness: 0.28, metalness: 0.88 }),
      );
      inductor.position.set(-0.11, 0.06, 0.04);
      xoverGrp.add(inductor);
      for (let c = 0; c < 2; c++) {
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 0.14, 10),
          new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35 }),
        );
        cap.rotation.x = Math.PI / 2;
        cap.position.set(0.12, -0.06 + c * 0.14, 0.07);
        xoverGrp.add(cap);
      }
      registerPart("crossover", xoverGrp, [0, 0.28, 0.15], [0.22, 0.25, 0.44]);

      // 4. Class-D Amplifier Chip + Extruded Heatsink
      const ampGrp = new THREE.Group();
      ampGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.4, 0.035),
          new THREE.MeshStandardMaterial({ color: 0x161233, roughness: 0.45 }),
        ),
      );
      const ampIc = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.18, 0.045),
        new THREE.MeshStandardMaterial({ color: 0x111524, emissive: 0xff2d95, emissiveIntensity: 0.55 }),
      );
      ampIc.position.set(0, 0, 0.03);
      ampGrp.add(ampIc);
      const finBase = chassisTrimMat.clone();
      for (let f = -2; f <= 2; f++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.26, 0.09), finBase);
        fin.userData.finishRole = "trim";
        fin.position.set(f * 0.055, 0, -0.06);
        ampGrp.add(fin);
      }
      registerPart("amp", ampGrp, [0, 0.08, 0.02], [-0.24, 0.06, 0.06]);

      // 5. Power + Volume Knob / LED Controls
      const ctrlGrp = new THREE.Group();
      ctrlGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.42, 0.12),
          new THREE.MeshStandardMaterial({ color: 0x11162a, roughness: 0.4 }),
        ),
      );
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.12, radialSeg), chassisTrimMat.clone());
      knob.userData.finishRole = "trim";
      knob.rotation.x = Math.PI / 2;
      knob.position.set(0, 0.05, 0.09);
      ctrlGrp.add(knob);
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.024, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.8 }),
      );
      led.position.set(0, -0.1, 0.07);
      ctrlGrp.add(led);
      registerPart("controls", ctrlGrp, [0.34, -0.22, 0.22], [0.46, -0.28, 0.52]);

      // 6. Bluetooth Chip + Battery + Inter-Cabinet Copper Wire
      const wlGrp = new THREE.Group();
      wlGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.26, 0.03),
          new THREE.MeshStandardMaterial({ color: 0x0a384c, roughness: 0.42 }),
        ),
      );
      const btChip = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.11, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x7b2cff, emissive: 0x7b2cff, emissiveIntensity: 1.0 }),
      );
      btChip.position.z = 0.025;
      wlGrp.add(btChip);
      const wireCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.1, 0),
        new THREE.Vector3(-0.22, -0.22, -0.18),
        new THREE.Vector3(-0.55, -0.26, -0.12),
      ]);
      wlGrp.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(wireCurve, tubeSeg, 0.022, 8, false),
          new THREE.MeshStandardMaterial({ color: 0xb78aff, emissive: 0x7b2cff, emissiveIntensity: 0.45 }),
        ),
      );
      registerPart("wireless", wlGrp, [-0.18, -0.22, -0.04], [-0.26, -0.24, -0.38]);

      // 7. Back Acoustic Enclosure + Rear Bass Port + I/O (AUX, USB-C, DC Power)
      const encGrp = new THREE.Group();
      const encMat = new THREE.MeshStandardMaterial({ color: 0x0d1122, roughness: 0.52, metalness: 0.28 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.38, 0.06), encMat);
      backWall.position.z = -0.34;
      encGrp.add(backWall);
      const topWall = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.68), chassisMetalMat.clone());
      topWall.userData.finishRole = "body";
      topWall.position.set(0, 0.67, 0);
      encGrp.add(topWall);
      const botWall = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.68), chassisMetalMat.clone());
      botWall.userData.finishRole = "body";
      botWall.position.set(0, -0.67, 0);
      encGrp.add(botWall);
      for (const sx of [-0.435, 0.435]) {
        const sWall = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.34, 0.68), encMat);
        sWall.position.x = sx;
        encGrp.add(sWall);
      }
      // Rear bass reflex tube
      const portTube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.18, radialSeg, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x161e34, side: THREE.DoubleSide }),
      );
      portTube.rotation.x = Math.PI / 2;
      portTube.position.set(0, 0.34, -0.3);
      encGrp.add(portTube);
      // Rear I/O ports: AUX (pink), USB-C (cyan), DC Power (gold)
      [0xff2d95, 0x00f0ff, 0xd4af37].forEach((col, i) => {
        const p = new THREE.Mesh(
          new THREE.BoxGeometry(0.13, 0.08, 0.08),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.75 }),
        );
        p.position.set(-0.2 + i * 0.2, -0.4, -0.38);
        encGrp.add(p);
      });
      registerPart("enclosure", encGrp, [0, 0.25, -0.14], [0, 0.25, -1.08]);
    }

    // Highlight selected part with vibrant ORANGE glow (#FF7A00), restore others cleanly
    const applyHighlight = (selId: string | null) => {
      partsMap.forEach((entry, pid) => {
        const isSel = selId === pid;
        for (const m of entry.meshes) {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (!mat || !("emissive" in mat)) continue;
          if (isSel) {
            mat.emissive.setHex(0xff7a00);
            mat.emissiveIntensity = 0.85;
          } else {
            mat.emissive.setHex((m.userData.origEmissive as number) ?? 0x000000);
            mat.emissiveIntensity = (m.userData.origEmissiveIntensity as number) ?? 1;
          }
        }
      });
    };
    applyHighlightFnRef.current = applyHighlight;
    applyHighlight(selectedIdRef.current);

    // Finish & CPU Power appearance updater
    applyAppearanceFnRef.current = (f: ThreeFinish, prof: CpuPowerProfile) => {
      const bodyHex = f === "gold" ? 0xc9a33d : 0xb8c4d6;
      const trimHex = f === "gold" ? 0xe7c667 : 0x76859c;
      partsMap.forEach((entry) => {
        for (const m of entry.meshes) {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (m.userData.finishRole === "body") mat.color.setHex(bodyHex);
          if (m.userData.finishRole === "trim") mat.color.setHex(trimHex);
        }
      });
      if (cpuIhsLabelMat) {
        const nextTex = makeCpuIhsTexture(renderer, prof);
        cpuIhsLabelMat.map?.dispose();
        cpuIhsLabelMat.map = nextTex;
        cpuIhsLabelMat.needsUpdate = true;
      }
      const cpuGlow = prof === "u-series" ? 0x00f0ff : 0xff2d95;
      if (cpuCoreMat) {
        cpuCoreMat.color.setHex(cpuGlow);
        cpuCoreMat.emissive.setHex(cpuGlow);
      }
      if (cpuDieMat && "emissive" in cpuDieMat) {
        cpuDieMat.emissive.setHex(cpuGlow);
      }
      pedestalRim.material.color.setHex(f === "gold" ? 0xd4af37 : deviceId === "cpu" ? cpuGlow : 0x00f0ff);
      pedestalRim.material.emissive.setHex(f === "gold" ? 0xd4af37 : deviceId === "cpu" ? cpuGlow : 0x00f0ff);
    };

    // Reset View = reset camera + explode 0% + clear selected part
    resetAllFnRef.current = () => {
      camera.position.copy(defaultPos);
      controls.target.copy(defaultTarget);
      controls.update();
      setExplodeTarget(0);
      setSelectedId(null);
    };

    // Raycast tap: part -> select & open panel; empty space -> deselect
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const hitTest = (cx: number, cy: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointer.x = ((cx - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((cy - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      return hits.length ? ((hits[0].object.userData.partId as string) ?? null) : null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) return;
      const pid = hitTest(e.clientX, e.clientY);
      setSelectedId(pid);
    };
    const onPointerMove = (e: PointerEvent) => {
      const pid = hitTest(e.clientX, e.clientY);
      renderer.domElement.style.cursor = pid ? "pointer" : "grab";
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointermove", onPointerMove);

    let headerClearance = 16;
    const updateHeaderClearance = () => {
      const rect = container.getBoundingClientRect();
      headerClearance = Math.max(16, Math.round(76 - rect.top));
    };
    updateHeaderClearance();
    window.addEventListener("scroll", updateHeaderClearance, { passive: true });

    const ro = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth || 320, 320);
      const h = Math.max(container.clientHeight || 330, 280);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      updateHeaderClearance();
    });
    ro.observe(container);

    let currentExplode = explodeTargetRef.current;
    let lastTime = performance.now();
    let avgFrameMs = 16;
    let slowFramesCount = 0;
    let fpsReduced = false;
    const worldVec = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    let disposed = false;
    let tickHandle = 0;

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const rawMs = now - lastTime;
      const dt = Math.min(0.05, rawMs / 1000);
      lastTime = now;

      // Adaptive runtime GPU quality protection for budget mobile GPUs (e.g., Samsung A03)
      avgFrameMs = avgFrameMs * 0.9 + Math.min(rawMs, 120) * 0.1;
      if (!isSoftwareGl && isMobileGpu && !fpsReduced && renderer.getPixelRatio() > 1) {
        if (avgFrameMs > 42) slowFramesCount += 1;
        else slowFramesCount = Math.max(0, slowFramesCount - 1);
        if (slowFramesCount > 26) {
          fpsReduced = true;
          renderer.setPixelRatio(1);
          const wNow = Math.max(container.clientWidth || 320, 320);
          const hNow = Math.max(container.clientHeight || 480, 320);
          renderer.setSize(wNow, hNow, false);
        }
      }

      currentExplode = THREE.MathUtils.damp(currentExplode, explodeTargetRef.current, 6.2, dt);
      controls.target.y = defaultTarget.y;

      partsMap.forEach((entry) => {
        entry.group.position.lerpVectors(entry.basePos, entry.explodePos, currentExplode);
      });

      if (laptopSpinner) laptopSpinner.rotation.y -= 0.055;
      if (laptopScrews) {
        laptopScrews.coords.forEach(([sx, sz], i) => {
          dummy.position.set(sx, -0.04 - currentExplode * 0.16, sz);
          dummy.updateMatrix();
          laptopScrews.inst.setMatrixAt(i, dummy.matrix);
        });
        laptopScrews.inst.instanceMatrix.needsUpdate = true;
      }
      if (cpuBracketPivot) cpuBracketPivot.rotation.x = -currentExplode * 0.52;
      if (cpuLeverPivot) cpuLeverPivot.rotation.x = -currentExplode * 0.65;

      controls.autoRotate = !isSoftwareGl && autoRotateRef.current && !dragPaused;
      controls.update();

      // =========================================================================
      // 2-MODE SMOOTH CROSSFADING CAPTION ENGINE
      // - Assembled Mode (0% - 20%): 1 single centered surface label ONLY
      // - Disassembled Mode (21% - 100%): smooth fade-in of part labels + lines
      // =========================================================================
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        const labelsOn = showLabelsRef.current;
        const surfaceAlpha = labelsOn ? THREE.MathUtils.clamp((0.25 - currentExplode) / 0.13, 0, 1) : 0;
        const partAlpha = labelsOn ? THREE.MathUtils.clamp((currentExplode - 0.18) / 0.22, 0, 1) : 0;

        const surfEl = surfaceLabelElRef.current;
        if (surfEl) {
          if (surfaceAlpha <= 0.02) {
            surfEl.style.opacity = "0";
            surfEl.style.pointerEvents = "none";
          } else {
            projVec.set(0, 0.35, 0).project(camera);
            const rawY = (-projVec.y * 0.5 + 0.5) * h;
            const halfW = Math.min(w / 2 - 16, Math.max(80, surfEl.offsetWidth / 2 || 120));
            const halfH = Math.max(20, (surfEl.offsetHeight || 48) / 2);
            const safeX = THREE.MathUtils.clamp(w / 2, 16 + halfW, w - 16 - halfW);
            const minCenterY = Math.min(Math.max(headerClearance + halfH, 16 + halfH), h * 0.48);
            const maxCenterY = Math.max(minCenterY, h - 18 - halfH);
            const safeY = THREE.MathUtils.clamp(rawY - 56, minCenterY, maxCenterY);
            surfEl.style.transform = `translate3d(${safeX}px, ${safeY}px, 0) translate(-50%, -50%)`;
            surfEl.style.opacity = surfaceAlpha.toFixed(2);
            surfEl.style.pointerEvents = surfaceAlpha > 0.12 ? "auto" : "none";
          }
        }

        if (partAlpha <= 0.02) {
          for (const part of device.parts) {
            const el = labelElsRef.current[part.id];
            const line = lineElsRef.current[part.id];
            const dot = dotElsRef.current[part.id];
            if (el) {
              el.style.opacity = "0";
              el.style.pointerEvents = "none";
            }
            if (line) line.style.opacity = "0";
            if (dot) dot.style.opacity = "0";
          }
        } else {
          const projected = device.parts.map((part) => {
            const entry = partsMap.get(part.id);
            if (!entry) {
              return { id: part.id, rawX: 0, rawY: 0, visible: false, halfWidth: 95, distSq: 9999 };
            }
            worldVec.set(
              THREE.MathUtils.lerp(part.calloutOffset[0], part.calloutExplode[0], currentExplode),
              THREE.MathUtils.lerp(part.calloutOffset[1], part.calloutExplode[1], currentExplode),
              THREE.MathUtils.lerp(part.calloutOffset[2], part.calloutExplode[2], currentExplode),
            );
            const distSq = camera.position.distanceToSquared(worldVec);
            projVec.copy(worldVec).project(camera);
            const visible = projVec.z <= 1;
            const rawX = (projVec.x * 0.5 + 0.5) * w;
            const rawY = (-projVec.y * 0.5 + 0.5) * h;
            const el = labelElsRef.current[part.id];
            const hw = el ? Math.min(130, el.offsetWidth / 2) : w < 640 ? 95 : 115;
            return { id: part.id, rawX, rawY, visible, halfWidth: hw, distSq };
          });

          // Mobile <640px readability budget: max 5 nearest/selected labels unless "Show all" is active
          let allowedIds: Set<string> | null = null;
          if (w < 640 && !showAllMobileLabelsRef.current && projected.length > 5) {
            const ranked = projected
              .filter((p) => p.visible)
              .sort((a, b) => {
                if (a.id === selectedIdRef.current) return -1;
                if (b.id === selectedIdRef.current) return 1;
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
          for (const part of device.parts) {
            const pos = layout[part.id];
            const el = labelElsRef.current[part.id];
            const line = lineElsRef.current[part.id];
            const dot = dotElsRef.current[part.id];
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
                el.style.opacity = partAlpha.toFixed(2);
                el.style.pointerEvents = partAlpha > 0.14 ? "auto" : "none";
              }
              if (line) {
                line.setAttribute("x1", pos.anchorX.toFixed(1));
                line.setAttribute("y1", pos.anchorY.toFixed(1));
                line.setAttribute("x2", pos.x.toFixed(1));
                line.setAttribute("y2", pos.y.toFixed(1));
                line.style.opacity = (partAlpha * 0.78).toFixed(2);
              }
              if (dot) {
                dot.setAttribute("cx", pos.anchorX.toFixed(1));
                dot.setAttribute("cy", pos.anchorY.toFixed(1));
                dot.style.opacity = (partAlpha * 0.95).toFixed(2);
              }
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
      window.removeEventListener("scroll", updateHeaderClearance);
      ro.disconnect();
      controls.removeEventListener("start", onControlStart);
      controls.removeEventListener("end", onControlEnd);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      controls.dispose();
      bundle.dispose(scene);
    };
  }, [deviceId]);

  const isExploded = explodeTarget > 0.5;
  const isAssembledMode = explodeTarget <= 0.2;

  const handleSheetTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartYRef.current = e.touches[0].clientY;
    setSheetDragY(0);
  };

  const handleSheetTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartYRef.current === null) return;
    const sheet = sheetRef.current;
    const delta = e.touches[0].clientY - touchStartYRef.current;
    if (delta > 0 && (!sheet || sheet.scrollTop <= 2)) {
      setSheetDragY(Math.min(delta, 180));
    }
  };

  const handleSheetTouchEnd = () => {
    if (sheetDragY > 56) {
      setSelectedId(null);
    }
    touchStartYRef.current = null;
    setSheetDragY(0);
  };

  const renderInspectorDetails = () => {
    if (!selectedPart) return null;
    return (
      <>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
          <div>
            <span className="badge badge-gold">{selectedPart.categoryBadge}</span>
            <h2 style={{ margin: "6px 0 0", fontSize: isMobile ? 16 : 18, lineHeight: 1.25 }}>
              {selectedPart.levelTitles[level]}
            </h2>
          </div>
          <button
            type="button"
            className="ghost"
            onClick={() => setSelectedId(null)}
            style={{ minHeight: isMobile ? 44 : 32, minWidth: isMobile ? 44 : 32, padding: "4px 10px", fontSize: 13 }}
            aria-label="Close part panel"
          >
            ✕
          </button>
        </div>

        {/* Description adapted by Beginner / Intermediate / Expert */}
        <div className="code-block" style={{ borderColor: "#00F0FF" }}>
          <strong style={{ color: "#00F0FF", display: "block", marginBottom: 4 }}>
            {level === "beginner"
              ? "What It Does"
              : level === "intermediate"
                ? "What It Is & Specs"
                : "Technical Architecture"}
          </strong>
          {level !== "beginner" && (
            <p style={{ margin: "0 0 6px", color: "#E8F6FF", fontFamily: "inherit" }}>
              {selectedPart.whatItIs}
            </p>
          )}
          <p style={{ margin: 0, color: "#B9E9FF", fontFamily: "inherit" }}>
            {selectedPart[level]}
          </p>
        </div>

        {/* Expert-only TDP / Interface / Pins Block */}
        {level === "expert" && selectedPart.expertSpecs && (
          <div className="code-block" style={{ borderColor: "#B78AFF" }}>
            <strong style={{ color: "#D4B8FF", display: "block", marginBottom: 4 }}>
              Interface • TDP • Pinout Specs
            </strong>
            <span style={{ color: "#F1E8FF", fontFamily: "inherit" }}>{selectedPart.expertSpecs}</span>
          </div>
        )}

        {/* Always shown (Beginner keeps ONLY Description + What Breaks) */}
        <div className="code-block" style={{ borderColor: "rgba(255,45,149,0.5)" }}>
          <strong style={{ color: "#FF7EC0", display: "block", marginBottom: 4 }}>
            What Breaks
          </strong>
          <span style={{ color: "#FCE8F3", fontFamily: "inherit" }}>{selectedPart.whatBreaks}</span>
        </div>

        {/* Intermediate & Expert add How To Check + Traditional vs Modern */}
        {level !== "beginner" && (
          <div className="code-block" style={{ borderColor: "rgba(212,175,55,0.55)" }}>
            <strong style={{ color: "#F3D778", display: "block", marginBottom: 4 }}>
              How To Check
            </strong>
            <span style={{ color: "#FFF6D9", fontFamily: "inherit" }}>{selectedPart.howToCheck}</span>
          </div>
        )}

        {level !== "beginner" && selectedPart.traditionalVsModern && (
          <div className="code-block" style={{ borderColor: "rgba(0,255,136,0.45)" }}>
            <strong style={{ color: "#00FF88", display: "block", marginBottom: 4 }}>
              Traditional vs Modern
            </strong>
            <span style={{ color: "#E6FFF3", fontFamily: "inherit" }}>
              {selectedPart.traditionalVsModern}
            </span>
          </div>
        )}
      </>
    );
  };

  return (
    <div className="container-page" style={{ display: "grid", gap: 14, paddingTop: 14 }}>
      {/* Top Bar + 7-Device Switcher */}
      <div
        className="card vr-hud-panel"
        style={{
          padding: "12px 14px",
          display: "grid",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className="ghost"
              onClick={onBackToRoom}
              style={{ minHeight: isMobile ? 44 : 38, fontSize: 13 }}
            >
              ← VR Room
            </button>
            <div>
              <strong style={{ color: "#00F0FF", fontSize: 15 }}>
                {device.name} ({device.route})
              </strong>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>{device.subtitle}</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <span className="badge badge-green">{device.badge}</span>
            <span className="badge badge-cyan">
              {isAssembledMode ? "Assembled View" : "Exploded View"}
            </span>
            {deviceId === "laptop" && onOpenLaptopBuyer && (
              <button
                type="button"
                className="gold"
                onClick={onOpenLaptopBuyer}
                style={{ minHeight: isMobile ? 44 : 36, fontSize: 12.5, padding: "5px 12px" }}
              >
                🛡️ Buying this laptop? Open Buyer Checklist →
              </button>
            )}
            {deviceId === "monitor" && onOpenPCHealth && (
              <button
                type="button"
                className="gold"
                onClick={onOpenPCHealth}
                style={{ minHeight: isMobile ? 44 : 36, fontSize: 12.5, padding: "5px 12px" }}
              >
                ⚡ Open PC Health
              </button>
            )}
          </div>
        </div>

        {/* All 7 Standard Devices Quick Switcher in Exact Order */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {DEVICE_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              className={id === deviceId ? "primary" : "ghost"}
              onClick={() => onSelectDevice(id)}
              style={{ minHeight: isMobile ? 44 : 34, fontSize: 12, padding: "4px 11px" }}
            >
              {DEVICES_3D[id].navLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Main Viewport + Desktop Side Inspector Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: selectedPart && !isCompact ? "minmax(0, 1.55fr) minmax(290px, 1fr)" : "1fr",
          gap: 14,
          alignItems: "start",
        }}
      >
        {/* 3D Canvas Viewport Card (Flex Column: Unobstructed Canvas Zone + Docked Controls) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            borderRadius: 18,
            overflow: "hidden",
            border: "1px solid rgba(0, 240, 255, 0.38)",
            background: "#050510",
            boxShadow: "0 14px 44px rgba(0,0,0,0.65)",
          }}
        >
          {/* Canvas Overlay Zone: mountRef, SVG lines, and clamped labels share identical (0,0,w,h) */}
          <div
            style={{
              position: "relative",
              width: "100%",
              height: controlsCollapsed
                ? isMobile
                  ? "clamp(420px, 65vh, 600px)"
                  : "clamp(470px, 68vh, 660px)"
                : isMobile
                  ? "clamp(330px, 50vh, 460px)"
                  : "clamp(380px, 54vh, 520px)",
              overflow: "hidden",
            }}
          >
            <div ref={mountRef} style={{ position: "absolute", inset: 0 }} />

            {/* ASSEMBLED MODE: Single Clean Surface Label (0% - 20% Explode, Smooth Fade) */}
            <button
              ref={surfaceLabelElRef}
              type="button"
              onClick={() => setExplodeTarget(1)}
              className="vr-hud-panel"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                zIndex: 51,
                maxWidth: isMobile ? "calc(100% - 32px)" : "min(360px, calc(100% - 32px))",
                whiteSpace: "normal",
                wordBreak: "break-word",
                textAlign: "center",
                lineHeight: 1.32,
                fontSize: isMobile ? 13 : 13.5,
                fontWeight: 700,
                padding: "8px 12px",
                minHeight: 0,
                borderRadius: 12,
                background: "rgba(5, 5, 16, 0.92)",
                border: "1.5px solid #00F0FF",
                color: "#E8F6FF",
                boxShadow: "0 6px 20px rgba(0,240,255,0.28)",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                opacity: isAssembledMode && showLabels ? 1 : 0,
                pointerEvents: isAssembledMode && showLabels ? "auto" : "none",
              }}
            >
              {device.surfaceLabels[level]}
            </button>

            {/* DISASSEMBLED MODE: Thin Leader Lines Layer */}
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
                {device.parts.map((part) => (
                  <g key={part.id}>
                    <line
                      ref={(el) => {
                        lineElsRef.current[part.id] = el;
                      }}
                      stroke={selectedId === part.id ? "#FF7A00" : "#00F0FF"}
                      strokeWidth={selectedId === part.id ? 1.8 : 1.1}
                      strokeDasharray="3 3"
                      opacity={0}
                    />
                    <circle
                      ref={(el) => {
                        dotElsRef.current[part.id] = el;
                      }}
                      r={3.5}
                      fill={selectedId === part.id ? "#FF7A00" : "#00F0FF"}
                      opacity={0}
                    />
                  </g>
                ))}
              </svg>
            )}

            {/* DISASSEMBLED MODE: Clamped Individual Labels (z-index 50 > WaveBuddy 40) */}
            {showLabels &&
              device.parts.map((part) => {
                const active = selectedId === part.id;
                return (
                  <button
                    key={part.id}
                    ref={(el) => {
                      labelElsRef.current[part.id] = el;
                    }}
                    type="button"
                    onClick={() => setSelectedId(part.id)}
                    className="vr-hud-panel"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      zIndex: active ? 52 : 50,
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
                      border: active ? "1.5px solid #FF7A00" : "1px solid #00F0FF",
                      color: active ? "#FFB366" : "#E8F6FF",
                      boxShadow: active ? "0 0 14px rgba(255,122,0,0.6)" : "0 4px 12px rgba(0,0,0,0.65)",
                      opacity: 0,
                      pointerEvents: "none",
                    }}
                  >
                    {part.levelLabels[level]}
                  </button>
                );
              })}

            {/* Floating Expand Trigger when Controls are Collapsed */}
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

          {/* Non-Overlapping Docked Controls Footer */}
          {!controlsCollapsed && (
            <div
              className="vr-hud-panel"
              style={{
                width: "100%",
                background: "rgba(5, 5, 16, 0.96)",
                borderTop: "1px solid rgba(0, 240, 255, 0.28)",
                padding: "10px 12px",
                display: "grid",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                <button
                  type="button"
                  className={isExploded ? "gold" : "primary"}
                  style={{
                    width: isMobile ? "100%" : "auto",
                    minHeight: isMobile ? 46 : 36,
                    fontSize: isMobile ? 14 : 12,
                    padding: "6px 14px",
                  }}
                  onClick={() => setExplodeTarget(isExploded ? 0 : 1)}
                >
                  {isExploded ? "🧩 Assemble Back Together" : "💥 Disassemble (Explode)"}
                </button>

                {deviceId === "cpu" && (
                  <>
                    <button
                      type="button"
                      className={powerProfile === "u-series" ? "success" : "ghost"}
                      style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
                      onClick={() => setPowerProfile("u-series")}
                    >
                      U-Series (15W Cool)
                    </button>
                    <button
                      type="button"
                      className={powerProfile === "h-series" ? "purple" : "ghost"}
                      style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
                      onClick={() => setPowerProfile("h-series")}
                    >
                      H/HX (Hot & Loud)
                    </button>
                  </>
                )}

                {(deviceId === "laptop" || deviceId === "cpu" || deviceId === "headphones" || deviceId === "speakers") && (
                  <>
                    <button
                      type="button"
                      className={finish === "gold" ? "gold" : "ghost"}
                      style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
                      onClick={() => setFinish("gold")}
                    >
                      Gold
                    </button>
                    <button
                      type="button"
                      className={finish === "silver" ? "primary" : "ghost"}
                      style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
                      onClick={() => setFinish("silver")}
                    >
                      Silver
                    </button>
                  </>
                )}

                <button
                  type="button"
                  className={autoRotate ? "purple" : "ghost"}
                  style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
                  onClick={() => setAutoRotate((v) => !v)}
                >
                  {autoRotate ? "Auto-Rotate: ON" : "Auto-Rotate: OFF"}
                </button>

                <button
                  type="button"
                  className={showLabels ? "primary" : "ghost"}
                  style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
                  onClick={() => setShowLabels((v) => !v)}
                >
                  {showLabels ? "Labels: ON" : "Labels: OFF"}
                </button>

                {isMobile && showLabels && !isAssembledMode && device.parts.length > 5 && (
                  <button
                    type="button"
                    className={showAllMobileLabels ? "gold" : "ghost"}
                    style={{ minHeight: 44, fontSize: 11.5, padding: "4px 9px" }}
                    onClick={() => setShowAllMobileLabels((v) => !v)}
                  >
                    {showAllMobileLabels ? "Labels: All" : `Show All (${device.parts.length})`}
                  </button>
                )}

                <button
                  type="button"
                  className="ghost"
                  style={{ minHeight: isMobile ? 44 : 34, fontSize: 11.5, padding: "4px 9px" }}
                  onClick={() => resetAllFnRef.current?.()}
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

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  fontSize: 12.5,
                  color: "#B9CDE6",
                  minHeight: 34,
                }}
              >
                <span style={{ whiteSpace: "nowrap", fontWeight: 700 }}>
                  Explode {Math.round(explodeTarget * 100)}%
                </span>
                <input
                  type="range"
                  className="vr-explode-slider"
                  min={0}
                  max={100}
                  value={Math.round(explodeTarget * 100)}
                  onChange={(e) => setExplodeTarget(Number(e.target.value) / 100)}
                />
              </label>
            </div>
          )}
        </div>

        {/* Desktop Side Panel (>=768px) */}
        {selectedPart && !isCompact && (
          <aside className="card vr-hud-panel" style={{ display: "grid", gap: 12, borderColor: "#FF7A00" }}>
            {renderInspectorDetails()}
          </aside>
        )}
      </div>

      {/* Mobile Slide-Up Bottom Sheet (<768px) w/ Swipe-Down-to-Close */}
      {selectedPart && isCompact && (
        <aside
          ref={sheetRef}
          className="vr-bottom-sheet"
          style={{
            display: "grid",
            gap: 10,
            transform: sheetDragY ? `translateY(${sheetDragY}px)` : undefined,
            transition: sheetDragY === 0 ? "transform 0.18s ease-out" : "none",
          }}
          onTouchStart={handleSheetTouchStart}
          onTouchMove={handleSheetTouchMove}
          onTouchEnd={handleSheetTouchEnd}
        >
          <div style={{ display: "flex", justifyContent: "center", padding: "2px 0 4px" }}>
            <div
              style={{
                width: 44,
                height: 5,
                borderRadius: 999,
                background: "rgba(255, 255, 255, 0.28)",
              }}
            />
          </div>
          {renderInspectorDetails()}
        </aside>
      )}

      {/* Quick Part Selector Strip */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {device.parts.map((part, i) => (
          <button
            key={part.id}
            type="button"
            className={selectedId === part.id ? "gold" : "ghost"}
            onClick={() => setSelectedId(part.id)}
            style={{ minHeight: isMobile ? 44 : 34, fontSize: 12, padding: "4px 10px" }}
          >
            {i + 1}. {part.shortLabel}
          </button>
        ))}
      </div>

      {/* Optional CPU U-Series vs H/HX Lesson Banner */}
      {device.lessonBanner && (
        <div className="card vr-hud-panel" style={{ display: "grid", gap: 10 }}>
          <strong style={{ color: "#00F0FF", fontSize: 15 }}>{device.lessonBanner.title}</strong>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
            {device.lessonBanner.points.map((pt) => (
              <div key={pt.label} className="code-block" style={{ borderColor: pt.accent }}>
                <strong style={{ color: pt.accent, display: "block", marginBottom: 4 }}>{pt.label}</strong>
                <span style={{ color: "#E8F6FF", fontFamily: "inherit" }}>{pt.detail}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
