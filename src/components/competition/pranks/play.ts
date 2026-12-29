import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Prank } from "@/app/actions/pranks";
import { clamp, smooth } from "./rig";
import { kitten, rabbit, prints, shots } from "./mammals";
import { mallard, pondFrog, tortoise, splatAt, splashAt, claps } from "./wildlife";
import { glass } from "./glass";

type Sound = Prank | "wings" | "crunch";
type Cue = [number, Sound, number, number?];
const cues: Record<Prank, Cue[]> = {
  duck: [
    [0.62, "wings", 0.12],
    [2.37, "wings", 0.115],
    [splatAt, "duck", 0.26],
    [4.18, "wings", 0.068],
  ],
  cat: prints.map(({ at }, i) => [at, "cat", 0.21, 1 - i * 0.031]),
  frog: [
    [0.93, "cat", 0.08, 1.38],
    [1.96, "cat", 0.09, 1.28],
    [3.08, "cat", 0.106, 1.23],
    [splashAt, "frog", 0.24],
  ],
  turtle: claps.map((at, i) => [at, "turtle", 0.22, 1 - i * 0.067]),
  bunny: shots.flatMap<Cue>(({ at }, i) => [
    [at - 0.53, "bunny", 0.25, 1 + i * 0.05],
    [at, "crunch", 0.19, 0.95 + i * 0.059],
  ]),
};
const duration = { duck: 7.54, cat: 10.4, frog: 7.75, turtle: 9.84, bunny: 7.84 };
const stillTime = { duck: 2.73, cat: 3.52, frog: 2.79, turtle: 2.95, bunny: 1.95 };
const textures = { duck: ["fur"], cat: ["tabby"], frog: ["skin"], turtle: ["skin", "shell"], bunny: ["fur"] };

function foley(kind: Prank, context: AudioContext | null, signal: AbortSignal) {
  const tracks = new Map<Sound, AudioBuffer>();
  let cursor = 0;
  if (context) {
    for (const name of new Set(cues[kind].map((cue) => cue[1]))) {
      fetch(`/pranks/${name}.wav`, { signal })
        .then((response) => response.arrayBuffer())
        .then((raw) => context.decodeAudioData(raw))
        .then((buffer) => tracks.set(name, buffer))
        .catch(() => {});
    }
  }
  return (time: number) => {
    while (cursor < cues[kind].length && time >= cues[kind][cursor][0]) {
      const [at, name, volume, rate = 1] = cues[kind][cursor++];
      const buffer = tracks.get(name);
      if (!buffer || context?.state !== "running" || time - at > 0.26) continue;
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      gain.gain.value = volume;
      source.connect(gain).connect(context.destination);
      source.start();
    }
  };
}

function dispose(scene: T.Scene, renderer: T.WebGLRenderer) {
  const materials = new Set<T.Material>();
  const skeletons = new Set<T.Skeleton>();
  scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    if (obj instanceof T.SkinnedMesh) skeletons.add(obj.skeleton);
    obj.geometry.dispose();
    materials.add(obj.material);
  });
  for (const skeleton of skeletons) skeleton.dispose();
  for (const mat of materials) {
    if ("map" in mat && mat.map instanceof T.Texture) mat.map.dispose();
    mat.dispose();
  }
  renderer.dispose();
  renderer.forceContextLoss();
}

