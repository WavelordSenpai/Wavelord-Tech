import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Probes WebGL2 renderer string once and cleanly drops the temporary context.
 * Used exclusively to scale rendering quality/cost on software renderers (SwiftShader/llvmpipe).
 */
export function detectSoftwareWebGL(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "")
      : String(gl.getParameter(gl.RENDERER) || "");
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

export interface CyberRendererBundle {
  renderer: THREE.WebGLRenderer;
  envTarget: THREE.WebGLRenderTarget;
  isSoftwareGl: boolean;
  isMobileGpu: boolean;
  dispose: (scene: THREE.Scene) => void;
}

export function createCyberRenderer(container: HTMLElement): CyberRendererBundle {
  const isSoftwareGl = detectSoftwareWebGL();
  const isMobileGpu =
    typeof window !== "undefined" &&
    (window.innerWidth < 768 || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent));
  const width = Math.max(container.clientWidth || 320, 320);
  const height = Math.max(container.clientHeight || 420, 320);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl && !isMobileGpu,
    powerPreference: "high-performance",
    alpha: false,
  });

  // Cap pixelRatio cleanly: 1.0 software, max 1.5 mobile (Samsung A03 / tablets), max 2.0 desktop
  const maxDpr = isSoftwareGl ? 1 : isMobileGpu ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  // Disable shadows on mobile & software GL for steady 60fps on budget Mali/Adreno GPUs
  renderer.shadowMap.enabled = !isSoftwareGl && !isMobileGpu;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  renderer.domElement.style.touchAction = "none";

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  pmrem.dispose();

  return {
    renderer,
    envTarget,
    isSoftwareGl,
    isMobileGpu,
    dispose: (scene: THREE.Scene) => {
      disposeSceneObjects(scene);
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}

export function disposeSceneObjects(scene: THREE.Scene): void {
  const textureKeys = [
    "map",
    "normalMap",
    "roughnessMap",
    "metalnessMap",
    "aoMap",
    "emissiveMap",
    "alphaMap",
    "bumpMap",
  ] as const;

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = (mesh as { material?: THREE.Material | THREE.Material[] }).material;
    if (!mat) return;
    const mats = Array.isArray(mat) ? mat : [mat];
    for (const m of mats) {
      for (const key of textureKeys) {
        const tex = (m as unknown as Record<string, unknown>)[key];
        if (tex && typeof (tex as THREE.Texture).dispose === "function") {
          (tex as THREE.Texture).dispose();
        }
      }
      m.dispose();
    }
  });
}

/**
 * Software-WebGL-safe frame pacing using WebGL2 fenceSync so slow rasterizers never starve UI input.
 */
export function scheduleNextTick(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  isDisposed: () => boolean,
  callback: () => void,
): number {
  if (!isSoftwareGl) {
    return window.requestAnimationFrame(callback);
  }

  const gl = renderer.getContext();
  if ("fenceSync" in gl && typeof (gl as WebGL2RenderingContext).fenceSync === "function") {
    const gl2 = gl as WebGL2RenderingContext;
    const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (sync) {
      const poll = () => {
        if (isDisposed()) {
          gl2.deleteSync(sync);
          return;
        }
        const status = gl2.clientWaitSync(sync, 0, 0);
        if (status === gl2.TIMEOUT_EXPIRED) {
          window.setTimeout(poll, 16);
          return;
        }
        gl2.deleteSync(sync);
        window.setTimeout(() => {
          if (!isDisposed()) callback();
        }, 80);
      };
      return window.setTimeout(poll, 16);
    }
  }

  return window.setTimeout(() => {
    if (!isDisposed()) callback();
  }, 80);
}

