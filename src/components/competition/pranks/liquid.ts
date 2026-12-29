import * as T from "three";
import { clamp } from "./rig";

// Accumulate rounded drops and their wakes as a height field. Overlapping
// menisci become one continuous surface before lighting, rather than being
// painted over one another. The larger drops collect mass and break free first.
function rivulets(water: boolean) {
  const drops = Array.from({ length: water ? 258 : 148 }, () => {
    const x = Math.random(),
      y = Math.random(),
      r = 0.003 + Math.random() ** 3 * (water ? 0.016 : 0.025);
    return {
      x,
      y,
      r,
      release: 0.08 + Math.random() * (water ? 0.91 : 2.19),
      vy: 0,
      phase: x * 173 + y * 94,
      trail: [{ x, y }],
    };
  });
  const size = 512;
  const data = new Uint8Array(size * size);
  const field = new T.DataTexture(data, size, size, T.RedFormat);
  field.minFilter = field.magFilter = T.LinearFilter;
  let last = 0;
  function dab(x: number, y: number, r: number, h: number, strength: number) {
    const x0 = Math.max(0, Math.floor(x - r)),
      y0 = Math.max(0, Math.floor(y - h));
    const x1 = Math.min(size, x + r),
      y1 = Math.min(size, y + h);
    for (let j = y0; j < y1; j++) {
      const yy = 1 - ((j - y) / h) ** 2;
      for (let i = x0; i < x1; i++) {
        const value = yy - ((i - x) / r) ** 2;
        if (value > 0) data[j * size + i] = Math.min(255, data[j * size + i] + value * value * strength);
      }
    }
  }
  function step(t: number, dt: number, sx: number, sy: number) {
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      if (!d.r || d.y > 1.09 || t < d.release) continue;
      const force = Math.max(0, d.r * (water ? 106 : 57) - 0.45);
      d.vy += dt * ((water ? 1.83 : 0.51) * force - (water ? 3 : 1.87) * d.vy);
      d.x += (Math.sin(d.phase + 14 * d.y) * d.vy * dt * 0.174 * sy) / sx;
      d.y += d.vy * dt;
      const end = d.trail[d.trail.length - 1];
      if (d.y - end.y > (d.r * 0.38) / sy) d.trail.push({ x: d.x, y: d.y });
      for (let j = 0; j < i; j++) {
        const b = drops[j];
        if (!b.r || Math.abs(b.y - d.y) * sy > d.r + b.r || Math.abs(b.x - d.x) * sx > d.r + b.r) continue;
        if (((b.x - d.x) * sx) ** 2 + ((b.y - d.y) * sy) ** 2 > (d.r + b.r) ** 2) continue;
        const mass = d.r ** 3 + b.r ** 3;
        const f = b.r ** 3 / mass;
        d.x += (b.x - d.x) * f;
        d.y += (b.y - d.y) * f;
        d.vy += (b.vy - d.vy) * f;
        d.r = Math.cbrt(mass);
        b.r = 0;
      }
    }
  }
  return {
    field,
    update(t: number, sx: number, sy: number) {
      for (; last + 1 / 60 <= t; last += 1 / 60) step(last, 1 / 60, sx, sy);
      data.fill(0);
      for (const d of drops) {
        if (!d.r) continue;
        const rx = (size * d.r) / sx,
          ry = (size * d.r) / sy;
        const n = d.trail.length;
        const fade = clamp(1 - (d.y - 1) * 14);
        if (!fade) continue;
        for (let i = Math.max(0, n - 61); i < n; i++) {
          const { x, y } = d.trail[i];
          const taper = (1 - (n - i) / 68) * fade;
          dab(
            x * size,
            y * size,
            rx * (0.39 + 0.392 * taper) * (0.88 + 0.164 * Math.sin(y * 81 + d.phase)),
            ry * 0.9,
            (water ? 49 : 72) * taper,
          );
        }
        dab(size * d.x, size * d.y, rx * 1.39, ry * (1.46 + d.vy), 239);
      }
      field.needsUpdate = true;
    },
  };
}

