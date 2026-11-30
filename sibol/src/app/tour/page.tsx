"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

const BASE =
  process.env.NEXT_PUBLIC_GLB_BASE ??
  "https://rr9ezkhgdgj0zz1t.public.blob.vercel-storage.com";

const URLS = {
  exterior: `${BASE}/cafe-sibol.glb`,
  interior: `${BASE}/cafe-interior.glb`,
  loreen: `${BASE}/loreen-web.glb`,
  zhai: `${BASE}/zhai-web.glb`,
};

// Inline from sibol/GLBs/web/waypoints.json (gitignored) so builds don't depend on it.
const WAYPOINTS: Record<string, { position: [number, number, number]; target: [number, number, number]; label: string }> = {
  WP_Main: { position: [0.0, -5.0, 1.6], target: [-0.3, 1.5, 1.0], label: "Entrance" },
  WP_Counter: { position: [0.6, -2.2, 1.5], target: [-1.2, -2.0, 0.9], label: "Counter" },
  WP_PC: { position: [0.0, -3.4, 1.35], target: [-0.85, -3.55, 0.95], label: "Order PC" },
  WP_Zhai: { position: [-0.55, 2.8, 1.55], target: [-2.0, 4.3, 0.8], label: "Zhai" },
  WP_Wall: { position: [0.3, 2.8, 1.6], target: [-0.3, 4.75, 1.45], label: "Freedom Wall" },
};

// Inline from sibol/GLBs/web/dialogueMap.json.
const LINES: Record<string, { char: string; clip: string; loop: boolean; line: string | null }[]> = {
  WP_Counter: [
    { char: "loreen", clip: "Loreen Nod", loop: false, line: "Welcome to Sibol! What can I get you?" },
    { char: "loreen", clip: "Loreen Nod", loop: false, line: "Here's your order!" },
    { char: "loreen", clip: "Loreen Nod", loop: false, line: "Thanks, come again!" },
  ],
  WP_Zhai: [
    { char: "zhai", clip: "Critic Idle", loop: true, line: "Oh. Another customer." },
    { char: "zhai", clip: "Taste Test", loop: false, line: "Let me judge this." },
    { char: "zhai", clip: "Delighted Verdict", loop: false, line: "Okay... this slaps." },
    { char: "zhai", clip: "Unimpressed Stare", loop: true, line: "I've had better. Much better." },
    { char: "zhai", clip: "Sassy Dismissal", loop: false, line: "We're done here." },
  ],
};

const LOWER = ["hip", "thigh", "shin", "foot", "leg", "root"];

// Live waypoints: JSON snapshot above is in BLENDER convention [x, depth-y, up-z].
// bl() converts to three [x, up-y, -depth-z]. GLB empty world positions are
// already three-space and used as-is. Targets always come from converted JSON.
const bl = (p: [number, number, number]): [number, number, number] => [p[0], p[2], -p[1]];
let ACTIVE_WP: typeof WAYPOINTS = Object.fromEntries(
  Object.entries(WAYPOINTS).map(([k, w]) => [k, { ...w, position: bl(w.position), target: bl(w.target) }]),
);

type Phase = "loading-exterior" | "title" | "entering" | "tour" | "error";

