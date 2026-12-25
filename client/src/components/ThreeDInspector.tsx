import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Level } from "../../../shared/types";
import WaveLogo from "./WaveLogo";
import {
  DEVICES_3D,
  DEVICE_ORDER,
  type CpuPowerProfile,
  type Device3DId,
  type ThreeFinish,
} from "../data/devices3d";
import { BREAK_IT_SCENARIOS } from "../data/breakItData";
import {
  recordBreakItTested,
  recordDeviceExploded100,
  recordDeviceOpened,
  recordLevelVisited,
} from "../data/xpStore";
import { buildExtraDevice } from "../lib/buildExtraDevices";
import { isSpeechSupported, speakText, stopSpeaking } from "../lib/speech";
import type { ExtraDevice3DId } from "../data/devices3dExtra";
import {
  createCyberRenderer,
  layoutClampedLabels,
  makeContactShadowTexture,
  makeCpuIhsTexture,
  makeCyberStitchTexture,
  makeDenimFabricTexture,
  makeLaptopKeyboardTexture,
  makeLaptopScreenTexture,
  makeMonitor24Texture,
  makePhoneScreenTexture,
  makeSpeakerGrilleTexture,
  makeStickerTexture,
  makeTransparentWDecalTexture,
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
  const [zoomMode, setZoomMode] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHint, setShowHint] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem("wavelord_3d_hint_dismissed_v1") !== "true";
    } catch {
      return true;
    }
  });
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
  const [brokenMode, setBrokenMode] = useState(false);
  const [speaking, setSpeaking] = useState(false);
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

  const emitXPToasts = (msgs: string[]) => {
    msgs.forEach((msg) => window.dispatchEvent(new CustomEvent("wavelord:xp-toast", { detail: msg })));
  };
  const breakScenario = BREAK_IT_SCENARIOS[deviceId];

  // Keep refs synchronized for zero-restart animation loops
  const explodeTargetRef = useRef(explodeTarget);
  explodeTargetRef.current = explodeTarget;
  const finishRef = useRef(finish);
  finishRef.current = finish;
  const powerProfileRef = useRef(powerProfile);
  powerProfileRef.current = powerProfile;
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const zoomModeRef = useRef(zoomMode);
  zoomModeRef.current = zoomMode;
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const showAllMobileLabelsRef = useRef(showAllMobileLabels);
  showAllMobileLabelsRef.current = showAllMobileLabels;
  const controlsCollapsedRef = useRef(controlsCollapsed);
  controlsCollapsedRef.current = controlsCollapsed;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  const viewerCardRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const zoomCameraFnRef = useRef<((factor: number) => void) | null>(null);
  const zoomCameraToPercentRef = useRef<((pct: number) => void) | null>(null);
  const rotateCameraHorizontalRef = useRef<((angleRad: number) => void) | null>(null);

  const resetAllFnRef = useRef<(() => void) | null>(null);
  const applyAppearanceFnRef = useRef<((f: ThreeFinish, p: CpuPowerProfile) => void) | null>(null);
  const applyHighlightFnRef = useRef<((sel: string | null) => void) | null>(null);
  const applyBrokenFnRef = useRef<((broken: boolean) => void) | null>(null);

  const toggleZoomMode = () => {
    setZoomMode((prev) => {
      const next = !prev;
      zoomModeRef.current = next;
      if (controlsRef.current) {
        controlsRef.current.enableZoom = next;
      }
      return next;
    });
  };

  const dismissHint = () => {
    setShowHint(false);
    try {
      window.localStorage.setItem("wavelord_3d_hint_dismissed_v1", "true");
    } catch {
      // Ignore storage error
    }
  };

  const toggleHint = () => {
    setShowHint((prev) => !prev);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      viewerCardRef.current?.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && zoomModeRef.current) {
        setZoomMode(false);
        zoomModeRef.current = false;
        if (controlsRef.current) {
          controlsRef.current.enableZoom = false;
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    const onResize = () => {
      setIsMobile(window.innerWidth < 640);
      setIsCompact(window.innerWidth < 768);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Reset selected part cleanly when switching between all 17 devices + award XP
  useEffect(() => {
    const compact = typeof window !== "undefined" && window.innerWidth < 768;
    setSelectedId(compact ? null : DEVICES_3D[deviceId].parts[0]?.id ?? null);
    setExplodeTarget(1);
    setShowAllMobileLabels(false);
    setSheetDragY(0);
    setBrokenMode(false);
    stopSpeaking();
    setSpeaking(false);
    emitXPToasts(recordDeviceOpened(deviceId));
  }, [deviceId]);

  useEffect(() => {
    emitXPToasts(recordLevelVisited(deviceId, level));
  }, [deviceId, level]);

  useEffect(() => {
    if (explodeTarget >= 0.99) {
      emitXPToasts(recordDeviceExploded100(deviceId));
    }
  }, [deviceId, explodeTarget]);

  useEffect(() => {
    applyBrokenFnRef.current?.(brokenMode);
  }, [brokenMode]);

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
      phone: { pos: [3.35, 1.15, 3.45], target: [0, 0.05, 0.05] },
      chair: { pos: [3.4, 1.35, 4.4], target: [0, -0.05, 0] },
      vrheadset: { pos: [2.9, 1.35, 3.85], target: [0, 0.05, 0] },
      tablet: { pos: [2.65, 1.45, 3.95], target: [0, 0.05, 0] },
      smartwatch: { pos: [2.6, 1.1, 3.4], target: [0, 0.05, 0] },
      router: { pos: [3.0, 1.95, 3.65], target: [0, 0.22, -0.1] },
      ps5: { pos: [3.35, 1.35, 4.1], target: [0, 0.05, 0] },
      drone: { pos: [3.15, 1.95, 3.75], target: [0, 0.05, 0] },
      printer: { pos: [3.1, 1.95, 3.85], target: [0, 0.12, 0] },
      tv: { pos: [3.1, 1.35, 4.8], target: [0, 0.1, 0] },
    };
    const preset = camPresets[deviceId];
    const defaultPos = new THREE.Vector3(...preset.pos);
    const defaultTarget = new THREE.Vector3(...preset.target);
    camera.position.copy(defaultPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.target.copy(defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    // CRITICAL: Default to zoomModeRef.current (false) so trackpad & mouse wheel scroll the page!
    controls.enableZoom = zoomModeRef.current;
    controls.minDistance = 1.6;
    controls.maxDistance = 9.2;
    controls.minPolarAngle = 0.18;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.autoRotateSpeed = 0.85;
    controls.update();

    const defaultCamDist = defaultPos.distanceTo(defaultTarget);

    const updateZoomPercentState = () => {
      const curDist = camera.position.distanceTo(controls.target);
      if (curDist > 0.01) {
        const pct = Math.round((defaultCamDist / curDist) * 100);
        setZoomPercent(THREE.MathUtils.clamp(pct, 40, 220));
      }
    };

    const zoomCameraByFactor = (factor: number) => {
      const offset = camera.position.clone().sub(controls.target);
      let dist = offset.length() * factor;
      dist = THREE.MathUtils.clamp(dist, controls.minDistance, controls.maxDistance);
      offset.setLength(dist);
      camera.position.copy(controls.target).add(offset);
      controls.update();
      updateZoomPercentState();
    };
    zoomCameraFnRef.current = zoomCameraByFactor;

    const zoomCameraToPercent = (targetPct: number) => {
      const offset = camera.position.clone().sub(controls.target);
      const safePct = THREE.MathUtils.clamp(targetPct, 40, 220);
      const desiredDist = THREE.MathUtils.clamp(
        defaultCamDist / (safePct / 100),
        controls.minDistance,
        controls.maxDistance,
      );
      offset.setLength(desiredDist);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    };
    zoomCameraToPercentRef.current = zoomCameraToPercent;

    const rotateHorizontal = (angleRad: number) => {
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    };
    rotateCameraHorizontalRef.current = rotateHorizontal;

    resetAllFnRef.current = () => {
      camera.position.copy(defaultPos);
      controls.target.copy(defaultTarget);
      controls.update();
      setExplodeTarget(1);
      setSelectedId(null);
      setBrokenMode(false);
      setZoomPercent(100);
    };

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
      updateZoomPercentState();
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

    // Subtle Cyber Grid Floor
    const gridFloor = new THREE.GridHelper(12, 24, 0x00f0ff, 0x182442);
    gridFloor.position.y = pedestalY - 0.02;
    if (gridFloor.material) {
      const gMat = gridFloor.material as THREE.Material;
      gMat.transparent = true;
      gMat.opacity = 0.32;
    }
    scene.add(gridFloor);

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
      // 1. Sculpted Wireless Matte-Black Oval Top Shell (flat bottom skirt, L/R click contour)
      const shellGrp = new THREE.Group();
      const mouseShape = new THREE.Shape();
      mouseShape.moveTo(0, -0.74);
      mouseShape.bezierCurveTo(0.38, -0.74, 0.45, -0.32, 0.43, 0.12);
      mouseShape.bezierCurveTo(0.41, 0.56, 0.28, 0.76, 0, 0.76);
      mouseShape.bezierCurveTo(-0.28, 0.76, -0.41, 0.56, -0.43, 0.12);
      mouseShape.bezierCurveTo(-0.45, -0.32, -0.38, -0.74, 0, -0.74);

      const shellGeo = new THREE.ExtrudeGeometry(mouseShape, {
        depth: 0.26,
        bevelEnabled: true,
        bevelSegments: lowDetail ? 3 : 6,
        steps: 1,
        bevelSize: 0.06,
        bevelThickness: 0.11,
      });
      shellGeo.rotateX(Math.PI / 2);
      shellGeo.center();
      // Gently slope front lower than palm hump for ergonomic profile
      const posAttr = shellGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const y = posAttr.getY(i);
        const z = posAttr.getZ(i);
        if (y > 0) {
          const t = THREE.MathUtils.clamp((z + 0.8) / 1.6, 0, 1); // 0=front, 1=back
          const hump = Math.sin(t * Math.PI) * 0.16 + (1 - t) * -0.06;
          posAttr.setY(i, Math.max(0.02, y * (0.72 + Math.sin(t * Math.PI) * 0.34) + hump * 0.55));
        } else {
          // Flat bottom edge so shell rests flush on base
          posAttr.setY(i, -0.08);
        }
      }
      shellGeo.computeVertexNormals();

      const matteMouseMat = new THREE.MeshStandardMaterial({
        color: 0x151821,
        roughness: 0.52,
        metalness: 0.18,
      });
      const bodyShell = new THREE.Mesh(shellGeo, matteMouseMat);
      bodyShell.position.y = 0.08;
      shellGrp.add(bodyShell);

      // Clean L/R click seam groove (dark recessed line) + subtle DPI LED strip behind wheel
      const clickSplit = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.025, 0.44),
        new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 0.9 }),
      );
      clickSplit.position.set(0, 0.255, -0.46);
      shellGrp.add(clickSplit);

      const frontGapL = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.014, 0.014),
        new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 0.9 }),
      );
      frontGapL.position.set(-0.2, 0.25, -0.24);
      shellGrp.add(frontGapL);
      const frontGapR = frontGapL.clone();
      frontGapR.position.x = 0.2;
      shellGrp.add(frontGapR);

      const dpiGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.016, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.5 }),
      );
      dpiGlow.position.set(0, 0.285, -0.18);
      shellGrp.add(dpiGlow);

      registerPart("shell", shellGrp, [0, 0.12, 0], [0, 1.32, 0]);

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

      // 6. Bottom Flat Shell + PTFE Glide Skates + USB Nano Receiver
      const recGrp = new THREE.Group();
      const baseShape = new THREE.Shape();
      baseShape.moveTo(0, -0.72);
      baseShape.bezierCurveTo(0.36, -0.72, 0.43, -0.3, 0.41, 0.12);
      baseShape.bezierCurveTo(0.39, 0.54, 0.26, 0.74, 0, 0.74);
      baseShape.bezierCurveTo(-0.26, 0.74, -0.39, 0.54, -0.41, 0.12);
      baseShape.bezierCurveTo(-0.43, -0.3, -0.36, -0.72, 0, -0.72);
      const baseGeo = new THREE.ExtrudeGeometry(baseShape, { depth: 0.055, bevelEnabled: false });
      baseGeo.rotateX(Math.PI / 2);
      baseGeo.center();
      recGrp.add(
        new THREE.Mesh(
          baseGeo,
          new THREE.MeshStandardMaterial({ color: 0x0b0e16, roughness: 0.65, metalness: 0.15 }),
        ),
      );
      for (const fz of [-0.52, 0.52]) {
        const skate = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.018, 0.16),
          new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.2 }),
        );
        skate.position.set(0, -0.036, fz);
        recGrp.add(skate);
      }
      const dongle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.26), chassisMetalMat.clone());
      dongle.userData.finishRole = "body";
      dongle.position.set(0.24, 0.06, 0.38);
      recGrp.add(dongle);
      registerPart("receiver", recGrp, [0, -0.04, 0], [0, -0.82, 0]);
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
      // Exploded front (+Z) -> back (-Z) modern rounded matte-black desktop monitor speaker
      const grilleTex = makeSpeakerGrilleTexture(renderer);

      // 1. Front Acoustic Woven Mesh Grille (non-overlapping beveled perimeter frame)
      const grilleGrp = new THREE.Group();
      const meshPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 1.28, 0.024),
        new THREE.MeshStandardMaterial({
          map: grilleTex,
          color: 0x161a24,
          roughness: 0.85,
          metalness: 0.15,
          transparent: true,
          opacity: 0.86,
        }),
      );
      grilleGrp.add(meshPanel);
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.42, metalness: 0.5 });
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.042), frameMat);
      topBar.position.y = 0.66;
      grilleGrp.add(topBar);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.042), frameMat);
      botBar.position.y = -0.66;
      grilleGrp.add(botBar);
      for (const sx of [-0.44, 0.44]) {
        const sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.042, 1.28, 0.042), frameMat);
        sideBar.position.x = sx;
        grilleGrp.add(sideBar);
      }
      const statusDot = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.014, 0.014),
        new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.4 }),
      );
      statusDot.position.set(0, -0.66, 0.026);
      grilleGrp.add(statusDot);
      registerPart("grille", grilleGrp, [0, 0.25, 0.44], [0, 0.25, 1.44]);

      // 2. Speaker Drivers (Clean Silver Round Tweeter + Large Black Woofer Cone — zero overlap)
      const driversGrp = new THREE.Group();
      const baffle = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 1.34, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x0e1118, roughness: 0.52, metalness: 0.25 }),
      );
      driversGrp.add(baffle);

      // Upper Silver Round Tweeter (distinct metallic dome + satin collar)
      const twBezel = new THREE.Mesh(
        new THREE.TorusGeometry(0.145, 0.02, 10, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.24, metalness: 0.9 }),
      );
      twBezel.position.set(0, 0.36, 0.042);
      driversGrp.add(twBezel);
      const twBack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.135, 0.135, 0.018, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x1d222c, roughness: 0.45, metalness: 0.4 }),
      );
      twBack.rotation.x = Math.PI / 2;
      twBack.position.set(0, 0.36, 0.036);
      driversGrp.add(twBack);
      const twDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, radialSeg, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0xd0d7e2, roughness: 0.18, metalness: 0.92 }),
      );
      twDome.rotation.x = Math.PI / 2;
      twDome.position.set(0, 0.36, 0.042);
      driversGrp.add(twDome);

      // Lower Large Black Woofer Cone + Matte Rubber Surround + Recessed Dust Cap
      const wfTrim = new THREE.Mesh(
        new THREE.TorusGeometry(0.325, 0.016, 10, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x3b4454, roughness: 0.35, metalness: 0.72 }),
      );
      wfTrim.position.set(0, -0.17, 0.046);
      driversGrp.add(wfTrim);
      const wfSurround = new THREE.Mesh(
        new THREE.TorusGeometry(0.285, 0.034, 10, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x191d26, roughness: 0.78, metalness: 0.05 }),
      );
      wfSurround.position.set(0, -0.17, 0.042);
      driversGrp.add(wfSurround);
      const wfDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.1, 0.075, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x12161e, roughness: 0.62, metalness: 0.18 }),
      );
      wfDisc.rotation.x = Math.PI / 2;
      wfDisc.position.set(0, -0.17, 0.012);
      driversGrp.add(wfDisc);
      const wfCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.092, radialSeg, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x202632, roughness: 0.48, metalness: 0.35 }),
      );
      wfCap.rotation.x = Math.PI / 2;
      wfCap.position.set(0, -0.17, 0.035);
      driversGrp.add(wfCap);
      const ferriteMagnet = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.13, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x283040, roughness: 0.42, metalness: 0.68 }),
      );
      ferriteMagnet.rotation.x = Math.PI / 2;
      ferriteMagnet.position.set(0, -0.17, -0.13);
      driversGrp.add(ferriteMagnet);
      registerPart("drivers", driversGrp, [0, 0.25, 0.31], [0, 0.25, 0.92]);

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
    } else if (deviceId === "phone") {
      // =========================================================================
      // 8. MODERN ANDROID PHONE (Samsung Galaxy A/S Style) — 8 Layers Front→Back
      // =========================================================================
      const phoneW = 1.06;
      const phoneH = 2.08;

      // 1. Front AMOLED Screen + Cover Glass (with punch-hole Android UI texture)
      const screenGrp = new THREE.Group();
      const phoneScreenTex = makePhoneScreenTexture(renderer);
      const bezel = new THREE.Mesh(
        new THREE.BoxGeometry(phoneW, phoneH, 0.036),
        new THREE.MeshStandardMaterial({ color: 0x0a0e1b, roughness: 0.22, metalness: 0.65 }),
      );
      screenGrp.add(bezel);
      const amoledPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(phoneW - 0.06, phoneH - 0.08),
        new THREE.MeshStandardMaterial({
          map: phoneScreenTex,
          emissiveMap: phoneScreenTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.72,
          roughness: 0.16,
        }),
      );
      amoledPlane.position.z = 0.02;
      screenGrp.add(amoledPlane);
      // Optical fingerprint glow ring underneath AMOLED
      const fpRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.01, 6, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.4 }),
      );
      fpRing.position.set(0, -0.58, -0.022);
      screenGrp.add(fpRing);
      registerPart("screen", screenGrp, [0, 0, 0.1], [0, 0, 1.38]);

      // 2. Front Punch-Hole Camera + Top Earpiece Speaker
      const fcGrp = new THREE.Group();
      const camHousing = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.16, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x1e253b, roughness: 0.4, metalness: 0.7 }),
      );
      fcGrp.add(camHousing);
      const selfieLens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.052, 0.04, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0x00d8ff, emissive: 0x0088ff, emissiveIntensity: 0.7, roughness: 0.12, metalness: 0.9 }),
      );
      selfieLens.rotation.x = Math.PI / 2;
      selfieLens.position.set(0, 0, 0.04);
      fcGrp.add(selfieLens);
      const earpiece = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.036, 0.05),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.8 }),
      );
      earpiece.position.set(0, 0.13, 0.02);
      fcGrp.add(earpiece);
      registerPart("frontcam", fcGrp, [0, 0.86, 0.05], [0.22, 0.92, 0.94]);

      // 3. ~5000mAh Li-Ion Pouch Battery ("Gas Tank")
      const batGrp = new THREE.Group();
      const batPack = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 1.08, 0.09),
        new THREE.MeshStandardMaterial({ color: 0x182132, roughness: 0.48, metalness: 0.55 }),
      );
      batGrp.add(batPack);
      const batTex = makeStickerTexture(
        renderer,
        "#06241B",
        "#00FF88",
        "5000mAh Li-Ion",
        "GAS TANK • 19.25Wh",
        "3.85V • USB-PD FAST",
      );
      const batLabel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68, 0.36),
        new THREE.MeshStandardMaterial({ map: batTex, roughness: 0.55 }),
      );
      batLabel.position.z = 0.047;
      batGrp.add(batLabel);
      const batTab = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.14, 0.025),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.85 }),
      );
      batTab.position.set(-0.2, 0.59, 0.01);
      batGrp.add(batTab);
      registerPart("battery", batGrp, [0, -0.22, 0], [-0.14, -0.24, 0.48]);

      // 4. Motherboard PCB (Snapdragon/Exynos SoC + RAM + UFS Storage)
      const moboGrp = new THREE.Group();
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.62, 0.045),
        new THREE.MeshStandardMaterial({ color: 0x0a3848, roughness: 0.45, metalness: 0.25 }),
      );
      moboGrp.add(pcb);
      // SoC ("The Cook")
      const soc = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.26, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x162238, emissive: 0x00f0ff, emissiveIntensity: 0.65, roughness: 0.3, metalness: 0.78 }),
      );
      soc.position.set(-0.18, 0.04, 0.036);
      moboGrp.add(soc);
      // RAM ("Counter Space")
      const ramChip = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.16, 0.032),
        new THREE.MeshStandardMaterial({ color: 0x262010, emissive: 0xd4af37, emissiveIntensity: 0.55 }),
      );
      ramChip.position.set(0.14, 0.12, 0.036);
      moboGrp.add(ramChip);
      // Storage ("Cupboard" UFS NAND)
      const ufsChip = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.18, 0.032),
        new THREE.MeshStandardMaterial({ color: 0x22143a, emissive: 0xb78aff, emissiveIntensity: 0.6 }),
      );
      ufsChip.position.set(0.16, -0.14, 0.036);
      moboGrp.add(ufsChip);
      // Copper graphite heat spreader bar
      const heatBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.1, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xd47844, roughness: 0.32, metalness: 0.85 }),
      );
      heatBar.position.set(0, -0.24, -0.028);
      moboGrp.add(heatBar);
      registerPart("mobo", moboGrp, [0, 0.56, -0.02], [0, 0.58, 0.08]);

      // 5. Rear Cameras (Samsung Galaxy vertical triple-ring layout: Main + Ultrawide + Macro/Tele)
      const rcGrp = new THREE.Group();
      const lensSpecs = [
        { y: 0.22, r: 0.115, col: 0xff2d95 },
        { y: -0.04, r: 0.102, col: 0x00f0ff },
        { y: -0.28, r: 0.088, col: 0x7b2cff },
      ];
      lensSpecs.forEach((ls) => {
        const ring = new THREE.Mesh(
          new THREE.CylinderGeometry(ls.r, ls.r * 1.04, 0.09, radialSeg),
          chassisTrimMat.clone(),
        );
        ring.userData.finishRole = "trim";
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, ls.y, 0);
        rcGrp.add(ring);
        const glass = new THREE.Mesh(
          new THREE.CylinderGeometry(ls.r * 0.72, ls.r * 0.72, 0.098, radialSeg),
          new THREE.MeshStandardMaterial({ color: 0x0a1024, emissive: ls.col, emissiveIntensity: 0.42, roughness: 0.1, metalness: 0.92 }),
        );
        glass.rotation.x = Math.PI / 2;
        glass.position.set(0, ls.y, 0);
        rcGrp.add(glass);
      });
      const flash = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.05, 12),
        new THREE.MeshStandardMaterial({ color: 0xfff0c4, emissive: 0xffd27a, emissiveIntensity: 1.2 }),
      );
      flash.rotation.x = Math.PI / 2;
      flash.position.set(0.18, 0.08, -0.01);
      rcGrp.add(flash);
      registerPart("rearcams", rcGrp, [-0.26, 0.56, -0.08], [-0.42, 0.6, -0.36]);

      // 6. Wireless Charging Coil + NFC Loop + 5G Edge Antennas
      const wlGrp = new THREE.Group();
      for (const r of [0.22, 0.27, 0.32, 0.37]) {
        const turn = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.014, 6, ringSeg),
          new THREE.MeshStandardMaterial({ color: 0xe08a42, emissive: 0xb85e24, emissiveIntensity: 0.35, roughness: 0.28, metalness: 0.88 }),
        );
        wlGrp.add(turn);
      }
      const nfcPad = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.09, 0.018),
        new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.75 }),
      );
      nfcPad.position.set(0, 0.48, 0);
      wlGrp.add(nfcPad);
      // 5G antenna strips flanking left & right edges
      for (const sx of [-0.46, 0.46]) {
        const ant = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 1.38, 0.025),
          new THREE.MeshStandardMaterial({ color: 0x7b2cff, emissive: 0x7b2cff, emissiveIntensity: 0.8 }),
        );
        ant.position.set(sx, 0.05, 0);
        wlGrp.add(ant);
      }
      registerPart("wireless", wlGrp, [0, -0.05, -0.07], [0.06, -0.04, -0.72]);

      // 7. Lower Sub-Board: USB-C Port + Bottom Speaker Box + SIM Tray
      const usbGrp = new THREE.Group();
      usbGrp.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(0.84, 0.28, 0.05),
          new THREE.MeshStandardMaterial({ color: 0x0c3444, roughness: 0.45 }),
        ),
      );
      const usbPort = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.09, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, emissive: 0xd4af37, emissiveIntensity: 0.55, roughness: 0.28, metalness: 0.88 }),
      );
      usbPort.position.set(0, -0.14, 0);
      usbGrp.add(usbPort);
      const spkBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.19, 0.075),
        new THREE.MeshStandardMaterial({ color: 0x1a1f36, emissive: 0x00f0ff, emissiveIntensity: 0.28 }),
      );
      spkBox.position.set(0.28, -0.02, 0.015);
      usbGrp.add(spkBox);
      const simTray = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.14, 0.04),
        chassisTrimMat.clone(),
      );
      simTray.userData.finishRole = "trim";
      simTray.position.set(-0.34, -0.02, 0.02);
      usbGrp.add(simTray);
      registerPart("usbport", usbGrp, [0, -0.84, -0.02], [0, -0.96, -0.34]);

      // 8. Back Glass Shell & Armor Aluminum Frame
      const backGrp = new THREE.Group();
      const backShell = new THREE.Mesh(
        new THREE.BoxGeometry(phoneW, phoneH, 0.045),
        chassisMetalMat.clone(),
      );
      backShell.userData.finishRole = "body";
      backGrp.add(backShell);
      const rimFrame = new THREE.Mesh(
        new THREE.BoxGeometry(phoneW + 0.03, phoneH + 0.03, 0.026),
        chassisTrimMat.clone(),
      );
      rimFrame.userData.finishRole = "trim";
      rimFrame.position.z = 0.02;
      backGrp.add(rimFrame);
      const backGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.56, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x7b2cff, emissiveIntensity: 1.0 }),
      );
      backGlow.rotation.y = Math.PI;
      backGlow.position.set(0, -0.68, -0.025);
      backGrp.add(backGlow);
      registerPart("backglass", backGrp, [0, 0, -0.14], [0, 0, -1.28]);
    } else if (deviceId === "chair") {
      // =========================================================================
      // 9. WAVELORD GAMING CHAIR (10 Explodable Parts, Black Denim + Dual W Logo)
      //    Engineered from modern flagship ergonomic specs (zero third-party logos)
      // =========================================================================
      const denimTex = makeDenimFabricTexture(renderer);
      const stitchTex = makeCyberStitchTexture(renderer);
      const wDecalTex = makeTransparentWDecalTexture(renderer);

      const denimMat = new THREE.MeshStandardMaterial({
        map: denimTex,
        color: 0xffffff,
        roughness: 0.92,
        metalness: 0.05,
      });
      const denimDarkMat = new THREE.MeshStandardMaterial({
        map: denimTex,
        color: 0xc2cbd8,
        roughness: 0.94,
        metalness: 0.04,
      });
      const stitchMat = new THREE.MeshStandardMaterial({
        map: stitchTex,
        emissiveMap: stitchTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.45,
        roughness: 0.6,
      });
      const aluminumMat = new THREE.MeshStandardMaterial({
        color: 0x3b4456,
        roughness: 0.32,
        metalness: 0.85,
      });
      const steelBlackMat = new THREE.MeshStandardMaterial({
        color: 0x161a24,
        roughness: 0.45,
        metalness: 0.72,
      });
      const chromeMat = new THREE.MeshStandardMaterial({
        color: 0xd0d8e4,
        roughness: 0.16,
        metalness: 0.95,
      });
      const wDecalMat = new THREE.MeshBasicMaterial({
        map: wDecalTex,
        transparent: true,
        alphaTest: 0.03,
        depthWrite: false,
      });

      // 1. Magnetic Memory Foam Headrest Pillow (with small official W centered)
      const hrGrp = new THREE.Group();
      const pillowShape = new THREE.Shape();
      pillowShape.moveTo(-0.27, -0.1);
      pillowShape.quadraticCurveTo(0, -0.13, 0.27, -0.1);
      pillowShape.quadraticCurveTo(0.32, 0, 0.27, 0.1);
      pillowShape.quadraticCurveTo(0, 0.13, -0.27, 0.1);
      pillowShape.quadraticCurveTo(-0.32, 0, -0.27, -0.1);
      const pillowGeo = new THREE.ExtrudeGeometry(pillowShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelSegments: lowDetail ? 2 : 5,
        bevelSize: 0.035,
        bevelThickness: 0.04,
      });
      pillowGeo.center();
      hrGrp.add(new THREE.Mesh(pillowGeo, denimMat));
      // Small centered official W stitched onto pillow front
      const hrW = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.19), wDecalMat);
      hrW.position.set(0, 0, 0.098);
      hrW.userData.isDecal = true;
      hrGrp.add(hrW);
      // Gradient stitch rim on pillow
      const hrTrim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.016, 0.016), stitchMat);
      hrTrim.position.set(0, 0.118, 0.068);
      hrGrp.add(hrTrim);
      // Rear neodymium magnets hint
      for (const mx of [-0.14, 0.14]) {
        const mag = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 0.02, 12),
          chromeMat,
        );
        mag.rotation.x = Math.PI / 2;
        mag.position.set(mx, 0, -0.092);
        hrGrp.add(mag);
      }
      registerPart("headrest", hrGrp, [0, 1.48, -0.24], [0, 2.02, 0.26]);

      // 2. Neck Contour Bolster
      const neckGrp = new THREE.Group();
      const bolster = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.085, 0.34, lowDetail ? 4 : 8, radialSeg),
        denimDarkMat,
      );
      bolster.rotation.z = Math.PI / 2;
      bolster.scale.set(1, 0.85, 0.82);
      neckGrp.add(bolster);
      const neckBand = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.014, 0.016), stitchMat);
      neckBand.position.set(0, 0.055, 0.064);
      neckGrp.add(neckBand);
      registerPart("neckpillow", neckGrp, [0, 1.24, -0.28], [0, 1.56, 0.14]);

      // 3. Tall Winged Backrest Shell + Cold-Cure Foam + Black Denim + Large W (front & back!)
      const backGrp = new THREE.Group();
      const backShape = new THREE.Shape();
      backShape.moveTo(-0.42, -0.68);
      backShape.lineTo(0.42, -0.68);
      backShape.quadraticCurveTo(0.54, -0.35, 0.56, 0.1);
      backShape.quadraticCurveTo(0.57, 0.38, 0.34, 0.62);
      backShape.quadraticCurveTo(0.24, 0.72, 0, 0.72);
      backShape.quadraticCurveTo(-0.24, 0.72, -0.34, 0.62);
      backShape.quadraticCurveTo(-0.57, 0.38, -0.56, 0.1);
      backShape.quadraticCurveTo(-0.54, -0.35, -0.42, -0.68);
      const backGeo = new THREE.ExtrudeGeometry(backShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelSegments: lowDetail ? 2 : 4,
        bevelSize: 0.032,
        bevelThickness: 0.036,
      });
      backGeo.center();
      backGrp.add(new THREE.Mesh(backGeo, denimMat));

      // Angled side shoulder bolsters
      for (const sx of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.78, 0.16), denimDarkMat);
        wing.position.set(sx * 0.48, -0.04, 0.085);
        wing.rotation.y = sx * -0.42;
        wing.rotation.z = sx * -0.1;
        backGrp.add(wing);

        // Cyan -> Purple -> Magenta gradient stitched piping edge
        const pipe = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.82, 0.022), stitchMat);
        pipe.position.set(sx * 0.44, -0.04, 0.155);
        pipe.rotation.z = sx * -0.1;
        backGrp.add(pipe);
      }

      // Large official W logo centered on FRONT backrest (where center emblem sits)
      const backWFront = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), wDecalMat);
      backWFront.position.set(0, 0.08, 0.114);
      backWFront.userData.isDecal = true;
      backGrp.add(backWFront);

      // Large official W logo centered on REAR backrest too so orbiting shows branding cleanly
      const backWBack = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), wDecalMat);
      backWBack.rotation.y = Math.PI;
      backWBack.position.set(0, 0.1, -0.114);
      backWBack.userData.isDecal = true;
      backGrp.add(backWBack);

      // Exposed top shoulder belt cutout accent strip
      const topStitch = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.02, 0.02), stitchMat);
      topStitch.position.set(0, 0.65, 0.106);
      backGrp.add(topStitch);
      registerPart("backrest", backGrp, [0, 0.76, -0.42], [0, 0.88, -0.82]);

      // 4. Built-In 4-Way Adjustable Lumbar Lattice + Dual Side Dials
      const lumbarGrp = new THREE.Group();
      const lFrame = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.045), steelBlackMat);
      lumbarGrp.add(lFrame);
      for (let i = -2; i <= 2; i++) {
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.032, 0.062),
          new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.48 }),
        );
        rib.position.set(0, i * 0.062, 0.02);
        lumbarGrp.add(rib);
      }
      for (const sx of [-1, 1]) {
        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.06, 16), aluminumMat);
        knob.rotation.z = Math.PI / 2;
        knob.position.set(sx * 0.38, 0, -0.02);
        lumbarGrp.add(knob);
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.04, 0.068, 12),
          new THREE.MeshStandardMaterial({ color: 0x7b2cff, emissive: 0x7b2cff, emissiveIntensity: 0.65 }),
        );
        cap.rotation.z = Math.PI / 2;
        cap.position.set(sx * 0.38, 0, -0.02);
        lumbarGrp.add(cap);
      }
      registerPart("lumbar", lumbarGrp, [0, 0.38, -0.34], [0, 0.38, -0.3]);

      // 5. Full-Metal 4D Armrests (Left + Right T-Posts & Magnetic Pads)
      const armGrp = new THREE.Group();
      for (const sx of [-1, 1]) {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.14), steelBlackMat);
        bracket.position.set(sx * 0.48, -0.18, 0);
        armGrp.add(bracket);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.46, 0.085), aluminumMat);
        post.position.set(sx * 0.61, 0.05, 0);
        armGrp.add(post);
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(0.17, 0.055, 0.46),
          new THREE.MeshStandardMaterial({ color: 0x181c26, roughness: 0.62, metalness: 0.15 }),
        );
        pad.position.set(sx * 0.61, 0.3, 0.03);
        armGrp.add(pad);
        const btn = new THREE.Mesh(
          new THREE.BoxGeometry(0.032, 0.028, 0.09),
          new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.7 }),
        );
        btn.position.set(sx * 0.69, 0.25, 0.08);
        armGrp.add(btn);
      }
      registerPart("armrests", armGrp, [0, 0.14, 0.08], [0, 0.24, 0.16]);

      // 6. Wide Flat-Flared Cold-Cure Seat Cushion + Denim + Welded Steel Frame
      const seatGrp = new THREE.Group();
      const seatShape = new THREE.Shape();
      seatShape.moveTo(-0.46, -0.44);
      seatShape.lineTo(0.46, -0.44);
      seatShape.quadraticCurveTo(0.54, 0, 0.48, 0.44);
      seatShape.quadraticCurveTo(0, 0.48, -0.48, 0.44);
      seatShape.quadraticCurveTo(-0.54, 0, -0.46, -0.44);
      const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
        depth: 0.15,
        bevelEnabled: true,
        bevelSegments: lowDetail ? 2 : 4,
        bevelSize: 0.03,
        bevelThickness: 0.035,
      });
      seatGeo.rotateX(Math.PI / 2);
      seatGeo.center();
      seatGrp.add(new THREE.Mesh(seatGeo, denimMat));
      // Subtle side seat bolsters
      for (const sx of [-1, 1]) {
        const sb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.82), denimDarkMat);
        sb.position.set(sx * 0.46, 0.09, 0.02);
        sb.rotation.z = sx * 0.25;
        seatGrp.add(sb);
        const sPipe = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.02, 0.82), stitchMat);
        sPipe.position.set(sx * 0.42, 0.116, 0.02);
        seatGrp.add(sPipe);
      }
      // Front edge neon-stitch band
      const frontPipe = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.022, 0.022), stitchMat);
      frontPipe.position.set(0, 0.075, 0.45);
      seatGrp.add(frontPipe);
      // Welded steel seat chassis bar frame underneath
      const steelSub = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.032, 0.66), steelBlackMat);
      steelSub.position.set(0, -0.115, 0);
      seatGrp.add(steelSub);
      registerPart("seat", seatGrp, [0, -0.02, 0.06], [0, -0.04, 0.1]);

      // 7. Heavy-Duty Multi-Tilt "Frog" Mechanism + Tension Knob + Lock & Recline Levers
      const tiltGrp = new THREE.Group();
      tiltGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.42), steelBlackMat));
      const tensionCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.16, 14), aluminumMat);
      tensionCyl.position.set(0, -0.1, 0.12);
      tiltGrp.add(tensionCyl);
      for (const sx of [-1, 1]) {
        const paddleRod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 8), chromeMat);
        paddleRod.rotation.z = Math.PI / 2;
        paddleRod.position.set(sx * 0.38, 0.01, -0.06);
        tiltGrp.add(paddleRod);
        const paddle = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.022, 0.09),
          new THREE.MeshStandardMaterial({ color: sx > 0 ? 0x00f0ff : 0xff2d95, roughness: 0.4 }),
        );
        paddle.position.set(sx * 0.56, 0.01, -0.06);
        tiltGrp.add(paddle);
      }
      // Side ratchet recline lever
      const recLever = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.075), aluminumMat);
      recLever.position.set(0.56, 0.22, -0.34);
      recLever.rotation.x = 0.25;
      tiltGrp.add(recLever);
      registerPart("tilt", tiltGrp, [0, -0.24, 0.02], [0, -0.44, 0.02]);

      // 8. Class 4 Hydraulic Gas Lift Cylinder
      const gasGrp = new THREE.Group();
      const outerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.36, radialSeg), steelBlackMat);
      outerTube.position.y = -0.12;
      gasGrp.add(outerTube);
      const innerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.38, radialSeg), chromeMat);
      innerShaft.position.y = 0.1;
      gasGrp.add(innerShaft);
      const specBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.035, radialSeg),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.85 }),
      );
      specBand.position.y = -0.04;
      gasGrp.add(specBand);
      registerPart("gaslift", gasGrp, [0, -0.58, 0], [0, -0.82, 0]);

      // 9. Reinforced 5-Star ADC12 Aluminum Alloy Base
      const baseGrp = new THREE.Group();
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.14, radialSeg), aluminumMat);
      baseGrp.add(hub);
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const spokeGrp = new THREE.Group();
        spokeGrp.rotation.y = ang;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.68), aluminumMat);
        arm.position.set(0, -0.03, 0.34);
        arm.rotation.x = 0.1;
        spokeGrp.add(arm);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.075, 14), steelBlackMat);
        cap.position.set(0, -0.06, 0.66);
        spokeGrp.add(cap);
        baseGrp.add(spokeGrp);
      }
      registerPart("base", baseGrp, [0, -0.94, 0], [0, -1.26, 0]);

      // 10. 5× 60mm Floor-Safe PU-Coated Dual-Wheel Casters
      const castersGrp = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const cx = Math.sin(ang) * 0.66;
        const cz = Math.cos(ang) * 0.66;
        const cg = new THREE.Group();
        cg.position.set(cx, 0, cz);
        cg.rotation.y = ang;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 10), chromeMat);
        stem.position.y = 0.065;
        cg.add(stem);
        for (const wx of [-0.042, 0.042]) {
          const wheel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.075, 0.075, 0.036, 18),
            new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.72 }),
          );
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, -0.02, 0);
          cg.add(wheel);
          const hubRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.038, 0.008, 6, 16),
            new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 0.55 }),
          );
          hubRing.rotation.y = Math.PI / 2;
          hubRing.position.set(wx + (wx > 0 ? 0.02 : -0.02), -0.02, 0);
          cg.add(hubRing);
        }
        castersGrp.add(cg);
      }
      registerPart("casters", castersGrp, [0, -1.12, 0], [0, -1.64, 0]);
    } else {
      buildExtraDevice(deviceId as ExtraDevice3DId, {
        registerPart,
        lowDetail,
        radialSeg,
        ringSeg,
      });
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

    // Break It Mode visual handler (dims removed part & pulses warning glow on remainder)
    applyBrokenFnRef.current = (isBroken: boolean) => {
      const targetPartId = BREAK_IT_SCENARIOS[deviceId]?.partId;
      partsMap.forEach((entry, pid) => {
        if (pid === targetPartId) {
          entry.group.visible = !isBroken;
        }
        for (const m of entry.meshes) {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (!mat || !("emissive" in mat)) continue;
          if (isBroken && pid !== targetPartId) {
            const effect = BREAK_IT_SCENARIOS[deviceId]?.effectType;
            mat.emissive.setHex(effect === "blackout" ? 0x000000 : effect === "overheat" ? 0xff2222 : 0xff6600);
            mat.emissiveIntensity = effect === "blackout" ? 0 : 0.32;
          } else if (selectedIdRef.current !== pid) {
            mat.emissive.setHex((m.userData.origEmissive as number) ?? 0x000000);
            mat.emissiveIntensity = (m.userData.origEmissiveIntensity as number) ?? 1;
          }
        }
      });
      pedestalRim.material.color.setHex(isBroken ? 0xff2244 : 0x00f0ff);
      pedestalRim.material.emissive.setHex(isBroken ? 0xff2244 : 0x00f0ff);
    };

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

    // CRITICAL: Page Scroll Wins by Default on Trackpad / Mouse!
    // When zoomMode is false (default):
    // - If CTRL / CMD is pressed: zoom the model by ~9-10% per notch and preventDefault
    // - Otherwise: DO NOT preventDefault! Allow smooth webpage scrolling over the 3D model!
    const onCanvasWheel = (e: WheelEvent) => {
      if (zoomModeRef.current) {
        updateZoomPercentState();
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 0.91 : 1.1;
        zoomCameraByFactor(factor);
      }
    };

    let initialPinchDist: number | null = null;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        initialPinchDist = Math.hypot(dx, dy);
      } else {
        initialPinchDist = null;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && initialPinchDist !== null) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const curDist = Math.hypot(dx, dy);
        if (curDist > 5 && initialPinchDist > 5) {
          const ratio = initialPinchDist / curDist;
          const factor = 1 + (ratio - 1) * 0.45;
          zoomCameraByFactor(factor);
          initialPinchDist = curDist;
        }
      }
    };

    const onTouchEnd = () => {
      initialPinchDist = null;
    };

    const onDblClick = () => {
      camera.position.copy(defaultPos);
      controls.target.copy(defaultTarget);
      controls.update();
      setZoomPercent(100);
    };

    renderer.domElement.addEventListener("wheel", onCanvasWheel, { passive: false });
    renderer.domElement.addEventListener("touchstart", onTouchStart, { passive: true });
    renderer.domElement.addEventListener("touchmove", onTouchMove, { passive: false });
    renderer.domElement.addEventListener("touchend", onTouchEnd, { passive: true });
    renderer.domElement.addEventListener("dblclick", onDblClick);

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

          const layout = layoutClampedLabels(inputs, w, h, {
            top: isMobile ? 44 : 40,
            bottom: isMobile ? 44 : 40,
            left: 16,
            right: 16,
            minSpacing: 44,
          });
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
      renderer.domElement.removeEventListener("wheel", onCanvasWheel);
      renderer.domElement.removeEventListener("touchstart", onTouchStart);
      renderer.domElement.removeEventListener("touchmove", onTouchMove);
      renderer.domElement.removeEventListener("touchend", onTouchEnd);
      renderer.domElement.removeEventListener("dblclick", onDblClick);
      controls.dispose();
      controlsRef.current = null;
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
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {isSpeechSupported() && (
              <button
                type="button"
                className={speaking ? "purple" : "ghost"}
                onClick={() => {
                  if (speaking) {
                    stopSpeaking();
                    setSpeaking(false);
                  } else {
                    const text = `${selectedPart.levelTitles[level]}. ${selectedPart[level]} What breaks: ${selectedPart.whatBreaks}`;
                    setSpeaking(true);
                    speakText(text, () => setSpeaking(false));
                  }
                }}
                style={{ minHeight: isMobile ? 44 : 32, padding: "4px 10px", fontSize: 12 }}
                title="Read part aloud"
              >
                {speaking ? "⏹ Stop" : "🔊 Read"}
              </button>
            )}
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
        {/* 3D Canvas Viewport Card (Flex Column: Unobstructed Canvas Zone + Permanent Docked Controls) */}
        <div
          ref={viewerCardRef}
          className="card"
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            borderRadius: isFullscreen ? 0 : 18,
            overflow: "hidden",
            border: zoomMode ? "2px solid #00F0FF" : "1px solid rgba(0, 240, 255, 0.38)",
            background: "#050510",
            boxShadow: zoomMode
              ? "0 0 28px rgba(0, 240, 255, 0.45), 0 14px 44px rgba(0,0,0,0.85)"
              : "0 14px 44px rgba(0,0,0,0.65)",
            transition: "border-color 0.2s ease, box-shadow 0.2s ease",
            ...(isFullscreen
              ? {
                  position: "fixed",
                  inset: 0,
                  zIndex: 99999,
                  height: "100vh",
                  width: "100vw",
                }
              : {}),
          }}
        >
          {/* Canvas Overlay Zone: mountRef, SVG lines, and clamped labels share identical (0,0,w,h) */}
          <div
            style={{
              position: "relative",
              width: "100%",
              height: isFullscreen
                ? "calc(100vh - 128px)"
                : isMobile
                  ? "clamp(380px, 55vh, 560px)"
                  : "clamp(520px, 68vh, 75vh)",
              minHeight: isMobile ? "55vh" : "65vh",
              overflow: "hidden",
              touchAction: zoomMode ? "none" : "pan-y",
            }}
          >
            <div
              ref={mountRef}
              style={{
                position: "absolute",
                inset: 0,
                touchAction: zoomMode ? "none" : "pan-y",
              }}
            />

            {/* Official W logo watermark — true transparent, opacity 1, drop-shadow glow only */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                zIndex: 47,
                background: "transparent",
                opacity: 1,
                pointerEvents: "none",
              }}
            >
              <WaveLogo size={30} />
            </div>

            {/* Zoom Mode Active Banner */}
            {zoomMode && (
              <div
                style={{
                  position: "absolute",
                  top: 10,
                  left: 12,
                  right: 50,
                  zIndex: 56,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  padding: "6px 12px",
                  borderRadius: 10,
                  background: "rgba(5, 5, 20, 0.94)",
                  border: "1.5px solid #00F0FF",
                  boxShadow: "0 0 18px rgba(0, 240, 255, 0.4)",
                  color: "#E8F6FF",
                  fontSize: isMobile ? 11.5 : 12.5,
                  fontWeight: 700,
                }}
              >
                <span>🔍 3D Zoom Mode ON — Scroll to Zoom | Tap X or press ESC to exit</span>
                <button
                  type="button"
                  onClick={toggleZoomMode}
                  style={{
                    minHeight: 26,
                    padding: "2px 8px",
                    fontSize: 11,
                    borderRadius: 6,
                    background: "#00F0FF",
                    color: "#050510",
                    border: "none",
                    fontWeight: 800,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  ✕ Exit Zoom
                </button>
              </div>
            )}

            {/* Dismissible Hint Overlay */}
            {showHint && !zoomMode && (
              <div
                style={{
                  position: "absolute",
                  bottom: 12,
                  left: 12,
                  right: 12,
                  zIndex: 54,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 8,
                  padding: "8px 12px",
                  borderRadius: 10,
                  background: "rgba(5, 5, 16, 0.95)",
                  border: "1px solid rgba(0, 240, 255, 0.5)",
                  boxShadow: "0 4px 16px rgba(0,0,0,0.7)",
                  color: "#C2EAFF",
                  fontSize: isMobile ? 11 : 12,
                }}
              >
                <span>
                  💡 <strong>Trackpad / Mouse:</strong> Scroll = Move Page • CTRL + Scroll = Zoom Model • Drag = Rotate • Double-click = Reset
                </span>
                <button
                  type="button"
                  className="ghost"
                  onClick={dismissHint}
                  style={{
                    minHeight: 26,
                    padding: "2px 10px",
                    fontSize: 11,
                    borderColor: "rgba(0, 240, 255, 0.7)",
                    color: "#00F0FF",
                    fontWeight: 700,
                    borderRadius: 6,
                  }}
                >
                  Got It ✓
                </button>
              </div>
            )}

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

          </div>

          {/* Permanent Visible Docked Controls Footer */}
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
            {isMobile ? (
              <>
                {/* Row 1: Full-width Disassemble / Assemble */}
                <button
                  type="button"
                  className={isExploded ? "gold" : "primary"}
                  style={{ width: "100%", minHeight: 46, fontSize: 14, padding: "8px 14px", fontWeight: 800 }}
                  onClick={() => setExplodeTarget(isExploded ? 0 : 1)}
                >
                  {isExploded ? "🧩 Assemble Back Together" : "💥 Disassemble (Explode)"}
                </button>

                {/* Row 2: Break It Mode Trigger */}
                <button
                  type="button"
                  className={brokenMode ? "gold" : "ghost"}
                  style={{
                    width: "100%",
                    minHeight: 44,
                    fontSize: 13,
                    fontWeight: 800,
                    borderColor: brokenMode ? "#22C55E" : "rgba(255, 59, 92, 0.65)",
                    color: brokenMode ? "#0B1018" : "#FF8FA3",
                    background: brokenMode ? "#4ADE80" : "rgba(255, 34, 68, 0.14)",
                  }}
                  onClick={() => {
                    const next = !brokenMode;
                    setBrokenMode(next);
                    if (next) {
                      setExplodeTarget(0.8);
                      emitXPToasts(recordBreakItTested(deviceId));
                    }
                  }}
                >
                  {brokenMode ? "✅ Fix It — Restore Part" : `⚡ Break It: ${breakScenario.actionLabel}`}
                </button>

                {/* Row 3: 3D Camera Controls: Rotate Left/Right, Zoom In/Out, Fullscreen */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6 }}>
                  <button
                    type="button"
                    className="ghost"
                    style={{ minHeight: 44, padding: "4px 6px", fontSize: 12, fontWeight: 700 }}
                    onClick={() => rotateCameraHorizontalRef.current?.(-Math.PI / 8)}
                    title="Rotate Left"
                  >
                    ↺ Left
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    style={{ minHeight: 44, padding: "4px 6px", fontSize: 12, fontWeight: 700 }}
                    onClick={() => rotateCameraHorizontalRef.current?.(Math.PI / 8)}
                    title="Rotate Right"
                  >
                    ↻ Right
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    style={{ minHeight: 44, padding: "4px 6px", fontSize: 12, fontWeight: 700 }}
                    onClick={() => zoomCameraFnRef.current?.(0.88)}
                    title="Zoom In"
                  >
                    + In
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    style={{ minHeight: 44, padding: "4px 6px", fontSize: 12, fontWeight: 700 }}
                    onClick={() => zoomCameraFnRef.current?.(1.14)}
                    title="Zoom Out"
                  >
                    - Out
                  </button>
                  <button
                    type="button"
                    className={isFullscreen ? "gold" : "ghost"}
                    style={{ minHeight: 44, padding: "4px 6px", fontSize: 12, fontWeight: 700 }}
                    onClick={toggleFullscreen}
                    title="Toggle Fullscreen"
                  >
                    {isFullscreen ? "🗗 Exit" : "⛶ Full"}
                  </button>
                </div>

                {/* Row 4: Toggles: Zoom Mode, Auto-Rotate, Labels, Reset View */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  <button
                    type="button"
                    className={zoomMode ? "primary" : "ghost"}
                    style={{
                      minHeight: 44,
                      fontSize: 12,
                      fontWeight: 700,
                      borderColor: zoomMode ? "#00F0FF" : undefined,
                      boxShadow: zoomMode ? "0 0 10px rgba(0,240,255,0.4)" : undefined,
                    }}
                    onClick={toggleZoomMode}
                  >
                    {zoomMode ? "🔍 Zoom: ON" : "🔍 Zoom Mode"}
                  </button>
                  <button
                    type="button"
                    className={autoRotate ? "purple" : "ghost"}
                    style={{ minHeight: 44, fontSize: 12 }}
                    onClick={() => setAutoRotate((v) => !v)}
                  >
                    {autoRotate ? "Auto-Rotate: ON" : "Auto-Rotate: OFF"}
                  </button>
                  <button
                    type="button"
                    className={showLabels ? "primary" : "ghost"}
                    style={{ minHeight: 44, fontSize: 12, fontWeight: 800 }}
                    onClick={toggleShowLabels}
                    aria-pressed={showLabels}
                  >
                    {showLabels ? "Labels: ON" : "Labels: OFF"}
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    style={{ minHeight: 44, fontSize: 12 }}
                    onClick={() => resetAllFnRef.current?.()}
                  >
                    Reset View
                  </button>
                </div>

                {/* Row 5: Dual Sliders with 28px thumbs */}
                <div style={{ display: "grid", gap: 8 }}>
                  <label
                    style={{
                      display: "grid",
                      gap: 4,
                      fontSize: 12,
                      color: "#B9CDE6",
                      width: "100%",
                    }}
                  >
                    <span style={{ fontWeight: 700 }}>
                      Explode {Math.round(explodeTarget * 100)}%
                    </span>
                    <input
                      type="range"
                      className="vr-explode-slider"
                      style={{ width: "100%" }}
                      min={0}
                      max={100}
                      value={Math.round(explodeTarget * 100)}
                      onChange={(e) => setExplodeTarget(Number(e.target.value) / 100)}
                    />
                  </label>

                  <label
                    style={{
                      display: "grid",
                      gap: 4,
                      fontSize: 12,
                      color: "#B9CDE6",
                      width: "100%",
                    }}
                  >
                    <span style={{ fontWeight: 700 }}>
                      3D Zoom {zoomPercent}% <small style={{ color: "var(--muted)" }}>(Works in Page Scroll)</small>
                    </span>
                    <input
                      type="range"
                      className="vr-zoom-slider"
                      style={{ width: "100%" }}
                      min={40}
                      max={220}
                      value={zoomPercent}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setZoomPercent(val);
                        zoomCameraToPercentRef.current?.(val);
                      }}
                    />
                  </label>
                </div>

                {/* Row 6: Finishes / CPU Profile / Mobile Labels / Hint Toggle */}
                {(deviceId === "cpu" ||
                  deviceId === "laptop" ||
                  deviceId === "headphones" ||
                  deviceId === "speakers" ||
                  deviceId === "phone" ||
                  (showLabels && !isAssembledMode && device.parts.length > 5) ||
                  !showHint) && (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    {deviceId === "cpu" && (
                      <>
                        <button
                          type="button"
                          className={powerProfile === "u-series" ? "success" : "ghost"}
                          style={{ flex: 1, minHeight: 40, fontSize: 11.5, padding: "4px 8px" }}
                          onClick={() => setPowerProfile("u-series")}
                        >
                          U-Series (15W)
                        </button>
                        <button
                          type="button"
                          className={powerProfile === "h-series" ? "purple" : "ghost"}
                          style={{ flex: 1, minHeight: 40, fontSize: 11.5, padding: "4px 8px" }}
                          onClick={() => setPowerProfile("h-series")}
                        >
                          H/HX (Hot)
                        </button>
                      </>
                    )}
                    {(deviceId === "laptop" || deviceId === "cpu" || deviceId === "headphones" || deviceId === "speakers" || deviceId === "phone") && (
                      <>
                        <button
                          type="button"
                          className={finish === "gold" ? "gold" : "ghost"}
                          style={{ flex: 1, minHeight: 40, fontSize: 12, padding: "4px 8px" }}
                          onClick={() => setFinish("gold")}
                        >
                          Gold
                        </button>
                        <button
                          type="button"
                          className={finish === "silver" ? "primary" : "ghost"}
                          style={{ flex: 1, minHeight: 40, fontSize: 12, padding: "4px 8px" }}
                          onClick={() => setFinish("silver")}
                        >
                          Silver
                        </button>
                      </>
                    )}
                    {showLabels && !isAssembledMode && device.parts.length > 5 && (
                      <button
                        type="button"
                        className={showAllMobileLabels ? "gold" : "ghost"}
                        style={{ flex: 1, minHeight: 40, fontSize: 12, padding: "4px 8px" }}
                        onClick={() => setShowAllMobileLabels((v) => !v)}
                      >
                        {showAllMobileLabels ? "All Labels" : `Show All (${device.parts.length})`}
                      </button>
                    )}
                    <button
                      type="button"
                      className="ghost"
                      style={{ minHeight: 40, fontSize: 11.5, padding: "4px 10px" }}
                      onClick={toggleHint}
                      title="Show Controls Guide"
                    >
                      💡 Hint
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Desktop & Tablet: Permanent Visible Control Bar */}
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="button"
                    className={isExploded ? "gold" : "primary"}
                    style={{ minHeight: 36, fontSize: 12, padding: "6px 14px" }}
                    onClick={() => setExplodeTarget(isExploded ? 0 : 1)}
                  >
                    {isExploded ? "🧩 Assemble Back Together" : "💥 Disassemble (Explode)"}
                  </button>

                  <button
                    type="button"
                    className={brokenMode ? "gold" : "ghost"}
                    style={{
                      minHeight: 36,
                      fontSize: 12,
                      fontWeight: 800,
                      padding: "6px 12px",
                      borderColor: brokenMode ? "#22C55E" : "rgba(255, 59, 92, 0.65)",
                      color: brokenMode ? "#0B1018" : "#FF8FA3",
                      background: brokenMode ? "#4ADE80" : "rgba(255, 34, 68, 0.14)",
                    }}
                    onClick={() => {
                      const next = !brokenMode;
                      setBrokenMode(next);
                      if (next) {
                        setExplodeTarget(0.8);
                        emitXPToasts(recordBreakItTested(deviceId));
                      }
                    }}
                  >
                    {brokenMode ? "✅ Fix It — Restore Part" : `⚡ Break It: ${breakScenario.actionLabel}`}
                  </button>

                  {/* 3D Navigation Controls */}
                  <button
                    type="button"
                    className="ghost"
                    style={{ minHeight: 34, fontSize: 11.5, padding: "4px 9px" }}
                    onClick={() => rotateCameraHorizontalRef.current?.(-Math.PI / 8)}
                    title="Rotate Camera Left"
                  >
                    ↺ Rotate Left
                  </button>

                  <button
                    type="button"
                    className="ghost"
                    style={{ minHeight: 34, fontSize: 11.5, padding: "4px 9px" }}
                    onClick={() => rotateCameraHorizontalRef.current?.(Math.PI / 8)}
                    title="Rotate Camera Right"
                  >
                    ↻ Rotate Right
                  </button>

                  <button
                    type="button"
                    className="ghost"
                    style={{ minHeight: 34, fontSize: 11.5, padding: "4px 9px" }}
                    onClick={() => zoomCameraFnRef.current?.(0.88)}
                    title="Zoom Camera In"
                  >
                    + Zoom In
                  </button>

                  <button
                    type="button"
                    className="ghost"
                    style={{ minHeight: 34, fontSize: 11.5, padding: "4px 9px" }}
                    onClick={() => zoomCameraFnRef.current?.(1.14)}
                    title="Zoom Camera Out"
                  >
                    - Zoom Out
                  </button>

                  <button
                    type="button"
                    className="ghost"
                    style={{ minHeight: 34, fontSize: 11.5, padding: "4px 9px" }}
                    onClick={() => resetAllFnRef.current?.()}
                    title="Reset Camera & Explode View"
                  >
                    Reset View
                  </button>

                  <button
                    type="button"
                    className={isFullscreen ? "gold" : "ghost"}
                    style={{ minHeight: 34, fontSize: 11.5, padding: "4px 10px" }}
                    onClick={toggleFullscreen}
                    title="Toggle Fullscreen 3D View"
                  >
                    {isFullscreen ? "🗗 Exit Fullscreen" : "⛶ Fullscreen 3D"}
                  </button>

                  <button
                    type="button"
                    className={zoomMode ? "primary" : "ghost"}
                    style={{
                      minHeight: 34,
                      fontSize: 11.5,
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderColor: zoomMode ? "#00F0FF" : undefined,
                      boxShadow: zoomMode ? "0 0 12px rgba(0,240,255,0.4)" : undefined,
                    }}
                    onClick={toggleZoomMode}
                    title="Toggle Wheel Zoom Mode (when OFF, wheel scrolls webpage)"
                  >
                    {zoomMode ? "🔍 Zoom: ON" : "🔍 Zoom Mode"}
                  </button>

                  <button
                    type="button"
                    className={autoRotate ? "purple" : "ghost"}
                    style={{ minHeight: 34, fontSize: 11.5, padding: "4px 9px" }}
                    onClick={() => setAutoRotate((v) => !v)}
                  >
                    {autoRotate ? "Auto-Rotate: ON" : "Auto-Rotate: OFF"}
                  </button>

                  <button
                    type="button"
                    className={showLabels ? "primary" : "ghost"}
                    style={{ minHeight: 36, fontSize: 12, fontWeight: 800, padding: "5px 12px" }}
                    onClick={toggleShowLabels}
                    aria-pressed={showLabels}
                  >
                    {showLabels ? "Labels: ON" : "Labels: OFF"}
                  </button>

                  <button
                    type="button"
                    className="ghost"
                    style={{ minHeight: 34, fontSize: 11.5, padding: "4px 9px" }}
                    onClick={toggleHint}
                    title="Show / Hide Trackpad Controls Guide"
                  >
                    💡 Hint
                  </button>

                  {deviceId === "cpu" && (
                    <>
                      <button
                        type="button"
                        className={powerProfile === "u-series" ? "success" : "ghost"}
                        style={{ minHeight: 34, fontSize: 11.5, padding: "4px 9px" }}
                        onClick={() => setPowerProfile("u-series")}
                      >
                        U-Series (15W Cool)
                      </button>
                      <button
                        type="button"
                        className={powerProfile === "h-series" ? "purple" : "ghost"}
                        style={{ minHeight: 34, fontSize: 11.5, padding: "4px 9px" }}
                        onClick={() => setPowerProfile("h-series")}
                      >
                        H/HX (Hot & Loud)
                      </button>
                    </>
                  )}

                  {(deviceId === "laptop" || deviceId === "cpu" || deviceId === "headphones" || deviceId === "speakers" || deviceId === "phone") && (
                    <>
                      <button
                        type="button"
                        className={finish === "gold" ? "gold" : "ghost"}
                        style={{ minHeight: 34, fontSize: 11.5, padding: "4px 9px" }}
                        onClick={() => setFinish("gold")}
                      >
                        Gold
                      </button>
                      <button
                        type="button"
                        className={finish === "silver" ? "primary" : "ghost"}
                        style={{ minHeight: 34, fontSize: 11.5, padding: "4px 9px" }}
                        onClick={() => setFinish("silver")}
                      >
                        Silver
                      </button>
                    </>
                  )}
                </div>

                {/* Row 2: Dual Sliders Responsive Grid */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 16,
                    alignItems: "center",
                    marginTop: 4,
                  }}
                >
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
                    <span style={{ whiteSpace: "nowrap", fontWeight: 700, minWidth: 90 }}>
                      Explode {Math.round(explodeTarget * 100)}%
                    </span>
                    <input
                      type="range"
                      className="vr-explode-slider"
                      style={{ flex: 1 }}
                      min={0}
                      max={100}
                      value={Math.round(explodeTarget * 100)}
                      onChange={(e) => setExplodeTarget(Number(e.target.value) / 100)}
                    />
                  </label>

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
                    <span style={{ whiteSpace: "nowrap", fontWeight: 700, minWidth: 100 }}>
                      3D Zoom {zoomPercent}%
                    </span>
                    <input
                      type="range"
                      className="vr-zoom-slider"
                      style={{ flex: 1 }}
                      min={40}
                      max={220}
                      value={zoomPercent}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setZoomPercent(val);
                        zoomCameraToPercentRef.current?.(val);
                      }}
                    />
                    <small style={{ color: "var(--muted)", whiteSpace: "nowrap", fontSize: 11 }}>
                      (Page scroll safe)
                    </small>
                  </label>
                </div>
              </>
            )}
          </div>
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

      {/* Quick Part Selector List — Scrollable full-width 44px rows on mobile so no label is ever cut off */}
      <div
        className={isMobile ? "card vr-hud-panel" : undefined}
        style={
          isMobile
            ? {
                display: "grid",
                gap: 6,
                padding: 10,
                maxHeight: 240,
                overflowY: "auto",
                WebkitOverflowScrolling: "touch",
              }
            : { display: "flex", gap: 6, flexWrap: "wrap" }
        }
      >
        {isMobile && (
          <strong style={{ fontSize: 12, color: "#00F0FF", letterSpacing: "0.04em", textTransform: "uppercase" }}>
            Parts List ({device.parts.length}) — Tap to Inspect
          </strong>
        )}
        {device.parts.map((part, i) => (
          <button
            key={part.id}
            type="button"
            className={selectedId === part.id ? "gold" : "ghost"}
            onClick={() => setSelectedId(part.id)}
            style={
              isMobile
                ? {
                    width: "100%",
                    minHeight: 44,
                    justifyContent: "flex-start",
                    textAlign: "left",
                    fontSize: 13,
                    padding: "8px 12px",
                    whiteSpace: "normal",
                    lineHeight: 1.3,
                  }
                : { minHeight: 34, fontSize: 12, padding: "4px 10px" }
            }
          >
            {i + 1}. {part.shortLabel}
          </button>
        ))}
      </div>

      {/* Break It Mode Live Consequence Card */}
      {brokenMode && (
        <div
          className="card vr-hud-panel"
          style={{
            borderColor: "#FF3B5C",
            background: "linear-gradient(135deg, rgba(60, 8, 22, 0.94), rgba(14, 10, 26, 0.95))",
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  padding: "3px 8px",
                  borderRadius: 999,
                  background: "rgba(255, 59, 92, 0.25)",
                  color: "#FF9EB0",
                  border: "1px solid rgba(255, 59, 92, 0.55)",
                }}
              >
                {breakScenario.statusMetric}
              </span>
              <h3 style={{ margin: "6px 0 0", color: "#FFE4E8", fontSize: 16 }}>
                ⚠️ {breakScenario.symptomTitle}
              </h3>
            </div>
            <button
              type="button"
              style={{
                minHeight: 40,
                padding: "6px 16px",
                borderRadius: 10,
                fontWeight: 800,
                fontSize: 13,
                background: "#4ADE80",
                color: "#08120B",
                border: "none",
                cursor: "pointer",
              }}
              onClick={() => setBrokenMode(false)}
            >
              ✅ Fix It Now
            </button>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: "#FCE8EE", lineHeight: 1.45 }}>
            <strong>What happens:</strong> {breakScenario.whatHappens}
          </p>
          <p style={{ margin: 0, fontSize: 12.5, color: "#FDE68A", lineHeight: 1.45 }}>
            <strong>Real-life Trinidad lesson:</strong> {breakScenario.realLifeLesson}
          </p>
          <p style={{ margin: 0, fontSize: 12, color: "#A7F3D0" }}>
            <strong>Fix / Prevention:</strong> {breakScenario.fixTip}
          </p>
        </div>
      )}

      {/* Optional Lesson Banner */}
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