export function finalizeCanvasTexture(
  canvas: HTMLCanvasElement,
  renderer?: THREE.WebGLRenderer,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (renderer) {
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  tex.needsUpdate = true;
  return tex;
}

export function makeContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
    g.addColorStop(0, "rgba(0, 0, 0, 0.72)");
    g.addColorStop(0.55, "rgba(0, 0, 0, 0.3)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function makeMonitorScreenTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 1024, 512);
    bg.addColorStop(0, "#050714");
    bg.addColorStop(0.55, "#090E26");
    bg.addColorStop(1, "#120726");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle hex/circuit backdrop on right half
    ctx.strokeStyle = "rgba(0, 240, 255, 0.08)";
    ctx.lineWidth = 1.5;
    for (let x = 350; x <= 1024; x += 48) {
      for (let y = 32; y <= 512; y += 48) {
        ctx.strokeRect(x, y, 28, 28);
      }
    }

    // Top IDE titlebar
    ctx.fillStyle = "#0B1028";
    ctx.fillRect(0, 0, 1024, 30);
    ctx.fillStyle = "#8A9AB5";
    ctx.font = "14px monospace";
    ctx.fillText("wavelord-tech — terminal — zsh   |   PC HEALTH SUITE READY", 22, 20);

    // Left panel: authentic code & diagnostic terminal
    ctx.fillStyle = "rgba(4, 6, 16, 0.92)";
    ctx.fillRect(14, 38, 340, 456);
    ctx.strokeStyle = "rgba(0, 240, 255, 0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 38, 340, 456);

    const termLines = [
      { text: "$ wavelord --init", color: "#00F0FF" },
      { text: "[ OK ] system core online", color: "#00FF88" },
      { text: "[ OK ] neural interface ready", color: "#00FF88" },
      { text: "[ OK ] 15W U-series cool check", color: "#00F0FF" },
      { text: "[ OK ] 2x8GB DDR4 Counter Space", color: "#B78AFF" },
      { text: "[ OK ] 512GB NVMe SMART 99%", color: "#00F0FF" },
      { text: "[ OK ] 50Wh Battery Gas Tank", color: "#D4AF37" },
      { text: " ", color: "#FFFFFF" },
      { text: "> powercfg /batteryreport", color: "#E8F6FF" },
      { text: "> dism /scanhealth", color: "#B78AFF" },
      { text: "> ipconfig /flushdns", color: "#00FF88" },
      { text: " ", color: "#FFFFFF" },
      { text: "./wavelord --status", color: "#00F0FF" },
      { text: "> build v2.4 // stable", color: "#FF2D95" },
      { text: "CLICK MONITOR -> PC HEALTH", color: "#D4AF37" },
    ];

    ctx.font = "15px monospace";
    termLines.forEach((line, idx) => {
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, 28, 72 + idx * 27);
    });

    // Center-right hero: glowing cyan -> magenta radial halo + big 3D-styled Wave W
    const halo = ctx.createRadialGradient(670, 250, 20, 670, 250, 240);
    halo.addColorStop(0, "rgba(0, 240, 255, 0.34)");
    halo.addColorStop(0.5, "rgba(180, 40, 255, 0.22)");
    halo.addColorStop(1, "rgba(5, 7, 20, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(360, 40, 640, 440);

    // Big Metallic Neon Wave-W matching unified Wavelord Tech emblem
    const wGrad = ctx.createLinearGradient(470, 360, 870, 140);
    wGrad.addColorStop(0, "#00F0FF");
    wGrad.addColorStop(0.52, "#7B2CFF");
    wGrad.addColorStop(1, "#D4AF37");

    ctx.save();
    ctx.shadowColor = "#00F0FF";
    ctx.shadowBlur = 24;
    ctx.strokeStyle = wGrad;
    ctx.lineWidth = 24;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(476, 198);
    ctx.bezierCurveTo(504, 162, 524, 232, 552, 338);
    ctx.bezierCurveTo(558, 364, 578, 364, 588, 338);
    ctx.lineTo(646, 206);
    ctx.bezierCurveTo(652, 190, 662, 190, 668, 206);
    ctx.lineTo(726, 338);
    ctx.bezierCurveTo(736, 364, 756, 364, 762, 338);
    ctx.bezierCurveTo(786, 236, 808, 178, 854, 146);
    ctx.stroke();

    // Inner bright core stroke
    const crestGrad = ctx.createLinearGradient(476, 200, 854, 146);
    crestGrad.addColorStop(0, "#A6FAFF");
    crestGrad.addColorStop(0.55, "#C8A2FF");
    crestGrad.addColorStop(1, "#FFE89E");
    ctx.shadowColor = "#7B2CFF";
    ctx.shadowBlur = 14;
    ctx.strokeStyle = crestGrad;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(480, 196);
    ctx.bezierCurveTo(505, 165, 524, 233, 552, 336);
    ctx.bezierCurveTo(558, 360, 578, 360, 588, 336);
    ctx.lineTo(646, 206);
    ctx.bezierCurveTo(652, 192, 662, 192, 668, 206);
    ctx.lineTo(726, 336);
    ctx.bezierCurveTo(736, 360, 756, 360, 762, 336);
    ctx.bezierCurveTo(786, 238, 808, 180, 852, 148);
    ctx.stroke();

    // Gold wave crest spark
    ctx.shadowColor = "#D4AF37";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#D4AF37";
    ctx.beginPath();
    ctx.arc(854, 146, 13, 0, Math.PI * 2);
    ctx.fill();

    // Subtle bottom cyber wave ripple
    ctx.shadowBlur = 8;
    ctx.strokeStyle = wGrad;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(468, 382);
    ctx.bezierCurveTo(540, 342, 608, 416, 666, 372);
    ctx.bezierCurveTo(724, 328, 792, 398, 862, 348);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#8A9AB5";
    ctx.font = "bold 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText("WAVELORD TECH • ROYAL CYBER VR BATTLESTATION", 668, 434);
    ctx.textAlign = "left";
  }
  return finalizeCanvasTexture(canvas, renderer);
}

