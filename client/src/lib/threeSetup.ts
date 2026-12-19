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

const OFFICIAL_W_LOGO_PATH = "/assets/logo/wavelord-W-logo.png";

let cachedLogoImg: HTMLImageElement | null = null;
const logoListeners: Array<(img: HTMLImageElement) => void> = [];
let logoLoading = false;

export function onOfficialWLogoReady(cb: (img: HTMLImageElement) => void): void {
  if (cachedLogoImg && cachedLogoImg.complete && cachedLogoImg.naturalWidth > 0) {
    cb(cachedLogoImg);
    return;
  }
  logoListeners.push(cb);
  if (logoLoading || typeof Image === "undefined") return;
  logoLoading = true;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    cachedLogoImg = img;
    while (logoListeners.length) {
      const fn = logoListeners.shift();
      fn?.(img);
    }
  };
  img.src = OFFICIAL_W_LOGO_PATH;
}

export function loadOfficialWLogoTexture(renderer: THREE.WebGLRenderer): THREE.Texture {
  const loader = new THREE.TextureLoader();
  const tex = loader.load(OFFICIAL_W_LOGO_PATH);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

export function makeMonitorScreenTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const tex = finalizeCanvasTexture(canvas, renderer);

  const paint = (logoImg: HTMLImageElement | null) => {
    if (!ctx) return;
    const bg = ctx.createLinearGradient(0, 0, 1024, 512);
    bg.addColorStop(0, "#050714");
    bg.addColorStop(0.5, "#07091B");
    bg.addColorStop(1, "#120620");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle circuit grid backdrop
    ctx.strokeStyle = "rgba(0, 229, 255, 0.08)";
    ctx.lineWidth = 1.5;
    for (let x = 240; x <= 784; x += 48) {
      for (let y = 32; y <= 490; y += 48) {
        ctx.strokeRect(x, y, 26, 26);
      }
    }

    // Center ambient cyan-left / magenta-right halo matching room reference
    const haloL = ctx.createRadialGradient(455, 256, 12, 455, 256, 210);
    haloL.addColorStop(0, "rgba(0, 229, 255, 0.28)");
    haloL.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = haloL;
    ctx.fillRect(210, 30, 520, 450);

    const haloR = ctx.createRadialGradient(585, 256, 12, 585, 256, 210);
    haloR.addColorStop(0, "rgba(255, 20, 147, 0.26)");
    haloR.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = haloR;
    ctx.fillRect(290, 30, 520, 450);

    // Top IDE titlebar
    ctx.fillStyle = "#090D22";
    ctx.fillRect(0, 0, 1024, 28);
    ctx.fillStyle = "#8A9AB5";
    ctx.font = "13px monospace";
    ctx.fillText("wavelord-tech — terminal — zsh   |   PC HEALTH SUITE READY", 18, 19);

    // Left terminal code panel (matching VR room reference Image 2)
    ctx.fillStyle = "rgba(4, 6, 16, 0.9)";
    ctx.fillRect(12, 34, 228, 464);
    ctx.strokeStyle = "rgba(0, 229, 255, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 34, 228, 464);

    const leftLines = [
      { text: "$ wavelord --init", color: "#00E5FF" },
      { text: "[OK] core online", color: "#00FF88" },
      { text: "[OK] neural link", color: "#00FF88" },
      { text: "[OK] 15W U-series", color: "#00E5FF" },
      { text: "[OK] 2x8GB DDR4", color: "#B78AFF" },
      { text: "[OK] 512GB NVMe", color: "#00E5FF" },
      { text: "[OK] 50Wh battery", color: "#FF66C4" },
      { text: " ", color: "#FFFFFF" },
      { text: "> batteryreport", color: "#E8F6FF" },
      { text: "> dism /scan", color: "#B78AFF" },
      { text: "> flushdns", color: "#00FF88" },
      { text: " ", color: "#FFFFFF" },
      { text: "./status --ok", color: "#00E5FF" },
      { text: "v2.4 // stable", color: "#FF2D95" },
    ];
    ctx.font = "13px monospace";
    leftLines.forEach((line, idx) => {
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, 22, 62 + idx * 29);
    });

    // Right compact code sidebar (matching VR room reference Image 2)
    ctx.fillStyle = "rgba(8, 5, 20, 0.88)";
    ctx.fillRect(796, 34, 216, 464);
    ctx.strokeStyle = "rgba(255, 20, 147, 0.32)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(796, 34, 216, 464);

    const rightLines = [
      { text: "SYSTEM GRAPH", color: "#FF66C4" },
      { text: "CPU: 14% COOL", color: "#00E5FF" },
      { text: "RAM: 6.2/16GB", color: "#B78AFF" },
      { text: "SSD: SMART 99%", color: "#00FF88" },
      { text: "FAN: 1820 RPM", color: "#00E5FF" },
      { text: " ", color: "#FFFFFF" },
      { text: "mod/diagnostics", color: "#FF2D95" },
      { text: "mod/3d-inspector", color: "#00E5FF" },
      { text: "mod/vr-room", color: "#B78AFF" },
      { text: "mod/wavebuddy", color: "#00FF88" },
    ];
    ctx.font = "12.5px monospace";
    rightLines.forEach((line, idx) => {
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, 808, 64 + idx * 32);
    });

    // Exact official W logo dead-center on monitor
    if (logoImg) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const size = 470;
      ctx.drawImage(logoImg, 512 - size / 2, 252 - size / 2, size, size);
      ctx.restore();
    }

    ctx.fillStyle = "#9BAFD0";
    ctx.font = "bold 13px monospace";
    ctx.textAlign = "center";
    ctx.fillText("WAVELORD TECH  •  TAP MONITOR FOR 3D INSPECTOR", 512, 480);
    ctx.textAlign = "left";
    tex.needsUpdate = true;
  };

  paint(cachedLogoImg);
  onOfficialWLogoReady(paint);
  return tex;
}

