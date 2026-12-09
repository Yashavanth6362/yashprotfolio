// Procedural mesh builder + shared object shader (lit / emissive / night-lit windows)
const Mesh = {
  init() {
    const U = 'uniform mat4 vp,uM;uniform vec3 uCam,uL,uSun,uAmb,uFog,uTop,uHor;uniform float uFogD,uNF,uT,uWet,uSnow;uniform vec3 uSP,uSD;uniform float uSI,uSK,uSC;';
    this.P = E.prog(`attribute vec3 p,n;attribute vec4 c;${U}varying vec3 w,N;varying vec4 C;void main(){vec4 q=uM*vec4(p,1.);if(c.w>2.5)q.xz+=vec2(sin(uT*1.6+q.x*.21+q.z*.17),cos(uT*1.3+q.z*.23+q.x*.11))*.07;w=q.xyz;N=(uM*vec4(n,0.)).xyz;C=c;gl_Position=vp*q;}`,
`precision highp float;varying vec3 w,N;varying vec4 C;${U}
float spot(vec3 w,vec3 n){vec3 d=w-uSP;float L=length(d);vec3 dn=d/L;return smoothstep(uSC,uSC+.1,dot(dn,uSD))*uSI/(1.+L*L*uSK)*(.35+.65*max(dot(n,-dn),0.));}
void main(){vec3 col;float k=C.w;vec3 v=normalize(uCam-w);float dist=length(w-uCam);
if(k>1.5&&k<2.5)col=mix(C.rgb*.3*(uAmb+uSun*.4),vec3(1.,.8,.45)*1.1,uNF);else if(k>.5&&k<1.5)col=C.rgb*1.7;else{vec3 n=normalize(N);float sh=step(.05,k)*step(k,.45),d=max(dot(n,uL),0.);
vec3 base=C.rgb*(1.-.12*uWet);col=base*(uAmb*(.65+.55*n.y)+uSun*d)+uSun*pow(max(dot(reflect(-uL,n),v),0.),mix(28.,90.,sh))*(.12+.95*sh+.5*uWet);
col+=mix(uHor,uTop,clamp(reflect(-v,n).y,0.,1.))*step(k,.5)*pow(1.-max(dot(n,v),0.),3.)*(.3+.75*sh+.3*uWet);
col=mix(col,vec3(.93,.95,1.)*(uAmb*1.5+uSun*d*.8+.1),uSnow*smoothstep(.45,.85,n.y));col+=base*vec3(1.,.93,.75)*spot(w,n)*2.6;}
float f=1.-exp(-dist*uFogD);vec3 fc=uFog+uSun*pow(max(dot(-v,uL),0.),6.)*.2*f;col=mix(col,fc,f);col=mix(col,smoothstep(0.,1.,col),.25);gl_FragColor=vec4(col,1.);}`);
    this.I = E.model(0, 0, 0);
  },
  chunks(cell) { const m = new Map(); return { at(x, z) { const i = Math.floor(x/cell), j = Math.floor(z/cell), k = i+','+j; let o = m.get(k); if (!o) m.set(k, o = { x:(i+.5)*cell, z:(j+.5)*cell, B:Mesh.B() }); return o.B; }, done() { return [...m.values()].map(o => ({ x:o.x, z:o.z, c:cell, m:o.B.done() })); } }; },
  drawChunks(L, R) { for (const c of L) if (Math.abs(c.x-this.cx) < R+c.c*.75 && Math.abs(c.z-this.cz) < R+c.c*.75) this.draw(c.m); },
  begin(VP, cam, fog) { const g = E.gl, P = this.P; this.cx = cam[0]; this.cz = cam[2]; g.useProgram(P.p); g.uniformMatrix4fv(P.u('vp'), false, VP); Sun.apply(P, cam); g.uniform3fv(P.u('uTop'), Sun.top); g.uniform3fv(P.u('uHor'), Sun.hor); if (fog !== undefined) g.uniform1f(P.u('uFogD'), fog); g.uniform1f(P.u('uT'), this.t || 0); },
  draw(m, M) { if (!m || !m.n) return; const g = E.gl, P = this.P; E.reset(); E.bind(m.b); E.attr(P, 'p', 3, 10, 0); E.attr(P, 'n', 3, 10, 3); E.attr(P, 'c', 4, 10, 6);
    g.uniformMatrix4fv(P.u('uM'), false, M || this.I); g.drawArrays(g.TRIANGLES, 0, m.n); },
  B() {
    const V = [];
    const T = (a, b, c, col, ctr) => {
      const u = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], v = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
      let n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]; const l = Math.hypot(...n) || 1;
      const s = (n[0]*((a[0]+b[0]+c[0])/3-ctr[0]) + n[1]*((a[1]+b[1]+c[1])/3-ctr[1]) + n[2]*((a[2]+b[2]+c[2])/3-ctr[2])) < 0 ? -1/l : 1/l;
      n = [n[0]*s, n[1]*s, n[2]*s]; const k = col.length > 3 ? col : [col[0], col[1], col[2], 0];
      for (const p of [a, b, c]) V.push(p[0], p[1], p[2], n[0], n[1], n[2], k[0], k[1], k[2], k[3]);
    };
    const o = { V, T,
      quad(a, b, c, d, col, ctr) { T(a, b, c, col, ctr); T(a, c, d, col, ctr); return o; },
      box(x, y, z, w, h, d, col) { const X = w/2, Y = h/2, Z = d/2, p = [];
        for (let i = 0; i < 8; i++) p.push([x + (i&1 ? X : -X), y + (i&2 ? Y : -Y), z + (i&4 ? Z : -Z)]);
        for (const f of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]]) o.quad(p[f[0]], p[f[1]], p[f[2]], p[f[3]], col, [x, y, z]); return o; },
      cyl(a, b, r, sg, col, r2, cap = true) {
        r2 = r2 === undefined ? r : r2; const ax = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], L = Math.hypot(...ax) || 1, hp = Math.abs(ax[1]) < .9*L ? [0,1,0] : [1,0,0];
        let u = E.cross(ax, hp), l = Math.hypot(...u); u = u.map(v => v/l); let w = E.cross(ax, u); l = Math.hypot(...w); w = w.map(v => v/l);
        const c = [(a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2];
        const P = (e, rr, k) => { const t = k/sg*6.2832, co = Math.cos(t)*rr, si = Math.sin(t)*rr; return [e[0]+u[0]*co+w[0]*si, e[1]+u[1]*co+w[1]*si, e[2]+u[2]*co+w[2]*si]; };
        for (let i = 0; i < sg; i++) { const p0 = P(a, r, i), p1 = P(a, r, i+1), q0 = P(b, r2, i), q1 = P(b, r2, i+1);
          if (r2 < 1e-4) T(p0, p1, b, col, c); else { T(p0, p1, q1, col, c); T(p0, q1, q0, col, c); }
          if (cap) { T(a, p1, p0, col, c); if (r2 > 1e-4) T(b, q0, q1, col, c); } } return o; },
      sph(c, r, sg, col, j = 0, sy = 1, sx = 1, sz = 1) { const N = sg*2;
        const p = (i, k) => { const th = i/sg*Math.PI, ph = (k%N)/N*6.2832, q = r*(1 + j*Math.sin(i*12.9 + (k%N)*78.2 + c[0]*.7 + c[2]*1.3)*.5);
          return [c[0]+q*sx*Math.sin(th)*Math.cos(ph), c[1]+q*sy*Math.cos(th), c[2]+q*sz*Math.sin(th)*Math.sin(ph)]; };
        for (let i = 0; i < sg; i++) for (let k = 0; k < N; k++) { const a = p(i,k), b = p(i+1,k), d = p(i+1,k+1), e = p(i,k+1); T(a, b, d, col, c); T(a, d, e, col, c); } return o; },
      done() { const g = E.gl, F = new Float32Array(V); return { b: E.buf(F), n: F.length/10 }; }
    };
    return o;
  }
};
