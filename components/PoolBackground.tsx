"use client";

import { useEffect, useRef } from "react";

/*
 * Pool background — the identity of the bench. WebGL2 wave pool with
 * ping-pong half-float state, caustics from the height laplacian, procedural
 * web and tile shading, and the cast (otter, penguin, bear, frog) from the
 * remote atlas. Ported from panel.html so the same canvas backs every screen.
 */

const ART =
  "https://cdn.21st.dev/assets/mirror/40/40c5e18595e5990ba66793d296dbc4a229028e24fd215175ab82a778a65c6fa5.webp";
const ATLAS = { w: 1940, h: 712 };
const PIECE: Record<string, [number, number, number, number]> = {
  otter: [0, 0, 646, 710],
  bear: [656, 0, 489, 686],
  penguin: [1155, 0, 426, 699],
  flipperL: [1591, 0, 118, 301],
  flipperR: [1719, 0, 115, 301],
  frog: [1591, 311, 346, 289],
};
const MAX_DROPS = 16;
const MAX_FOAM = 10;
const TAU = Math.PI * 2;

type Pose = {
  id: "otter" | "bear" | "frog" | "penguin";
  x: number;
  y: number;
  rot: number;
  r: number;
  sub: number;
  s: number;
  armL?: number;
  armR?: number;
  underL?: boolean;
  underR?: boolean;
  hx?: number;
  hy?: number;
};

type Part = {
  piece: keyof typeof PIECE;
  w: number;
  h: number;
  pivot: [number, number];
  off: [number, number];
  rot: number;
  rock: number;
  sub: number;
};

type Layout = {
  W: number;
  H: number;
  inset: number;
  fx: number;
  fy: number;
  fw: number;
  fh: number;
  land: boolean;
  A: number;
  B: number;
  u: number;
};

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

const CAST = {
  otter: { d: 0.3, r: 0.15, drift: 0.05 },
  bear: { h: 0.27, r: 0.166 },
  frog: { w: 0.12, r: 0.078 },
  penguin: { len: 0.19, r: 0.14, lane: 0.15, corner: 0.2, speed: 0.36, strokeHz: 1.15 },
  gap: 0.02,
};
const FROG_PERIOD = 7.5;

function poolLayout(W: number, H: number): Layout {
  const inset = Math.round(Math.max(16, Math.min(W, H) * 0.075));
  const fw = Math.max(W - 2 * inset, 1);
  const fh = Math.max(H - 2 * inset, 1);
  const land = fw >= fh;
  const A = Math.max(fw, fh);
  const B = Math.min(fw, fh);
  const u = B * Math.min(1, A / (1.78 * B));
  return { W, H, inset, fx: inset, fy: inset, fw, fh, land, A, B, u };
}

function lapPoint(L: Layout, dist: number): [number, number, number, number] {
  const P = CAST.penguin;
  const m = P.lane * L.u;
  const x0 = m;
  const y0 = m;
  const x1 = L.A - m;
  const y1 = L.B - m;
  const rc = Math.min(P.corner * L.u, (x1 - x0) / 2, (y1 - y0) / 2);
  const sx = x1 - x0 - 2 * rc;
  const sy = y1 - y0 - 2 * rc;
  const arc = (Math.PI / 2) * rc;
  const per = 2 * sx + 2 * sy + 4 * arc;
  let d = ((dist % per) + per) % per;
  const segs: Array<[number, (q: number) => [number, number, number, number]]> = [
    [sx, (q) => [x0 + rc + q, y0, 1, 0]],
    [
      arc,
      (q) => {
        const a = -Math.PI / 2 + q / rc;
        return [x1 - rc + rc * Math.cos(a), y0 + rc + rc * Math.sin(a), -Math.sin(a), Math.cos(a)];
      },
    ],
    [sy, (q) => [x1, y0 + rc + q, 0, 1]],
    [
      arc,
      (q) => {
        const a = q / rc;
        return [x1 - rc + rc * Math.cos(a), y1 - rc + rc * Math.sin(a), -Math.sin(a), Math.cos(a)];
      },
    ],
    [sx, (q) => [x1 - rc - q, y1, -1, 0]],
    [
      arc,
      (q) => {
        const a = Math.PI / 2 + q / rc;
        return [x0 + rc + rc * Math.cos(a), y1 - rc + rc * Math.sin(a), -Math.sin(a), Math.cos(a)];
      },
    ],
    [sy, (q) => [x0, y1 - rc - q, 0, -1]],
    [
      arc,
      (q) => {
        const a = Math.PI + q / rc;
        return [x0 + rc + rc * Math.cos(a), y0 + rc + rc * Math.sin(a), -Math.sin(a), Math.cos(a)];
      },
    ],
  ];
  for (const [len, at] of segs) {
    if (d <= len) return at(d);
    d -= len;
  }
  return segs[0][1](0);
}

