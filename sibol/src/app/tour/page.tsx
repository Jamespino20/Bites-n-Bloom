"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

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

type Phase = "loading-exterior" | "title" | "entering" | "loading-interior" | "tour" | "error";

export default function TourPage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("loading-exterior");
  const [progress, setProgress] = useState(0);
  const [loadLabel, setLoadLabel] = useState("Cafe exterior…");
  const [wp, setWp] = useState("WP_Main");
  const [err, setErr] = useState("");
  const stateRef = useRef<{
    renderer?: THREE.WebGLRenderer;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    mixers: Map<string, { mixer: THREE.AnimationMixer; actions: Map<string, THREE.AnimationAction>; current: THREE.AnimationAction | null }>;
    raf: number;
    pointer: { x: number; y: number };
  }>({ mixers: new Map(), raf: 0, pointer: { x: 0, y: 0 } });

  const setFade = (v: number) => {
    if (fadeRef.current) {
      fadeRef.current.style.opacity = String(v);
      fadeRef.current.style.pointerEvents = v > 0.5 ? "auto" : "none";
    }
  };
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
    const st = stateRef.current;
    if (!st.camera || !st.controls) return Promise.resolve();
    const cam = st.camera;
    const ctl = st.controls;
    const p0 = cam.position.clone();
    const p1 = new THREE.Vector3(...pos);
    const t0 = performance.now();
    return new Promise<void>((res) => {
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / ms);
        const e = 1 - Math.pow(1 - k, 3);
        cam.position.lerpVectors(p0, p1, e);
        ctl.target.set(tgt[0], tgt[1], tgt[2]);
        if (k < 1) requestAnimationFrame(step);
        else res();
      };
      requestAnimationFrame(step);
    });
  };

  const playLine = (char: string, clip: string, loop: boolean) => {
    const c = stateRef.current.mixers.get(char);
    if (!c) return;
    let next = c.actions.get(clip);
    if (!next) {
      // Fall back to first available clip (Meshy clip names may differ per export).
      next = [...c.actions.values()][0];
      if (!next) return;
    }
    next.enabled = true;
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    next.clampWhenFinished = !loop;
    if (c.current && c.current !== next) {
      try {
        c.current.crossFadeTo(next, 0.25, false);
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

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    const camera = new THREE.PerspectiveCamera(
      55,
      mount.clientWidth / mount.clientHeight,
      0.1,
      200,
    );
    camera.position.set(6, 3, 9);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.maxPolarAngle = Math.PI * 0.55;
    stateRef.current = { ...stateRef.current, renderer, camera, controls };

    const sceneTitle = new THREE.Scene();
    sceneTitle.background = new THREE.Color(0x1d2b24);
    sceneTitle.add(new THREE.AmbientLight(0xfff2df, 0.7));
    const warm = new THREE.DirectionalLight(0xffc98a, 1.2);
    warm.position.set(4, 6, 3);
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
      const m = new THREE.PointsMaterial({ color: 0xffd97a, size: 0.06, transparent: true, opacity: 0.9 });
      const pts = new THREE.Points(g, m);
      sceneTitle.add(pts);
      return pts;
    })();

    const sceneTour = new THREE.Scene();
    sceneTour.background = new THREE.Color(0x141a17);
    sceneTour.add(new THREE.AmbientLight(0xfff2df, 0.9));
    const key = new THREE.DirectionalLight(0xffe7c4, 1.1);
    key.position.set(3, 5, 2);
    sceneTour.add(key);

    let active: THREE.Scene = sceneTitle;
    const onPointer = (e: PointerEvent) => {
      stateRef.current.pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      stateRef.current.pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointer);
    const onResize = () => {
      if (!mount) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    const tick = () => {
      if (dead) return;
      const t = clock.getElapsedTime();
      const st = stateRef.current;
      const inTour = (window as unknown as { __sibolPhase?: string }).__sibolPhase === "tour";
      active = inTour ? sceneTour : sceneTitle;
      if (!inTour) {
        // Slow drift + mouse parallax around storefront framing.
        camera.position.x += ((6 + st.pointer.x * 1.2) - camera.position.x) * 0.03;
        camera.position.y += ((3 - st.pointer.y * 0.6) - camera.position.y) * 0.03;
        camera.lookAt(0, 1.2, 0);
        fireflies.position.y = Math.sin(t * 0.6) * 0.25;
        (fireflies.material as THREE.PointsMaterial).opacity = 0.65 + Math.sin(t * 2.1) * 0.25;
        warm.intensity = 1.2 + Math.sin(t * 3.7) * 0.08; // fairy flicker
      } else {
        controls.update();
      }
      for (const { mixer } of st.mixers.values()) mixer.update(0.016);
      renderer.render(active, camera);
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
            setProgress(base + span);
            resolve(g.scene);
          },
          (ev) => {
            if (ev.lengthComputable && ev.total > 0)
              setProgress(base + span * (ev.loaded / ev.total));
          },
          (e) => reject(e),
        );
      });
    const register = (root: THREE.Group, name: string, seatedBase: string | null) => {
      const mixer = new THREE.AnimationMixer(root);
      const actions = new Map<string, THREE.AnimationAction>();
      for (const clip of root.animations) {
        let c: THREE.AnimationClip = clip;
        // Keep Zhai seated: strip leg/hip tracks from gesture clips.
        if (seatedBase && clip.name !== seatedBase) {
          const tracks = clip.tracks.filter(
            (tr) => !LOWER.some((b) => tr.name.toLowerCase().includes(b)),
          );
          if (tracks.length !== clip.tracks.length)
            c = new THREE.AnimationClip(clip.name, clip.duration, tracks);
        }
        actions.set(clip.name, mixer.clipAction(c));
      }
      stateRef.current.mixers.set(name, { mixer, actions, current: null });
      if (seatedBase && actions.get(seatedBase)) {
        const base = actions.get(seatedBase)!;
        base.setLoop(THREE.LoopRepeat, Infinity);
        base.play();
        stateRef.current.mixers.get(name)!.current = base;
      }
    };

    (async () => {
      try {
        const ext = await loadOne(URLS.exterior, "Cafe exterior…", 0, 25);
        if (dead) return;
        sceneTitle.add(ext);
        setPhase("title");
        // Preload interior + cast behind the title so entering feels instant.
        const [interior, loreen, zhai] = await Promise.all([
          loadOne(URLS.interior, "Dining room…", 25, 30),
          loadOne(URLS.loreen, "Loreen…", 55, 15),
          loadOne(URLS.zhai, "Zhai…", 70, 25),
        ]);
        if (dead) return;
        sceneTour.add(interior, loreen, zhai);
        register(loreen, "loreen", null);
        register(zhai, "zhai", "ZhaiSit");
        const loreenIdle = stateRef.current.mixers.get("loreen")?.actions.get("Loreen Idle");
        loreenIdle?.setLoop(THREE.LoopRepeat, Infinity);
        loreenIdle?.play();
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
      cancelAnimationFrame(stateRef.current.raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enter = async () => {
    setPhase("entering");
    await tweenCam([3, 2.2, 5], [0, 1.2, 0], 900);
    await fadeTo(1, 500);
    // Wait for interior if still preloading.
    for (let i = 0; i < 200; i++) {
      if ((window as unknown as { __sibolReady?: boolean }).__sibolReady) break;
      await new Promise((r) => setTimeout(r, 250));
    }
    setPhase("tour");
    // Swap is implicit: tick loop reads active scene — flip via entering flag.
    const st = stateRef.current;
    // Re-point controls + camera at main viewpoint behind the fade.
    if (st.camera && st.controls) {
      st.camera.position.set(...WAYPOINTS.WP_Main.position);
      st.controls.target.set(...WAYPOINTS.WP_Main.target);
    }
    await fadeTo(0, 600);
  };

  // Track which scene renders: title phases vs tour.
  useEffect(() => {
    // Patch: expose phase to the tick loop through a custom event-free flag.
    (window as unknown as { __sibolPhase?: string }).__sibolPhase = phase;
  }, [phase]);

  const goWp = async (id: string) => {
    setWp(id);
    const w = WAYPOINTS[id];
    await tweenCam(w.position, w.target, 1100);
    if (id === "WP_Counter") playLine("loreen", "Loreen Nod", false);
    if (id === "WP_Zhai") playLine("zhai", "Critic Idle", true);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <a href="/" className="text-sm opacity-70 hover:underline">← Sibol</a>
        <h1 className="font-display text-2xl">Walk the cafe</h1>
        <span className="ml-auto text-xs opacity-60">3D tour · 2D menu at the PC</span>
      </div>
      <div ref={mountRef} className="relative w-full overflow-hidden rounded-2xl border border-sibol-sand bg-black" style={{ height: "62vh", minHeight: 420 }}>
        <div ref={fadeRef} className="absolute inset-0 bg-white transition-none" style={{ opacity: 0, pointerEvents: "none", zIndex: 20 }} />
        {(phase === "loading-exterior" || phase === "loading-interior") && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-sibol-green text-sibol-cream">
            <p className="text-xs uppercase tracking-[0.25em] opacity-80">Sibol Cafe</p>
            <p className="font-display text-3xl mt-1">{loadLabel}</p>
            <div className="mt-4 h-2 w-64 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-sibol-cream transition-all" style={{ width: `${Math.round(progress)}%` }} />
            </div>
            <p className="mt-2 text-sm opacity-80">{Math.round(progress)}%</p>
          </div>
        )}
        {phase === "title" && (
          <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center pb-8">
            <button onClick={enter} className="rounded-full bg-sibol-cream px-8 py-3 font-bold text-sibol-green shadow-lg">
              Enter the cafe →
            </button>
          </div>
        )}
        {phase === "entering" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center text-white">
            <p className="font-display text-2xl">Pushing the door open…</p>
          </div>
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
      </div>
      {phase === "tour" && (
        <div className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {Object.entries(WAYPOINTS).map(([id, w]) => (
              <button
                key={id}
                onClick={() => goWp(id)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm border ${id === wp ? "bg-sibol-green text-white" : "bg-white"}`}
              >
                {w.label}
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-sibol-sand bg-white p-4">
            {wp === "WP_PC" ? (
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <div className="font-bold">Ordering PC</div>
                  <div className="text-sm opacity-70">Checkout, claim codes, and QR live here — same 2D flow, same prices.</div>
                </div>
                <a href="/menu" className="ml-auto rounded-full bg-sibol-green px-6 py-2 font-bold text-white">
                  Open the menu ↓
                </a>
              </div>
            ) : wp === "WP_Wall" ? (
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <div className="font-bold">Freedom Wall</div>
                  <div className="text-sm opacity-70">Notes are moderated before they show up.</div>
                </div>
                <a href="/wall" className="ml-auto rounded-full bg-sibol-green px-6 py-2 font-bold text-white">
                  Visit the wall →
                </a>
              </div>
            ) : (
              <div className="space-y-2">
                {(LINES[wp] ?? []).map((l, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <button
                      onClick={() => playLine(l.char, l.clip, l.loop)}
                      className="rounded-full border border-sibol-green px-3 py-1 font-bold text-sibol-green"
                    >
                      ▶
                    </button>
                    <span className="opacity-80">{l.line ?? l.clip}</span>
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
