import * as T from "three";

export type Point = [number, number, number];
export type Surface = string | T.Material;
export type Frame = { t: number; width: number; height: number; lookX: number; lookY: number };
export type Actor = { root: T.Group; update: (frame: Frame) => void };
export const sides = [-1, 1] as const;
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export function smooth(t: number, start: number, end: number) {
  const u = clamp((t - start) / (end - start));
  return u * u * (3 - 2 * u);
}
export const pulse = (t: number, center: number, half: number) => smooth(Math.abs(t - center), half, 0);
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const blink = (t: number, ...times: number[]) =>
  1 - 0.97 * Math.max(0, ...times.map((x) => pulse(t, x, 0.12)));

export function group(parent?: T.Object3D, xyz: Point = [0, 0, 0]) {
  const obj = new T.Group();
  obj.position.set(...xyz);
  parent?.add(obj);
  return obj;
}

export function material(color: string, roughness = 0.65, metalness = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}

export function coat(texture: T.Texture, color = "#ffffff", roughness = 0.85) {
  return new T.MeshStandardMaterial({ map: texture, bumpMap: texture, bumpScale: 0.025, color, roughness });
}

export function mesh(parent: T.Object3D, geometry: T.BufferGeometry, surface: Surface, xyz: Point) {
  const result = new T.Mesh(geometry, typeof surface === "string" ? material(surface) : surface);
  result.position.set(...xyz);
  parent.add(result);
  return result;
}

// Shape a cross-section at each latitude, keeping continuous normals and UVs.
export function oval(parent: T.Object3D, surface: Surface, xyz: Point, size: Point, taper = 0) {
  const geometry = new T.SphereGeometry(1, 32, 22);
  if (taper) {
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const scale = 1 + taper * pos.getY(i);
      pos.setXYZ(i, pos.getX(i) * scale, pos.getY(i), pos.getZ(i) * scale);
    }
    geometry.computeVertexNormals();
  }
  const result = mesh(parent, geometry, surface, xyz);
  result.scale.set(...size);
  return result;
}

export function line(parent: T.Object3D, surface: Surface, radius: number, ...points: Point[]) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return mesh(parent, new T.TubeGeometry(path, 16, radius, 6), surface, [0, 0, 0]);
}

// A jointed limb whose endpoints are in the same local space.
export function bone(part: T.Mesh, from: Point, to: Point, overlap = 0.06) {
  const delta = new T.Vector3(...to).sub(new T.Vector3(...from));
  part.position.set(...from).addScaledVector(delta, 0.5);
  part.scale.y = delta.length() / 2 + overlap;
  part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
}

export function eye(parent: T.Group, xyz: Point, r: number, color: string, pupil = 0.64) {
  const socket = group(parent, xyz);
  socket.scale.setScalar(r);
  oval(socket, "#281b18", [0, 0, 0], [1.05, 1.07, 0.79]);
  const gaze = group(socket, [0, 0, 0.32]);
  oval(gaze, material(color, 0.23), [0, 0, 0], [0.95, 0.98, 0.64]);
  oval(gaze, material("#0d101a", 0.09), [0, 0.04, 0.45], [pupil, 0.8, 0.37]);
  const glint = new T.MeshBasicMaterial({ color: "#fffef5" });
  oval(gaze, glint, [-0.28, 0.43, 0.79], [0.185, 0.185, 0.085]);
  oval(gaze, glint, [0.22, 0.27, 0.84], [0.075, 0.075, 0.05]);
  return (open: number, x = 0, y = 0) => {
    socket.scale.y = r * open;
    gaze.rotation.set(-y * 0.25, x * 0.3, 0);
  };
}

// Tapered guard hairs grow from the actual surface, combed toward the chin.
// Root colour comes from the same UV as the pelt. Only the tips move.
export function fuzz(body: T.Mesh, texture: T.Texture, count: number, length: number) {
  const pos = [],
    uv = [],
    tips = [];
  const normal = new T.Vector3();
  const tangent = new T.Vector3();
  const vertex = new T.Vector3();
  const tip = new T.Vector3();
  const buffer = body.geometry.attributes;
  for (let i = 0; i < count; i++) {
    const u = Math.random(),
      v = Math.acos(2 * Math.random() - 1) / Math.PI;
    const ix = Math.floor(u * 32),
      iy = Math.floor(v * 22);
    const a = iy * 33 + ix;
    const x = u * 32 - ix,
      y = v * 22 - iy;
    vertex.set(0, 0, 0);
    normal.set(0, 0, 0);
    const sample = new T.Vector3();
    for (const [index, weight] of [
      [a, (1 - x) * (1 - y)],
      [a + 1, x * (1 - y)],
      [a + 33, (1 - x) * y],
      [a + 34, x * y],
    ]) {
      vertex.addScaledVector(sample.fromBufferAttribute(buffer.position, index), weight);
      normal.addScaledVector(sample.fromBufferAttribute(buffer.normal, index), weight);
    }
    tangent
      .set(normal.z, 0, -normal.x)
      .normalize()
      .multiplyScalar(0.003 + Math.random() * 0.006);
    tip.copy(vertex).addScaledVector(normal, length * (0.3 + Math.random() * 0.7));
    tip.y -= length * (0.4 + Math.random() * 0.8);
    tip.x += length * (0.3 * normal.x + Math.random() * 0.26 - 0.13);
    pos.push(...vertex.sub(tangent).toArray(), ...vertex.addScaledVector(tangent, 2).toArray(), ...tip.toArray());
    uv.push(u, 1 - v, u, 1 - v, u, 1 - v);
    tips.push(0, 0, 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("tip", new T.Float32BufferAttribute(tips, 1));
  const shader = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { pelt: { value: texture }, time: { value: 0 } },
    vertexShader: `
      attribute float tip;
      uniform float time;
      varying vec2 st;
      varying float light;
      void main(){
        st=uv;
        vec3 p=position;
        p.x+=tip*.014*sin(time*4.+p.y*14.+p.z*6.);
        light=.69+.36*tip+.38*dot(normalize(normalMatrix*position),normalize(vec3(-.5,.9,.8)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D pelt;
      varying vec2 st;
      varying float light;
      void main(){
        gl_FragColor=vec4(texture2D(pelt,st).rgb*light,1.);
        #include <colorspace_fragment>
      }`,
  });
  mesh(body, geo, shader, [0, 0, 0]);
  return (t: number) => {
    shader.uniforms.time.value = t;
  };
}

export function shadow(parent: T.Group, size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, "rgba(24,14,35,.48)");
  grad.addColorStop(1, "rgba(24,14,35,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  });
  return mesh(parent, new T.PlaneGeometry(size, size * 0.19), material, [0, 0, -2]);
}