export default function TourPage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("loading-exterior");
  const [progress, setProgress] = useState(0);
  const [loadLabel, setLoadLabel] = useState("Cafe exterior…");
  const [wp, setWp] = useState("WP_Main");
  const [err, setErr] = useState("");
  const live = useRef({
    renderer: null as THREE.WebGLRenderer | null,
    camera: null as THREE.PerspectiveCamera | null,
    look: new THREE.Vector3(0, 1.2, 0),
    tweening: false,
    mixers: new Map<string, { mixer: THREE.AnimationMixer; actions: Map<string, THREE.AnimationAction>; current: THREE.AnimationAction | null }>(),
    raf: 0,
    pointer: { x: 0, y: 0 },
  });

  const fadeTo = (target: number, ms = 800) =>
    new Promise<void>((res) => {
      const el = fadeRef.current;
      if (!el) return res();
      const from = parseFloat(el.style.opacity || "0");
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / ms);
        el.style.opacity = String(from + (target - from) * k);
        if (k < 1) requestAnimationFrame(step);
        else {
          el.style.pointerEvents = target > 0.5 ? "auto" : "none";
          res();
        }
      };
      requestAnimationFrame(step);
    });

  const tweenCam = (pos: [number, number, number], tgt: [number, number, number], ms = 1200) => {
    const st = live.current;
    if (!st.camera) return Promise.resolve();
    const cam = st.camera;
    const p0 = cam.position.clone();
    const p1 = new THREE.Vector3(...pos);
    const l0 = st.look.clone();
    const l1 = new THREE.Vector3(...tgt);
    st.tweening = true;
    const t0 = performance.now();
    return new Promise<void>((res) => {
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / ms);
        const e = 1 - Math.pow(1 - k, 3);
        cam.position.lerpVectors(p0, p1, e);
        st.look.lerpVectors(l0, l1, e);
        cam.lookAt(st.look);
        if (k < 1) requestAnimationFrame(step);
        else {
          st.tweening = false;
          res();
        }
      };
      requestAnimationFrame(step);
    });
  };

  const playLine = (char: string, clip: string, loop: boolean) => {
    const c = live.current.mixers.get(char);
    if (!c) return;
    // Procedural nod/shake envelope (Meshy clips are single-frame).
    const proc = (c as unknown as { proc?: { nod: number } }).proc;
    if (proc) proc.nod = 1;
    let next = c.actions.get(clip);
    if (!next) {
      next = [...c.actions.values()][0];
      if (!next) return;
    }
    next.enabled = true;
    try {
      next.reset();
    } catch {
      /* best effort */
    }
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    next.clampWhenFinished = !loop;
    if (c.current && c.current !== next) {
      try {
        c.current.crossFadeTo(next, 0.3, false);
      } catch {
        next.play();
      }
    } else next.play();
    c.current = next;
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let dead = false;
    const st = live.current;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);
    // Front of the diorama, down the path axis: Blender (−1,−11,2.6) → three below.
    camera.position.set(-1, 2.6, 11);
    st.renderer = renderer;
    st.camera = camera;
    st.look.set(0, 1.2, 0);

    const sceneTitle = new THREE.Scene();
    sceneTitle.background = new THREE.Color(0xd8e4dc);
    sceneTitle.add(new THREE.HemisphereLight(0xcfe0f5, 0x8a9a7a, 1.0));
    sceneTitle.add(new THREE.AmbientLight(0xfff4e2, 0.35));
    const warm = new THREE.DirectionalLight(0xffdfb0, 2.4);
    warm.position.set(6, 9, 5);
    warm.castShadow = true;
    warm.shadow.mapSize.set(1024, 1024);
    warm.shadow.camera.left = -14;
    warm.shadow.camera.right = 14;
    warm.shadow.camera.top = 14;
    warm.shadow.camera.bottom = -14;
    sceneTitle.add(warm);
    const fireflies = (() => {
      const n = 140;
      const g = new THREE.BufferGeometry();
      const p = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        p[i * 3] = (Math.random() - 0.5) * 16;
        p[i * 3 + 1] = Math.random() * 4 + 0.3;
        p[i * 3 + 2] = (Math.random() - 0.5) * 16;
      }
      g.setAttribute("position", new THREE.BufferAttribute(p, 3));
      // Soft round sprite — square Points read as "cubes".
      const cv = document.createElement("canvas");
      cv.width = cv.height = 64;
      const ctx = cv.getContext("2d")!;
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.35, "rgba(255,240,200,0.9)");
      grad.addColorStop(1, "rgba(255,240,200,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(cv);
      const pts = new THREE.Points(
        g,
        new THREE.PointsMaterial({ map: tex, color: 0xffd97a, size: 0.12, transparent: true, opacity: 0.9, depthWrite: false }),
      );
      sceneTitle.add(pts);
      return pts;
    })();

    const sceneTour = new THREE.Scene();
    sceneTour.background = new THREE.Color(0x141a17);
    sceneTour.add(new THREE.AmbientLight(0xfff2df, 0.9));
    const key = new THREE.DirectionalLight(0xffe7c4, 1.1);
    key.position.set(3, 5, 2);
    sceneTour.add(key);

    const onPointer = (e: PointerEvent) => {
      st.pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      st.pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointer);
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);
    (window as unknown as { __sibolLive?: unknown }).__sibolLive = st;

    const clock = new THREE.Clock();
    const tick = () => {
      if (dead) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const inTour = (window as unknown as { __sibolPhase?: string }).__sibolPhase === "tour";
      if (!inTour) {
        camera.position.x += (-1 + st.pointer.x * 1.0 - camera.position.x) * 0.03;
        camera.position.y += (2.6 - st.pointer.y * 0.5 - camera.position.y) * 0.03;
        camera.lookAt(0, 1.2, 0);
        fireflies.position.y = Math.sin(t * 0.6) * 0.25;
        (fireflies.material as THREE.PointsMaterial).opacity = 0.65 + Math.sin(t * 2.1) * 0.25;
        warm.intensity = 1.2 + Math.sin(t * 3.7) * 0.08;
      } else if (!st.tweening) {
        // View only: no user movement — gentle idle sway around the waypoint.
        camera.position.y += Math.sin(t * 0.8) * 0.0006;
        camera.lookAt(
          st.look.x + Math.sin(t * 0.5) * 0.03,
          st.look.y + Math.sin(t * 0.7) * 0.02,
          st.look.z,
        );
      }
      for (const { mixer } of st.mixers.values()) mixer.update(dt || 0.016);
      // Procedural idle: sway spines, bob heads, breathe arms. Runs after the
      // mixer so single-frame Meshy clips can't freeze the cast.
      for (const [nm, c] of st.mixers) {
        const P = (c as unknown as { proc?: {
          bones: Record<string, THREE.Bone | null>;
          base: Record<string, { p: THREE.Vector3; e: THREE.Euler }>;
          nod: number;
        } }).proc;
        if (!P) continue;
        if (P.nod > 0) P.nod = Math.max(0, P.nod - dt * 1.1);
        const nodEnv = Math.sin(Math.min(1, 1 - P.nod) * Math.PI);
        const at = (k: string, fn: (b: THREE.Bone, bs: { p: THREE.Vector3; e: THREE.Euler }) => void) => {
          const b = P.bones[k];
          const bs = P.base[k];
          if (b && bs) fn(b, bs);
        };
        if (nm !== "zhai")
          at("hips", (b, bs) => { b.position.y = bs.p.y + Math.sin(t * 1.8) * 0.008; });
        at("spine", (b, bs) => {
          b.rotation.z = bs.e.z + Math.sin(t * 1.3) * 0.02;
          b.rotation.x = bs.e.x + Math.sin(t * 0.9 + 1) * 0.015;
        });
        at("head", (b, bs) => {
          b.rotation.y = bs.e.y + Math.sin(t * 0.6) * 0.09;
          b.rotation.x = bs.e.x + nodEnv * 0.38;
        });
        at("upperarmL", (b, bs) => { b.rotation.z = bs.e.z + Math.sin(t * 1.5) * 0.035; });
        at("upperarmR", (b, bs) => { b.rotation.z = bs.e.z - Math.sin(t * 1.5 + 0.6) * 0.035; });
      }
      renderer.render(inTour ? sceneTour : sceneTitle, camera);
      st.raf = requestAnimationFrame(tick);
    };
    tick();

    const draco = new DRACOLoader();
    draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    const loadOne = (url: string, label: string, base: number, span: number) =>
      new Promise<THREE.Group>((resolve, reject) => {
        setLoadLabel(label);
        loader.load(
          url,
          (g) => {
            // Clips live on the gltf object, NOT on the scene — copy them over
            // or every character stays in T-pose with zero actions.
            g.scene.animations = g.animations ?? [];
            // Pull WP_* empties out of non-default scenes (interior keeps
            // Counter/Entry/Tables in a second scene). attach() keeps world coords.
            for (const s of g.scenes ?? []) {
              if (s === g.scene) continue;
              const empties: THREE.Object3D[] = [];
              s.traverse((o) => {
                if (/^WP_/i.test(o.name)) empties.push(o);
              });
              for (const e of empties) g.scene.attach(e);
            }
            setProgress(base + span);
            resolve(g.scene);
          },
          (ev) => {
            if (ev.total > 0) setProgress(base + span * (ev.loaded / ev.total));
          },
          (e) => reject(e),
        );
      });
    const register = (root: THREE.Group, name: string, seatedBase: string | null) => {
      const mixer = new THREE.AnimationMixer(root);
      const actions = new Map<string, THREE.AnimationAction>();
      const boneNames: string[] = [];
      root.traverse((o) => {
        if ((o as THREE.Bone).isBone) boneNames.push(o.name);
      });
      console.log(`[sibol] ${name} bones (${boneNames.length}):`, boneNames.slice(0, 30).join(" | "));
      // Retarget: tracks use Blender dot names (collar.L) while exported
      // nodes use underscores (collarL). Without this nothing binds → T-pose.
      const fixTrack = (t: string) => t.replace(/\.([LR])(?=\.)/, "$1");
      for (const clip of root.animations ?? []) {
        const renamed = clip.tracks.map((tr) => {
          const fixed = fixTrack(tr.name);
          if (fixed === tr.name) return tr;
          const c = tr.clone();
          c.name = fixed;
          return c;
        });
        let c: THREE.AnimationClip = clip;
        if (renamed.some((t, i) => t !== clip.tracks[i]))
          c = new THREE.AnimationClip(clip.name, clip.duration, renamed);
        if (seatedBase && clip.name !== seatedBase) {
          const tracks = c.tracks.filter(
            (tr) => !LOWER.some((b) => tr.name.toLowerCase().includes(b)),
          );
          if (tracks.length !== c.tracks.length && tracks.length > 0)
            c = new THREE.AnimationClip(clip.name, clip.duration, tracks);
        }
        actions.set(clip.name, mixer.clipAction(c));
        if (clip === root.animations[0] || clip.name === "Loreen Nod" || clip.name === "ZhaiSit") {
          console.log(
            `[sibol] ${name} clip "${clip.name}" tracks:`,
            clip.tracks.slice(0, 6).map((t) => t.name).join(" | "),
          );
        }
      }
      st.mixers.set(name, { mixer, actions, current: null });
      // Procedural life layer: Meshy gesture clips are single-frame, so idle
      // sway + nods are synthesized on the bones every frame (see tick).
      const entry = st.mixers.get(name)!;
      const find = (n: string) => root.getObjectByName(n) as THREE.Bone | null;
      const pb: Record<string, THREE.Bone | null> = {
        hips: find("hips"),
        spine: find("spine"),
        head: find("head"),
        upperarmL: find("upperarmL"),
        upperarmR: find("upperarmR"),
      };
      const base: Record<string, { p: THREE.Vector3; e: THREE.Euler }> = {};
      for (const [k, b] of Object.entries(pb))
        if (b) base[k] = { p: b.position.clone(), e: b.rotation.clone() };
      (entry as unknown as { proc?: unknown }).proc = { bones: pb, base, nod: 0 };
      if (seatedBase && actions.get(seatedBase)) {
        const base = actions.get(seatedBase)!;
        base.setLoop(THREE.LoopRepeat, Infinity);
        base.play();
        st.mixers.get(name)!.current = base;
      }
    };

    (async () => {
      try {
        const ext = await loadOne(URLS.exterior, "Cafe exterior…", 0, 25);
        if (dead) return;
        ext.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            m.castShadow = true;
            m.receiveShadow = true;
          }
        });
        sceneTitle.add(ext);
        setPhase("title");
        const [interior, loreen, zhai] = await Promise.all([
          loadOne(URLS.interior, "Dining room…", 25, 30),
          loadOne(URLS.loreen, "Loreen…", 55, 15),
          loadOne(URLS.zhai, "Zhai…", 70, 25),
        ]);
        if (dead) return;
        // Ground truth: authored waypoint empties inside the GLB beat the JSON snapshot.
        {
          const v = new THREE.Vector3();
          const hits: string[] = [];
          interior.traverse((o) => {
            const m = o.name.match(/WP[_\-\s]?(Main|Counter|PC|Zhai|Wall)/i);
            if (!m || o === interior) return;
            const low = m[1].toLowerCase();
            const id = low === "pc" ? "WP_PC" : ("WP_" + low.charAt(0).toUpperCase() + low.slice(1));
            if (!(id in ACTIVE_WP)) return;
            o.getWorldPosition(v);
            ACTIVE_WP = {
              ...ACTIVE_WP,
              [id]: { ...ACTIVE_WP[id], position: [v.x, v.y, v.z] },
            };
            hits.push(`${o.name}->${id} [${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}]`);
          });
          console.log("[sibol] waypoint empties:", hits.length ? hits.join(" ") : "none — using JSON fallback");
          console.log("[sibol] active waypoints:", JSON.stringify(ACTIVE_WP));
        }
        sceneTour.add(interior, loreen, zhai);
        register(loreen, "loreen", null);
        register(zhai, "zhai", "ZhaiSit");
        console.log("[sibol] loreen clips:", [...(st.mixers.get("loreen")?.actions.keys() ?? [])].join(" | "));
        console.log("[sibol] zhai clips:", [...(st.mixers.get("zhai")?.actions.keys() ?? [])].join(" | "));
        (window as unknown as { __sibol?: unknown }).__sibol = {
          wp: ACTIVE_WP,
          loreen: [...(st.mixers.get("loreen")?.actions.keys() ?? [])],
          zhai: [...(st.mixers.get("zhai")?.actions.keys() ?? [])],
        };
        setProgress(100);
        (window as unknown as { __sibolReady?: boolean }).__sibolReady = true;
      } catch (e) {
        console.error(e);
        if (!dead) {
          setErr("A 3D file failed to load. Check your connection and reload.");
          setPhase("error");
        }
      }
    })();

    return () => {
      dead = true;
      cancelAnimationFrame(st.raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) mount.removeChild(renderer.domElement);
      st.mixers.clear();
      st.renderer = null;
      st.camera = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    (window as unknown as { __sibolPhase?: string }).__sibolPhase =
      phase === "tour" ? "tour" : "title";
  }, [phase]);

  const enter = async () => {
    setPhase("entering");
    // Dolly toward the door (three coords), then cut inside behind the fade.
    await tweenCam([-0.5, 2.0, 6.5], [0, 1.2, 0], 900);
    await fadeTo(1, 500);
    for (let i = 0; i < 240; i++) {
      if ((window as unknown as { __sibolReady?: boolean }).__sibolReady) break;
      await new Promise((r) => setTimeout(r, 250));
    }
    const st = live.current;
    if (st.camera) {
      st.camera.position.set(...ACTIVE_WP.WP_Main.position);
      st.look.set(...ACTIVE_WP.WP_Main.target);
      st.camera.lookAt(st.look);
    }
    setPhase("tour");
    setWp("WP_Main");
    await fadeTo(0, 600);
    // Idle loops so nobody is frozen on arrival.
    playLine("loreen", "Loreen Idle", true);
    playLine("zhai", "Critic Idle", true);
  };

  const goWp = async (id: string) => {
    setWp(id);
    const w = ACTIVE_WP[id];
    await tweenCam(w.position, w.target, 1100);
    if (id === "WP_Counter") playLine("loreen", "Loreen Nod", false);
    if (id === "WP_Zhai") playLine("zhai", "Critic Idle", true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <div ref={mountRef} className="absolute inset-0" />
      <div ref={fadeRef} className="absolute inset-0 bg-white" style={{ opacity: 0, pointerEvents: "none" }} />
      <a href="/" className="absolute left-4 top-4 z-30 rounded-full bg-black/50 px-4 py-2 text-sm text-white backdrop-blur">
        ← Sibol
      </a>
      {(phase === "loading-exterior" || phase === "entering") && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-sibol-green text-sibol-cream">
          <p className="text-xs uppercase tracking-[0.25em] opacity-80">Sibol Cafe</p>
          <p className="font-display text-3xl mt-1">{phase === "entering" ? "Pushing the door open…" : loadLabel}</p>
          <div className="mt-4 h-2 w-64 overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-sibol-cream transition-all" style={{ width: `${Math.round(progress)}%` }} />
          </div>
          <p className="mt-2 text-sm opacity-80">{Math.round(progress)}%</p>
        </div>
      )}
      {phase === "title" && (
        <button onClick={enter} className="absolute inset-x-0 bottom-10 z-10 mx-auto w-fit rounded-full bg-sibol-cream px-8 py-3 font-bold text-sibol-green shadow-lg">
          Enter the cafe →
        </button>
      )}
      {phase === "error" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-sibol-green text-sibol-cream">
          <p className="font-display text-2xl">The door is stuck</p>
          <p className="mt-2 text-sm opacity-80">{err}</p>
          <a href="/menu" className="mt-4 rounded-full bg-sibol-cream px-6 py-2 font-bold text-sibol-green">
            Skip to the 2D menu ↓
          </a>
        </div>
      )}
      {phase === "tour" && (
        <div className="absolute inset-x-0 bottom-0 z-10 space-y-2 p-4">
          <div className="flex justify-center gap-2 overflow-x-auto">
            {Object.entries(ACTIVE_WP).map(([id, w]) => (
              <button
                key={id}
                onClick={() => goWp(id)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm backdrop-blur ${id === wp ? "bg-sibol-cream font-bold text-sibol-green" : "bg-black/50 text-white"}`}
              >
                {w.label}
              </button>
            ))}
          </div>
          <div className="mx-auto max-w-2xl rounded-xl bg-black/55 p-3 text-white backdrop-blur">
            {wp === "WP_PC" ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="text-sm opacity-80">Ordering PC — same 2D flow, same prices.</div>
                <a href="/menu" className="ml-auto rounded-full bg-sibol-cream px-5 py-2 text-sm font-bold text-sibol-green">
                  Open the menu ↓
                </a>
              </div>
            ) : wp === "WP_Wall" ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="text-sm opacity-80">Freedom Wall — notes are moderated first.</div>
                <a href="/wall" className="ml-auto rounded-full bg-sibol-cream px-5 py-2 text-sm font-bold text-sibol-green">
                  Visit the wall →
                </a>
              </div>
            ) : (
              <div className="space-y-1.5">
                {(LINES[wp] ?? []).map((l, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <button
                      onClick={() => playLine(l.char, l.clip, l.loop)}
                      className="rounded-full border border-sibol-cream px-3 py-0.5 font-bold"
                    >
                      ▶
                    </button>
                    <span className="opacity-85">{l.line ?? l.clip}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