export function makeWEmblemTileTexture(
  renderer: THREE.WebGLRenderer,
  bgColor = "#0A0E22",
  accentA = "#00F0FF",
  accentB = "#D4AF37",
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = accentA;
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 232, 232);

    const g = ctx.createLinearGradient(36, 184, 220, 68);
    g.addColorStop(0, accentA);
    g.addColorStop(0.52, "#7B2CFF");
    g.addColorStop(1, accentB);
    ctx.strokeStyle = g;
    ctx.lineWidth = 20;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(42, 94);
    ctx.bezierCurveTo(56, 76, 66, 110, 80, 173);
    ctx.bezierCurveTo(83, 186, 92, 186, 97, 174);
    ctx.lineTo(123, 105);
    ctx.bezierCurveTo(126, 97, 130, 97, 133, 105);
    ctx.lineTo(159, 174);
    ctx.bezierCurveTo(164, 186, 173, 186, 176, 173);
    ctx.bezierCurveTo(188, 116, 198, 83, 220, 68);
    ctx.stroke();

    ctx.fillStyle = "#D4AF37";
    ctx.beginPath();
    ctx.arc(220, 68, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeCanvasTexture(canvas, renderer);
}

export function makeHexWallTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#060816";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(0, 240, 255, 0.14)";
    ctx.lineWidth = 2;

    const r = 46;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    for (let col = -1; col < 10; col++) {
      for (let row = -1; row < 8; row++) {
        const cx = col * dx;
        const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i;
          const px = cx + r * Math.cos(a);
          const py = cy + r * Math.sin(a);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  }
  const tex = finalizeCanvasTexture(canvas, renderer);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

export function makePosterTexture(
  renderer: THREE.WebGLRenderer,
  title: string,
  subtitle: string,
  accent: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#07091D";
    ctx.fillRect(0, 0, 512, 640);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, 472, 600);

    // Unified sculpted Wave-W crest
    const pGrad = ctx.createLinearGradient(96, 360, 420, 140);
    pGrad.addColorStop(0, "#00F0FF");
    pGrad.addColorStop(0.52, "#7B2CFF");
    pGrad.addColorStop(1, "#D4AF37");

    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 22;
    ctx.strokeStyle = pGrad;
    ctx.lineWidth = 26;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(96, 206);
    ctx.bezierCurveTo(124, 170, 144, 240, 168, 344);
    ctx.bezierCurveTo(174, 368, 192, 368, 200, 344);
    ctx.lineTo(248, 214);
    ctx.bezierCurveTo(254, 198, 260, 198, 266, 214);
    ctx.lineTo(314, 344);
    ctx.bezierCurveTo(322, 368, 340, 368, 346, 344);
    ctx.bezierCurveTo(368, 242, 386, 184, 422, 152);
    ctx.stroke();

    ctx.shadowBlur = 10;
    ctx.strokeStyle = "#E8F6FF";
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.fillStyle = "#D4AF37";
    ctx.beginPath();
    ctx.arc(422, 152, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#E8F6FF";
    ctx.textAlign = "center";
    ctx.font = "bold 38px system-ui, sans-serif";
    ctx.fillText(title, 256, 488);

    ctx.fillStyle = accent;
    ctx.font = "bold 22px monospace";
    ctx.fillText(subtitle, 256, 536);
  }
  return finalizeCanvasTexture(canvas, renderer);
}