export function makeWEmblemTileTexture(
  renderer: THREE.WebGLRenderer,
  bgColor = "#050610",
  accentA = "#00E5FF",
  accentB = "#FF1493",
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const tex = finalizeCanvasTexture(canvas, renderer);

  const paint = (logoImg: HTMLImageElement | null) => {
    if (!ctx) return;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle dual-color border matching cyan left -> magenta right
    const borderGrad = ctx.createLinearGradient(0, 0, 512, 512);
    borderGrad.addColorStop(0, accentA);
    borderGrad.addColorStop(0.5, "#8B2CFF");
    borderGrad.addColorStop(1, accentB);
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 492, 492);

    if (logoImg) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.drawImage(logoImg, 24, 24, 464, 464);
      ctx.restore();
    }
    tex.needsUpdate = true;
  };

  paint(cachedLogoImg);
  onOfficialWLogoReady(paint);
  return tex;
}

export function makeWMugTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const tex = finalizeCanvasTexture(canvas, renderer);

  const paint = (logoImg: HTMLImageElement | null) => {
    if (!ctx) return;
    ctx.fillStyle = "#08090F";
    ctx.fillRect(0, 0, 1024, 512);
    // Subtle rim shine
    const rim = ctx.createLinearGradient(0, 0, 0, 48);
    rim.addColorStop(0, "rgba(0,229,255,0.22)");
    rim.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, 1024, 48);

    if (logoImg) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      // Place logo centered on front + mirrored on back so it shows from any angle
      ctx.drawImage(logoImg, 256 - 170, 256 - 170, 340, 340);
      ctx.drawImage(logoImg, 768 - 170, 256 - 170, 340, 340);
      ctx.restore();
    }
    tex.needsUpdate = true;
  };

  paint(cachedLogoImg);
  onOfficialWLogoReady(paint);
  return tex;
}

export function makeHexWallTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#050712";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(0, 229, 255, 0.11)";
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
  const tex = finalizeCanvasTexture(canvas, renderer);

  const paint = (logoImg: HTMLImageElement | null) => {
    if (!ctx) return;
    ctx.fillStyle = "#050610";
    ctx.fillRect(0, 0, 512, 640);

    // Circuit lines matching top-right framed poster in Image 2
    ctx.strokeStyle = "rgba(0, 229, 255, 0.18)";
    ctx.lineWidth = 2;
    for (let y = 80; y < 560; y += 64) {
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(140, y);
      ctx.lineTo(180, y + 28);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(484, y);
      ctx.lineTo(372, y);
      ctx.lineTo(332, y + 28);
      ctx.stroke();
    }

    // Dual neon border
    const frameGrad = ctx.createLinearGradient(0, 0, 512, 640);
    frameGrad.addColorStop(0, accent);
    frameGrad.addColorStop(0.5, "#8B2CFF");
    frameGrad.addColorStop(1, "#FF1493");
    ctx.strokeStyle = frameGrad;
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 476, 604);

    if (logoImg) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.drawImage(logoImg, 36, 60, 440, 440);
      ctx.restore();
    }

    ctx.fillStyle = "#E8F6FF";
    ctx.textAlign = "center";
    ctx.font = "bold 36px system-ui, sans-serif";
    ctx.fillText(title, 256, 534);

    ctx.fillStyle = "#FF66C4";
    ctx.font = "bold 20px monospace";
    ctx.fillText(subtitle, 256, 578);
    ctx.textAlign = "left";
    tex.needsUpdate = true;
  };

  paint(cachedLogoImg);
  onOfficialWLogoReady(paint);
  return tex;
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

