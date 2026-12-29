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
  const small = Math.max(...size) < 0.245;
  const geometry = new T.SphereGeometry(1, small ? 18 : 32, small ? 12 : 22);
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

// The iris moves behind a fixed cornea. Lids sweep over it so a blink
// never flattens the eyeball or stretches the catchlights.
export function eye(parent: T.Object3D, xyz: Point, r: number, color: string, pupil = 0.64, lid = "#744130") {
  const socket = group(parent, xyz);
  socket.scale.setScalar(r);
  const shader = new T.ShaderMaterial({
    uniforms: {
      iris: { value: new T.Color(color) },
      lid: { value: new T.Color(lid) },
      open: { value: 1 },
      look: { value: new T.Vector2() },
      pupil: { value: pupil },
    },
    vertexShader: `
      varying vec2 xy;
      void main(){
        xy=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 xy;
      uniform vec3 iris,lid;
      uniform vec2 look;
      uniform float open,pupil;
      float ellipse(vec2 p,vec2 radius){return 1.-smoothstep(.7,1.,length(p/radius));}
      void main(){
        vec2 q=xy-look;
        float d=length(q);
        float a=atan(q.y,q.x);
        float fiber=sin(a*59.+d*4.)*.14+sin(a*101.-d*6.)*.083;
        vec3 rgb=iris*(1.16+fiber-xy.y*.7)*(.46+.54*smoothstep(.5,.84,d));
        rgb=mix(rgb,vec3(.012,.005,.002),smoothstep(.75,.94,d));
        rgb=mix(rgb,vec3(.004,.006,.011),ellipse(q,vec2(pupil,.794)));
        float edge=sqrt(max(.0,1.-xy.x*xy.x));
        float upper=edge*(1.09*open-.13);
        float lower=-edge*(.71*open+.13);
        float gap=min(upper-xy.y,xy.y-lower);
        rgb*=.42+.58*smoothstep(.0,.26,gap);
        rgb+=vec3(.19,.25,.31)*smoothstep(.01,.72,xy.y)*(1.-smoothstep(.55,1.,length(xy)));
        rgb+=ellipse(xy-vec2(-.31,.36),vec2(.197,.154))*.97;
        rgb+=ellipse(xy-vec2(-.07,.53),vec2(.075,.062))*.92;
        rgb+=ellipse(xy-vec2(.44,-.36),vec2(.087,.043))*.55;
        vec3 skin=lid*(.82+.34*xy.y-.21*xy.x);
        rgb=mix(skin*max(.23,smoothstep(0.,.16,-gap)),rgb,smoothstep(-.04,.016,gap));
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`,
  });
  oval(socket, shader, [0, 0, 0], [1.04, 1.016, 0.792]);
  return (open: number, x = 0, y = 0) => {
    shader.uniforms.open.value = open;
    shader.uniforms.look.value.set(Math.tanh(x) * 0.32, Math.tanh(y) * 0.24);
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
  const { widthSegments: cols, heightSegments: rows } = (body.geometry as T.SphereGeometry).parameters;
  const sample = new T.Vector3();
  for (let i = 0; i < count; i++) {
    const u = Math.random(),
      v = Math.acos(2 * Math.random() - 1) / Math.PI;
    const ix = Math.floor(u * cols),
      iy = Math.floor(v * rows);
    const a = iy * (cols + 1) + ix;
    const x = u * cols - ix,
      y = v * rows - iy;
    vertex.set(0, 0, 0);
    normal.set(0, 0, 0);

    for (const [index, weight] of [
      [a, (1 - x) * (1 - y)],
      [a + 1, x * (1 - y)],
      [a + cols + 1, (1 - x) * y],
      [a + cols + 2, x * y],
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
