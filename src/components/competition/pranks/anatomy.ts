import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clamp, mesh, mix, type Point } from "./rig";

// All five GLBs share a rest skeleton. Additional appendages use the same
// joint space, so head tracking, breathing and the face move together.
export function anatomy(root: T.Group, model: GLTF, map: T.Texture, hair = 0, roughness = 0.47) {
  const actor = model.scene;
  root.add(actor);
  const spine = actor.getObjectByName("Spine") as T.Bone;
  const head = actor.getObjectByName("Head") as T.Bone;
  const surface = actor.getObjectByName("Coat") as T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
  surface.material.dispose();
  map.wrapS = map.wrapT = T.RepeatWrapping;
  surface.material = new T.MeshStandardMaterial({
    vertexColors: true,
    bumpMap: map,
    bumpScale: hair ? 0.021 : 0.032,
    roughness,
  });
  surface.material.map = map;
  // Modulate the baked pigments with the detail map without retinting the
  // belly. The skin and the moving limbs use the same pebbled microstructure.
  surface.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
      vec3 sampleColor=texture2D(map,vMapUv).rgb;
      float detail=dot(sampleColor,vec3(.31,.58,.11));
      diffuseColor.rgb *= ${hair ? "(.72+.43*detail)" : roughness > 0.48 ? "(.58+.46*detail)" : "(.28+1.37*detail)"};
    `,
    );
  };
  surface.material.customProgramCacheKey = () => String(roughness);
  const animation = new T.AnimationMixer(actor);
  animation.clipAction(model.animations[0]).play();
  const brush = hair ? groom(actor, surface, hair) : null;
  const phase = Math.random();
  const rate = 0.39 + 0.12 * Math.random();
  return {
    head,
    spine,
    breathe(t: number) {
      animation.setTime(t * rate + phase);
      brush?.(t);
    },
  };
}

// Each strand inherits pigment, attachment point and skeletal weights from
// the original triangle. Variation in length and clumping breaks up the outline.
function groom(parent: T.Group, body: T.SkinnedMesh, length: number) {
  const { attributes: a, index } = body.geometry;
  const n = 52000;
  const pos = new Float32Array(n * 9),
    col = new Float32Array(n * 9),
    tip = new Float32Array(n * 3);
  const joints = new Uint8Array(n * 12),
    weights = new Float32Array(n * 12);
  const v = new T.Vector3(),
    normal = new T.Vector3(),
    side = new T.Vector3(),
    p = new T.Vector3();
  for (let i = 0; i < n; i++) {
    const j = Math.floor((Math.random() * index!.count) / 3) * 3;
    const k = index!.getX(j);
    let u = Math.random(),
      w = Math.random();
    if (u + w > 1) {
      u = 1 - u;
      w = 1 - w;
    }
    v.set(0, 0, 0);
    for (let b = 0; b < 3; b++)
      v.addScaledVector(
        p.fromBufferAttribute(a.position, index!.getX(j + b)),
        b === 0 ? 1 - u - w : b === 1 ? u : w,
      );
    normal.fromBufferAttribute(a.normal, k);
    side
      .set(normal.z, Math.random() * 0.51 - 0.25, -normal.x)
      .normalize()
      .multiplyScalar(0.002 + Math.random() * 0.006);
    const l = length * (0.36 + 0.76 * Math.random()) * (v.z > 0.66 ? 0.32 : 1);
    const light = 0.62 + 0.38 * normal.y + 0.24 * normal.z - 0.15 * normal.x + 0.42 * Math.random();
    for (let b = 0; b < 3; b++) {
      const id = i * 3 + b;
      if (b === 2) {
        p.copy(v).addScaledVector(normal, l);
        p.x += l * (0.42 * normal.x + 0.2 * Math.sin(v.y * 19) + 0.23 * Math.random() - 0.11);
        p.y -= l * (0.47 + Math.random() * 0.59);
        tip[id] = 1;
      } else p.copy(v).addScaledVector(side, b === 0 ? 1 : -1);
      p.toArray(pos, id * 3);
      for (let c = 0; c < 3; c++) {
        col[id * 3 + c] = a.color.getComponent(k, c) * Math.max(0.28, light + 0.31 * tip[id]);
        joints[id * 4 + c] = a.skinIndex.getComponent(k, c);
        weights[id * 4 + c] = a.skinWeight.getComponent(k, c);
      }
    }
  }
  const geo = new T.BufferGeometry();
  for (const [label, array, size] of [
    ["position", pos, 3],
    ["fiber", col, 3],
    ["tip", tip, 1],
    ["skinIndex", joints, 4],
    ["skinWeight", weights, 4],
  ] as const)
    geo.setAttribute(label, new T.BufferAttribute(array, size));
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    side: T.DoubleSide,
    vertexShader: `
    #include <common>
    #include <skinning_pars_vertex>
    attribute vec3 fiber;
    attribute float tip;
    uniform float time;
    varying vec3 pigment;
    void main(){
      pigment=fiber;
      vec3 transformed=position;
      transformed.x+=tip*.012*sin(position.y*11.+time*4.+position.z*6.);
      #include <skinbase_vertex>
      #include <skinning_vertex>
      gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
    }`,
    fragmentShader: `
    varying vec3 pigment;
    void main(){
      gl_FragColor=vec4(pigment,1.);
      #include <colorspace_fragment>
    }`,
  });
  const pelt = new T.SkinnedMesh(geo, mat);
  pelt.frustumCulled = false;
  pelt.bind(body.skeleton, body.bindMatrix);
  parent.add(pelt);
  return (t: number) => (mat.uniforms.time.value = t);
}

// A continuous muscle envelope around a two-segment chain. The elbow
// follows the pole, while the wrist remains fixed at the glass contact.
export function limb(parent: T.Group, surface: T.Material, radii: number[]) {
  const rings = 26,
    sides = 16;
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array((rings + 1) * (sides + 1) * 3), 3);
  const uv = [],
    idx = [];
  for (let i = 0; i <= rings; i++)
    for (let j = 0; j <= sides; j++) {
      uv.push(j / sides, i / rings);
      const k = i * (sides + 1) + j;
      if (i * j > 0) idx.push(k - sides - 2, k - sides - 1, k, k - sides - 2, k, k - 1);
    }
  geo.setAttribute("position", pos);
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const skin = mesh(parent, geo, surface, [0, 0, 0]);
  skin.frustumCulled = false;
  const x = new T.Vector3(),
    y = new T.Vector3(),
    p = new T.Vector3(),
    tangent = new T.Vector3(),
    center = new T.Vector3();
  const curve = new T.CatmullRomCurve3([new T.Vector3(), new T.Vector3(), new T.Vector3()]);
  const sweep = (start: Point, mid: Point, end: Point, flex = 0) => {
    curve.points[0].set(...start);
    curve.points[1].set(...mid);
    curve.points[2].set(...end);
    x.set(0, 0, 1);
    for (let i = 0; i <= rings; i++) {
      const u = i / rings;
      curve.getPoint(u, center);
      curve.getTangent(u, tangent);
      if (Math.abs(x.dot(tangent)) > 0.99)
        x.set(Math.abs(tangent.x) < 0.9 ? 1 : 0, Math.abs(tangent.x) < 0.9 ? 0 : 1, 0);
      y.crossVectors(tangent, x).normalize();
      x.crossVectors(y, tangent).normalize();
      const q = u * (radii.length - 1);
      const r = mix(radii[Math.floor(q)], radii[Math.ceil(q)], q % 1) * (1 + flex * Math.sin(u * 6));
      for (let j = 0; j <= sides; j++) {
        const a = (j * 2 * Math.PI) / sides;
        p.copy(center)
          .addScaledVector(x, r * Math.cos(a))
          .addScaledVector(y, r * Math.sin(a));
        pos.setXYZ(i * (sides + 1) + j, p.x, p.y, p.z);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
  const ik = (from: Point, to: Point, pole: Point, upper: number, lower: number) => {
    const axis = new T.Vector3(...to).sub(new T.Vector3(...from));
    const d = Math.max(0.001, axis.length());
    axis.normalize();
    const bend = new T.Vector3(...pole);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    const along = clamp((upper * upper - lower * lower + d * d) / (2 * d * d)) * d;
    const joint = new T.Vector3(...from)
      .addScaledVector(axis, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0.016, upper ** 2 - along ** 2)));
    sweep(from, joint.toArray(), to, 0.1 * (1 - clamp(d / (upper + lower))));
  };
  return { sweep, ik };
}