export function makePhoneScreenTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  const tex = finalizeCanvasTexture(canvas, renderer);

  const paint = (logoImg: HTMLImageElement | null) => {
    if (!ctx) return;
    const bg = ctx.createLinearGradient(0, 0, 512, 1024);
    bg.addColorStop(0, "#050718");
    bg.addColorStop(0.5, "#0B1030");
    bg.addColorStop(1, "#1C0830");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 1024);

    // Status bar (Android Galaxy style)
    ctx.fillStyle = "#CFEFFF";
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.fillText("9:41", 30, 54);
    ctx.textAlign = "right";
    ctx.fillStyle = "#00FF88";
    ctx.fillText("5G  92%", 482, 54);
    ctx.textAlign = "center";

    // Punch-hole selfie camera at top center
    ctx.fillStyle = "#020308";
    ctx.beginPath();
    ctx.arc(256, 46, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(0, 240, 255, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle W halo
    const glowL = ctx.createRadialGradient(210, 410, 12, 210, 410, 190);
    glowL.addColorStop(0, "rgba(0, 229, 255, 0.3)");
    glowL.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glowL;
    ctx.fillRect(0, 190, 512, 440);

    const glowR = ctx.createRadialGradient(310, 410, 12, 310, 410, 190);
    glowR.addColorStop(0, "rgba(255, 20, 147, 0.25)");
    glowR.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glowR;
    ctx.fillRect(0, 190, 512, 440);

    if (logoImg) {
      ctx.drawImage(logoImg, 86, 250, 340, 340);
    }

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 46px system-ui, sans-serif";
    ctx.fillText("WAVELORD", 256, 650);
    ctx.fillStyle = "#00F0FF";
    ctx.font = "bold 24px monospace";
    ctx.fillText("GALAXY ANDROID 14 • AMOLED", 256, 694);

    // Quick spec tiles at bottom
    const chips = [
      { label: "SoC: Snapdragon / Exynos", col: "#00F0FF", y: 748 },
      { label: "5000mAh Li-Ion Gas Tank", col: "#00FF88", y: 804 },
      { label: "RAM + UFS Storage + 5G", col: "#D4AF37", y: 860 },
    ];
    for (const c of chips) {
      ctx.fillStyle = "rgba(8, 12, 30, 0.86)";
      ctx.fillRect(46, c.y, 420, 44);
      ctx.strokeStyle = c.col;
      ctx.lineWidth = 2;
      ctx.strokeRect(46, c.y, 420, 44);
      ctx.fillStyle = c.col;
      ctx.font = "bold 20px monospace";
      ctx.fillText(c.label, 256, c.y + 29);
    }

    // Android gesture pill bar
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillRect(184, 974, 144, 8);
    ctx.textAlign = "left";
    tex.needsUpdate = true;
  };

  paint(cachedLogoImg);
  onOfficialWLogoReady(paint);
  return tex;
}

/**
 * Breathable dark black denim twill weave texture (for Wavelord Gaming Chair).
 * Subtle diagonal warp/weft grain so fabric reads tactile and authentic under light.
 */
export function makeDenimFabricTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#14171f";
    ctx.fillRect(0, 0, 512, 512);
    // Diagonal denim twill ridges
    for (let i = -512; i < 1024; i += 6) {
      ctx.strokeStyle = i % 12 === 0 ? "rgba(42, 50, 68, 0.34)" : "rgba(8, 10, 14, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 512, 512);
      ctx.stroke();
    }
    // Fine horizontal weft fibers
    for (let y = 0; y < 512; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? "rgba(58, 68, 90, 0.14)" : "rgba(0, 0, 0, 0.18)";
      ctx.fillRect(0, y, 512, 2);
    }
    // Subtle micro-grain speckles for authentic matte denim weave
    for (let n = 0; n < 3200; n++) {
      const gx = (n * 73) % 512;
      const gy = (n * 197 + ((n >> 3) * 11)) % 512;
      ctx.fillStyle = n % 3 === 0 ? "rgba(95, 110, 138, 0.14)" : "rgba(0, 0, 0, 0.16)";
      ctx.fillRect(gx, gy, 2, 2);
    }
  }
  const tex = finalizeCanvasTexture(canvas, renderer);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  return tex;
}