export function makeLaptopScreenTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 576);
    grad.addColorStop(0, "#050716");
    grad.addColorStop(0.5, "#0B1130");
    grad.addColorStop(1, "#160930");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 576);

    ctx.strokeStyle = "#00F0FF";
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 976, 528);

    ctx.fillStyle = "#E8F6FF";
    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.fillText('15.6" FHD 1920×1080 IPS Matte Display', 56, 92);

    ctx.fillStyle = "#00FF88";
    ctx.font = "bold 22px monospace";
    ctx.fillText("IDEAL NON-GAMING SPEC • COOL, QUIET & UPGRADEABLE", 56, 134);

    const cards = [
      { title: "CPU: i5 U-Series / Ryzen 5 5500U", sub: "15W Low-Power • 1 Quiet Fan", col: "#00F0FF" },
      { title: "RAM: 2× 8GB DDR4 = 16GB", sub: "Counter Space • Dual Channel", col: "#D4AF37" },
      { title: "SSD: 1× 512GB M.2 NVMe", sub: "Cupboard • Fast Boot & Apps", col: "#B78AFF" },
      { title: "BATTERY: 50Wh Li-Ion Pack", sub: "Gas Tank • 7–9 Hr Real Work", col: "#00FF88" },
    ];

    cards.forEach((c, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 56 + col * 468;
      const y = 178 + row * 150;
      ctx.fillStyle = "rgba(10, 14, 38, 0.9)";
      ctx.strokeStyle = c.col;
      ctx.lineWidth = 2.5;
      ctx.fillRect(x, y, 444, 124);
      ctx.strokeRect(x, y, 444, 124);

      ctx.fillStyle = c.col;
      ctx.font = "bold 23px system-ui, sans-serif";
      ctx.fillText(c.title, x + 22, y + 52);
      ctx.fillStyle = "#C6D7EE";
      ctx.font = "18px monospace";
      ctx.fillText(c.sub, x + 22, y + 90);
    });

    ctx.fillStyle = "#8A9AB5";
    ctx.font = "18px monospace";
    ctx.fillText("Tap any exploded part below to inspect Beginner/Expert notes & used-buying checks", 56, 514);
  }
  return finalizeCanvasTexture(canvas, renderer);
}