const toScreen = (L: Layout, X: number, Y: number): [number, number] =>
  L.land ? [L.fx + X, L.fy + Y] : [L.fx + Y, L.fy + X];
const dirToScreen = (L: Layout, dx: number, dy: number): [number, number] =>
  L.land ? [dx, dy] : [dy, dx];

function stroke(p: number) {
  p = ((p % 1) + 1) % 1;
  const REACH = (165 * Math.PI) / 180;
  if (p < 0.6) return { a: ease(p / 0.6) * REACH, under: true };
  return { a: REACH * (1 - ease((p - 0.6) / 0.4)), under: false };
}

function frogSpots(L: Layout): Array<[number, number]> {
  const { A, B, u } = L;
  const F = CAST.frog;
  const O = CAST.otter;
  const P = CAST.penguin;
  const g = CAST.gap * u;
  const xa = A / 2 + (O.r + O.drift + F.r) * u + g;
  const xb = A - (P.lane + P.r + F.r) * u - g;
  const Bd = Math.max(0, B / 2 - (P.lane + P.r + F.r) * u - g);
  const lo = Math.min(xa, xb);
  const hi = Math.max(xa, xb);
  const mid = (lo + hi) / 2;
  return [
    [lo + (hi - lo) * 0.15, B / 2 - 0.7 * Bd],
    [hi, B / 2 + 0.55 * Bd],
    [mid, B / 2 + 0.95 * Bd],
    [lo + (hi - lo) * 0.05, B / 2 + 0.1 * Bd],
    [hi - (hi - lo) * 0.1, B / 2 - 0.9 * Bd],
  ];
}

function castPoses(t: number, L: Layout): Pose[] {
  const { A, B, u } = L;
  const O = CAST.otter;
  const Bc = CAST.bear;
  const F = CAST.frog;
  const P = CAST.penguin;
  const g = CAST.gap * u;
  const out: Pose[] = [];

  {
    const X = A / 2 + O.drift * u * (0.7 * Math.sin(t * 0.083 * TAU) + 0.3 * Math.sin(t * 0.031 * TAU + 1.3));
    const Y = B / 2 + 0.03 * u * Math.sin(t * 0.061 * TAU + 0.6);
    const [x, y] = toScreen(L, X, Y);
    out.push({ id: "otter", x, y, rot: -0.25 + 0.2 * Math.sin(t * 0.045 * TAU), r: O.r * u, sub: 0, s: 1 + 0.018 * Math.sin(t * 0.21 * TAU) });
  }
  {
    const xa = (P.lane + P.r + Bc.r) * u + g;
    const xb = A / 2 - (O.r + O.drift + Bc.r) * u - g;
    const X = (xa + xb) / 2 + 0.015 * u * Math.sin(t * 0.05 * TAU);
    const Y = B / 2 + 0.015 * u * Math.cos(t * 0.04 * TAU);
    const [x, y] = toScreen(L, X, Y);
    out.push({ id: "bear", x, y, rot: 0.6 + t * 0.16, r: Bc.r * u, sub: 0, s: 1 + 0.012 * Math.sin(t * 0.17 * TAU + 2) });
  }
  {
    const spots = frogSpots(L);
    const k = Math.floor(t / FROG_PERIOD);
    const tau = t - k * FROG_PERIOD;
    const a = spots[((k % spots.length) + spots.length) % spots.length];
    const b = spots[(((k + 1) % spots.length) + spots.length) % spots.length];
    let X = a[0];
    let Y = a[1];
    let sub = 0;
    let s = 1;
    let rot = 0.15 * Math.sin(tau * 2.3);
    if (tau < 4.4) s = 1 + 0.035 * Math.sin(tau * 5.5);
    else if (tau < 4.9) {
      sub = ease((tau - 4.4) / 0.5);
      s = 1 - 0.08 * sub;
    } else if (tau < 6.9) {
      const q = ease((tau - 4.9) / 2);
      X = a[0] + (b[0] - a[0]) * q;
      Y = a[1] + (b[1] - a[1]) * q;
      sub = 1;
      s = 0.92;
      rot = Math.atan2(b[1] - a[1], b[0] - a[0]) * 0.25;
    } else {
      X = b[0];
      Y = b[1];
      const q = (tau - 6.9) / 0.6;
      sub = 1 - ease(q / 0.6);
      s = 0.92 + 0.08 * ease(q / 0.6) + 0.12 * Math.sin(Math.PI * Math.min(q, 1)) * (1 - q);
      rot = 0.15 * Math.sin(tau * 2.3);
    }
    const [x, y] = toScreen(L, X, Y);
    out.push({ id: "frog", x, y, rot, r: F.r * u, sub, s });
  }
  {
    const { p } = (() => {
      const point = lapPoint(L, t * P.speed * u);
      return { p: point };
    })();
    const [x, y] = toScreen(L, p[0], p[1]);
    const [hx, hy] = dirToScreen(L, p[2], p[3]);
    const ph = t * P.strokeHz;
    const l = stroke(ph);
    const rr = stroke(ph + 0.5);
    const roll = 0.07 * Math.sin(ph * TAU);
    out.push({
      id: "penguin",
      x,
      y,
      rot: Math.atan2(hy, hx) + Math.PI / 2 + roll,
      r: P.r * u,
      sub: 0,
      s: 1,
      armL: -l.a,
      armR: rr.a,
      underL: l.under,
      underR: rr.under,
      hx,
      hy,
    });
  }
  return out;
}