// Calculate a sheet's thickness in glass coordinates. An advected noise field
// splits the rim into fingers and perforates thin areas as the sheet drains.
// Screen derivatives of the combined surface supply normals for the studio lights.
const filmShader = `
  uniform sampler2D grains,runoff;
  uniform float age;
  uniform vec2 pixels;
  uniform bool water;
  varying vec2 st;
  float n(vec2 p){
    vec2 i=floor(p), f=fract(p);
    return texture2D(grains,(i+f*f*(3.-2.*f)+.5)/256.).r;
  }
  void main(){
    float t=max(.0,age);
    float spread=1.-exp(-(water?11.:9.4)*t);
    vec2 p=st-vec2(.497,.483);
    float run=n(vec2(12.*p.x,1.8))+n(vec2(35.*p.x,2.9))*.36+n(vec2(84.*p.x,4.27))*.14;
    float gravity=water?.92*pow(max(.0,t-.16),1.68):.132*pow(max(0.,t-.34),1.63);
    float travel=gravity+min(gravity,.29)*(.68*run-.49);
    p.y-=travel*(.76+.34*st.y);
    p.x+=.015*sin(17.*p.y+run*4.)*min(travel,1.);
    vec2 q=p/max(.001,spread);
    float r=length(q);
    vec2 ray=q/max(r,.001);
    float curl=n(7.*q+3.);
    float fingers=n(ray*14.+curl)*.69+n(ray*33.+curl)*.31;
    float lobe=n(ray*4.+.54*curl);
    float radius=(water?.55:.505)+.195*(lobe-.456)+.31*pow(fingers,4.);
    float breakup=n(q*12.+.51*t)*.65+n(q*29.+curl)*.35;
    float edge=radius-r+.182*(breakup-.51)+.022*(n(q*82.)-.5);
    float holes=smoothstep(water?.22:.59,water?1.12:2.89,t);
    float shear=n(vec2(q.x*13.,q.y*5.)+curl*.6)*.7+.3*n(q*23.);
    float lacuna=water?holes*1.22:holes*.913;
    float depth=min(edge,.83-lacuna*(.34+shear)+.145*breakup);
    float rim=smoothstep(-.015,.049,depth)*(1.-smoothstep(.026,.107,depth));
    float base=smoothstep(-.018,.109,depth);
    float turbulence=n(q*8.+curl*1.8)+.41*n(q*23.+breakup)+.142*n(q*83.);
    float wave=sin(47.*r-7.*t+curl*9.)*exp(-2.1*t);
    float filament=n(ray*23.+3.*q+curl*.42);
    float streaks=filament*smoothstep(.08,.49,r);
    float thick=base*(.39+turbulence*.226+wave*.078+.15*streaks)+rim*.37;
    float drops=texture2D(runoff,st).r*smoothstep(.0,.24,t);
    float height=thick+drops*(1.-base*.91);
    float coverage=smoothstep(.067,.168,height);
    vec2 slope=vec2(dFdx(height),dFdy(height))*min(pixels.x,pixels.y);
    vec3 normal=normalize(vec3(-slope*(water?.111:.082),1.));
    float facing=normal.z;
    float reflection=pow(1.-facing,2.);
    float key=max(0.,dot(normal,normalize(vec3(-.46,.59,.71))));
    float glint=pow(key,24.)*.83+pow(max(0.,dot(normal,normalize(vec3(.31,-.72,.61)))),42.)*.54;
    float shadow=smoothstep(.0,.09,height)*(1.-coverage);
    vec3 color;
    float opacity;
    if(water){
      float light=reflection*.34+glint+smoothstep(.26,.82,normal.y)*.548;
      color=mix(vec3(.002,.045,.094),vec3(.38,.818,.976),.066+.61*facing+.079*wave);
      color=mix(color,vec3(1.),clamp(light*1.46,0.,1.));
      opacity=coverage*clamp(.093+.226*height+.421*(1.-facing)+glint+.26*rim,.0,.96);
    }else{
      float fleck=n(st*291.+p*.8);
      float grain=n(32.*q+3.*curl);
      float mottled=clamp(.175+turbulence*.511+fleck*.096-.36*height+.186*streaks+.081*grain,.0,1.);
      color=mix(vec3(.038,.012,.004),vec3(.319,.137,.043),mottled);
      color*=.44+.827*key+.126*fleck;
      color+=vec3(1.,.846,.692)*(.493*glint+.071*reflection+.085*rim);
      opacity=coverage*.995;
    }
    gl_FragColor=vec4(mix(color,vec3(.007,.009,.013),shadow),min(1.,opacity+.28*shadow));
    #include <colorspace_fragment>
  }
`;

export function liquid(water: boolean) {
  const beads = rivulets(water);
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 65536 }, () => Math.random() * 256),
    256,
    256,
    T.RedFormat,
  );
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = noise.magFilter = T.LinearFilter;
  noise.needsUpdate = true;
  const uniforms = {
    grains: { value: noise },
    runoff: { value: beads.field },
    age: { value: 0 },
    water: { value: water },
    pixels: { value: new T.Vector2() },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 st;
      void main(){st=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: filmShader,
  });
  const surface = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  return {
    surface,
    update(age: number, w: number, h: number) {
      uniforms.age.value = age;
      uniforms.pixels.value.set(w, h);
      const min = Math.min(w, h);
      beads.update(clamp(age / 4.4) * 4.4, w / min, h / min);
    },
    dispose() {
      noise.dispose();
      beads.field.dispose();
      surface.geometry.dispose();
      mat.dispose();
    },
  };
}
