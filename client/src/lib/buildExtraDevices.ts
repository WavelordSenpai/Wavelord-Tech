import * as THREE from "three";
import type { ExtraDevice3DId } from "../data/devices3dExtra";

export interface ExtraBuilderCtx {
  registerPart: (
    id: string,
    group: THREE.Group,
    base: [number, number, number],
    explode: [number, number, number]
  ) => void;
  lowDetail: boolean;
  radialSeg: number;
  ringSeg: number;
}

function box(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

function std(
  color: number,
  roughness = 0.5,
  metalness = 0.15,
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

function makeScreenTexture(title: string, subtitle: string, accent = "#00F0FF"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, "#050714");
  grad.addColorStop(0.5, "#111633");
  grad.addColorStop(1, "#1e0a36");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 484, 292);

  ctx.fillStyle = accent;
  ctx.font = "bold 40px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, 256, 145);

  ctx.fillStyle = "#E2E8F0";
  ctx.font = "600 22px system-ui, sans-serif";
  ctx.fillText(subtitle, 256, 196);

  ctx.fillStyle = "rgba(0,240,255,0.18)";
  ctx.fillRect(116, 224, 280, 10);
  ctx.fillStyle = "#D946EF";
  ctx.fillRect(116, 224, 190, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildExtraDevice(deviceId: ExtraDevice3DId, ctx: ExtraBuilderCtx): void {
  const { registerPart, radialSeg, ringSeg } = ctx;

  // =========================================================================
  // 10. VR HEADSET — Meta Quest 3 (Researched: iFixit teardown)
  // =========================================================================
  if (deviceId === "vrheadset") {
    // 1. Front faceplate w/ 3 characteristic pill camera arrays
    const face = new THREE.Group();
    face.add(box(1.9, 0.92, 0.24, std(0xdde4ed, 0.42, 0.12)));
    face.add(box(1.94, 0.1, 0.08, std(0x00f0ff, 0.2, 0.4, 0x00f0ff, 0.45), 0, 0.47, 0));
    [-0.58, 0, 0.58].forEach((px, idx) => {
      const pill = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.11, 0.28, 6, Math.max(8, radialSeg / 2)),
        std(0x0c1018, 0.2, 0.6)
      );
      pill.position.set(px, 0.02, 0.12);
      face.add(pill);
      const lens1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14),
        std(idx === 1 ? 0x7b2cff : 0x00f0ff, 0.15, 0.85, idx === 1 ? 0x7b2cff : 0x00f0ff, 0.5)
      );
      lens1.rotation.x = Math.PI / 2;
      lens1.position.set(px, 0.11, 0.22);
      face.add(lens1);
      const lens2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 14), std(0x1f2937, 0.15, 0.9));
      lens2.rotation.x = Math.PI / 2;
      lens2.position.set(px, -0.09, 0.22);
      face.add(lens2);
    });
    registerPart("faceplate", face, [0, 0.05, 0.52], [0, 0.05, 1.48]);

    // 2. Two slim pancake lenses
    const lenses = new THREE.Group();
    [-0.44, 0.44].forEach((lx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.045, 10, Math.max(18, ringSeg / 2)),
        std(0x1e293b, 0.35, 0.6)
      );
      ring.position.set(lx, 0, 0);
      lenses.add(ring);
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.3, 0.04, Math.max(16, radialSeg)),
        new THREE.MeshPhysicalMaterial({
          color: 0x7dd3fc,
          transmission: 0.72,
          roughness: 0.08,
          metalness: 0.1,
          transparent: true,
          opacity: 0.85,
        })
      );
      glass.rotation.x = Math.PI / 2;
      glass.position.set(lx, 0, 0);
      lenses.add(glass);
    });
    registerPart("pancake", lenses, [0, 0.05, 0.25], [0, 0.05, 0.86]);

    // 3. Two canted fast-switch LCD panels (2064x2208 each)
    const displays = new THREE.Group();
    const eyeTex = makeScreenTexture("2064×2208", "120Hz LCD Eye", "#00F0FF");
    [-0.44, 0.44].forEach((dx, i) => {
      const panel = box(0.62, 0.64, 0.04, std(0x111827, 0.3, 0.5), dx, 0, 0);
      panel.rotation.y = i === 0 ? 0.12 : -0.12;
      const glow = box(
        0.56,
        0.58,
        0.01,
        new THREE.MeshStandardMaterial({ map: eyeTex, emissive: 0x00f0ff, emissiveIntensity: 0.35, emissiveMap: eyeTex }),
        dx,
        0,
        0.025
      );
      glow.rotation.y = panel.rotation.y;
      displays.add(panel, glow);
    });
    registerPart("displays", displays, [0, 0.05, 0.08], [0, 0.08, 0.32]);

    // 4. Mainboard (XR2 Gen 2 + shield + fan)
    const board = new THREE.Group();
    board.add(box(1.42, 0.46, 0.06, std(0x0f5132, 0.55, 0.25)));
    board.add(box(0.42, 0.26, 0.05, std(0x94a3b8, 0.25, 0.88), -0.25, 0, 0.05));
    board.add(box(0.32, 0.22, 0.04, std(0x1e293b, 0.35, 0.7), 0.34, 0.02, 0.05));
    const fan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.07, 16),
      std(0x0f172a, 0.4, 0.5, 0x7b2cff, 0.2)
    );
    fan.rotation.x = Math.PI / 2;
    fan.position.set(0.05, 0.14, 0.06);
    board.add(fan);
    registerPart("mainboard", board, [0, 0.22, -0.08], [0, 0.96, -0.18]);

    // 5. Curved 19.44 Wh battery
    const bat = new THREE.Group();
    bat.add(box(1.28, 0.38, 0.14, std(0x1e293b, 0.35, 0.4)));
    bat.add(box(0.95, 0.22, 0.015, std(0xf59e0b, 0.4, 0.3, 0xf59e0b, 0.25), 0, 0, 0.078));
    registerPart("battery", bat, [0, -0.24, -0.06], [0, -0.92, -0.12]);

    // 6. Side strap speakers
    const spk = new THREE.Group();
    [-1.02, 1.02].forEach((sx) => {
      spk.add(box(0.12, 0.26, 0.92, std(0xcbd5e1, 0.45, 0.15), sx, 0, -0.45));
      spk.add(box(0.04, 0.1, 0.32, std(0x0f172a, 0.5, 0.4, 0x00f0ff, 0.35), sx * 0.94, 0, -0.35));
    });
    registerPart("speakers", spk, [0, 0.05, -0.12], [0, 0.05, -0.45]);

    // 7. Facial cushion + rear Y-strap
    const strap = new THREE.Group();
    const cushion = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.13, 10, Math.max(20, ringSeg / 2)),
      std(0x1e2430, 0.85, 0.05)
    );
    cushion.scale.set(1.28, 0.65, 1);
    strap.add(cushion);
    const bandL = box(0.08, 0.22, 1.1, std(0xd8dee9, 0.8, 0.05), -0.82, 0.05, -0.55);
    const bandR = box(0.08, 0.22, 1.1, std(0xd8dee9, 0.8, 0.05), 0.82, 0.05, -0.55);
    const backPad = box(1.52, 0.34, 0.08, std(0x334155, 0.85, 0.05), 0, 0.05, -1.08);
    const topBand = box(0.18, 0.06, 1.15, std(0xd8dee9, 0.8, 0.05), 0, 0.52, -0.52);
    strap.add(bandL, bandR, backPad, topBand);
    registerPart("strap", strap, [0, 0.05, -0.25], [0, 0.05, -1.35]);

    // 8. 2× Touch Plus Controllers
    const ctrls = new THREE.Group();
    [-1.15, 1.15].forEach((cx, i) => {
      const g = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.62, 12), std(0xe2e8f0, 0.45, 0.1));
      handle.rotation.z = i === 0 ? -0.25 : 0.25;
      handle.position.set(0, -0.18, 0);
      const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.09, 16), std(0x0f172a, 0.25, 0.45));
      topDisc.rotation.x = 0.55;
      topDisc.position.set(0, 0.15, 0.06);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.08, 12), std(0x00f0ff, 0.3, 0.4, 0x00f0ff, 0.4));
      stick.rotation.x = 0.55;
      stick.position.set(0, 0.21, 0.11);
      g.add(handle, topDisc, stick);
      g.position.set(cx, -0.68, 0.35);
      ctrls.add(g);
    });
    registerPart("controllers", ctrls, [0, -0.12, 0.15], [0, -0.45, 0.45]);
    return;
  }

  // =========================================================================
  // 11. TABLET — Samsung Galaxy Tab A9+ (11" 90Hz, SD695, 7,040mAh, Quad Spk)
  // =========================================================================
  if (deviceId === "tablet") {
    const tex = makeScreenTexture("11\" 90Hz", "Galaxy Tab A9+ • 7,040mAh", "#00F0FF");
    const screen = new THREE.Group();
    screen.add(box(2.58, 1.66, 0.05, std(0x0a0d14, 0.18, 0.6)));
    screen.add(
      box(
        2.36,
        1.46,
        0.015,
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0x00f0ff, emissiveMap: tex, emissiveIntensity: 0.32 }),
        0,
        0,
        0.03
      )
    );
    registerPart("screen", screen, [0, 0.05, 0.09], [0, 0.05, 1.38]);

    const bat = new THREE.Group();
    bat.add(box(1.55, 1.18, 0.075, std(0x1f2937, 0.35, 0.5)));
    bat.add(box(1.2, 0.45, 0.015, std(0xf59e0b, 0.35, 0.3, 0xf59e0b, 0.25), 0, 0, 0.044));
    registerPart("battery", bat, [-0.28, -0.05, 0.02], [-0.22, -0.08, 0.58]);

    const board = new THREE.Group();
    board.add(box(0.72, 1.18, 0.05, std(0x0f5132, 0.5, 0.25)));
    board.add(box(0.32, 0.32, 0.04, std(0x94a3b8, 0.25, 0.9), 0, 0.22, 0.04));
    board.add(box(0.28, 0.22, 0.04, std(0x7b2cff, 0.3, 0.6, 0x7b2cff, 0.25), 0, -0.2, 0.04));
    registerPart("mainboard", board, [0.78, 0.05, 0.01], [0.85, 0.08, 0.08]);

    const fcam = new THREE.Group();
    fcam.add(box(0.22, 0.14, 0.05, std(0x1e293b, 0.4, 0.6)));
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), std(0x38bdf8, 0.1, 0.9, 0x38bdf8, 0.5));
    fl.rotation.x = Math.PI / 2;
    fcam.add(fl);
    registerPart("frontcam", fcam, [0, 0.72, 0.04], [0, 1.18, 0.35]);

    const rcam = new THREE.Group();
    rcam.add(box(0.24, 0.32, 0.08, std(0x0f172a, 0.3, 0.7)));
    const rl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16), std(0x334155, 0.1, 0.95));
    rl.rotation.x = Math.PI / 2;
    rl.position.set(0, 0.02, -0.05);
    rcam.add(rl);
    registerPart("rearcam", rcam, [0.95, 0.5, -0.08], [1.18, 0.72, -0.78]);

    const spk = new THREE.Group();
    [
      [-1.14, 0.5],
      [-1.14, -0.5],
      [1.14, 0.5],
      [1.14, -0.5],
    ].forEach(([x, y]) => {
      spk.add(box(0.18, 0.38, 0.06, std(0x1e293b, 0.4, 0.5, 0x00f0ff, 0.2), x, y, 0));
    });
    registerPart("speakers", spk, [0, 0.05, 0], [0, 0.05, -0.35]);

    const ports = new THREE.Group();
    ports.add(box(0.76, 0.18, 0.05, std(0x0d6efd, 0.4, 0.4)));
    ports.add(box(0.18, 0.08, 0.09, std(0xcbd5e1, 0.25, 0.9), -0.15, -0.05, 0));
    const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12), std(0x94a3b8, 0.25, 0.9));
    jack.position.set(0.22, -0.06, 0);
    ports.add(jack);
    registerPart("ports", ports, [0, -0.74, 0.0], [0, -1.25, -0.18]);

    const back = new THREE.Group();
    back.add(box(2.62, 1.7, 0.055, std(0x64748b, 0.38, 0.78)));
    back.add(box(2.58, 0.03, 0.06, std(0x1e293b, 0.5, 0.4), 0, 0.7, 0));
    registerPart("backshell", back, [0, 0.05, -0.08], [0, 0.05, -1.32]);
    return;
  }

  // =========================================================================
  // 12. SMARTWATCH — Apple Watch SE 2 (S8 SiP, ~245–296mAh, Taptic, NO SpO2)
  // =========================================================================
  if (deviceId === "smartwatch") {
    const tex = makeScreenTexture("10:09", "S8 SiP • ~296mAh", "#00F0FF");
    const screen = new THREE.Group();
    screen.add(box(1.12, 1.34, 0.1, std(0x090d16, 0.12, 0.7)));
    screen.add(
      box(
        0.96,
        1.16,
        0.015,
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0x00f0ff, emissiveMap: tex, emissiveIntensity: 0.4 }),
        0,
        0,
        0.058
      )
    );
    registerPart("screen", screen, [0, 0.05, 0.26], [0, 0.05, 1.32]);

    const bat = new THREE.Group();
    bat.add(box(0.84, 0.62, 0.12, std(0x1f2937, 0.3, 0.5)));
    bat.add(box(0.65, 0.28, 0.02, std(0xf59e0b, 0.35, 0.3, 0xf59e0b, 0.28), 0, 0, 0.065));
    registerPart("battery", bat, [0, 0.2, 0.06], [0.22, 0.2, 0.72]);

    const board = new THREE.Group();
    board.add(box(0.82, 0.48, 0.12, std(0x27272a, 0.35, 0.7, 0x7b2cff, 0.25)));
    board.add(box(0.32, 0.24, 0.04, std(0x94a3b8, 0.2, 0.9), -0.18, 0, 0.07));
    registerPart("mainboard", board, [0, -0.02, -0.06], [-0.45, 0.05, 0.12]);

    const taptic = new THREE.Group();
    taptic.add(box(0.76, 0.24, 0.11, std(0x475569, 0.3, 0.85, 0xd946ef, 0.2)));
    registerPart("taptic", taptic, [0, -0.38, 0.0], [-0.48, -0.58, 0.25]);

    const crown = new THREE.Group();
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 18), std(0xcbd5e1, 0.25, 0.9));
    dial.rotation.z = Math.PI / 2;
    dial.position.set(0.08, 0.24, 0);
    const sideBtn = box(0.09, 0.36, 0.1, std(0x94a3b8, 0.28, 0.88), 0.04, -0.22, 0);
    crown.add(dial, sideBtn);
    registerPart("crown", crown, [0.58, 0.05, 0.0], [1.28, 0.12, 0.05]);

    const sensors = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 10, 20), std(0x1e293b, 0.2, 0.8));
    const led = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), std(0x22c55e, 0.15, 0.3, 0x22c55e, 0.8));
    led.rotation.x = Math.PI / 2;
    sensors.add(ring, led);
    registerPart("sensors", sensors, [0, 0.05, -0.18], [0, 0.05, -0.78]);

    const back = new THREE.Group();
    back.add(box(1.1, 1.32, 0.1, std(0x334155, 0.35, 0.65)));
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 24), std(0xd97706, 0.35, 0.9));
    coil.position.set(0, 0, -0.05);
    back.add(coil);
    registerPart("backglass", back, [0, 0.05, -0.26], [0, 0.05, -1.28]);

    const straps = new THREE.Group();
    straps.add(box(0.76, 1.05, 0.09, std(0x1e293b, 0.82, 0.05), 0, 1.12, -0.04));
    straps.add(box(0.76, 1.12, 0.09, std(0x1e293b, 0.82, 0.05), 0, -1.16, -0.04));
    registerPart("straps", straps, [0, 0.05, -0.04], [0, 0.05, -0.04]);
    // Override explode vertically for straps manually by offsetting meshes? Instead push slightly outward:
    straps.children[0].position.y = 1.25;
    straps.children[1].position.y = -1.25;
    return;
  }

  // =========================================================================
  // 13. ROUTER — TP-Link Archer AX23 (Wi-Fi 6 AX1800, 4 Antennas, 5× GbE)
  // =========================================================================
  if (deviceId === "router") {
    const ants = new THREE.Group();
    [-0.95, -0.32, 0.32, 0.95].forEach((ax) => {
      const a = box(0.08, 1.28, 0.11, std(0x111827, 0.45, 0.25), ax, 0.64, 0);
      const tip = box(0.09, 0.08, 0.12, std(0x00f0ff, 0.2, 0.5, 0x00f0ff, 0.45), ax, 1.28, 0);
      ants.add(a, tip);
    });
    registerPart("antennas", ants, [0, 0.06, -0.62], [0, 0.92, -1.12]);

    const shell = new THREE.Group();
    shell.add(box(2.38, 0.22, 1.28, std(0x181c28, 0.4, 0.22)));
    for (let i = -3; i <= 3; i++) {
      shell.add(box(1.9, 0.03, 0.045, std(0x05070c, 0.7, 0.1), 0, 0.12, i * 0.14));
    }
    // Front LED bar
    [-0.6, -0.3, 0, 0.3, 0.6].forEach((lx) => {
      shell.add(box(0.08, 0.04, 0.04, std(0x22c55e, 0.2, 0.2, 0x22c55e, 0.85), lx, 0.04, 0.65));
    });
    registerPart("topshell", shell, [0, 0.18, 0], [0, 1.05, 0.08]);

    const board = new THREE.Group();
    board.add(box(2.1, 0.05, 1.08, std(0x0f5132, 0.5, 0.25)));
    board.add(box(0.55, 0.12, 0.48, std(0x94a3b8, 0.25, 0.9), -0.38, 0.08, 0.05));
    registerPart("mainboard", board, [0, 0.0, 0], [0, 0.32, 0.0]);

    const wifi = new THREE.Group();
    wifi.add(box(0.42, 0.09, 0.38, std(0x64748b, 0.25, 0.88, 0x7b2cff, 0.25), 0.35, 0.05, 0.1));
    wifi.add(box(0.42, 0.09, 0.38, std(0x64748b, 0.25, 0.88, 0xd946ef, 0.25), 0.35, 0.05, -0.32));
    registerPart("wifichips", wifi, [0.1, 0.04, 0.02], [0.42, 0.62, 0.32]);

    const ports = new THREE.Group();
    ports.add(box(0.22, 0.18, 0.2, std(0x2563eb, 0.35, 0.4), -0.64, 0, 0)); // 1x WAN Blue
    [-0.32, 0, 0.32, 0.64].forEach((px) => {
      ports.add(box(0.22, 0.18, 0.2, std(0xeab308, 0.35, 0.4), px, 0, 0)); // 4x LAN Yellow
    });
    registerPart("ports", ports, [0.12, 0.02, -0.52], [0.12, 0.02, -1.18]);

    const pport = new THREE.Group();
    pport.add(box(0.22, 0.16, 0.22, std(0x111827, 0.4, 0.4)));
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 10), std(0xf59e0b, 0.25, 0.85));
    hole.rotation.x = Math.PI / 2;
    hole.position.z = -0.09;
    pport.add(hole);
    registerPart("powerport", pport, [-0.88, 0.02, -0.52], [-1.35, 0.02, -0.95]);

    const brick = new THREE.Group();
    brick.add(box(0.62, 0.34, 0.46, std(0x0f172a, 0.5, 0.2)));
    brick.add(box(0.06, 0.18, 0.06, std(0xcbd5e1, 0.2, 0.9), -0.14, 0.22, 0));
    brick.add(box(0.06, 0.18, 0.06, std(0xcbd5e1, 0.2, 0.9), 0.14, 0.22, 0));
    registerPart("adapter", brick, [0.95, -0.18, -0.78], [1.62, -0.25, -1.15]);
    return;
  }

  // =========================================================================
  // 14. PS5 SLIM DISC (CFI-2000) — Researched: iFixit teardown
  // =========================================================================
  if (deviceId === "ps5") {
    const panels = new THREE.Group();
    // 4 split curved plates (left top/bottom, right top/bottom)
    panels.add(box(0.11, 1.12, 1.38, std(0xf8fafc, 0.18, 0.08), -0.48, 0.62, 0));
    panels.add(box(0.11, 1.12, 1.38, std(0xe2e8f0, 0.55, 0.05), -0.48, -0.58, 0));
    panels.add(box(0.11, 1.12, 1.38, std(0xf8fafc, 0.18, 0.08), 0.48, 0.62, 0));
    panels.add(box(0.11, 1.12, 1.38, std(0xe2e8f0, 0.55, 0.05), 0.48, -0.58, 0));
    registerPart("sidepanels", panels, [0, 0.08, 0], [-1.35, 0.08, 0.18]);

    const drive = new THREE.Group();
    drive.add(box(0.32, 1.05, 1.18, std(0x111827, 0.35, 0.55)));
    drive.add(box(0.05, 0.72, 0.08, std(0x00f0ff, 0.2, 0.5, 0x00f0ff, 0.4), 0.16, 0, 0.58));
    registerPart("discdrive", drive, [0.44, -0.46, 0.05], [1.45, -0.42, 0.38]);

    const ssd = new THREE.Group();
    ssd.add(box(0.18, 0.58, 0.88, std(0x0f5132, 0.45, 0.3)));
    ssd.add(box(0.06, 0.46, 0.68, std(0x94a3b8, 0.22, 0.9, 0x00f0ff, 0.25), 0.11, 0, 0));
    registerPart("ssd", ssd, [0.18, 0.45, 0.18], [0.95, 0.68, 0.25]);

    const board = new THREE.Group();
    board.add(box(0.08, 1.48, 1.12, std(0x0c4a6e, 0.45, 0.35)));
    board.add(box(0.06, 0.48, 0.48, std(0x1e293b, 0.25, 0.8, 0x7b2cff, 0.3), -0.06, 0.1, 0));
    registerPart("mainboard", board, [0, 0.08, 0], [0, 0.08, 0]);

    const lm = new THREE.Group();
    lm.add(box(0.16, 0.44, 0.44, std(0xe2e8f0, 0.06, 0.98, 0xd946ef, 0.35))); // Shiny Liquid Metal coldplate
    lm.add(box(0.32, 0.88, 0.72, std(0xb45309, 0.3, 0.85), -0.22, 0.08, -0.18)); // Copper heatsink stack
    registerPart("liquidmetal", lm, [-0.14, 0.22, -0.1], [-0.72, 0.78, -0.45]);

    const fan = new THREE.Group();
    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.22, Math.max(18, radialSeg)),
      std(0x0f172a, 0.35, 0.45, 0x00f0ff, 0.25)
    );
    housing.rotation.z = Math.PI / 2;
    fan.add(housing);
    registerPart("fan", fan, [0, 0.88, 0.0], [0, 1.58, 0.0]);

    const psu = new THREE.Group();
    psu.add(box(0.48, 0.42, 1.18, std(0x1e2430, 0.45, 0.35)));
    psu.add(box(0.28, 0.06, 0.55, std(0xf59e0b, 0.35, 0.3, 0xf59e0b, 0.2), 0, -0.22, 0));
    registerPart("psu", psu, [0, -0.92, -0.04], [0, -1.52, -0.1]);

    const stand = new THREE.Group();
    stand.add(box(0.18, 0.08, 0.28, std(0x94a3b8, 0.2, 0.3), -0.35, 0, 0.35));
    stand.add(box(0.18, 0.08, 0.28, std(0x94a3b8, 0.2, 0.3), 0.35, 0, 0.35));
    registerPart("stand", stand, [0, -1.24, 0.0], [0, -1.86, 0.2]);
    return;
  }

  // =========================================================================
  // 15. DRONE — DJI Mini 4K (Under 249g, 2,250mAh, 3-Axis Gimbal)
  // =========================================================================
  if (deviceId === "drone") {
    const props = new THREE.Group();
    const armPts: [number, number][] = [
      [-1.12, 0.72],
      [1.12, 0.72],
      [-1.12, -0.72],
      [1.12, -0.72],
    ];
    armPts.forEach(([x, z]) => {
      const blade = box(0.92, 0.025, 0.11, std(0x1f2937, 0.35, 0.4, 0x00f0ff, 0.2), x, 0.18, z);
      blade.rotation.y = x * z > 0 ? 0.45 : -0.45;
      props.add(blade);
    });
    registerPart("propellers", props, [0, 0.14, 0], [0, 0.92, 0]);

    const motors = new THREE.Group();
    armPts.forEach(([x, z]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 14), std(0xd97706, 0.25, 0.88));
      m.position.set(x, 0.02, z);
      motors.add(m);
    });
    registerPart("motors", motors, [0, 0.06, 0], [0, 0.48, 0]);

    const arms = new THREE.Group();
    armPts.forEach(([x, z]) => {
      const a = box(1.12, 0.1, 0.12, std(0xcbd5e1, 0.4, 0.2), x * 0.56, 0, z * 0.56);
      a.rotation.y = Math.atan2(-z, x);
      arms.add(a);
    });
    registerPart("arms", arms, [0, 0, 0], [-0.4, -0.1, -0.1]);

    const gimbal = new THREE.Group();
    gimbal.add(box(0.28, 0.24, 0.26, std(0x1e293b, 0.3, 0.6)));
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 14), std(0x00f0ff, 0.1, 0.95, 0x00f0ff, 0.45));
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0, 0.14);
    gimbal.add(lens);
    registerPart("gimbal", gimbal, [0, -0.02, 0.68], [0, -0.18, 1.48]);

    const bat = new THREE.Group();
    bat.add(box(0.46, 0.26, 0.62, std(0x64748b, 0.4, 0.35)));
    bat.add(box(0.32, 0.1, 0.02, std(0xf59e0b, 0.3, 0.3, 0xf59e0b, 0.3), 0, 0, -0.32));
    registerPart("battery", bat, [0, 0.06, -0.45], [0, 0.22, -1.42]);

    const board = new THREE.Group();
    board.add(box(0.44, 0.06, 0.72, std(0x0f5132, 0.45, 0.3)));
    board.add(box(0.22, 0.06, 0.22, std(0xe2e8f0, 0.3, 0.75, 0x38bdf8, 0.25), 0, 0.06, 0));
    registerPart("mainboard", board, [0, 0.08, 0.0], [0, 0.85, 0.0]);

    const body = new THREE.Group();
    body.add(box(0.56, 0.32, 1.18, std(0xd8dee9, 0.42, 0.15)));
    registerPart("body", body, [0, 0.0, 0.0], [0, -0.65, 0.0]);

    const ctrl = new THREE.Group();
    ctrl.add(box(1.12, 0.42, 0.56, std(0x94a3b8, 0.45, 0.2)));
    ctrl.add(box(0.92, 0.32, 0.08, std(0x0f172a, 0.2, 0.7), 0, 0.34, -0.14)); // Phone holder
    [-0.3, 0.3].forEach((sx) => {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 10), std(0x111827, 0.35, 0.6));
      stick.position.set(sx, 0.24, 0.06);
      ctrl.add(stick);
    });
    registerPart("controller", ctrl, [0.95, -0.82, 0.18], [1.45, -1.18, 0.35]);
    return;
  }

  // =========================================================================
  // 16. PRINTER — HP DeskJet 2720 (Thermal Inkjet, Scanner, 60-Sheet Tray)
  // =========================================================================
  if (deviceId === "printer") {
    const scan = new THREE.Group();
    scan.add(box(2.42, 0.14, 1.58, std(0xf1f5f9, 0.38, 0.1)));
    scan.add(box(2.12, 0.03, 1.32, std(0x93c5fd, 0.12, 0.3, 0x00f0ff, 0.2), 0, -0.08, 0));
    registerPart("scanner", scan, [0, 0.48, 0], [0, 1.32, 0]);

    const carts = new THREE.Group();
    carts.add(box(0.28, 0.34, 0.26, std(0x111827, 0.35, 0.3), -0.22, 0, 0)); // Black HP 305/67
    carts.add(box(0.28, 0.34, 0.26, std(0xd946ef, 0.3, 0.3, 0xd946ef, 0.22), 0.22, 0, 0)); // Tri-color
    registerPart("cartridges", carts, [0, 0.1, 0.18], [-0.18, 0.55, 0.98]);

    const carriage = new THREE.Group();
    carriage.add(box(0.95, 0.38, 0.36, std(0x334155, 0.4, 0.5)));
    carriage.add(box(2.1, 0.04, 0.04, std(0xcbd5e1, 0.25, 0.9), 0, 0, -0.18));
    registerPart("carriage", carriage, [0, 0.08, 0.12], [0.22, 0.28, 0.55]);

    const tray = new THREE.Group();
    const rear = box(1.88, 0.85, 0.08, std(0xe2e8f0, 0.45, 0.1), 0, 0.38, -0.68);
    rear.rotation.x = -0.35;
    const front = box(1.82, 0.08, 0.72, std(0xcbd5e1, 0.45, 0.1), 0, -0.34, 0.92);
    tray.add(rear, front);
    registerPart("papertray", tray, [0, 0.08, -0.12], [0, 0.48, -1.08]);

    const board = new THREE.Group();
    board.add(box(0.06, 0.55, 0.95, std(0x0f5132, 0.5, 0.25)));
    board.add(box(0.08, 0.22, 0.22, std(0x38bdf8, 0.3, 0.6, 0x38bdf8, 0.3), -0.05, 0, 0));
    registerPart("mainboard", board, [-0.95, -0.05, 0], [-1.52, -0.05, 0]);

    const psu = new THREE.Group();
    psu.add(box(0.32, 0.48, 0.72, std(0x1e293b, 0.4, 0.35)));
    psu.add(box(0.18, 0.18, 0.32, std(0xf59e0b, 0.35, 0.3, 0xf59e0b, 0.25), 0.1, 0, 0));
    registerPart("psu", psu, [0.92, -0.12, -0.22], [1.55, -0.18, -0.45]);

    const shell = new THREE.Group();
    shell.add(box(2.44, 0.68, 1.54, std(0xf8fafc, 0.38, 0.08)));
    shell.add(box(1.98, 0.24, 0.06, std(0x475569, 0.45, 0.2), 0, -0.08, 0.78));
    registerPart("shell", shell, [0, -0.14, 0], [0, -0.98, 0]);
    return;
  }

  // =========================================================================
  // 17. SMART TV — Samsung 55" QLED (Q70D 120Hz HDMI 2.1 / Q60D 60Hz)
  // =========================================================================
  if (deviceId === "tv") {
    const tex = makeScreenTexture('55" 4K QLED', "Q70D HDMI 2.1 • Game Mode", "#00F0FF");
    const panel = new THREE.Group();
    panel.add(box(3.42, 1.98, 0.055, std(0x090b10, 0.25, 0.55)));
    panel.add(
      box(
        3.28,
        1.84,
        0.015,
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0x00f0ff, emissiveMap: tex, emissiveIntensity: 0.35 }),
        0,
        0,
        0.032
      )
    );
    registerPart("panel", panel, [0, 0.15, 0.12], [0, 0.15, 1.48]);

    const bl = new THREE.Group();
    bl.add(box(3.22, 1.78, 0.045, std(0x1e293b, 0.4, 0.3)));
    for (let y = -0.65; y <= 0.65; y += 0.32) {
      bl.add(box(3.05, 0.07, 0.02, std(0xfef08a, 0.2, 0.1, 0xf59e0b, 0.65), 0, y, 0.03));
    }
    registerPart("backlight", bl, [0, 0.15, 0.0], [0, 0.15, 0.62]);

    const board = new THREE.Group();
    board.add(box(1.05, 0.88, 0.05, std(0x0f5132, 0.5, 0.25)));
    board.add(box(0.32, 0.32, 0.04, std(0x94a3b8, 0.2, 0.9, 0x7b2cff, 0.25), 0, 0, 0.04));
    registerPart("mainboard", board, [-0.55, 0.08, -0.1], [-0.72, 0.08, -0.35]);

    const pboard = new THREE.Group();
    pboard.add(box(1.05, 0.88, 0.05, std(0xb45309, 0.45, 0.3)));
    pboard.add(box(0.28, 0.22, 0.08, std(0xf59e0b, 0.3, 0.5), 0.12, 0.08, 0.05));
    registerPart("powerboard", pboard, [0.58, 0.08, -0.1], [0.78, 0.08, -0.4]);

    const spk = new THREE.Group();
    [-0.95, 0.95].forEach((sx) => {
      spk.add(box(0.88, 0.22, 0.12, std(0x1f2937, 0.45, 0.4, 0x38bdf8, 0.2), sx, 0, 0));
    });
    registerPart("speakers", spk, [0, -0.78, -0.1], [0, -1.05, -0.35]);

    const ports = new THREE.Group();
    ports.add(box(0.22, 1.05, 0.14, std(0x111827, 0.35, 0.5)));
    [-0.36, -0.16, 0.04, 0.24].forEach((py) => {
      ports.add(box(0.08, 0.1, 0.12, std(0x22c55e, 0.3, 0.7), 0.12, py, 0));
    });
    registerPart("ports", ports, [1.56, 0.08, -0.12], [1.98, 0.08, -0.35]);

    const stand = new THREE.Group();
    [-1.12, 1.12].forEach((lx) => {
      stand.add(box(0.14, 0.28, 0.78, std(0x334155, 0.35, 0.65), lx, 0, 0));
    });
    registerPart("stand", stand, [0, -0.96, 0.02], [0, -1.58, 0.08]);

    const remote = new THREE.Group();
    remote.add(box(0.24, 0.88, 0.08, std(0x0f172a, 0.3, 0.45)));
    remote.add(box(0.16, 0.28, 0.02, std(0x38bdf8, 0.25, 0.7, 0xa855f7, 0.25), 0, -0.16, -0.05)); // Solar strip
    registerPart("remote", remote, [-1.42, -0.58, 0.68], [-1.75, -0.78, 1.15]);
  }
}
