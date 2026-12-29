import type { Prank } from "@/app/actions/pranks";
import * as T from "three";
import { liquid } from "./liquid";
import { pawTarget, prints, shots } from "./mammals";
import { splashAt, splatAt } from "./wildlife";

type Paint = CanvasRenderingContext2D;
type Hit = { at: number; x: number; y: number };
const circle = Math.PI * 2;
function ellipse(ctx: Paint, x: number, y: number, w: number, h: number, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, angle, 0, circle);
  ctx.fill();
}

function stamp(ctx: Paint, x: number, y: number, scale: number, angle: number, slip: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.translate(0, slip);
  ctx.rotate(-angle);
  const pressure = 0.68 + 0.25 * Math.random();
  ctx.globalAlpha = pressure;
  ctx.scale(scale, scale);
  const pads = [
    [0, 0.145, 0.271, 0.192],
    [-0.14, 0.193, 0.145, 0.131],
    [0.14, 0.193, 0.145, 0.131],
    [0, 0.052, 0.162, 0.116],
  ];
  for (let i = 0; i < 4; i++) {
    const dx = (i - 1.5) * 0.25;
    pads.push([dx, -0.485 + dx * dx * 1.11, 0.112, 0.153]);
  }
  const mud = ctx.createLinearGradient(0, -0.6, 0.4, 0.4);
  mud.addColorStop(0, "#663d23ed");
  mud.addColorStop(0.55, "#986645ea");
  mud.addColorStop(1, "#52331cf0");
  for (const [u, v, w, h] of pads) {
    ctx.fillStyle = mud;
    ctx.globalAlpha = pressure * 0.14;
    for (let j = 1; j < 7; j++)
      ellipse(ctx, u - 0.012 * j * angle, v - (j * slip) / (scale * 6), w * (1 - 0.055 * j), h, -u * 0.75);
    ctx.globalAlpha = pressure;
    ellipse(ctx, u, v, w, h, -u * 0.75);
    for (let i = 0; i < 184; i++) {
      const a = Math.random() * circle,
        r = Math.sqrt(Math.random()) * 1.21;
      ctx.fillStyle = i % 3 ? "#3e230d77" : "#dfbc8580";
      const size = 0.002 + Math.random() * 0.008;
      ellipse(ctx, u + w * r * Math.cos(a), v + h * r * Math.sin(a), size, size * 1.4);
    }
    ctx.fillStyle = "#ffe4ae69";
    ellipse(ctx, u - 0.35 * w, v - 0.68 * h, w * 0.35, 0.011, -0.34);
  }
  ctx.restore();
}

// Integrate fragments and secondary spray in the vertex shader. A single
// point batch carries all the impacts, including the entire carrot volley.
function spray(kind: Prank, hits: Hit[]) {
  const source = [],
    force = [],
    flight = [];
  const wet = kind === "duck" || kind === "frog";
  for (const hit of hits) {
    for (let i = 0; i < (wet ? 423 : kind === "cat" ? 43 : 87); i++) {
      const a = Math.random() * circle,
        v = 0.29 + Math.random() * 1.39;
      source.push(hit.x, hit.y, hit.at + Math.random() * 0.052);
      force.push(Math.cos(a) * v, Math.sin(a) * v, Math.random() * 21 - 10);
      flight.push(0.002 + 0.014 * Math.random() ** 3, 0.28 + 0.63 * Math.random());
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(source, 3));
  geo.setAttribute("force", new T.Float32BufferAttribute(force, 3));
  geo.setAttribute("flight", new T.Float32BufferAttribute(flight, 2));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      clock: { value: 0 },
      pixels: { value: new T.Vector2() },
      mode: { value: kind === "frog" ? 0 : kind === "duck" ? 1 : kind === "cat" ? 2 : 3 },
    },
    vertexShader: `
      uniform float clock,mode;
      uniform vec2 pixels;
      attribute vec3 force;
      attribute vec2 flight;
      varying float opacity,angle;
      void main(){
        float t=clock-position.z;
        float screen=min(pixels.x,pixels.y);
        vec2 p=position.xy-.5;
        if(mode==2.) p*=min(vec2(1.),vec2(11.,8.5)*screen/7.5/pixels);
        float drift=(1.-exp(-max(t,0.)*4.3))*(mode<2.?.65:mode==2.?.118:.304);
        p+=force.xy*drift;
        p.y+=t*t*(mode==2.?.31:1.21);
        opacity=1.-smoothstep(flight.y*.42,flight.y,t);
        angle=force.z*(t+.48);
        gl_Position=vec4(2.*p.x,-2.*p.y,0.,1.);
        if(t<0.||t>flight.y)gl_Position=vec4(2.,2.,2.,1.);
        gl_PointSize=max(1.,screen*flight.x*(mode==2.?.72:mode==3.?2.98:1.66));
      }`,
    fragmentShader: `
      varying float opacity,angle;
      uniform float mode;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float s=sin(angle),c=cos(angle);
        p=mat2(c,-s,s,c)*p;
        p.y*=1.38;
        float r=length(p);
        float a=opacity*(1.-smoothstep(.84,1.,r));
        vec3 color=mode==0.?vec3(.31,.59,.78):vec3(.192,.078,.029);
        if(mode==3.){
          float d=length(vec2(.92*p.x+.11*p.y,p.y*(1.07+abs(s))-.26*p.x));
          d+=.18*sin(atan(p.y,p.x)*3.+angle)+.046*sin(19.*p.x);
          a=opacity*(1.-smoothstep(.77,.94,d));
          color=mix(vec3(.74,.104,.007),vec3(1.,.62,.064),1.-smoothstep(.12,.81,d));
        }else{
          float spec=1.-smoothstep(.02,.3,length(p+vec2(.25,.45)));
          color+=spec*.83;
          if(mode==0.) a*=.42+.43*r;
        }
        gl_FragColor=vec4(color,a);
        #include <colorspace_fragment>
      }`,
  });
  const points = new T.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 2;
  return points;
}