function partsFor(poses: Pose[], u: number): Array<{ pose: Pose; part: Part }> {
  const list: Array<{ pose: Pose; part: Part }> = [];
  const px = (n: keyof typeof PIECE) => PIECE[n];
  for (const pose of poses) {
    if (pose.id === "otter") {
      const k = (CAST.otter.d * u) / px("otter")[2];
      list.push({ pose, part: { piece: "otter", w: 646 * k, h: 710 * k, pivot: [0.5, 380 / 710], off: [0, 0], rot: 0, rock: 1, sub: 0 } });
    } else if (pose.id === "bear") {
      const k = (CAST.bear.h * u) / px("bear")[3];
      list.push({ pose, part: { piece: "bear", w: 489 * k, h: 686 * k, pivot: [0.5, 0.5], off: [0, 0], rot: 0, rock: 1.2, sub: 0 } });
    } else if (pose.id === "frog") {
      const k = (CAST.frog.w * u) / px("frog")[2];
      list.push({ pose, part: { piece: "frog", w: 346 * k, h: 289 * k, pivot: [0.5, 0.5], off: [0, 0], rot: 0, rock: 1.6, sub: pose.sub } });
    }
  }
  const pg = poses.find((p) => p.id === "penguin");
  if (pg) {
    const k = (CAST.penguin.len * u) / px("penguin")[3];
    const shoulder = (s: number): [number, number] => [s * 165 * k, -60 * k];
    const flip = (s: number, name: "flipperL" | "flipperR", a: number, under: boolean): Part => ({
      piece: name,
      w: PIECE[name][2] * k,
      h: PIECE[name][3] * k,
      pivot: [s < 0 ? 0.55 : 0.45, 0.95],
      off: shoulder(s),
      rot: a,
      rock: 0.8,
      sub: under ? 0.75 : 0,
    });
    const Lf = flip(-1, "flipperL", pg.armL ?? 0, !!pg.underL);
    const Rf = flip(1, "flipperR", pg.armR ?? 0, !!pg.underR);
    const body: Part = { piece: "penguin", w: 426 * k, h: 699 * k, pivot: [0.5, 0.5], off: [0, 0], rot: 0, rock: 0.8, sub: 0 };
    if (pg.underL) list.push({ pose: pg, part: Lf });
    if (pg.underR) list.push({ pose: pg, part: Rf });
    list.push({ pose: pg, part: body });
    if (!pg.underL) list.push({ pose: pg, part: Lf });
    if (!pg.underR) list.push({ pose: pg, part: Rf });
  }
  return list;
}

const VERT = `#version 300 es
out vec2 vUv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=p;gl_Position=vec4(p*2.0-1.0,0.0,1.0);}`;

const UPDATE = `#version 300 es
precision highp float;uniform sampler2D uState;uniform vec2 uTexel;uniform float uAspect;
uniform int uDropCount;uniform vec4 uDrops[${MAX_DROPS}];uniform int uFoamCount;uniform vec4 uFoam[${MAX_FOAM}];
in vec2 vUv;out vec4 o;void main(){vec2 uv=vUv;vec4 s=texture(uState,uv);
vec4 l=texture(uState,uv-vec2(uTexel.x,0.0)),r=texture(uState,uv+vec2(uTexel.x,0.0));
vec4 u=texture(uState,uv+vec2(0.0,uTexel.y)),d=texture(uState,uv-vec2(0.0,uTexel.y));
float nv=(2.0*s.r-s.g)+(l.r+r.r+u.r+d.r-4.0*s.r)*0.245;nv*=0.9955;
for(int i=0;i<${MAX_DROPS};i++){if(i>=uDropCount)break;vec2 dp=uv-uDrops[i].xy;dp.x*=uAspect;float rr=uDrops[i].w;nv+=uDrops[i].z*exp(-dot(dp,dp)/(rr*rr));}
float f=mix(s.b,(l.b+r.b+u.b+d.b)*0.25,0.22)*0.979;
for(int i=0;i<${MAX_FOAM};i++){if(i>=uFoamCount)break;vec2 dp=uv-uFoam[i].xy;dp.x*=uAspect;float rr=uFoam[i].w;f+=uFoam[i].z*exp(-dot(dp,dp)/(rr*rr));}
vec2 e=min(uv,1.0-uv);nv*=mix(0.9,1.0,smoothstep(0.0,0.03,min(e.x,e.y)));
o=vec4(clamp(nv,-1.6,1.6),s.r,clamp(f,0.0,1.4),1.0);}`;

