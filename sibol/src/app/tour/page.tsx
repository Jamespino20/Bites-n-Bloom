"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Tracker } from "@/app/track/[code]/tracker";
import { TREES } from "./trees";

const BASE =
  process.env.NEXT_PUBLIC_GLB_BASE ??
  "https://rr9ezkhgdgj0zz1t.public.blob.vercel-storage.com";

const URLS = {
  exterior: `${BASE}/cafe-sibol-ktx.glb`,
  interior: `${BASE}/cafe-interior-ktx.glb`,
  loreen: `${BASE}/loreen-web-v2.glb`,
  zhai: `${BASE}/zhai-web-v2.glb`,
};

// Inline from sibol/GLBs/web/waypoints.json (gitignored) so builds don't depend on it.
const WAYPOINTS: Record<
  string,
  {
    position: [number, number, number];
    target: [number, number, number];
    label: string;
  }
> = {
  WP_Main: {
    position: [0.0, -5.0, 1.6],
    target: [-0.3, 1.5, 1.0],
    label: "Entrance",
  },
  WP_Counter: {
    position: [0.3, -3.7, 1.4],
    target: [-1.75, -1.1, 1.0],
    label: "Counter",
  },
  WP_PC: {
    position: [0.15, -2.6, 1.3],
    target: [0.0, -1.55, 1.0],
    label: "Order PC",
  },
  WP_Zhai: {
    position: [-0.55, 2.8, 1.55],
    target: [-2.0, 4.3, 0.8],
    label: "Zhai",
  },
  WP_Wall: {
    position: [0.3, 2.0, 1.7],
    target: [-0.4, 4.72, 1.44],
    label: "Freedom Wall",
  },
};

const STOP_ORDER = ["WP_Main", "WP_Counter", "WP_PC", "WP_Zhai", "WP_Wall"];

// Inline from sibol/GLBs/web/dialogueMap.json.
const LINES: Record<
  string,
  { char: string; clip: string; loop: boolean; line: string | null }[]
> = {
  WP_Counter: [
    {
      char: "loreen",
      clip: "Loreen | Wave",
      loop: false,
      line: "Welcome to Sibol! What can I get you?",
    },
    {
      char: "loreen",
      clip: "Loreen | Clasped Hands",
      loop: true,
      line: "Take a look around, or browse the menu when you're ready.",
    },
    {
      char: "loreen",
      clip: "Loreen Nod",
      loop: false,
      line: "We'll make it fresh, right away!",
    },
    {
      char: "loreen",
      clip: "Loreen | Bow",
      loop: false,
      line: "Thanks, come again!",
    },
  ],
};

// Use the authored resting pose; the Rig Neutral clip is an arms-out T-pose.
const IDLE_BASE = "Loreen | Clasped Hands";

const LOWER = ["hip", "thigh", "shin", "foot", "leg", "root"];
const ZHAI_TASTE = {
  char: "zhai",
  clip: "Taste Test",
  loop: false,
  line: "Let me judge this.",
};
const ZHAI_VERDICTS = [
  { clip: "Delighted Verdict", line: "Okay... this slaps." },
  { clip: "Unimpressed Stare", line: "I've had better. Much better." },
];

// Live waypoints: JSON snapshot above is in BLENDER convention [x, depth-y, up-z].
// bl() converts to three [x, up-y, -depth-z]. GLB empty world positions are
// already three-space and used as-is. Targets always come from converted JSON.
const bl = (p: [number, number, number]): [number, number, number] => [
  p[0],
  p[2],
  -p[1],
];
let ACTIVE_WP: typeof WAYPOINTS = Object.fromEntries(
  Object.entries(WAYPOINTS).map(([k, w]) => [
    k,
    { ...w, position: bl(w.position), target: bl(w.target) },
  ]),
);

type Phase = "loading-exterior" | "title" | "entering" | "tour" | "error";