export function glass(kind: Prank, canvas: HTMLCanvasElement, still: boolean) {
  const ctx = canvas.getContext("2d")!;
  const water = kind === "frog",
    wet = water || kind === "duck";
  const hitAt = water ? splashAt : splatAt;
  const hits = wet ? [{ at: hitAt, x: 0.5, y: 0.5 }] : kind === "cat" ? prints : kind === "bunny" ? shots : [];
  if (!hits.length || still)
    return {
      draw() {},
      quality() {},
      release() {},
      rub() {},
      dispose() {},
      resize() {
        canvas.width = canvas.height = 1;
      },
    };
  // Keep the glass independent of the animal's depth buffer. Only the final
  // compositing and eraser mask use 2D, preserving drag-to-wipe on touchscreens.
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: false });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const sprayBatch = spray(kind, hits);
  const sheet = wet ? liquid(water) : null;
  if (sheet) scene.add(sheet.surface);
  scene.add(sprayBatch);
  renderer.compile(scene, camera);
  const stains = document.createElement("canvas").getContext("2d")!;
  const mask = document.createElement("canvas").getContext("2d")!;
  let w = 0,
    h = 0,
    unit = 0,
    stamped = 0,
    erased = false;
  let last: { x: number; y: number } | null = null;
  let qualityScale = 1;
  function quality(scale: number) {
    qualityScale = scale;
    const k = Math.min(qualityScale, Math.sqrt(1450000 / (w * h)));
    renderer.setSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), false);
  }
  function resize(width: number, height: number) {
    w = width;
    h = height;
    unit = Math.min(w, h) / 7.5;
    canvas.width = w;
    canvas.height = h;
    if (kind === "cat") {
      stains.canvas.width = w;
      stains.canvas.height = h;
    }
    mask.canvas.width = w;
    mask.canvas.height = h;
    quality(qualityScale);
    stamped = 0;
    erased = false;
    last = null;
  }
  function rub(x: number, y: number) {
    if (!wet && !stamped) return;
    const next = { x: x * w, y: y * h };
    mask.lineWidth = unit * 1.47;
    mask.lineCap = "round";
    mask.beginPath();
    mask.moveTo((last ?? next).x, (last ?? next).y);
    mask.lineTo(next.x, next.y);
    mask.stroke();
    last = next;
    erased = true;
  }
  function draw(t: number) {
    if (t < hits[0].at) return;
    ctx.clearRect(0, 0, w, h);
    if (kind === "cat") {
      while (stamped < prints.length && t >= prints[stamped].at + 0.164) {
        const p = prints[stamped++];
        const pos = pawTarget(p, w / unit, h / unit);
        stamp(stains, w / 2 + pos.x * unit, h / 2 - pos.y * unit, unit * p.size * 1.57, p.angle, p.slip * unit);
      }
      ctx.drawImage(stains.canvas, 0, 0);
    }
    if (sheet || hits.some((hit) => t >= hit.at && t < hit.at + 1)) {
      const { width, height } = renderer.domElement;
      sheet?.update(t - hitAt, width, height);
      sprayBatch.material.uniforms.clock.value = t;
      sprayBatch.material.uniforms.pixels.value.set(width, height);
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, 0, 0, w, h);
    }
    if (erased) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.drawImage(mask.canvas, 0, 0);
      ctx.globalCompositeOperation = "source-over";
    }
  }
  return {
    resize,
    quality,
    draw,
    rub,
    release: () => {
      last = null;
    },
    dispose() {
      sheet?.dispose();
      sprayBatch.material.dispose();
      sprayBatch.geometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