export function makeLaptopKeyboardTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0E1122";
    ctx.fillRect(0, 0, 1024, 384);

    // Main 60%+TKL area on left (columns 0..14) + full Number Pad on right (columns 15.5..19.5)
    const rows = 6;
    const keyH = 48;
    const gap = 8;

    const drawKey = (x: number, y: number, w: number, h: number, label: string, glow = "#00F0FF") => {
      ctx.fillStyle = "#161B33";
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = glow;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      if (label) {
        ctx.fillStyle = "#CFEFFF";
        ctx.font = "bold 14px monospace";
        ctx.textAlign = "center";
        ctx.fillText(label, x + w / 2, y + h / 2 + 5);
      }
    };

    // Main keyboard block (14 cols, 740px wide)
    const mainLabels = [
      ["ESC", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12", "DEL"],
      ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "BKSP"],
      ["TAB", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]", "\\"],
      ["CAPS", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'", "ENTER", ""],
      ["SHIFT", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "SHIFT", "▲", ""],
      ["CTRL", "FN", "WIN", "ALT", "SPACE", "", "", "", "ALT", "CTRL", "◄", "▼", "►", ""],
    ];

    for (let r = 0; r < rows; r++) {
      const y = 22 + r * (keyH + gap);
      let x = 20;
      for (let c = 0; c < 14; c++) {
        const lbl = mainLabels[r][c];
        if (lbl === "" && (r === 5 || r === 3 || r === 4)) continue;
        let span = 1;
        if (r === 5 && lbl === "SPACE") span = 4;
        if (r === 3 && lbl === "ENTER") span = 2;
        if (r === 4 && lbl === "SHIFT" && c === 11) span = 2;
        const w = span * 46 + (span - 1) * gap;
        drawKey(x, y, w, keyH, lbl, lbl === "W" ? "#D4AF37" : "#00F0FF");
        x += w + gap;
      }
    }

    // Dedicated Number Pad on the right!
    const numpadLabels = [
      ["NUM", "/", "*", "-"],
      ["7", "8", "9", "+"],
      ["4", "5", "6", "+"],
      ["1", "2", "3", "ENT"],
      ["0", "0", ".", "ENT"],
    ];
    const numX0 = 786;
    const numKeyW = 48;
    for (let r = 0; r < 5; r++) {
      const y = 78 + r * (keyH + gap);
      for (let c = 0; c < 4; c++) {
        const lbl = numpadLabels[r][c];
        if ((r === 2 && c === 3) || (r === 4 && c === 1) || (r === 4 && c === 3)) continue;
        const w = r === 4 && c === 0 ? numKeyW * 2 + gap : numKeyW;
        const h = (r === 1 && c === 3) || (r === 3 && c === 3) ? keyH * 2 + gap : keyH;
        drawKey(numX0 + c * (numKeyW + gap), y, w, h, lbl, "#7B2CFF");
      }
    }

    ctx.fillStyle = "#00FF88";
    ctx.textAlign = "left";
    ctx.font = "bold 16px monospace";
    ctx.fillText("BACKLIT KEYBOARD + FULL NUMPAD", 760, 48);
  }
  return finalizeCanvasTexture(canvas, renderer);
}

export function makeStickerTexture(
  renderer: THREE.WebGLRenderer,
  bg: string,
  border: string,
  title: string,
  subtitle: string,
  badge?: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = border;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 176);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 36px system-ui, sans-serif";
    ctx.fillText(title, 28, 72);

    ctx.fillStyle = border;
    ctx.font = "bold 24px monospace";
    ctx.fillText(subtitle, 28, 120);

    if (badge) {
      ctx.fillStyle = "#00FF88";
      ctx.font = "bold 20px monospace";
      ctx.fillText(badge, 28, 158);
    }
  }
  return finalizeCanvasTexture(canvas, renderer);
}

export function makeCpuIhsTexture(
  renderer: THREE.WebGLRenderer,
  mode: "u-series" | "h-series",
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, "#B8C4D4");
    g.addColorStop(0.5, "#DCE6F2");
    g.addColorStop(1, "#9BA8BA");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Brushed metal horizontal lines
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1;
    for (let y = 0; y < 512; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    ctx.strokeStyle = "#2E3A4D";
    ctx.lineWidth = 8;
    ctx.strokeRect(24, 24, 464, 464);

    // Pin 1 golden triangle
    ctx.fillStyle = "#D4AF37";
    ctx.beginPath();
    ctx.moveTo(38, 474);
    ctx.lineTo(86, 474);
    ctx.lineTo(38, 426);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#162032";
    ctx.textAlign = "center";
    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.fillText("WAVELORD CORE", 256, 148);

    ctx.font = "bold 44px monospace";
    ctx.fillStyle = mode === "u-series" ? "#054A3E" : "#6E132C";
    ctx.fillText(mode === "u-series" ? "i5-1235U / R5-5600U" : "i7-13700HX", 256, 232);

    ctx.font = "bold 28px monospace";
    ctx.fillStyle = "#1C293D";
    ctx.fillText(
      mode === "u-series" ? "15W • COOL & QUIET" : "45W–55W • HOT & LOUD",
      256,
      298,
    );

    ctx.font = "22px monospace";
    ctx.fillText(
      mode === "u-series" ? "LONG BATTERY • 1 FAN" : "SHORT BATTERY • 2 FANS",
      256,
      348,
    );
  }
  return finalizeCanvasTexture(canvas, renderer);
}

