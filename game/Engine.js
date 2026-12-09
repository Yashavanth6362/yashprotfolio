// Tiny WebGL engine (no libraries): context, shaders, buffers, matrices, rng
const E = {};
E.init = c => { const g = E.gl = c.getContext('webgl', {antialias:true}); g.getExtension('OES_element_index_uint'); g.enable(g.DEPTH_TEST); return g; };
E.prog = (vs, fs) => {
  const g = E.gl, mk = (t, s) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h);
    if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw g.getShaderInfoLog(h); return h; };
  const p = g.createProgram(); g.attachShader(p, mk(g.VERTEX_SHADER, vs)); g.attachShader(p, mk(g.FRAGMENT_SHADER, fs)); g.linkProgram(p);
  const c = {}; return { p, u: n => c[n] || (c[n] = g.getUniformLocation(p, n)), a: n => g.getAttribLocation(p, n) };
};
E.buf = (d, idx) => { const g = E.gl, b = g.createBuffer(), T = idx ? g.ELEMENT_ARRAY_BUFFER : g.ARRAY_BUFFER; g.bindBuffer(T, b); g.bufferData(T, d, g.STATIC_DRAW); return b; };
E.bind = (b, idx) => E.gl.bindBuffer(idx ? E.gl.ELEMENT_ARRAY_BUFFER : E.gl.ARRAY_BUFFER, b);
E.attr = (P, n, size, stride, off) => { const g = E.gl, l = P.a(n); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, size, g.FLOAT, false, stride*4, off*4); };
E.reset = () => { for (let i = 0; i < 8; i++) E.gl.disableVertexAttribArray(i); };
E.mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k*4+r]*b[c*4+k]; o[c*4+r] = s; } return o; };
E.persp = (fov, asp, n, f) => { const t = 1/Math.tan(fov/2); return new Float32Array([t/asp,0,0,0, 0,t,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]); };
E.cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
E.vm = (p, f, r, u) => { E.cam = {f, r, u}; const d = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  return new Float32Array([r[0],u[0],-f[0],0, r[1],u[1],-f[1],0, r[2],u[2],-f[2],0, -d(r,p),-d(u,p),d(f,p),1]); };
E.view = (p, yaw, pitch) => { const cp = Math.cos(pitch), f = [-Math.sin(yaw)*cp, Math.sin(pitch), -Math.cos(yaw)*cp], r = [Math.cos(yaw), 0, -Math.sin(yaw)]; return E.vm(p, f, r, E.cross(r, f)); };
E.look = (e, t) => { let f = [t[0]-e[0], t[1]-e[1], t[2]-e[2]], l = Math.hypot(...f); f = f.map(v => v/l); let r = [-f[2], 0, f[0]]; l = Math.hypot(...r); r = r.map(v => v/l); return E.vm(e, f, r, E.cross(r, f)); };
// model matrix = T * Ry(yaw) * Rx(pitch) * Rz(roll) * S ; models face -Z
E.model = (x, y, z, yaw = 0, s = 1, pit = 0, rol = 0) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), cr = Math.cos(rol), sr = Math.sin(rol);
  const a = [cy*cr+sy*sp*sr, -cy*sr+sy*sp*cr, sy*cp], b = [cp*sr, cp*cr, -sp], c = [-sy*cr+cy*sp*sr, sy*sr+cy*sp*cr, cy*cp];
  return new Float32Array([a[0]*s,b[0]*s,c[0]*s,0, a[1]*s,b[1]*s,c[1]*s,0, a[2]*s,b[2]*s,c[2]*s,0, x,y,z,1]);
};
E.rnd = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
E.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
E.angd = d => Math.atan2(Math.sin(d), Math.cos(d));
