// Waterfalls: carved cliffs (Elevation.falls) with a river on top, a falling sheet of water, a plunge pool and drifting mist
const Waterfall = {
  list: [],
  init() {
    this.P = E.prog('attribute vec3 p,q;uniform mat4 vp;varying vec3 w,Q;void main(){w=p;Q=q;gl_Position=vp*vec4(p,1.);}',
`precision highp float;varying vec3 w,Q;uniform vec3 uCam,uL,uSun,uAmb,uFog;uniform float uFogD,uT;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
void main(){float a=Q.x,b=Q.y,fl=Q.z,sp=mix(3.,11.,fl);
float s1=vn(vec2(b*3.,a*mix(.4,.8,fl)-uT*sp)),s2=vn(vec2(b*8.+4.,a*mix(.9,1.8,fl)-uT*sp*1.6)),s3=vn(vec2(b*18.,a*mix(1.5,3.,fl)-uT*sp*2.4));
float foam=smoothstep(.45,.8,s1*.5+s2*.35+s3*.3),edge=smoothstep(.6,1.,abs(b));vec3 L=uAmb*1.8+uSun*.35*max(uL.y,0.)+.08;
vec3 base=mix(vec3(.1,.34,.46),vec3(.75,.88,.95),fl*.75)*L,col=mix(base,vec3(.95,.98,1.)*(L+.15),clamp(foam*(.3+.7*fl)+edge*.5,0.,1.));
float fg=1.-exp(-length(w-uCam)*uFogD);col=mix(col,uFog,fg);gl_FragColor=vec4(col,mix(.82,.93,fl)*(1.-smoothstep(.82,1.,abs(b))));}`);
    this.M = E.prog('attribute vec3 p;attribute vec2 m;uniform mat4 vp;uniform float uPS;varying float a;void main(){vec4 c=vp*vec4(p,1.);gl_Position=c;gl_PointSize=clamp(uPS*m.x/max(c.w,.5),2.,120.);a=m.y;}',
'precision highp float;varying float a;uniform vec3 uCol;void main(){float d=length(gl_PointCoord-.5);float al=smoothstep(.5,0.,d);gl_FragColor=vec4(uCol,al*al*a);}');
    this.MB = E.gl.createBuffer();
  },
  plan(rng) { let n = 0; const S = Elevation.SIZE;
    for (let k = 0; k < 5000 && n < 2; k++) { const x = (rng()-.5)*S*.7, z = (rng()-.5)*S*.7, h0 = Elevation.h(x, z); if (h0 < 17 || h0 > 38 || !World.free(x, z, 130)) continue;
      let ok = true; for (let j = 0; j < 8; j++) if (Elevation.h(x+Math.cos(j*.785)*100, z+Math.sin(j*.785)*100) < 9) { ok = false; break; } if (!ok) continue;
      const a = rng()*6.283, f = { x, z, dx:Math.cos(a), dz:Math.sin(a), R:120, T:h0+12, B:h0-12, w:8, len:110, pd:19, pr:16 }; Elevation.falls.push(f); n++;
      const px = x+f.dx*f.pd, pz = z+f.dz*f.pd, vx = x+f.dx*(f.pd+f.pr+24), vz = z+f.dz*(f.pd+f.pr+24), yw = Math.atan2(-(x-vx), -(z-vz));
      World.addPoi({ kind:'fall', n:'Waterfall '+n, ic:'💧', x:px, z:pz, r:70, circles:[{ x:px, z:pz, r:70 }, { x, z, r:70 }], go:{ x:vx, z:vz, yaw:yw }, ft:{ x:vx, z:vz, yaw:yw } }); } },
  build() { const g = E.gl; this.list = Elevation.falls.map(f => { const V = [], us = []; for (let u = -f.len; u < -8; u += 4) us.push(u); for (let u = -8; u < 8; u++) us.push(u); for (let u = 8; u <= 14; u += 2) us.push(u);
      const pts = []; let cum = 0, prev = null;
      for (const u of us) { let cx = f.x+f.dx*u, cz = f.z+f.dz*u, y; if (u < -3) y = f.T-.5; else if (u < 3) { cx += f.dx*.6; cz += f.dz*.6; y = Math.min(f.T-.5, Terrain.hm(cx, cz)+.45); } else y = f.B+.02;
        if (prev) cum += Math.hypot(cx-prev[0], y-prev[1], cz-prev[2]); prev = [cx, y, cz]; pts.push({ x:cx, y, z:cz, a:cum, fl:u < -5 ? 0 : u < -3 ? (u+5)/2 : 1 }); }
      const wd = f.w*.95, sx = -f.dz, sz = f.dx, q = (p, s) => V.push(p.x+sx*wd*s, p.y, p.z+sz*wd*s, p.a, s, p.fl);
      for (let i = 0; i < pts.length-1; i++) { const a = pts[i], b = pts[i+1]; q(a, -1); q(a, 1); q(b, 1); q(a, -1); q(b, 1); q(b, -1); }
      const F = new Float32Array(V), buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, F, g.STATIC_DRAW);
      return { f, buf, n:F.length/6, bx:f.x+f.dx*6, bz:f.z+f.dz*6 }; }); },
  update() {},
  near() { let b = 0; for (const f of Elevation.falls) b = Math.max(b, 1-Math.hypot(P.x-(f.x+f.dx*6), P.z-(f.z+f.dz*6))/180); return Math.max(0, b); },
  draw(VP, cam, t, h, fov) {
    if (!this.list.length) return; const g = E.gl, P = this.P; g.useProgram(P.p); g.uniformMatrix4fv(P.u('vp'), false, VP); Sun.apply(P, cam); g.uniform1f(P.u('uT'), t); g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
    for (const w of this.list) { if (Math.abs(w.bx-cam[0]) > 1500 || Math.abs(w.bz-cam[2]) > 1500) continue; E.reset(); g.bindBuffer(g.ARRAY_BUFFER, w.buf); E.attr(P, 'p', 3, 6, 0); E.attr(P, 'q', 3, 6, 3); g.drawArrays(g.TRIANGLES, 0, w.n);
      const f = w.f; Sea.at(VP, cam, t, f.x+f.dx*f.pd, f.z+f.dz*f.pd, f.B-.3, f.pr, f.pr); g.enable(g.BLEND); }
    g.disable(g.BLEND);
    const M = this.M, pts = [], L = .55+.45*Sun.day;
    for (const w of this.list) { const f = w.f; if (Math.hypot(w.bx-cam[0], w.bz-cam[2]) > 500) continue;
      for (let i = 0; i < 60; i++) { const ph = (i/60+t*(.12+(i*.37%1)*.1))%1, r1 = (i*.618)%1-.5, r2 = (i*.414)%1; pts.push(f.x+f.dx*(4+r2*9)-f.dz*r1*12, f.B+.8+ph*11, f.z+f.dz*(4+r2*9)+f.dx*r1*12, 3+ph*8, (1-ph)*.32); } }
    if (!pts.length) return; g.useProgram(M.p); E.reset(); g.bindBuffer(g.ARRAY_BUFFER, this.MB); g.bufferData(g.ARRAY_BUFFER, new Float32Array(pts), g.DYNAMIC_DRAW); E.attr(M, 'p', 3, 5, 0); E.attr(M, 'm', 2, 5, 3);
    g.uniformMatrix4fv(M.u('vp'), false, VP); g.uniform1f(M.u('uPS'), h/(2*Math.tan(fov/2))); g.uniform3f(M.u('uCol'), .9*L, .95*L, 1*L);
    g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); g.drawArrays(g.POINTS, 0, pts.length/5); g.depthMask(true); g.disable(g.BLEND);
  }
};