export function makeMonitor24Texture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 1024, 576);
    bg.addColorStop(0, "#050817");
    bg.addColorStop(0.55, "#0A122E");
    bg.addColorStop(1, "#14092C");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 576);

    ctx.strokeStyle = "#00F0FF";
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 984, 536);

    ctx.fillStyle = "#E8F6FF";
    ctx.font = "bold 32px system-ui, sans-serif";
    ctx.fillText('24" FHD 1920×1080 IPS • WIDE VIEWING ANGLES', 48, 78);

    ctx.fillStyle = "#00FF88";
    ctx.font = "bold 20px monospace";
    ctx.fillText("HDMI PLUGGED INTO LAPTOP -> DUAL-SCREEN TRADING & WORK", 48, 114);

    // Chart area
    ctx.fillStyle = "rgba(4, 7, 20, 0.9)";
    ctx.fillRect(48, 146, 928, 300);
    ctx.strokeStyle = "rgba(0, 240, 255, 0.3)";
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 146, 928, 300);

    // Mock crisp candlestick/trend chart lines
    ctx.strokeStyle = "#00F0FF";
    ctx.lineWidth = 5;
    ctx.beginPath();
    const pts = [
      [80, 390],
      [180, 355],
      [270, 372],
      [380, 290],
      [480, 310],
      [600, 225],
      [710, 250],
      [840, 180],
      [940, 195],
    ];
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();

    ctx.fillStyle = "#D4AF37";
    ctx.font = "bold 20px monospace";
    ctx.fillText("IPS vs TN: Crisp from 178° angles • FHD 1080p fits 2× more data than 720p HD", 48, 496);
  }
  return finalizeCanvasTexture(canvas, renderer);
}

export interface ProjectedLabelItem {
  id: string;
  rawX: number;
  rawY: number;
  visible: boolean;
  halfWidth: number;
}

export interface ClampedLabelPosition {
  id: string;
  anchorX: number;
  anchorY: number;
  x: number;
  y: number;
  visible: boolean;
}

/**
 * Projects, clamps with 12px+ edge safety margins, and vertically de-collides labels
 * so two labels never overlap or sit on the same Y coordinate.
 */
export function layoutClampedLabels(
  items: ProjectedLabelItem[],
  width: number,
  height: number,
): Record<string, ClampedLabelPosition> {
  const result: Record<string, ClampedLabelPosition> = {};
  const minY = 34;
  const maxY = Math.max(96, height - 34);

  const visibleItems = items
    .filter((it) => it.visible)
    .map((it) => {
      const safeHalf = Math.min(it.halfWidth, Math.max(56, width * 0.42));
      const padX = Math.min(width / 2 - 4, Math.max(safeHalf + 16, 92));
      const minX = Math.min(padX, width - padX);
      const maxX = Math.max(padX, width - padX);
      return {
        id: it.id,
        anchorX: it.rawX,
        anchorY: it.rawY,
        x: Math.min(Math.max(it.rawX, minX), maxX),
        y: Math.min(Math.max(it.rawY, minY), maxY),
        visible: true,
      };
    })
    .sort((a, b) => a.y - b.y);

  // Forward pass: enforce minimum 40px vertical spacing whenever within 36px
  for (let i = 1; i < visibleItems.length; i++) {
    const prev = visibleItems[i - 1];
    const curr = visibleItems[i];
    if (Math.abs(curr.y - prev.y) < 36) {
      curr.y = prev.y + 40;
    }
  }

  // Backward pass if pushed past maxY so bottom labels stay inside safe zone without colliding
  if (visibleItems.length > 0 && visibleItems[visibleItems.length - 1].y > maxY) {
    visibleItems[visibleItems.length - 1].y = maxY;
    for (let i = visibleItems.length - 2; i >= 0; i--) {
      const below = visibleItems[i + 1];
      const curr = visibleItems[i];
      if (below.y - curr.y < 36) {
        curr.y = Math.max(minY, below.y - 40);
      }
    }
  }

  for (const it of items) {
    if (!it.visible) {
      result[it.id] = { id: it.id, anchorX: 0, anchorY: 0, x: 0, y: 0, visible: false };
    }
  }
  for (const v of visibleItems) {
    result[v.id] = v;
  }
  return result;
}