const RENDER = `#version 300 es
precision highp float;uniform sampler2D uState;uniform sampler2D uShadow;uniform vec2 uTexel;uniform vec2 uPx;
uniform vec2 uResolution;uniform float uTime;uniform float uInset;uniform float uTile;uniform vec2 uShadowOff;uniform float uHasShadow;
in vec2 vUv;out vec4 frag;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 hash2(vec2 p){return vec2(hash(p),hash(p+17.31));}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
float a=hash(i),b=hash(i+vec2(1.0,0.0)),c=hash(i+vec2(0.0,1.0)),d=hash(i+vec2(1.0,1.0));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p){float s=0.0,a=0.5;for(int i=0;i<4;i++){s+=a*vnoise(p);p*=2.03;a*=0.5;}return s;}
float border(vec2 p,float t){vec2 i=floor(p),f=fract(p);float d1=9.0,d2=9.0;
for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=0.5+0.38*sin(t+6.2831*hash2(i+g));
vec2 r=g+o-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;}}return sqrt(d2)-sqrt(d1);}
float web(vec2 p,float t){vec2 w=vec2(fbm(p*0.35+t*0.05),fbm(p*0.35+7.3-t*0.04))*1.4;
float a=border(p+w,t*0.55);float b=border(p*1.31+w.yx+4.7,-t*0.47+1.7);
float la=exp(-a*a*60.0),lb=exp(-b*b*70.0);return la*0.7+lb*0.5+la*lb*1.4;}
void main(){vec2 uv=vUv,t=uTexel;vec4 S=texture(uState,uv);float hc=S.r;
float hl=texture(uState,uv-vec2(t.x,0.0)).r,hr=texture(uState,uv+vec2(t.x,0.0)).r;
float hu=texture(uState,uv+vec2(0.0,t.y)).r,hd=texture(uState,uv-vec2(0.0,t.y)).r;
float hpp=texture(uState,uv+t).r,hmm=texture(uState,uv-t).r,hpm=texture(uState,uv+vec2(t.x,-t.y)).r,hmp=texture(uState,uv+vec2(-t.x,t.y)).r;
float hx=(hr-hl)*0.5,hy=(hu-hd)*0.5;
float hxx=hr-2.0*hc+hl,hyy=hu-2.0*hc+hd,hxy=(hpp-hpm-hmp+hmm)*0.25;
float A=11.0;float jxx=1.0-A*hxx,jyy=1.0-A*hyy,jxy=-A*hxy;float det=jxx*jyy-jxy*jxy;
float ca=clamp(1.0/max(abs(det),0.06),0.0,6.0);ca=clamp(pow(ca,1.35),0.0,9.0);
vec2 px=vec2(uv.x,1.0-uv.y)*uPx;vec2 bed=px+vec2(hx,-hy)*2.6*uPx.y;vec2 c=uPx*0.5;
float K=0.42;float sD=1.0-1.0/(1.0+K);
vec4 tt=vec4(bed.x,uPx.x-bed.x,bed.y,uPx.y-bed.y)/uInset;
float tm=min(min(tt.x,tt.y),min(tt.z,tt.w));float second=9.0;
for(int i=0;i<4;i++){float v=tt[i];if(v>tm&&v<second)second=v;}
bool floorHit=tm>=1.0;float zn=1.0,z=K;vec2 tileP;float wallLight=1.0;
if(floorHit){tileP=(bed-c)/uTile;}
else{float q=clamp(tm,0.0,1.0);z=1.0/(1.0-q*sD)-1.0;zn=z/K;float wallDepth=2.2*uInset/uTile;
if(tm==tt.x||tm==tt.y){float side=tm==tt.x?-1.0:1.0;float along=(bed.y-c.y)*(1.0+z)/(1.0+K)/uTile;
float edge=(uPx.x*0.5-uInset)/uTile;tileP=vec2(side*(edge+(1.0-zn)*wallDepth),along);wallLight=side<0.0?0.62:0.95;}
else{float side=tm==tt.z?-1.0:1.0;float along=(bed.x-c.x)*(1.0+z)/(1.0+K)/uTile;
float edge=(uPx.y*0.5-uInset)/uTile;tileP=vec2(along,side*(edge+(1.0-zn)*wallDepth));wallLight=side<0.0?0.7:0.92;}}
vec2 cell=floor(tileP+0.5);vec2 g=abs(fract(tileP+0.5)-0.5);
float aa=fwidth(tileP.x)+fwidth(tileP.y);
float grout=1.0-smoothstep(0.035,0.035+aa,0.5-max(g.x,g.y));
vec3 tile=vec3(0.80,0.94,0.95)*(0.95+0.07*hash(cell));tile=mix(tile,vec3(0.50,0.70,0.74),grout*0.8);
float ao=1.0;if(floorHit)ao*=mix(0.72,1.0,smoothstep(0.0,0.55,tm-1.0));
else{ao*=mix(0.78,1.0,smoothstep(0.0,0.08,second-tm));ao*=mix(0.8,1.0,smoothstep(1.0,0.6,tm));}
vec2 fl=bed-vec2(uInset);float sun=1.0;
if(floorHit)sun=smoothstep(0.6,1.25,fl.x/max(uShadowOff.x,1.0))*smoothstep(0.6,1.25,fl.y/max(uShadowOff.y,1.0));
sun=mix(0.5,1.0,sun);
float shade=0.0;
if(uHasShadow>0.5){vec2 so=uShadowOff*zn;vec2 su=(bed-so)/uPx;su.y=1.0-su.y;
float bl=(3.0+5.0*zn)/uPx.y;
shade=texture(uShadow,su).r*0.4+(texture(uShadow,su+vec2(bl,0.0)).r+texture(uShadow,su-vec2(bl,0.0)).r+texture(uShadow,su+vec2(0.0,bl)).r+texture(uShadow,su-vec2(0.0,bl)).r)*0.15;}
float lit=sun*(1.0-0.82*shade);
vec2 wp=(bed-c+vec2(hx,-hy)*9.0*uPx.y)/(uTile*1.25);float w=web(wp,uTime*0.9);
float light=0.46+(w*0.95+(ca-1.0)*0.32)*mix(0.55,1.0,zn);light=max(light,0.2);
vec3 col=tile*ao*wallLight*(0.3+lit*light);
col+=vec3(0.55,0.95,1.0)*max(ca-1.4,0.0)*0.06*lit;col*=1.0-0.5*shade;
float depth=mix(0.38,1.0,zn)*1.05-hc*0.8;
col*=exp(-vec3(1.25,0.34,0.24)*max(depth,0.05)*1.15);col+=vec3(0.0,0.10,0.13)*depth*0.35;
vec3 N=normalize(vec3(-hx*9.0,-hy*9.0,1.0)),V=vec3(0.0,0.0,1.0);
vec3 s1=normalize(vec3(-0.32,0.42,0.85)),s2=normalize(vec3(0.5,-0.1,0.8));
float sp=pow(max(dot(N,normalize(s1+V)),0.0),170.0)+pow(max(dot(N,normalize(s2+V)),0.0),80.0)*0.35;
col+=sp*vec3(1.0,0.98,0.92)*0.95;col=mix(col,vec3(0.62,0.86,0.92),pow(1.0-N.z,3.0)*0.4);
col=vec3(1.0)-exp(-col*1.85);col=pow(max(col,vec3(0.0)),vec3(0.85));
float fo=S.b;if(fo>0.01){vec2 fp=px/7.0+vec2(uTime*0.6,-uTime*0.4);
float bub=smoothstep(0.25,0.75,vnoise(fp)*0.6+vnoise(fp*2.3+3.1)*0.4);
float m=smoothstep(0.18,0.75,fo*(0.55+0.9*bub));col=mix(col,vec3(0.93,0.99,1.0),m*0.92);}
col+=(hash(uv*uResolution+fract(uTime))-0.5)*0.018;frag=vec4(col,1.0);}`;

