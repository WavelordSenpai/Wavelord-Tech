import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createCyberRenderer, scheduleNextTick } from "../lib/threeSetup";

type FaceKey = "U" | "D" | "L" | "R" | "F" | "B";

interface MoveDef {
  axis: "x" | "y" | "z";
  layer: -1 | 0 | 1;
  angle: number;
  label: string;
}

const MOVES: Record<FaceKey, MoveDef> = {
  U: { axis: "y", layer: 1, angle: -Math.PI / 2, label: "U" },
  D: { axis: "y", layer: -1, angle: Math.PI / 2, label: "D" },
  R: { axis: "x", layer: 1, angle: -Math.PI / 2, label: "R" },
  L: { axis: "x", layer: -1, angle: Math.PI / 2, label: "L" },
  F: { axis: "z", layer: 1, angle: -Math.PI / 2, label: "F" },
  B: { axis: "z", layer: -1, angle: Math.PI / 2, label: "B" },
};

const FACE_KEYS: FaceKey[] = ["U", "D", "L", "R", "F", "B"];

/**
 * Playable 3D 3x3 Rubik's Cube pop-up powered by Three.js.
 * Supports Orbit drag, mobile-friendly face rotation controls, Scramble, Solve (animated unwind), and Reset.
 */
export default function RubiksCubeModal({ onClose }: { onClose: () => void }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<{
    queueMove: (face: FaceKey, dir: 1 | -1, record?: boolean) => void;
    scramble: () => void;
    solve: () => void;
    reset: () => void;
  } | null>(null);

  const [movesCount, setMovesCount] = useState(0);
  const [status, setStatus] = useState("Solved — drag to inspect or turn faces!");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const bundle = createCyberRenderer(container);
    const { renderer, isSoftwareGl } = bundle;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);

    const w = Math.max(container.clientWidth || 300, 260);
    const h = Math.max(container.clientHeight || 300, 260);
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
    camera.position.set(4.6, 3.8, 5.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 9.0;
    controls.target.set(0, 0, 0);
    controls.update();

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const key = new THREE.DirectionalLight(0xe8f6ff, 1.1);
    key.position.set(5, 8, 6);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x8be9ff, 0.55);
    fill.position.set(-6, -3, -4);
    scene.add(fill);

    const cubeRoot = new THREE.Group();
    scene.add(cubeRoot);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0e1118, roughness: 0.45, metalness: 0.15 });
    const stickerColors = {
      R: 0xff2d55, // Right = Red/Pink
      L: 0xff7a00, // Left = Orange
      U: 0xf5f7ff, // Up = Crisp White
      D: 0xffd500, // Down = Yellow
      F: 0x00ff88, // Front = Neon Green
      B: 0x00a8ff, // Back = Cyber Blue
    };

    interface CubieEntry {
      mesh: THREE.Mesh;
      gx: number;
      gy: number;
      gz: number;
    }

    const cubies: CubieEntry[] = [];
    const buildCube = () => {
      while (cubeRoot.children.length) {
        const ch = cubeRoot.children[0];
        cubeRoot.remove(ch);
      }
      cubies.length = 0;

      const geo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
      for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
          for (let z = -1; z <= 1; z++) {
            const mats: THREE.Material[] = [
              x === 1 ? new THREE.MeshStandardMaterial({ color: stickerColors.R, roughness: 0.25 }) : bodyMat,
              x === -1 ? new THREE.MeshStandardMaterial({ color: stickerColors.L, roughness: 0.25 }) : bodyMat,
              y === 1 ? new THREE.MeshStandardMaterial({ color: stickerColors.U, roughness: 0.25 }) : bodyMat,
              y === -1 ? new THREE.MeshStandardMaterial({ color: stickerColors.D, roughness: 0.25 }) : bodyMat,
              z === 1 ? new THREE.MeshStandardMaterial({ color: stickerColors.F, roughness: 0.25 }) : bodyMat,
              z === -1 ? new THREE.MeshStandardMaterial({ color: stickerColors.B, roughness: 0.25 }) : bodyMat,
            ];
            const m = new THREE.Mesh(geo, mats);
            m.position.set(x, y, z);
            cubeRoot.add(m);
            cubies.push({ mesh: m, gx: x, gy: y, gz: z });
          }
        }
      }
    };
    buildCube();

    interface QueuedMove {
      face: FaceKey;
      dir: 1 | -1;
      record: boolean;
      speed?: number;
    }
    const history: { face: FaceKey; dir: 1 | -1 }[] = [];
    const moveQueue: QueuedMove[] = [];
    let activeMove: {
      def: MoveDef;
      dir: 1 | -1;
      pivot: THREE.Group;
      members: CubieEntry[];
      targetAngle: number;
      currentAngle: number;
      speed: number;
    } | null = null;

    const startNextMove = () => {
      if (activeMove || moveQueue.length === 0) {
        if (!activeMove && moveQueue.length === 0) setBusy(false);
        return;
      }
      const next = moveQueue.shift()!;
      const def = MOVES[next.face];
      const pivot = new THREE.Group();
      cubeRoot.add(pivot);
      const members = cubies.filter((c) => c[def.axis === "x" ? "gx" : def.axis === "y" ? "gy" : "gz"] === def.layer);
      for (const m of members) {
        pivot.attach(m.mesh);
      }
      if (next.record) {
        history.push({ face: next.face, dir: next.dir });
        setMovesCount(history.length);
      }
      setBusy(true);
      activeMove = {
        def,
        dir: next.dir,
        pivot,
        members,
        targetAngle: def.angle * next.dir,
        currentAngle: 0,
        speed: next.speed ?? 10,
      };
    };

    const queueMove = (face: FaceKey, dir: 1 | -1, record = true, speed = 10) => {
      moveQueue.push({ face, dir, record, speed });
      if (record) setStatus(`Turned ${face}${dir === -1 ? "'" : ""}`);
      startNextMove();
    };

    const scramble = () => {
      if (activeMove || moveQueue.length > 0) return;
      setStatus("Scrambling 10 moves...");
      let last: FaceKey | null = null;
      for (let i = 0; i < 10; i++) {
        let f = FACE_KEYS[Math.floor(Math.random() * FACE_KEYS.length)];
        while (f === last) f = FACE_KEYS[Math.floor(Math.random() * FACE_KEYS.length)];
        last = f;
        const dir: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
        queueMove(f, dir, true, 16);
      }
    };

    const solve = () => {
      if (activeMove || moveQueue.length > 0) return;
      if (history.length === 0) {
        setStatus("Already solved!");
        return;
      }
      setStatus("Solving step-by-step...");
      const unwind = [...history].reverse();
      history.length = 0;
      setMovesCount(0);
      for (const mv of unwind) {
        moveQueue.push({ face: mv.face, dir: (mv.dir * -1) as 1 | -1, record: false, speed: 15 });
      }
      startNextMove();
    };

    const reset = () => {
      moveQueue.length = 0;
      activeMove = null;
      history.length = 0;
      buildCube();
      setMovesCount(0);
      setBusy(false);
      setStatus("Solved & Reset!");
    };

    apiRef.current = { queueMove, scramble, solve, reset };

    const ro = new ResizeObserver(() => {
      const rw = Math.max(container.clientWidth || 300, 260);
      const rh = Math.max(container.clientHeight || 300, 260);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh, false);
    });
    ro.observe(container);

    let disposed = false;
    let lastTime = performance.now();
    let tick = 0;

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (activeMove) {
        const step = Math.sign(activeMove.targetAngle) * activeMove.speed * dt;
        const remaining = activeMove.targetAngle - activeMove.currentAngle;
        if (Math.abs(step) >= Math.abs(remaining)) {
          activeMove.currentAngle = activeMove.targetAngle;
          activeMove.pivot.rotation[activeMove.def.axis] = activeMove.targetAngle;
          activeMove.pivot.updateMatrixWorld(true);
          for (const m of activeMove.members) {
            cubeRoot.attach(m.mesh);
            m.gx = Math.round(m.mesh.position.x);
            m.gy = Math.round(m.mesh.position.y);
            m.gz = Math.round(m.mesh.position.z);
            m.mesh.position.set(m.gx, m.gy, m.gz);
          }
          cubeRoot.remove(activeMove.pivot);
          activeMove = null;
          if (moveQueue.length === 0) {
            setBusy(false);
            if (history.length === 0) setStatus("Solved!");
          } else {
            startNextMove();
          }
        } else {
          activeMove.currentAngle += step;
          activeMove.pivot.rotation[activeMove.def.axis] = activeMove.currentAngle;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      tick = scheduleNextTick(renderer, isSoftwareGl, () => disposed, animate);
    };
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(tick);
      window.clearTimeout(tick);
      ro.disconnect();
      controls.dispose();
      bundle.dispose(scene);
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Playable 3D Rubik's Cube"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 86,
        background: "rgba(3, 4, 14, 0.82)",
        display: "grid",
        placeItems: "center",
        padding: 12,
      }}
      onClick={onClose}
    >
      <div
        className="card vr-hud-panel"
        style={{
          width: "min(460px, 100%)",
          maxHeight: "94vh",
          overflowY: "auto",
          border: "1.5px solid #00F0FF",
          boxShadow: "0 0 36px rgba(0,240,255,0.32), 0 0 28px rgba(255,45,149,0.22)",
          display: "grid",
          gap: 10,
          padding: 14,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <div>
            <strong style={{ color: "#00F0FF", fontSize: 16 }}>3×3 Rubik&apos;s Cube</strong>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              {status} ({movesCount} moves)
            </div>
          </div>
          <button
            type="button"
            className="ghost"
            onClick={onClose}
            style={{ minHeight: 40, minWidth: 40, padding: "4px 10px" }}
            aria-label="Close Rubik's Cube"
          >
            ✕
          </button>
        </div>

        {/* 3D Interactive Cube Viewport */}
        <div
          ref={mountRef}
          style={{
            width: "100%",
            height: 280,
            borderRadius: 14,
            overflow: "hidden",
            border: "1px solid rgba(0,240,255,0.3)",
            background: "#050510",
            touchAction: "none",
          }}
        />

        {/* Quick Face Rotation Buttons (Touch-Friendly!) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6 }}>
          {FACE_KEYS.map((f) => (
            <button
              key={f}
              type="button"
              className="ghost"
              disabled={busy}
              onClick={() => apiRef.current?.queueMove(f, 1, true)}
              style={{ minHeight: 44, padding: 0, fontSize: 13 }}
            >
              {f}
            </button>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6 }}>
          {FACE_KEYS.map((f) => (
            <button
              key={`${f}'`}
              type="button"
              className="ghost"
              disabled={busy}
              onClick={() => apiRef.current?.queueMove(f, -1, true)}
              style={{ minHeight: 40, padding: 0, fontSize: 12, color: "#B9CDE6" }}
            >
              {f}&apos;
            </button>
          ))}
        </div>

        {/* Scramble / Solve / Reset Bar */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          <button type="button" className="purple" disabled={busy} onClick={() => apiRef.current?.scramble()}>
            Scramble
          </button>
          <button type="button" className="success" disabled={busy} onClick={() => apiRef.current?.solve()}>
            Solve
          </button>
          <button type="button" className="gold" onClick={() => apiRef.current?.reset()}>
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