export default function TourPage() {
  const mountRef = useRef<HTMLDivElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const wallTexRef = useRef<THREE.CanvasTexture | null>(null);
  const [phase, setPhase] = useState<Phase>("loading-exterior");
  const [progress, setProgress] = useState(0);
  const [loadLabel, setLoadLabel] = useState("Cafe exterior…");
  const [wp, setWp] = useState("WP_Main");
  const [err, setErr] = useState("");
  const [dialogueStep, setDialogueStep] = useState(0);
  const [zhaiVerdict, setZhaiVerdict] = useState("");
  const [animationNotice, setAnimationNotice] = useState("");
  const [isMoving, setIsMoving] = useState(false);
  // 2D screens stay mounted over the tour so the GLBs never reload.
  const [screen, setScreen] = useState<null | "menu" | "wall">(null);
  const [claimInput, setClaimInput] = useState(() => {
    try {
      return typeof window === "undefined"
        ? ""
        : (localStorage.getItem("sibol-claim") ?? "");
    } catch {
      return "";
    }
  });
  const claimRef = useRef<HTMLInputElement>(null);
  const [activeClaim, setActiveClaim] = useState<string | null>(() => {
    try {
      return typeof window === "undefined"
        ? null
        : localStorage.getItem("sibol-claim");
    } catch {
      return null;
    }
  });
  const live = useRef({
    renderer: null as THREE.WebGLRenderer | null,
    camera: null as THREE.PerspectiveCamera | null,
    look: new THREE.Vector3(0, 1.2, 0),
    tweening: false,
    mixers: new Map<
      string,
      {
        mixer: THREE.AnimationMixer;
        actions: Map<string, THREE.AnimationAction>;
        current: THREE.AnimationAction | null;
        base: THREE.AnimationAction | null;
      }
    >(),
    raf: 0,
    pointer: { x: 0, y: 0 },
    dragging: false,
    lastPointer: { x: 0, y: 0 },
    wallTimer: 0,
    loreen: null as THREE.Group | null,
  });

  useEffect(() => {
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previousOverflow;
    };
  }, []);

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

  // ---- Freedom Wall: live approved notes painted onto the 3D cork board ----
  // Board survey (cafe-interior.glb, three-space): BD_BoardCork center
  // (-0.33, 1.44, -4.72), 0.79 x 0.44, axis-aligned facing +z (the room).
  const paintWall = useCallback(
    (
      notes: { body: string; color: string | null; pseudonym: string | null }[],
    ) => {
      const tex = wallTexRef.current;
      if (!tex) return;
      const cv = tex.image as HTMLCanvasElement;
      const ctx = cv.getContext("2d")!;
      const W = cv.width,
        H = cv.height;
      ctx.fillStyle = "#a67c52";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      for (let i = 0; i < 300; i++) {
        ctx.fillRect(Math.random() * W, Math.random() * H, 3, 3);
      }
      const list = notes.slice(0, 12);
      if (!list.length) {
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.font = "italic 30px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText("Leave a note from the Wall stop →", W / 2, H / 2);
      }
      // Scattered pinboard: notes overlap at slight angles, seeded per note id
      // so the layout is stable between repaints. The 2D wall page shows them all.
      const seedOf = (s: string) => {
        let h = 2166136261;
        for (let i = 0; i < s.length; i++) {
          h ^= s.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return () => {
          h = Math.imul(h ^ (h >>> 15), 2246822507);
          h = Math.imul(h ^ (h >>> 13), 3266489909);
          h ^= h >>> 16;
          return (h >>> 0) / 4294967296;
        };
      };
      list.forEach((n, i) => {
        const r2 = seedOf((n.body || "") + i);
        const cw = 250 + r2() * 90;
        const chh = 170 + r2() * 60;
        const x = 30 + r2() * (W - 60 - cw);
        const y = 24 + r2() * (H - 48 - chh);
        const rot = (r2() - 0.5) * 0.36;
        ctx.save();
        ctx.translate(x + cw / 2, y + chh / 2);
        ctx.rotate(rot);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(-cw / 2 + 5, -chh / 2 + 7, cw, chh);
        ctx.fillStyle = n.color || "#f6e8a0";
        ctx.fillRect(-cw / 2, -chh / 2, cw, chh);
        // Paper depth: shaded bottom edge like the 2D folded corner.
        ctx.fillStyle = "rgba(67,55,42,0.14)";
        ctx.fillRect(-cw / 2, chh / 2 - 14, cw, 14);
        // Pin head: terracotta dot with a light catch, matching 2D notes.
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = "#bb7358";
        ctx.beginPath();
        ctx.arc(0, -chh / 2 + 10, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.beginPath();
        ctx.arc(-3, -chh / 2 + 7, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#43372a";
        ctx.font = "25px Georgia, serif";
        ctx.textAlign = "left";
        const words = (n.body || "").split(/\s+/);
        const lines: string[] = [];
        let cur = "";
        for (const w of words) {
          if ((cur + " " + w).trim().length > 20) {
            lines.push(cur.trim());
            cur = w;
          } else cur += " " + w;
          if (lines.length >= 3) break;
        }
        if (cur.trim() && lines.length < 4) lines.push(cur.trim());
        lines
          .slice(0, 4)
          .forEach((ln, li) =>
            ctx.fillText(ln, -cw / 2 + 14, -chh / 2 + 38 + li * 30),
          );
        if (n.pseudonym) {
          ctx.fillStyle = "rgba(67,55,42,0.75)";
          ctx.font = "italic 20px Georgia, serif";
          ctx.fillText(
            "— " + n.pseudonym.slice(0, 18),
            -cw / 2 + 14,
            chh / 2 - 14,
          );
        }
        ctx.restore();
      });
      tex.needsUpdate = true;
    },
    [],
  );

  const refreshWall = useCallback(async () => {
    try {
      const res = await fetch("/api/wall");
      if (res.ok) paintWall((await res.json()).notes ?? []);
    } catch {
      /* offline — keep last paint */
    }
  }, [paintWall]);

  const tweenCam = (
    pos: [number, number, number],
    tgt: [number, number, number],
    ms = 1200,
  ) => {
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
    if (!c) return false;
    // Procedural nod/shake envelope (Meshy clips are single-frame).
    const proc = (c as unknown as { proc?: { nod: number } }).proc;
    if (proc) proc.nod = 1;
    const next = c.actions.get(clip);
    if (!next) {
      const message = `${char} gesture "${clip}" is missing from the loaded model.`;
      console.warn(`[sibol] ${message}`);
      setAnimationNotice(message);
      return false;
    }
    setAnimationNotice("");
    if (loop && next.getClip().duration < 0.1) return true;
    next.enabled = true;
    next.reset();
    next.setEffectiveWeight(1);
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    next.clampWhenFinished = !loop;
    if (c.current && c.current !== next) {
      // NOTE: crossFadeTo() schedules but never starts the incoming action
      // in this three version — fade out/in + play() explicitly instead.
      try {
        c.current.fadeOut(0.25);
      } catch {
        /* already stopped */
      }
      next.reset().fadeIn(0.25).play();
    } else next.play();
    c.current = next;
    if (c.base) {
      c.base.enabled = true;
      c.base.setEffectiveWeight(1);
      c.base.play();
    }
    return true;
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
    renderer.shadowMap.type = THREE.PCFShadowMap;
    mount.appendChild(renderer.domElement);
    // Image-based lighting so Principled BSDF reads like Blender's studio
    // setup instead of flat ambient. No downloads — generated locally.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.cursor = "grab";
    const camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      200,
    );
    // Front of the diorama, down the path axis: Blender (−1,−11,2.6) → three below.
    camera.position.set(-1, 2.6, 11);
    st.renderer = renderer;
    st.camera = camera;
    st.look.set(0, 1.2, 0);

    const sceneTitle = new THREE.Scene();
    sceneTitle.background = new THREE.Color(0xd8e4dc);
    sceneTitle.environment = envTex;
    sceneTitle.environmentIntensity = 0.5;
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
        new THREE.PointsMaterial({
          map: tex,
          color: 0xffd97a,
          size: 0.12,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        }),
      );
      sceneTitle.add(pts);
      return pts;
    })();

    const sceneTour = new THREE.Scene();
    sceneTour.background = new THREE.Color(0x141a17);
    sceneTour.environment = envTex;
    sceneTour.environmentIntensity = 0.45;
    sceneTour.add(new THREE.AmbientLight(0xfff2df, 0.55));
    const key = new THREE.DirectionalLight(0xffe7c4, 0.85);
    key.position.set(3, 5, 2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -8;
    key.shadow.camera.right = 8;
    key.shadow.camera.top = 8;
    key.shadow.camera.bottom = -8;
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
    (window as unknown as { __sibolScene?: unknown }).__sibolScene = sceneTour;

    const clock = new THREE.Clock();
    const tick = () => {
      if (dead) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const inTour =
        (window as unknown as { __sibolPhase?: string }).__sibolPhase ===
        "tour";
      if (!inTour) {
        camera.position.x +=
          (-1 + st.pointer.x * 1.0 - camera.position.x) * 0.03;
        camera.position.y +=
          (2.6 - st.pointer.y * 0.5 - camera.position.y) * 0.03;
        camera.lookAt(0, 1.2, 0);
        fireflies.position.y = Math.sin(t * 0.6) * 0.25;
        (fireflies.material as THREE.PointsMaterial).opacity =
          0.65 + Math.sin(t * 2.1) * 0.25;
        warm.intensity = 1.2 + Math.sin(t * 3.7) * 0.08;
      } else if (!st.tweening) {
        camera.position.y += Math.sin(t * 0.8) * 0.0006;
        camera.lookAt(
          st.look.x + Math.sin(t * 0.5) * 0.03,
          st.look.y + Math.sin(t * 0.7) * 0.02,
          st.look.z,
        );
      }
      for (const { mixer } of st.mixers.values()) mixer.update(dt || 0.016);
      // Procedural idle stays on the spine/head; authored clips own the arms.
      for (const [nm, c] of st.mixers) {
        const P = (
          c as unknown as {
            proc?: {
              bones: Record<string, THREE.Bone | null>;
              base: Record<string, { p: THREE.Vector3; e: THREE.Euler }>;
              nod: number;
              blink: number;
              nextBlink: number;
              morph: THREE.SkinnedMesh | null;
            };
          }
        ).proc;
        if (!P) continue;
        // Calm the cast: sway freezes while the camera travels so limbs can't
        // windmill mid-tween, and amplitudes stay conversational.
        const move = !st.tweening ? 1 : 0.12;
        if (P.nod > 0) P.nod = Math.max(0, P.nod - dt * 1.1);
        const nodEnv = Math.sin(Math.min(1, 1 - P.nod) * Math.PI);
        // Auto-blink from the rig's own morphs (v2 faces).
        P.nextBlink -= dt;
        if (P.nextBlink <= 0) {
          P.blink = 1;
          P.nextBlink = 2.5 + Math.random() * 3.5;
        }
        if (P.blink > 0) P.blink = Math.max(0, P.blink - dt * 5);
        const shut = Math.sin(Math.min(1, 1 - P.blink) * Math.PI);
        const mm = P.morph;
        if (mm && mm.morphTargetDictionary && mm.morphTargetInfluences) {
          for (const [k, idx] of Object.entries(mm.morphTargetDictionary)) {
            if (/blink/i.test(k))
              mm.morphTargetInfluences[idx as number] = shut;
          }
        }
        const at = (
          k: string,
          fn: (b: THREE.Bone, bs: { p: THREE.Vector3; e: THREE.Euler }) => void,
        ) => {
          const b = P.bones[k];
          const bs = P.base[k];
          if (b && bs) fn(b, bs);
        };
        if (nm !== "zhai")
          at("hips", (b, bs) => {
            b.position.y = bs.p.y + Math.sin(t * 1.8) * 0.005 * move;
          });
        at("spine", (b, bs) => {
          b.rotation.z = bs.e.z + Math.sin(t * 1.3) * 0.012 * move;
          b.rotation.x = bs.e.x + Math.sin(t * 0.9 + 1) * 0.009 * move;
        });
        at("head", (b, bs) => {
          b.rotation.y = bs.e.y + Math.sin(t * 0.6) * 0.05 * move;
          b.rotation.x = bs.e.x + nodEnv * 0.12;
        });
        at("hair", (b, bs) => {
          b.rotation.x = bs.e.x + Math.sin(t * 1.1 + 0.5) * 0.03 * move;
          b.rotation.z = bs.e.z + Math.sin(t * 0.8) * 0.02 * move;
        });
      }
      renderer.render(inTour ? sceneTour : sceneTitle, camera);
      st.raf = requestAnimationFrame(tick);
    };
    tick();

    const draco = new DRACOLoader();
    draco.setDecoderPath(
      "https://www.gstatic.com/draco/versioned/decoders/1.5.7/",
    );
    // KTX2/Basis textures: transcoder ships with the app (public/basis),
    // version-pinned to the installed three. No CDN dependency.
    const ktx2 = new KTX2Loader();
    ktx2.setTranscoderPath("/basis/");
    ktx2.detectSupport(renderer);
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
    loader.setKTX2Loader(ktx2);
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
    const register = (
      root: THREE.Group,
      name: string,
      seatedBase: string | null,
    ) => {
      const mixer = new THREE.AnimationMixer(root);
      const actions = new Map<string, THREE.AnimationAction>();
      const boneNames: string[] = [];
      root.traverse((o) => {
        if ((o as THREE.Bone).isBone) boneNames.push(o.name);
      });
      console.log(
        `[sibol] ${name} bones (${boneNames.length}):`,
        boneNames.slice(0, 30).join(" | "),
      );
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
        } else if (seatedBase && clip.name === seatedBase) {
          const tracks = c.tracks.filter((tr) =>
            LOWER.some((b) => tr.name.toLowerCase().includes(b)),
          );
          c = new THREE.AnimationClip(clip.name, clip.duration, tracks);
        }
        actions.set(clip.name, mixer.clipAction(c));
        if (
          clip === root.animations[0] ||
          clip.name === "Loreen Nod" ||
          clip.name === "ZhaiSit"
        ) {
          console.log(
            `[sibol] ${name} clip "${clip.name}" tracks:`,
            clip.tracks
              .slice(0, 6)
              .map((t) => t.name)
              .join(" | "),
          );
        }
      }
      st.mixers.set(name, { mixer, actions, current: null, base: null });
      // Procedural life layer: Meshy gesture clips are single-frame, so idle
      // sway + nods are synthesized on the bones every frame (see tick).
      const entry = st.mixers.get(name)!;
      const find = (n: string) => root.getObjectByName(n) as THREE.Bone | null;
      const pb: Record<string, THREE.Bone | null> = {
        hips: find("hips"),
        spine: find("spine"),
        head: find("head"),
        hair: find("hair_follow"),
      };
      const base: Record<string, { p: THREE.Vector3; e: THREE.Euler }> = {};
      for (const [k, b] of Object.entries(pb))
        if (b) base[k] = { p: b.position.clone(), e: b.rotation.clone() };
      (entry as unknown as { proc?: unknown }).proc = (() => {
        const proc: {
          bones: Record<string, THREE.Bone | null>;
          base: Record<string, { p: THREE.Vector3; e: THREE.Euler }>;
          nod: number;
          blink: number;
          nextBlink: number;
          morph: THREE.SkinnedMesh | null;
        } = {
          bones: pb,
          base,
          nod: 0,
          blink: 0,
          nextBlink: 2 + Math.random() * 3,
          morph: (() => {
            let found: THREE.SkinnedMesh | null = null;
            root.traverse((o) => {
              const m = o as THREE.SkinnedMesh;
              if (!found && m.isSkinnedMesh && m.morphTargetDictionary)
                found = m;
            });
            return found;
          })(),
        };
        return proc;
      })();
      if (seatedBase && actions.get(seatedBase)) {
        const base = actions.get(seatedBase)!;
        base.setLoop(THREE.LoopRepeat, Infinity);
        base.play();
        st.mixers.get(name)!.base = base;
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
        // Near-field pines: the export's scatter never realized, so instance
        // the file's own tree geometry onto baked ground spots. Zero downloads.
        // NOTE: multi-primitive TREE nodes load as Groups — donors are every
        // mesh part under the first TREE node, instanced with shared matrices.
        {
          const donors: THREE.Mesh[] = [];
          ext.traverse((o) => {
            if (donors.length || !/^TREE(\.\d+)?$/i.test(o.name)) return;
            o.traverse((c) => {
              const m = c as THREE.Mesh;
              if (m.isMesh) donors.push(m);
            });
          });
          if (donors.length) {
            // Thin the backdrop directly behind the cafe (keeps the reference's
            // airy ridge instead of a trunk wall); sides stay dense.
            const GROVE = TREES.filter(
              ([x, , z], i) => !(z < -6 && Math.abs(x) < 12 && i % 2 === 0),
            );
            const dummy = new THREE.Object3D();
            for (const d of donors) {
              const pines = new THREE.InstancedMesh(
                d.geometry,
                d.material as THREE.Material,
                GROVE.length,
              );
              pines.frustumCulled = false;
              GROVE.forEach(([x, y, z, sc, ry], i) => {
                dummy.position.set(x, y, z);
                dummy.rotation.set(0, ry, 0);
                dummy.scale.set(sc, sc, sc);
                dummy.updateMatrix();
                pines.setMatrixAt(i, dummy.matrix);
              });
              pines.instanceMatrix.needsUpdate = true;
              // No pine shadows: 480 extra shadow draws lagged the title.
              pines.castShadow = false;
              sceneTitle.add(pines);
            }
            console.log(
              "[sibol] planted",
              GROVE.length,
              "pines x",
              donors.length,
              "parts",
            );
          } else {
            console.log("[sibol] no TREE donor found");
          }
        }
        setPhase("title");
        const [interior, loreen, zhai] = await Promise.all([
          loadOne(URLS.interior, "Dining room…", 25, 30),
          loadOne(URLS.loreen, "Loreen…", 55, 15),
          loadOne(URLS.zhai, "Zhai…", 70, 25),
        ]);
        if (dead) return;
        // Keep authored GLB camera positions, except for the clear customer-side
        // POS framing override in the inline waypoint snapshot.
        {
          const v = new THREE.Vector3();
          const hits: string[] = [];
          interior.traverse((o) => {
            const m = o.name.match(/WP[_\-\s]?(Main|Counter|PC|Zhai|Wall)/i);
            if (!m || o === interior) return;
            const low = m[1].toLowerCase();
            const id =
              low === "pc"
                ? "WP_PC"
                : "WP_" + low.charAt(0).toUpperCase() + low.slice(1);
            if (!(id in ACTIVE_WP)) return;
            o.getWorldPosition(v);
            // WP_PC, WP_Wall and WP_Counter use hand-placed JSON framings; the
            // authored empties sit too close for the chibi cast.
            if (id === "WP_PC" || id === "WP_Wall" || id === "WP_Counter")
              return;
            ACTIVE_WP = {
              ...ACTIVE_WP,
              [id]: { ...ACTIVE_WP[id], position: [v.x, v.y, v.z] },
            };
            hits.push(
              `${o.name}->${id} [${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}]`,
            );
          });
          console.log(
            "[sibol] waypoint empties:",
            hits.length ? hits.join(" ") : "none — using JSON fallback",
          );
          console.log("[sibol] active waypoints:", JSON.stringify(ACTIVE_WP));
        }
        sceneTour.add(interior, loreen, zhai);
        // v2 characters: Loreen needs a stage mark; Zhai's rig carries its
        // own baked placement (corner chair), so only Loreen is moved.
        // Three-space: Loreen behind the counter facing customers (+z).
        // Home spot sits left of the display dome and the Order-PC
        // close-up axis, so neither camera eats a foreground chibi.
        loreen.position.set(-1.75, -0.05, 1.1);
        // This waypoint is centered on her customer-facing axis.
        loreen.rotation.y = 0;
        live.current.loreen = loreen;
        const isPexelsAsset = (material: THREE.Material) => {
          if (/pexels/i.test(material.name)) return true;
          return Object.values(material).some(
            (value) => value instanceof THREE.Texture && /pexels/i.test(value.name),
          );
        };
        // GLB export renamed the stock image texture to Untitled-5-01 and
        // reused it on the counter display; its wall frame is a separate mesh.
        interior.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            m.castShadow = true;
            m.receiveShadow = true;
            const materials = Array.isArray(m.material) ? m.material : [m.material];
            const isLegacyPexelsPhoto =
              o.name === "Plane026_2" ||
              materials.some((material) =>
                Object.values(material).some(
                  (value) =>
                    value instanceof THREE.Texture &&
                    value.name === "Untitled-5-01",
                ),
              );
            if (materials.some(isPexelsAsset) || isLegacyPexelsPhoto)
              o.visible = false;
          }
          // Also catch GLB exports that preserve the source name on the node.
          if (/pexels/i.test(o.name)) o.visible = false;
          // Hide the oversized forest print that covers the baked
          // "let coffee connect us" wall lettering.
          if (/^one-point-linear-perspective/i.test(o.name)) o.visible = false;
        });
        // Live cork board: canvas texture sized from the real BD_BoardCork
        // bounds (its node scale is not its world size — measure, don't assume).
        {
          const cv = document.createElement("canvas");
          const cork = interior.getObjectByName("BD_BoardCork");
          const box = cork ? new THREE.Box3().setFromObject(cork) : null;
          const size = box
            ? box.getSize(new THREE.Vector3())
            : new THREE.Vector3(0.79, 0.44, 0.02);
          const center = box
            ? box.getCenter(new THREE.Vector3())
            : new THREE.Vector3(-0.3324, 1.4352, -4.7203);
          cv.width = 1024;
          cv.height = Math.max(
            256,
            Math.round((1024 * size.y) / Math.max(0.01, size.x)),
          );
          const tex = new THREE.CanvasTexture(cv);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          wallTexRef.current = tex;
          const board = new THREE.Mesh(
            new THREE.PlaneGeometry(size.x * 0.98, size.y * 0.98),
            new THREE.MeshBasicMaterial({ map: tex }),
          );
          board.position.set(
            center.x,
            center.y,
            (box ? box.max.z : center.z) + 0.005,
          );
          sceneTour.add(board);
        }
        register(loreen, "loreen", null);
        register(zhai, "zhai", "ZhaiSit");
        console.log(
          "[sibol] loreen clips:",
          [...(st.mixers.get("loreen")?.actions.keys() ?? [])].join(" | "),
        );
        console.log(
          "[sibol] zhai clips:",
          [...(st.mixers.get("zhai")?.actions.keys() ?? [])].join(" | "),
        );
        (window as unknown as { __sibol?: unknown }).__sibol = {
          wp: ACTIVE_WP,
          loreen: [...(st.mixers.get("loreen")?.actions.keys() ?? [])],
          zhai: [...(st.mixers.get("zhai")?.actions.keys() ?? [])],
        };
        setProgress(100);
        (window as unknown as { __sibolReady?: boolean }).__sibolReady = true;
        void refreshWall();
        st.wallTimer = window.setInterval(() => {
          if (!dead) void refreshWall();
        }, 60000);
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
      window.clearInterval(st.wallTimer);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (renderer.domElement.parentElement === mount)
        mount.removeChild(renderer.domElement);
      st.mixers.clear();
      st.renderer = null;
      st.camera = null;
    };
  }, [refreshWall]);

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
    setDialogueStep(0);
    setZhaiVerdict("");
    await fadeTo(0, 600);
    // Idle loops so nobody is frozen on arrival.
    playLine("loreen", IDLE_BASE, true);
    playLine("zhai", "ZhaiSit", true);
  };

  const goWp = async (id: string) => {
    if (isMoving) return;
    setIsMoving(true);
    setWp(id);
    setDialogueStep(0);
    setZhaiVerdict("");
    setAnimationNotice("");
    const w = ACTIVE_WP[id];
    try {
      await tweenCam(w.position, w.target, 1100);
      // Single-frame Meshy clips freeze the cast if left clamped, so arrivals
      // rest on looped idles; the nod envelope carries the gesture read.
      if (id === "WP_Counter") playLine("loreen", IDLE_BASE, true);
      if (id === "WP_Zhai") playLine("zhai", "ZhaiSit", true);
      if (id === "WP_Wall") void refreshWall();
      // At the counter she squares up to the customer like the reference
      // counter shot; elsewhere she holds her default facing.
      const st = live.current;
      if (st.loreen && st.camera) {
        if (id === "WP_Counter") {
          const dx = st.camera.position.x - st.loreen.position.x;
          const dz = st.camera.position.z - st.loreen.position.z;
          st.loreen.rotation.y = Math.atan2(dx, dz);
        } else {
          st.loreen.rotation.y = 0;
        }
        // Loreen stays visible at every stop, including the Order-PC
        // close-up — she keeps her home mark behind the bar.
        st.loreen.visible = true;
      }
    } finally {
      setIsMoving(false);
    }
  };

  const goToAdjacentStop = (direction: -1 | 1) => {
    const index = STOP_ORDER.indexOf(wp);
    const next = STOP_ORDER[index + direction];
    if (next) void goWp(next);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <div ref={mountRef} className="absolute inset-0" />
      <div
        ref={fadeRef}
        className="absolute inset-0 bg-white"
        style={{ opacity: 0, pointerEvents: "none" }}
      />
      <span
        id="sibol-build-id"
        className="absolute right-2 top-2 z-30 rounded bg-black/40 px-2 py-0.5 text-[10px] text-white/70"
      >
        {process.env.NEXT_PUBLIC_BUILD_ID ?? "dev"}
      </span>
      <Link
        href="/home"
        className="absolute left-4 top-4 z-30 rounded-full bg-black/50 px-4 py-2 text-sm text-white backdrop-blur"
      >
        ← Sibol
      </Link>
      {(phase === "loading-exterior" || phase === "entering") && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-sibol-green text-sibol-cream">
          <p className="text-xs uppercase tracking-[0.25em] opacity-80">
            Sibol Cafe
          </p>
          <p className="font-display text-3xl mt-1">
            {phase === "entering" ? "Pushing the door open…" : loadLabel}
          </p>
          <div className="mt-4 h-2 w-64 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-sibol-cream transition-all"
              style={{ width: `${Math.round(progress)}%` }}
            />
          </div>
          <p className="mt-2 text-sm opacity-80">{Math.round(progress)}%</p>
        </div>
      )}
      {phase === "title" && (
        <button
          onClick={enter}
          className="absolute inset-x-0 bottom-10 z-10 mx-auto w-fit rounded-full bg-sibol-cream px-8 py-3 font-bold text-sibol-green shadow-lg"
        >
          Enter the cafe →
        </button>
      )}
      {phase === "error" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-sibol-green text-sibol-cream">
          <p className="font-display text-2xl">The door is stuck</p>
          <p className="mt-2 text-sm opacity-80">{err}</p>
          <Link
            href="/menu"
            className="mt-4 rounded-full bg-sibol-cream px-6 py-2 font-bold text-sibol-green"
          >
            Skip to the 2D menu ↓
          </Link>
        </div>
      )}
      {phase === "tour" && (
        <div className="absolute inset-x-0 bottom-0 z-10 space-y-2 p-4">
          <div className="flex justify-start gap-2 overflow-x-auto px-1 sm:justify-center">
            {Object.entries(ACTIVE_WP).map(([id, w]) => (
              <button
                key={id}
                onClick={() => goWp(id)}
                disabled={isMoving}
                aria-pressed={id === wp}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm backdrop-blur disabled:opacity-60 ${id === wp ? "bg-sibol-cream font-bold text-sibol-green" : "bg-black/50 text-white"}`}
              >
                {w.label}
              </button>
            ))}
          </div>
          <div className="mx-auto max-w-2xl rounded-xl bg-black/65 p-4 text-white shadow-xl backdrop-blur">
            <div className="flex flex-wrap items-center gap-3">
              <p className="mr-auto text-sm opacity-80">
                Sit back · Choose a stop to explore
              </p>
              {wp !== "WP_Main" && (
                <button
                  onClick={() => goToAdjacentStop(-1)}
                  disabled={isMoving}
                  className="rounded-full border border-white/40 px-3 py-1 text-xs disabled:opacity-40"
                >
                  ← Previous
                </button>
              )}
              {wp !== "WP_Wall" && (
                <button
                  onClick={() => goToAdjacentStop(1)}
                  disabled={isMoving}
                  className="rounded-full border border-white/40 px-3 py-1 text-xs disabled:opacity-40"
                >
                  Next stop →
                </button>
              )}
            </div>
            <div className="mt-3 border-t border-white/20 pt-3">
              {wp === "WP_Main" && (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-sm">
                    Welcome to Sibol. Start at the counter, then explore the
                    ordering screen, Zhai&apos;s seat, and the Freedom Wall.
                  </p>
                  <button
                    onClick={() => goWp("WP_Counter")}
                    disabled={isMoving}
                    className="ml-auto rounded-full bg-sibol-cream px-4 py-2 text-sm font-bold text-sibol-green disabled:opacity-60"
                  >
                    Start the tour
                  </button>
                </div>
              )}
              {wp === "WP_Counter" && (
                <div className="flex flex-wrap items-center gap-3">
                  <p
                    className="min-w-[14rem] flex-1 text-sm"
                    aria-live="polite"
                  >
                    {LINES.WP_Counter[dialogueStep]?.line}
                  </p>
                  <button
                    onClick={() => {
                      const line = LINES.WP_Counter[dialogueStep];
                      if (line) playLine(line.char, line.clip, line.loop);
                    }}
                    className="rounded-full border border-sibol-cream px-3 py-1 text-xs"
                  >
                    Replay
                  </button>
                  {dialogueStep < LINES.WP_Counter.length - 1 ? (
                    <button
                      onClick={() => {
                        const next = dialogueStep + 1;
                        setDialogueStep(next);
                        const line = LINES.WP_Counter[next];
                        playLine(line.char, line.clip, line.loop);
                      }}
                      className="rounded-full border border-white/40 px-3 py-1 text-xs"
                    >
                      Continue
                    </button>
                  ) : (
                    <button
                      onClick={() => setScreen("menu")}
                      className="rounded-full bg-sibol-cream px-4 py-2 text-sm font-bold text-sibol-green"
                    >
                      Browse the menu
                    </button>
                  )}
                </div>
              )}
              {wp === "WP_PC" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="mr-auto text-sm">
                      Ready to order? The full menu, prices, and cart are here —
                      the tour stays loaded behind it.
                    </p>
                    <button
                      onClick={() => setScreen("menu")}
                      className="rounded-full bg-sibol-cream px-4 py-2 text-sm font-bold text-sibol-green"
                    >
                      Open the menu
                    </button>
                  </div>
                  <div className="border-t border-white/20 pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={claimRef}
                        value={claimInput}
                        onChange={(e) =>
                          setClaimInput(e.target.value.toUpperCase().trim())
                        }
                        placeholder="Claim code (e.g. SB-XXXX)"
                        className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2 text-sm placeholder:text-white/50 border border-white/20"
                      />
                      <button
                        onClick={() => {
                          const code =
                            claimInput ||
                            claimRef.current?.value.trim().toUpperCase() ||
                            "";
                          if (code) {
                            try {
                              localStorage.setItem("sibol-claim", code);
                            } catch {
                              /* private mode */
                            }
                            setActiveClaim(code);
                          }
                        }}
                        className="rounded-full border border-white/40 px-4 py-2 text-sm"
                      >
                        Track order
                      </button>
                    </div>
                    {activeClaim && (
                      <div className="mt-2 max-h-56 overflow-auto rounded-xl bg-white p-3 text-black">
                        <Tracker code={activeClaim} />
                      </div>
                    )}
                  </div>
                </div>
              )}
              {wp === "WP_Zhai" && (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="mr-auto text-sm" aria-live="polite">
                    {zhaiVerdict ||
                      (dialogueStep === 0
                        ? "Oh. Another customer."
                        : ZHAI_TASTE.line)}
                  </p>
                  {!dialogueStep ? (
                    <button
                      onClick={() => {
                        setDialogueStep(1);
                        playLine(
                          ZHAI_TASTE.char,
                          ZHAI_TASTE.clip,
                          ZHAI_TASTE.loop,
                        );
                      }}
                      className="rounded-full border border-white/40 px-3 py-1 text-xs"
                    >
                      Let Zhai taste it
                    </button>
                  ) : (
                    ZHAI_VERDICTS.map((verdict) => (
                      <button
                        key={verdict.clip}
                        onClick={() => {
                          setZhaiVerdict(verdict.line);
                          playLine(
                            "zhai",
                            verdict.clip,
                            verdict.clip === "Unimpressed Stare",
                          );
                        }}
                        className="rounded-full border border-white/40 px-3 py-1 text-xs"
                      >
                        {verdict.clip === "Delighted Verdict"
                          ? "Good review"
                          : "Bad review"}
                      </button>
                    ))
                  )}
                </div>
              )}
              {wp === "WP_Wall" && (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="mr-auto text-sm">
                    Leave a note for the Sibol community. Posts are reviewed
                    before they appear.
                  </p>
                  <button
                    onClick={() => setScreen("wall")}
                    className="rounded-full bg-sibol-cream px-4 py-2 text-sm font-bold text-sibol-green"
                  >
                    Visit the Freedom Wall
                  </button>
                </div>
              )}
              {animationNotice && (
                <p className="mt-2 text-xs text-amber-200" role="status">
                  {animationNotice}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
      {screen && (
        <div className="absolute inset-0 z-40 flex flex-col bg-sibol-cream">
          <div className="flex items-center gap-3 px-4 py-3 bg-sibol-green text-sibol-cream">
            <p className="font-display text-xl">
              {screen === "menu" ? "Menu" : "Freedom Wall"}
            </p>
            <button
              onClick={() => setScreen(null)}
              className="ml-auto rounded-full border border-sibol-cream px-4 py-1.5 text-sm"
            >
              ← Back to the cafe
            </button>
          </div>
          <iframe
            src={screen === "menu" ? "/menu" : "/wall"}
            title={screen}
            className="flex-1 w-full border-0 bg-sibol-cream"
          />
        </div>
      )}
    </div>
  );
}