/**
 * Fine woven speaker acoustic mesh grille texture.
 */
export function makeSpeakerGrilleTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#12151e";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#040508";
    for (let y = 4; y < 256; y += 10) {
      const offset = (Math.floor(y / 10) % 2) * 5;
      for (let x = 4; x < 256; x += 10) {
        ctx.beginPath();
        ctx.arc((x + offset) % 256, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = finalizeCanvasTexture(canvas, renderer);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  return tex;
}

/**
 * Gradient cyan -> purple -> magenta embroidered trim strip texture for chair piping/stitching.
 */
export function makeCyberStitchTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, "#00F0FF");
    grad.addColorStop(0.5, "#7B2CFF");
    grad.addColorStop(1, "#FF1493");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 64);
    // Dashed stitch marks
    ctx.fillStyle = "rgba(8, 10, 18, 0.55)";
    for (let x = 0; x < 512; x += 24) {
      ctx.fillRect(x, 0, 7, 64);
    }
  }
  return finalizeCanvasTexture(canvas, renderer);
}

/**
 * True-transparent embroidered W logo decal texture (zero box, zero grey wash).
 */
export function makeTransparentWDecalTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const paint = (logoImg: HTMLImageElement | null) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 512);
    if (logoImg) {
      // Layer soft neon glow directly into alpha canvas so W pops on dark denim
      ctx.save();
      ctx.shadowColor = "rgba(0, 229, 255, 0.72)";
      ctx.shadowBlur = 18;
      ctx.drawImage(logoImg, 24, 24, 464, 464);
      ctx.shadowColor = "rgba(255, 20, 147, 0.48)";
      ctx.shadowBlur = 10;
      ctx.drawImage(logoImg, 24, 24, 464, 464);
      ctx.restore();
    }
    tex.needsUpdate = true;
  };

  paint(cachedLogoImg);
  onOfficialWLogoReady(paint);
  return tex;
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

export interface LabelClampBounds {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  minSpacing?: number;
}

/**
 * Projects, clamps with 16px+ horizontal safety margins & safe top/bottom bounds,
 * and vertically de-collides labels by 44px so two labels never overlap.
 */
export function layoutClampedLabels(
  items: ProjectedLabelItem[],
  width: number,
  height: number,
  bounds?: LabelClampBounds,
): Record<string, ClampedLabelPosition> {
  const result: Record<string, ClampedLabelPosition> = {};
  const padLeft = bounds?.left ?? 16;
  const padRight = bounds?.right ?? 16;
  const topBound = bounds?.top ?? 38;
  const bottomBound = bounds?.bottom ?? 38;
  const minSpacing = bounds?.minSpacing ?? 44;

  const minY = Math.min(topBound, Math.max(24, height * 0.25));
  const maxY = Math.max(minY + 12, height - Math.min(bottomBound, Math.max(24, height * 0.28)));

  const visibleItems = items
    .filter((it) => it.visible)
    .map((it) => {
      const safeHalf = Math.min(it.halfWidth, Math.max(54, width * 0.38));
      const minX = Math.min(width / 2 - 4, padLeft + safeHalf);
      const maxX = Math.max(width / 2 + 4, width - padRight - safeHalf);
      return {
        id: it.id,
        anchorX: it.rawX,
        anchorY: it.rawY,
        x: Math.min(Math.max(it.rawX, Math.min(minX, maxX)), Math.max(minX, maxX)),
        y: Math.min(Math.max(it.rawY, minY), maxY),
        visible: true,
      };
    })
    .sort((a, b) => a.y - b.y);

  // Forward pass: auto-push down by minSpacing (default 44px) on collision
  for (let i = 1; i < visibleItems.length; i++) {
    const prev = visibleItems[i - 1];
    const curr = visibleItems[i];
    if (curr.y - prev.y < minSpacing) {
      curr.y = prev.y + minSpacing;
    }
  }

  // Backward pass if pushed past maxY so bottom labels stay cleanly inside safe zone
  if (visibleItems.length > 0 && visibleItems[visibleItems.length - 1].y > maxY) {
    visibleItems[visibleItems.length - 1].y = maxY;
    for (let i = visibleItems.length - 2; i >= 0; i--) {
      const below = visibleItems[i + 1];
      const curr = visibleItems[i];
      if (below.y - curr.y < minSpacing) {
        curr.y = Math.max(minY, below.y - minSpacing);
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