export async function play(
  kind: Prank,
  stage: HTMLDialogElement,
  still: boolean,
  context: AudioContext | null,
  signal: AbortSignal,
  complete: () => void,
) {
  const [canvas, film] = stage.querySelectorAll("canvas");
  const loader = new T.TextureLoader();
  const sound = foley(kind, context, signal);
  const [model, maps] = await Promise.all([
    new GLTFLoader().loadAsync(`/pranks/${kind}.glb`),
    Promise.all(textures[kind].map((name) => loader.loadAsync(`/pranks/${name}.webp`))),
  ]);
  if (signal.aborted) return;
  for (const map of maps) {
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
  }
  const actor = {
    duck: () => mallard(maps[0], model),
    cat: () => kitten(maps[0], model),
    frog: () => pondFrog(maps[0], model),
    turtle: () => tortoise(maps[0], maps[1], model),
    bunny: () => rabbit(maps[0], model),
  }[kind]();
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene();
  const studio = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  const reflection = pmrem.fromScene(studio, 0.035, 0.1, 20, { size: 64 });
  studio.dispose();
  pmrem.dispose();
  scene.environment = reflection.texture;
  scene.environmentIntensity = 0.31;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  camera.position.z = 24;
  const sky = new T.HemisphereLight(0xfff6ea, 0xc9abc3, 1.02);
  const key = new T.DirectionalLight(0xffefcf, 2.27);
  key.position.set(-4, 6, 5);
  const rim = new T.DirectionalLight(0xc2eaff, 2.88);
  rim.position.set(3, 4, -4);
  scene.add(actor.root, sky, key, rim);
  let pane: ReturnType<typeof glass>;
  try {
    pane = glass(kind, film, still);
  } catch (error) {
    reflection.dispose();
    dispose(scene, renderer);
    throw error;
  }
  const main = document.getElementById("main");
  const displacement = stage.querySelector("feDisplacementMap");
  const oldFilter = main?.style.filter ?? "";
  const frame = { t: 0, width: 0, height: 0, lookX: 0, lookY: 0 };
  let raf = 0,
    previous = 0,
    elapsed = 0,
    slowFrames = 0,
    quality = 1;
  let painted = false;
  const exitTime = kind === "frog" ? splashAt + 0.084 : kind === "duck" ? 5.78 : Infinity;
  let pointerX = 0,
    pointerY = 0;
  const resize = () => {
    const { innerWidth: w, innerHeight: h } = window;
    const scale = Math.min(w, h) / 7.5;
    frame.width = w / scale;
    frame.height = h / scale;
    camera.left = -frame.width / 2;
    camera.right = frame.width / 2;
    camera.top = frame.height / 2;
    camera.bottom = -frame.height / 2;
    camera.updateProjectionMatrix();
    const ratio = Math.min(devicePixelRatio, 1.65, Math.sqrt(2250000 / (w * h)));
    renderer.setSize(Math.round(w * ratio * quality), Math.round(h * ratio * quality), false);
    pane.resize(Math.round(w * ratio), Math.round(h * ratio));
    painted = false;
  };
  const point = (e: PointerEvent) => {
    const x = e.clientX / innerWidth,
      y = e.clientY / innerHeight;
    pointerX = x * 2 - 1;
    pointerY = 1 - y * 2;
    if (e.buttons && elapsed >= (kind === "duck" ? splatAt : kind === "frog" ? splashAt : 0)) pane.rub(x, y);
  };
  const resume = () => {
    if (context?.state === "suspended") void context.resume().catch(() => {});
  };
  const pause = () => {
    previous = 0;
    if (document.hidden) void context?.suspend().catch(() => {});
    else resume();
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    if (main && kind === "frog") main.style.filter = oldFilter;
    pane.dispose();
    reflection.dispose();
    dispose(scene, renderer);
  };
  signal.addEventListener("abort", stop, { once: true });
  window.addEventListener("resize", resize, { signal });
  document.addEventListener("visibilitychange", pause, { signal });
  stage.addEventListener("wheel", (e) => e.preventDefault(), { signal, passive: false });
  stage.addEventListener(
    "keydown",
    (e) => {
      if (["PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"].includes(e.key)) e.preventDefault();
    },
    { signal },
  );
  stage.addEventListener("pointermove", point, { signal });
  stage.addEventListener("pointerdown", resume, { signal });
  stage.addEventListener("pointerdown", point, { signal });
  stage.addEventListener("pointerup", pane.release, { signal });
  stage.addEventListener("pointercancel", pane.release, { signal });
  canvas.addEventListener("webglcontextlost", complete, { signal });
  resize();
  const end = still ? 2.3 : duration[kind];
  const tick = (now: number) => {
    if (signal.aborted) return;
    if (document.hidden) {
      raf = requestAnimationFrame(tick);
      return;
    }
    const delta = previous ? (now - previous) / 1000 : 0;
    previous = now;
    elapsed += Math.min(delta, 0.165);
    if (elapsed >= end) {
      complete();
      return;
    }
    // Only downgrade after sustained misses. Ignore shader compilation on the first frames.
    slowFrames = delta > 0.026 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (!still && slowFrames >= 9 && quality > 0.72) {
      quality = quality === 1 ? 0.83 : 0.7;
      // Thin the randomly distributed guard hairs without removing whole patches.
      actor.root.traverse((obj) => {
        if (obj instanceof T.Mesh && obj.geometry.hasAttribute("tip")) {
          obj.geometry.setDrawRange(
            0,
            3 * Math.floor((obj.geometry.attributes.position.count * quality ** 3) / 3),
          );
        }
      });
      slowFrames = 0;
      if (film.width * film.height > 480000) {
        renderer.setSize(Math.round(film.width * quality), Math.round(film.height * quality), false);
        pane.quality(quality);
      }
    }
    frame.t = still ? stillTime[kind] : elapsed;
    frame.lookX += clamp(delta * 6) * (pointerX - frame.lookX);
    frame.lookY += clamp(delta * 6) * (pointerY - frame.lookY);
    if (frame.t < exitTime && (!still || !painted)) {
      actor.update(frame);
      renderer.render(scene, camera);
      painted = true;
    } else if (painted && frame.t >= exitTime) {
      renderer.clear();
      painted = false;
    }
    if (!still) {
      sound(elapsed);
      pane.draw(elapsed);
      if (kind === "frog" && main && displacement) {
        const age = elapsed - splashAt;
        if (age >= 0 && age < 1.85) {
          main.style.filter = "url(#sv-pond-refraction)";
          displacement.setAttribute("scale", String(37 * smooth(age, 0, 0.12) * (1 - smooth(age, 0.12, 1.85))));
        } else if (age >= 1.85) main.style.filter = oldFilter;
      }
    }
    stage.style.opacity = String(smooth(elapsed, 0, 0.19) * (1 - smooth(elapsed, end - 0.46, end)));
    if (!stage.dataset.ready) stage.dataset.ready = "true";
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}
