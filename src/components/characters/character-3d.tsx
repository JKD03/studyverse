"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { characterById, type CharacterDef } from "@/lib/characters";

/**
 * Lightweight 3D character scene. Loaded lazily (next/dynamic, ssr: false) and only when
 * the device supports WebGL and the user hasn't disabled 3D or asked for reduced motion.
 * Procedural models are original low-poly builds; licensed GLBs can be swapped in via the registry.
 */
export default function Character3D({ id, animate = true, height = 260, onReady }: { id: string; animate?: boolean; height?: number; onReady?: () => void }) {
  const c = characterById(id);
  return (
    <div style={{ height }} className="w-full">
      <Canvas
        dpr={[1, 1.75]}
        frameloop={animate ? "always" : "demand"}
        camera={{ position: [0, 0.35, 4.2], fov: 32 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        onCreated={() => onReady?.()}
      >
        <hemisphereLight args={["#fff6fb", "#d9cff7", 1.15]} />
        <directionalLight position={[2.5, 4, 3]} intensity={1.6} color="#fff3e6" />
        <directionalLight position={[-3, 1, -2]} intensity={0.45} color="#c4def7" />
        <Suspense fallback={null}>
          {c.model.kind === "gltf" ? <GltfModel url={c.model.url} scale={c.model.scale} animate={animate} /> : <Procedural c={c} animate={animate} />}
        </Suspense>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.12, 0]}>
          <circleGeometry args={[0.9, 40]} />
          <meshBasicMaterial color="#2d2433" transparent opacity={0.08} />
        </mesh>
      </Canvas>
    </div>
  );
}

function IdleGroup({ animate, scale, children }: { animate: boolean; scale?: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  useFrame(({ clock, pointer }) => {
    const g = ref.current;
    if (!g || !animate) return;
    const t = clock.getElapsedTime();
    g.position.y = Math.sin(t * 1.9) * 0.05 + (hover ? 0.06 : 0);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, pointer.x * 0.5 + Math.sin(t * 0.6) * 0.12, 0.08);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -pointer.y * 0.15, 0.08);
  });
  return (
    <group ref={ref} scale={scale} onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)}>
      {children}
    </group>
  );
}

function GltfModel({ url, scale = 1, animate }: { url: string; scale?: number; animate: boolean }) {
  const gltf = useLoader(GLTFLoader, url);
  return (
    <IdleGroup animate={animate} scale={scale}>
      <primitive object={gltf.scene} />
    </IdleGroup>
  );
}

function Toon({ color }: { color: string }) {
  return <meshToonMaterial color={color} />;
}