const SPRITE_VERT = `#version 300 es
uniform sampler2D uState;uniform vec2 uTexel;uniform vec2 uPx;uniform vec4 uChar;uniform vec4 uLocal;
uniform vec2 uSize;uniform vec2 uPivot;uniform vec4 uRect;out vec2 vTex;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){vec2 corner=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
vec2 a=vec2(uChar.x/uPx.x,1.0-uChar.y/uPx.y);float h=texture(uState,a).r;
float gx=(texture(uState,a+vec2(uTexel.x*3.0,0.0)).r-texture(uState,a-vec2(uTexel.x*3.0,0.0)).r);
float gy=(texture(uState,a+vec2(0.0,uTexel.y*3.0)).r-texture(uState,a-vec2(0.0,uTexel.y*3.0)).r);
float k=uLocal.w;vec2 drift=clamp(vec2(-gx,gy)*26.0*k,-14.0,14.0);
float tilt=clamp((gx-gy)*0.55*k,-0.3,0.3);float bob=1.0+clamp(h,-1.0,1.0)*0.05*k;
vec2 p=(corner-uPivot)*uSize;p=rot(uLocal.z)*p+uLocal.xy;
p=rot(uChar.z+tilt)*(p*uChar.w*bob)+uChar.xy+drift;
vTex=mix(uRect.xy,uRect.zw,corner);vec2 clip=p/uPx*2.0-1.0;gl_Position=vec4(clip.x,-clip.y,0.0,1.0);}`;

