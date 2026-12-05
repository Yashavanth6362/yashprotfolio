// Planet Earth: procedural texture, drag-rotate, pinch / wheel zoom, tap a place, zoom in to land anywhere
const Globe = {
  lat: .45, lon: .6, dist: 3.8, pick: null, tw: null, ptrs: new Map(), moved: 0, t0: 0, tan: Math.tan(.35), asp: 1, eye: [0,0,4], idle: 0,
  names: ['Temperate', 'Desert', 'Arctic', 'Tropical'],
  h3(x, y, z) { const h = Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453; return h-Math.floor(h); },
  n3(x, y, z) { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x-ix, fy = y-iy, fz = z-iz, u = fx*fx*(3-2*fx), v = fy*fy*(3-2*fy), w = fz*fz*(3-2*fz), h = this.h3, L = (a, b, t) => a+(b-a)*t;
    return L(L(L(h(ix,iy,iz), h(ix+1,iy,iz), u), L(h(ix,iy+1,iz), h(ix+1,iy+1,iz), u), v), L(L(h(ix,iy,iz+1), h(ix+1,iy,iz+1), u), L(h(ix,iy+1,iz+1), h(ix+1,iy+1,iz+1), u), v), w); },
  f3(x, y, z) { let s = 0, a = .5; for (let i = 0; i < 5; i++) { s += a*this.n3(x, y, z); x *= 2.1; y *= 2.1; z *= 2.1; a *= .5; } return s; },
  sample(lat, lon) { const cl = Math.cos(lat), p = [cl*Math.cos(lon), Math.sin(lat), cl*Math.sin(lon)], e = this.f3(p[0]*1.7+3, p[1]*1.7, p[2]*1.7+7), dr = this.f3(p[0]*2.6+11, p[1]*2.6, p[2]*2.6), al = Math.abs(lat);
    let b = 0; if (al > 1.1) b = 2; else if (al < .5) b = dr > .5 ? 1 : 3; else if (dr > .62) b = 1; return { e, land: e > .52 && al < 1.45, b, al }; },
  col(s) {
    if (!s.land) { if (s.al > 1.38) return [235, 240, 250, 0]; const d = E.clamp((.52-s.e)*5, 0, 1); return [40-32*d, 120-88*d, 170-80*d, 255]; }
    if (s.e < .535) return [214, 198, 140, 0]; if (s.e > .72) return [245, 245, 250, 0]; if (s.e > .66) return [120, 110, 100, 0];
    return [[60, 120, 52, 0], [205, 170, 105, 0], [222, 228, 234, 0], [24, 104, 46, 0]][s.b];
  },
  init(cv) {
    const g = E.gl, W = 256, H = 128, D = new Uint8Array(W*H*4);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const c = this.col(this.sample(((j+.5)/H-.5)*Math.PI, ((i+.5)/W-.5)*6.2832)); D.set(c, (j*W+i)*4); }
    this.tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, W, H, 0, g.RGBA, g.UNSIGNED_BYTE, D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    this.P = E.prog('attribute vec3 p;uniform mat4 vp;varying vec3 P;void main(){P=p;gl_Position=vp*vec4(p,1.);}',
`precision highp float;varying vec3 P;uniform sampler2D uTex;uniform vec3 uE;
void main(){vec3 n=normalize(P);vec2 uv=vec2(atan(n.z,n.x)/6.2832+.5,asin(clamp(n.y,-1.,1.))/3.1416+.5);vec4 t=texture2D(uTex,uv);
vec3 L=normalize(vec3(1.,.35,.5));float d=dot(n,L),day=smoothstep(-.15,.25,d);vec3 V=normalize(uE-P);
vec3 col=t.rgb*(.1+.95*max(d,0.))*day+t.rgb*.05;col+=t.a*pow(max(dot(reflect(-L,n),V),0.),50.)*.6*day;
float fr=pow(1.-max(dot(n,V),0.),3.);col+=vec3(.25,.5,1.)*fr*(.25+.9*day);gl_FragColor=vec4(col,1.);}`);
    this.S = E.prog('attribute vec2 p;void main(){gl_Position=vec4(p,.999,1.);}', 'precision highp float;void main(){vec2 g=floor(gl_FragCoord.xy/2.);float r=fract(sin(dot(g,vec2(12.9,78.2)))*43758.5);gl_FragColor=vec4(vec3(step(.996,r)*(.4+r*.6)),1.);}');
    this.Q = E.buf(new Float32Array([-1,-1,1,-1,-1,1,1,-1,1,1,-1,1]));
    const V = [], I = [], NL = 48, NO = 96; for (let i = 0; i <= NL; i++) { const th = i/NL*Math.PI; for (let k = 0; k <= NO; k++) { const ph = k/NO*6.2832; V.push(Math.sin(th)*Math.cos(ph), Math.cos(th), Math.sin(th)*Math.sin(ph)); } }
    for (let i = 0; i < NL; i++) for (let k = 0; k < NO; k++) { const a = i*(NO+1)+k, b = a+NO+1; I.push(a, b, a+1, a+1, b, b+1); }
    this.VB = E.buf(new Float32Array(V)); this.IB = E.buf(new Uint16Array(I), true); this.nI = I.length;
    const B = Mesh.B(); B.sph([0,0,0], .02, 4, [1,.2,.15,1]); B.cyl([0,0,0], [0,.06,0], .004, 4, [1,1,1,1]); B.sph([0,.07,0], .018, 4, [1,.2,.15,1]); this.pin = B.done();
    cv.addEventListener('pointerdown', e => { if (Game.state !== 'globe') return; cv.setPointerCapture(e.pointerId); this.ptrs.set(e.pointerId, { x:e.clientX, y:e.clientY }); this.moved = 0; this.t0 = performance.now(); });
    cv.addEventListener('pointermove', e => { if (Game.state !== 'globe' || !this.ptrs.has(e.pointerId)) return; const p = this.ptrs.get(e.pointerId), dx = e.clientX-p.x, dy = e.clientY-p.y;
      if (this.ptrs.size === 1) { const k = .0035*(this.dist-.9); this.lon += dx*k; this.lat = E.clamp(this.lat+dy*k, -1.3, 1.3); this.moved += Math.abs(dx)+Math.abs(dy); this.idle = 0; }
      else if (this.ptrs.size === 2) { const o = [...this.ptrs.entries()].find(a => a[0] !== e.pointerId)[1], d0 = Math.hypot(p.x-o.x, p.y-o.y), d1 = Math.hypot(e.clientX-o.x, e.clientY-o.y); this.dist = E.clamp(this.dist*d0/Math.max(d1, 1), 1.08, 7); this.moved += 20; }
      p.x = e.clientX; p.y = e.clientY; });
    cv.addEventListener('pointerup', e => { if (!this.ptrs.has(e.pointerId)) return; this.ptrs.delete(e.pointerId); if (Game.state === 'globe' && this.moved < 8 && performance.now()-this.t0 < 500 && !this.ptrs.size) this.doPick(e.clientX, e.clientY); });
    cv.addEventListener('pointercancel', e => this.ptrs.delete(e.pointerId));
    cv.addEventListener('wheel', e => { if (Game.state !== 'globe') return; e.preventDefault(); this.dist = E.clamp(this.dist*Math.exp(e.deltaY*.0012), 1.08, 7); }, { passive:false });
  },
  doPick(px, py) {
    const c = E.cam, x = px/innerWidth*2-1, y = 1-py/innerHeight*2, e = this.eye, d = [0, 1, 2].map(i => c.f[i]+x*this.asp*this.tan*c.r[i]+y*this.tan*c.u[i]), l = Math.hypot(...d); for (let i = 0; i < 3; i++) d[i] /= l;
    const b = e[0]*d[0]+e[1]*d[1]+e[2]*d[2], cc = e[0]*e[0]+e[1]*e[1]+e[2]*e[2]-1, disc = b*b-cc; if (disc < 0) { this.pick = null; this.info(); return; }
    const t = -b-Math.sqrt(disc), p = [e[0]+d[0]*t, e[1]+d[1]*t, e[2]+d[2]*t]; this.pick = { lat:Math.asin(E.clamp(p[1], -1, 1)), lon:Math.atan2(p[2], p[0]) }; this.info();
  },
  info() { const el = document.getElementById('ginfo'), p = this.pick; if (!el) return; if (!p) { el.textContent = 'Tap the planet to choose a place'; return; }
    const s = this.sample(p.lat, p.lon), la = p.lat*57.2958, lo = p.lon*57.2958; el.textContent = `${Math.abs(la).toFixed(1)}°${la >= 0 ? 'N' : 'S'}  ${Math.abs(lo).toFixed(1)}°${lo >= 0 ? 'E' : 'W'} · ${s.land ? this.names[s.b] + ' land' : 'Open ocean'}`; },
  enter() { if (this.tw) return; const t = this.pick || { lat:this.lat, lon:this.lon }; this.tw = { t:0, la:t.lat, lo:t.lon, d0:this.dist, l0:this.lat, n0:this.lon }; },
  update(dt) {
    if (this.tw) { const w = this.tw; w.t += dt/1.4; const k = Math.min(1, w.t), e = k*k*(3-2*k); this.lat = w.l0+(w.la-w.l0)*e; this.lon = w.n0+E.angd(w.lo-w.n0)*e; this.dist = w.d0+(1.05-w.d0)*e;
      document.getElementById('fade').style.opacity = Math.max(0, (k-.6)/.4);
      if (w.t >= 1) { this.tw = null; Game.enterWorld(w.la, w.lo, this.sample(w.la, w.lo)); } return; }
    this.idle += dt; if (this.idle > 4 && !this.ptrs.size) this.lon += dt*.05; if (this.dist < 1.2 && !this.ptrs.size) this.enter();
  },
  draw(t, asp) {
    const g = E.gl, cl = Math.cos(this.lat); this.asp = asp; this.eye = [cl*Math.cos(this.lon)*this.dist, Math.sin(this.lat)*this.dist, cl*Math.sin(this.lon)*this.dist];
    const VP = E.mul(E.persp(.7, asp, .02, 50), E.look(this.eye, [0, 0, 0])); g.clearColor(0, 0, .01, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.disable(g.DEPTH_TEST); g.useProgram(this.S.p); E.reset(); E.bind(this.Q); E.attr(this.S, 'p', 2, 2, 0); g.drawArrays(g.TRIANGLES, 0, 6); g.enable(g.DEPTH_TEST);
    const P = this.P; g.useProgram(P.p); E.reset(); E.bind(this.VB); E.bind(this.IB, true); E.attr(P, 'p', 3, 3, 0); g.uniformMatrix4fv(P.u('vp'), false, VP); g.uniform3fv(P.u('uE'), this.eye);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tex); g.uniform1i(P.u('uTex'), 0); g.drawElements(g.TRIANGLES, this.nI, g.UNSIGNED_SHORT, 0);
    if (this.pick) { const p = this.pick, c = Math.cos(p.lat), x = c*Math.cos(p.lon), y = Math.sin(p.lat), z = c*Math.sin(p.lon);
      Mesh.begin(VP, this.eye, 0); Mesh.draw(this.pin, E.model(x, y, z, p.lon, 1, 0, 0)); }
  }
};