function Procedural({ c, animate }: { c: CharacterDef; animate: boolean }) {
  const { body, accent, cheek, eye, hair, belly } = c.colors;
  const human = c.species === "human";
  const spikes = useMemo(() => Array.from({ length: c.hair === "ichigo" ? 9 : 7 }, (_, i) => i), [c.hair]);

  return (
    <IdleGroup animate={animate}>
      {/* body */}
      <mesh position={[0, -0.65, 0]} scale={human ? [0.75, 0.6, 0.6] : [0.82, 0.62, 0.7]}>
        <sphereGeometry args={[0.75, 32, 24]} />
        <Toon color={human ? accent : body} />
      </mesh>
      {c.species === "hamster" && (
        <mesh position={[0, -0.6, 0.32]} scale={[0.5, 0.42, 0.25]}>
          <sphereGeometry args={[0.75, 24, 16]} />
          <Toon color={belly ?? "#fff"} />
        </mesh>
      )}
      {/* head */}
      <mesh position={[0, 0.2, 0]} scale={c.species === "hamster" ? [1.12, 0.95, 1] : 1}>
        <sphereGeometry args={[0.72, 40, 32]} />
        <Toon color={body} />
      </mesh>

      {/* species features */}
      {c.species === "bunny" && [-1, 1].map((s) => (
        <group key={s} position={[0.28 * s, 1.05, -0.05]} rotation={[0, 0, -0.15 * s]}>
          <mesh scale={[0.17, 0.5, 0.12]}><sphereGeometry args={[1, 20, 16]} /><Toon color={body} /></mesh>
          <mesh position={[0, 0, 0.07]} scale={[0.08, 0.36, 0.06]}><sphereGeometry args={[1, 16, 12]} /><Toon color={accent} /></mesh>
        </group>
      ))}
      {(c.species === "cat" || c.species === "pig") && [-1, 1].map((s) => (
        <mesh key={s} position={[0.42 * s, 0.82, 0]} rotation={[0, 0, -0.45 * s]} scale={c.species === "pig" ? 0.7 : 1}>
          <coneGeometry args={[0.2, 0.36, 4]} /><Toon color={c.species === "pig" ? accent : body} />
        </mesh>
      ))}
      {c.species === "elephant" && (
        <>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0.72 * s, 0.22, -0.05]} rotation={[0, 0.5 * s, 0]} scale={[0.1, 0.48, 0.42]}>
              <sphereGeometry args={[1, 24, 16]} /><Toon color={accent} />
            </mesh>
          ))}
          <mesh position={[0, -0.05, 0.72]} rotation={[0.5, 0, 0]}>
            <capsuleGeometry args={[0.12, 0.38, 8, 16]} /><Toon color={body} />
          </mesh>
        </>
      )}
      {c.species === "pig" && (
        <mesh position={[0, 0.08, 0.7]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.17, 0.19, 0.1, 24]} /><Toon color={accent} />
        </mesh>
      )}
      {c.species === "hamster" && (
        <>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[0.48 * s, 0.82, -0.05]} scale={0.18}><sphereGeometry args={[1, 16, 12]} /><Toon color={accent} /></mesh>
              <mesh position={[0.5 * s, 0.05, 0.35]} scale={[0.32, 0.27, 0.27]}><sphereGeometry args={[1, 20, 16]} /><Toon color={body} /></mesh>
            </group>
          ))}
        </>
      )}

      {/* hair for human characters */}
      {human && (
        <group>
          <mesh position={[0, 0.42, -0.06]} scale={[1.04, 0.82, 1.02]}>
            <sphereGeometry args={[0.72, 32, 24, 0, Math.PI * 2, 0, Math.PI / 1.9]} />
            <Toon color={hair ?? "#333"} />
          </mesh>
          {c.hair !== "helly" && spikes.map((i) => {
            const a = (i / (spikes.length - 1) - 0.5) * 2.2;
            return (
              <mesh key={i} position={[Math.sin(a) * 0.5, 0.98 - Math.abs(a) * 0.12, Math.cos(a) * 0.2 - 0.1]} rotation={[-0.3, 0, -a * 0.55]}>
                <coneGeometry args={[0.13, c.hair === "gojo" ? 0.42 : 0.34, 5]} />
                <Toon color={hair ?? "#333"} />
              </mesh>
            );
          })}
          {c.hair === "helly" && (
            <mesh position={[0, -0.1, -0.32]} scale={[0.85, 1.25, 0.5]}>
              <sphereGeometry args={[0.72, 24, 16]} /><Toon color={hair ?? "#333"} />
            </mesh>
          )}
          {c.hair === "gojo" && (
            <mesh position={[0, 0.24, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.69, 0.08, 10, 48]} />
              <meshToonMaterial color="#15181f" />
            </mesh>
          )}
        </group>
      )}

      {/* face */}
      {c.hair !== "gojo" && [-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0.24 * s, 0.24, 0.66]} scale={[0.075, 0.095, 0.05]}>
            <sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color={eye} />
          </mesh>
          <mesh position={[0.24 * s + 0.025, 0.27, 0.7]} scale={0.022}>
            <sphereGeometry args={[1, 8, 8]} /><meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.42 * s, 0.05, 0.56]} rotation={[0, 0.6 * s, 0]} scale={[0.11, 0.06, 0.02]}>
          <sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color={cheek} transparent opacity={0.65} />
        </mesh>
      ))}
    </IdleGroup>
  );
}