const SPRITE_FRAG = `#version 300 es
precision highp float;uniform sampler2D uAtlas;uniform sampler2D uState;uniform vec2 uCanvas;
uniform float uSub;uniform float uShadowPass;in vec2 vTex;out vec4 o;
void main(){vec2 su=gl_FragCoord.xy/uCanvas;vec2 wob=vec2(0.0);
if(uSub>0.0){float l=texture(uState,su-vec2(0.004,0.0)).r,r=texture(uState,su+vec2(0.004,0.0)).r;
float d=texture(uState,su-vec2(0.0,0.004)).r,u=texture(uState,su+vec2(0.0,0.004)).r;wob=vec2(r-l,u-d)*0.02*uSub;}
vec4 t=texture(uAtlas,vTex+wob);
if(uShadowPass>0.5){o=vec4(t.a*(1.0-0.45*uSub));return;}
vec3 under=t.rgb*vec3(0.26,0.6,0.64)+vec3(0.03,0.2,0.22)*t.a;
vec3 c=mix(t.rgb,under,uSub);float k=1.0-0.58*uSub;o=vec4(c*k,t.a*k);}`;

export default function PoolBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      depth: false,
      premultipliedAlpha: true,
    });
    if (!gl) return;
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return;
    gl.getExtension("OES_texture_half_float_linear");

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };
    const link = (vs: string, fs: string) => {
      const v = compile(gl.VERTEX_SHADER, vs);
      const f = compile(gl.FRAGMENT_SHADER, fs);
      if (!v || !f) return null;
      const p = gl.createProgram();
      if (!p) return null;
      gl.attachShader(p, v);
      gl.attachShader(p, f);
      gl.linkProgram(p);
      return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
    };
    const stepP = link(VERT, UPDATE);
    const drawP = link(VERT, RENDER);
    const spriteP = link(SPRITE_VERT, SPRITE_FRAG);
    if (!stepP || !drawP || !spriteP) return;

    const U = (p: WebGLProgram, names: string[]) => {
      const o: Record<string, WebGLUniformLocation | null> = {};
      for (const n of names) o[n] = gl.getUniformLocation(p, n);
      return o;
    };
    const stepU = U(stepP, ["uState", "uTexel", "uAspect", "uDropCount", "uDrops", "uFoamCount", "uFoam"]);
    const drawU = U(drawP, ["uState", "uShadow", "uTexel", "uPx", "uResolution", "uTime", "uInset", "uTile", "uShadowOff", "uHasShadow"]);
    const sprU = U(spriteP, ["uState", "uTexel", "uPx", "uChar", "uLocal", "uSize", "uPivot", "uRect", "uAtlas", "uCanvas", "uSub", "uShadowPass"]);
    const grid = 512;

    const target = (w: number, h: number, half: boolean): Target => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fbo, w, h };
    };

    const targets: [Target, Target] = [target(grid, grid, true), target(grid, grid, true)];
    for (const t of targets) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
      gl.viewport(0, 0, grid, grid);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    let shadow = target(4, 4, false);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    let read = 0;

    const vao = gl.createVertexArray();
    const atlas = gl.createTexture();
    let atlasReady = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, atlas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      atlasReady = true;
      if (!raf) paint();
    };
    img.src = ART;

    let cssW = 1;
    let cssH = 1;
    let layout = poolLayout(1, 1);

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cssW = Math.max(canvas.clientWidth, 1);
      cssH = Math.max(canvas.clientHeight, 1);
      const w = Math.floor(cssW * dpr);
      const h = Math.floor(cssH * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      layout = poolLayout(cssW, cssH);
      const sw = Math.max(Math.round(cssW / 3), 4);
      const sh = Math.max(Math.round(cssH / 3), 4);
      if (shadow.w !== sw || shadow.h !== sh) {
        gl.deleteFramebuffer(shadow.fbo);
        gl.deleteTexture(shadow.tex);
        shadow = target(sw, sh, false);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      if (!raf) paint();
    };

    const dropData = new Float32Array(MAX_DROPS * 4);
    const foamData = new Float32Array(MAX_FOAM * 4);
    let drops: number[][] = [];
    let foams: number[][] = [];
    const drop = (x: number, y: number, s: number, r: number) => {
      if (drops.length < MAX_DROPS) drops.push([x / cssW, 1 - y / cssH, s, r / cssH]);
    };
    const foam = (x: number, y: number, a: number, r: number) => {
      if (foams.length < MAX_FOAM) foams.push([x / cssW, 1 - y / cssH, a, r / cssH]);
    };

    let pxx = 0;
    let pyy = 0;
    let seen = false;
    let down = false;
    const toPx = (e: PointerEvent): [number, number] => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const onMove = (e: PointerEvent) => {
      const [x, y] = toPx(e);
      if (seen && (down || e.pointerType === "mouse")) {
        const d = Math.hypot((x - pxx) / cssH, (y - pyy) / cssH);
        drop(x, y, Math.min(0.012 + d * 0.9, 0.09), 0.032 * cssH);
      }
      pxx = x;
      pyy = y;
      seen = true;
    };
    const onDown = (e: PointerEvent) => {
      const [x, y] = toPx(e);
      down = true;
      drop(x, y, 0.22, 0.05 * cssH);
      pxx = x;
      pyy = y;
      seen = true;
    };
    const onUp = () => {
      down = false;
    };
    const onLeave = () => {
      down = false;
      seen = false;
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointerleave", onLeave);

    let simT = 7.3;
    let poses = castPoses(simT, layout);
    let prevPh = -1;
    let nextRain = 0;
    let nextOtter = 0.4;
    let nextBear = 1.1;
    let nextFrog = 0.2;
    let prevFrogTau = -1;

    const stir = (step: number) => {
      const L = layout;
      const u = L.u;
      poses = castPoses(simT, L);
      const pg = poses.find((p) => p.id === "penguin");
      if (pg && pg.hx !== undefined && pg.hy !== undefined) {
        const hx = pg.hx;
        const hy = pg.hy;
        const len = CAST.penguin.len * u;
        const kx = pg.x - hx * len * 0.55 + (Math.random() - 0.5) * len * 0.25;
        const ky = pg.y - hy * len * 0.55 + (Math.random() - 0.5) * len * 0.25;
        drop(kx, ky, 0.012 + 0.01 * Math.random(), len * 0.12);
        foam(kx, ky, 0.07, len * 0.16);
        drop(pg.x + hx * len * 0.42, pg.y + hy * len * 0.42, 0.006, len * 0.14);
        foam(pg.x - hx * len * 0.1, pg.y - hy * len * 0.1, 0.02, len * 0.32);
        const ph = (simT * CAST.penguin.strokeHz) % 0.5;
        if (prevPh >= 0 && ph < prevPh) {
          const left = Math.floor(simT * CAST.penguin.strokeHz * 2) % 2 === 0;
          const side = left ? -1 : 1;
          const ppxv = -hy;
          const ppyv = hx;
          const sx = pg.x + ppxv * side * len * 0.36 + hx * len * 0.55;
          const sy = pg.y + ppyv * side * len * 0.36 + hy * len * 0.55;
          drop(sx, sy, 0.07, len * 0.13);
          foam(sx, sy, 0.55, len * 0.17);
        }
        prevPh = ph;
      }
      const ot = poses.find((p) => p.id === "otter");
      if (ot) {
        nextOtter -= step;
        if (nextOtter <= 0) {
          nextOtter = 1.5 + Math.random() * 0.6;
          const R = CAST.otter.r * u * 0.95;
          for (let i = 0; i < 3; i++) {
            const a = Math.random() * TAU;
            drop(ot.x + Math.cos(a) * R, ot.y + Math.sin(a) * R, 0.012, R * 0.22);
          }
        }
      }
      const br = poses.find((p) => p.id === "bear");
      if (br) {
        nextBear -= step;
        if (nextBear <= 0) {
          nextBear = 2.2 + Math.random();
          const R = CAST.bear.r * u * 0.85;
          const a = br.rot + Math.PI / 2;
          drop(br.x + Math.cos(a) * R, br.y + Math.sin(a) * R, 0.012, R * 0.2);
        }
      }
      const fr = poses.find((p) => p.id === "frog");
      if (fr) {
        const tau = simT % FROG_PERIOD;
        const R = CAST.frog.r * u;
        if (prevFrogTau >= 0) {
          if (prevFrogTau < 4.45 && tau >= 4.45) {
            drop(fr.x, fr.y, -0.05, R * 0.7);
            foam(fr.x, fr.y, 0.3, R * 0.7);
          }
          if (prevFrogTau < 7.0 && tau >= 7.0) {
            drop(fr.x, fr.y, 0.09, R * 0.75);
            foam(fr.x, fr.y, 0.75, R * 0.9);
          }
        }
        prevFrogTau = tau;
        if (fr.sub === 0) {
          nextFrog -= step;
          if (nextFrog <= 0) {
            nextFrog = 0.7;
            drop(fr.x, fr.y, 0.008, R * 0.5);
          }
        }
      }
      nextRain -= step;
      if (nextRain <= 0) {
        nextRain = 0.35 + Math.random() * 0.5;
        drop(L.fx + Math.random() * L.fw, L.fy + Math.random() * L.fh, 0.02 + Math.random() * 0.015, 0.012 * cssH);
      }
    };

    const stepOnce = (step: number, withCast: boolean) => {
      if (withCast && atlasReady) stir(step);
      simT += step;
      const n = Math.min(drops.length, MAX_DROPS);
      for (let i = 0; i < n; i++) dropData.set(drops[i], i * 4);
      const m = Math.min(foams.length, MAX_FOAM);
      for (let i = 0; i < m; i++) foamData.set(foams[i], i * 4);
      drops = [];
      foams = [];
      const src = targets[read];
      const dst = targets[read ^ 1];
      gl.useProgram(stepP);
      gl.bindVertexArray(vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, grid, grid);
      gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform1i(stepU.uState, 0);
      gl.uniform2f(stepU.uTexel, 1 / grid, 1 / grid);
      gl.uniform1f(stepU.uAspect, cssW / cssH);
      gl.uniform1i(stepU.uDropCount, n);
      gl.uniform4fv(stepU.uDrops, dropData);
      gl.uniform1i(stepU.uFoamCount, m);
      gl.uniform4fv(stepU.uFoam, foamData);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      read ^= 1;
    };

    const drawCast = (shadowPass: boolean) => {
      const list = partsFor(poses, layout.u);
      gl.useProgram(spriteP);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[read].tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, atlas);
      gl.uniform1i(sprU.uState, 0);
      gl.uniform1i(sprU.uAtlas, 1);
      gl.uniform2f(sprU.uTexel, 1 / grid, 1 / grid);
      gl.uniform2f(sprU.uPx, cssW, cssH);
      gl.uniform1f(sprU.uShadowPass, shadowPass ? 1 : 0);
      for (const { pose, part } of list) {
        const r = PIECE[part.piece];
        gl.uniform4f(sprU.uChar, pose.x, pose.y, pose.rot, pose.s);
        gl.uniform4f(sprU.uLocal, part.off[0], part.off[1], part.rot, part.rock);
        gl.uniform2f(sprU.uSize, part.w, part.h);
        gl.uniform2f(sprU.uPivot, part.pivot[0], part.pivot[1]);
        gl.uniform4f(sprU.uRect, r[0] / ATLAS.w, r[1] / ATLAS.h, (r[0] + r[2]) / ATLAS.w, (r[1] + r[3]) / ATLAS.h);
        gl.uniform1f(sprU.uSub, Math.max(part.sub, pose.sub));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };

    const paint = () => {
      const L = layout;
      const unit = Math.min(cssW, cssH);
      poses = castPoses(simT, L);
      const show = atlasReady;
      if (show) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fbo);
        gl.viewport(0, 0, shadow.w, shadow.h);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.MAX);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(spriteP);
        gl.uniform2f(sprU.uCanvas, shadow.w, shadow.h);
        drawCast(true);
        gl.blendEquation(gl.FUNC_ADD);
        gl.disable(gl.BLEND);
      }
      gl.useProgram(drawP);
      gl.bindVertexArray(vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[read].tex);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, shadow.tex);
      gl.uniform1i(drawU.uState, 0);
      gl.uniform1i(drawU.uShadow, 2);
      gl.uniform2f(drawU.uTexel, 1 / grid, 1 / grid);
      gl.uniform2f(drawU.uPx, cssW, cssH);
      gl.uniform2f(drawU.uResolution, canvas.width, canvas.height);
      gl.uniform1f(drawU.uTime, simT);
      gl.uniform1f(drawU.uInset, L.inset);
      gl.uniform1f(drawU.uTile, Math.max(unit / 15, 14));
      gl.uniform2f(drawU.uShadowOff, unit * 0.045, unit * 0.06);
      gl.uniform1f(drawU.uHasShadow, show ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (show) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(spriteP);
        gl.uniform2f(sprU.uCanvas, canvas.width, canvas.height);
        drawCast(false);
        gl.disable(gl.BLEND);
      }
    };

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const STEP = 1 / 60;
    const frame = (now: number) => {
      raf = 0;
      let dt = (now - last) / 1000;
      if (dt > 0.25) dt = 0.25;
      last = now;
      acc += dt;
      let took = 0;
      while (acc >= STEP && took < 4) {
        stepOnce(STEP, true);
        acc -= STEP;
        took++;
      }
      if (took === 0 && acc > 0) {
        stepOnce(STEP, true);
        acc = 0;
      }
      paint();
      raf = requestAnimationFrame(frame);
    };

    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const run = () => {
      const want = !mq.matches && !document.hidden;
      if (want && !raf) {
        last = performance.now();
        acc = 0;
        raf = requestAnimationFrame(frame);
      } else if (!want && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const onVisibility = () => run();
    document.addEventListener("visibilitychange", onVisibility);

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    for (let i = 0; i < 6; i++) {
      drop(cssW * (0.15 + 0.7 * Math.random()), cssH * (0.15 + 0.7 * Math.random()), 0.04 + 0.04 * Math.random(), cssH * 0.03);
      if (i % 3 === 2) stepOnce(STEP, false);
    }
    for (let i = 0; i < 150; i++) stepOnce(STEP, !mq.matches);
    paint();
    run();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas id="pool" ref={canvasRef} aria-hidden="true" />;
}
