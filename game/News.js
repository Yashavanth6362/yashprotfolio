// Live news channel: one canvas "broadcast" shown on town billboards and home TVs. Headlines come from real game events.
const News = {
  items: [], q: [], t0: 0, idx: 0, last: -9, init() { const g = E.gl; this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 288; this.g = this.cv.getContext('2d');
    this.tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.tex); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); this.paint(0); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.cv);
    this.P = E.prog('attribute vec3 p;attribute vec2 u;uniform mat4 vp;varying vec3 w;varying vec2 v;void main(){w=p;v=u;gl_Position=vp*vec4(p,1.);}',
      'precision highp float;varying vec3 w;varying vec2 v;uniform sampler2D uTex;uniform vec3 uCam,uFog;uniform float uFogD,uNF;void main(){vec3 c=texture2D(uTex,v).rgb*(.8+.55*uNF)*(.95+.05*sin(v.y*288.*3.14));float f=1.-exp(-length(w-uCam)*uFogD);gl_FragColor=vec4(mix(c,uFog,f),1.);}');
    const o = Game.toast; Game.toast = function (s) { if (typeof s === 'string' && s.length > 14 && !/^(View|Weather|Graphics|Photo|Drive mode|Sens)/.test(s)) News.push(s); return o.apply(this, arguments); }; },
  push(s) { this.items.unshift(s.replace(/[^\x20-\x7E]/g, '').trim()); this.items.length = Math.min(this.items.length, 6); this.t0 = 0; },
  reset() { this.V = []; this.M = null; },
  add(c) { const u = [[0,1],[1,1],[1,0],[0,0]]; for (const k of [0, 1, 2, 0, 2, 3]) this.V.push(...c[k], ...u[k]); },
  facing(B, x, y, z, nx, nz, w, h) { const r = [nz, 0, -nx], hw = w/2, p = (sx, sy) => [x+r[0]*hw*sx, y+sy*h/2, z+r[2]*hw*sx]; this.add([p(-1,-1), p(1,-1), p(1,1), p(-1,1)]); },
  build(towns) { const B = Mesh.B(); for (const t of towns) for (const [dx, dz, nx, nz] of [[104, 10, 1, 0], [-10, 104, 0, 1], [-104, -10, -1, 0]]) { const x = t.x+dx, z = t.z+dz, y = Elevation.h(x, z), r = [nz, 0, -nx];
      for (const s of [-1, 1]) B.cyl([x+r[0]*s*4-nx*1, y-1, z+r[2]*s*4-nz*1], [x+r[0]*s*4-nx*1, y+9, z+r[2]*s*4-nz*1], .35, 6, [.35,.35,.38]);
      B.box(x, y+11, z, nx ? .5 : 17, 9.6, nx ? 17 : .5, [.08,.08,.1]); this.facing(B, x+nx*.3, y+11, z+nz*.3, nx, nz, 16, 8.5); this.facing(B, x-nx*.3, y+11, z-nz*.3, -nx, -nz, 16, 8.5); }
    this.M = B.done(); const g = E.gl; this.F = new Float32Array(this.V); this.VB = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.VB); g.bufferData(g.ARRAY_BUFFER, this.F, g.STATIC_DRAW); this.n = this.F.length/5; },
  wrap(g, s, x, y, w, lh) { const ws = s.split(' '); let l = ''; for (const a of ws) { if (g.measureText(l+a).width > w) { g.fillText(l, x, y); y += lh; l = ''; } l += a+' '; } g.fillText(l, x, y); },
  paint(t) { const g = this.g, W = 512, H = 288; let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0a1a45'); gr.addColorStop(1, '#16307a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,180,255,.25)'; g.lineWidth = 2; g.beginPath(); g.arc(410, 90, 62, 0, 6.3); g.stroke(); for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(410, 90, 62*Math.abs(Math.cos(t*.5+k*1.05)), 62, 0, 0, 6.3); g.stroke(); }
    g.fillStyle = '#1b2f66'; g.fillRect(0, 205, 250, 50); g.fillStyle = '#243b82'; g.beginPath(); g.moveTo(40, 205); g.lineTo(60, 150); g.lineTo(150, 150); g.lineTo(170, 205); g.fill(); g.fillStyle = '#e8b896'; g.beginPath(); g.arc(105, 118, 24, 0, 6.3); g.fill();
    g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(105, 108, 25, Math.PI, 0); g.fill(); g.fillStyle = '#7a2a2a'; g.fillRect(98, 128, 14, 2+Math.abs(Math.sin(t*9))*5); g.fillStyle = '#fff'; g.fillRect(96, 150, 18, 22);
    const d = new Date(), tm = String(Math.floor(Game.time || d.getHours())%24).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), w = Weather.snow > .3 ? 'SNOW' : Weather.rain > .3 ? 'RAIN' : 'CLEAR';
    const pool = [...this.items.slice(0, 3).map(s => 'BREAKING: ' + s), 'WEATHER: ' + w + ' across the region', Police.wanted > 0 ? 'POLICE hunt suspect - ' + Police.wanted + ' star alert' : 'Streets calm as patrols report quiet night', Drive.done ? 'Drivers completed ' + Drive.done + ' deliveries today' : 'New airport routes open for travellers', 'Farmers report a record harvest', 'Waterfall tourism is booming', 'Army base confirms routine exercises'];
    g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(250, 160, 252, 76); g.fillStyle = '#c00'; g.fillRect(250, 160, 8, 76); g.fillStyle = '#111'; g.font = 'bold 16px sans-serif'; this.wrap(g, pool[this.idx%pool.length].slice(0, 70), 266, 182, 230, 19);
    g.fillStyle = '#d00000'; g.fillRect(14, 14, 74, 26); g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif'; g.fillText('● LIVE', 22, 33); g.font = 'bold 20px sans-serif'; g.fillText('EARTH NEWS 24', 100, 34); g.fillText(tm, 446, 34);
    g.fillStyle = '#ffd400'; g.fillRect(0, 250, W, 38); g.fillStyle = '#111'; g.font = 'bold 20px sans-serif'; const tk = pool.join('   ●   '), off = (t*70)%(g.measureText(tk).width+60); g.fillText(tk, 10-off, 276); g.fillText(tk, 10-off+g.measureText(tk).width+60, 276); },
  draw(VP, cam, t) { if (!this.V.length) return; const g = E.gl, P = this.P; if (this.M) Mesh.draw(this.M);
    if (t-this.last > .13) { this.last = t; if (t-this.t0 > 6) { this.t0 = t; this.idx++; } this.paint(t); }
    g.useProgram(P.p); E.reset(); g.bindBuffer(g.ARRAY_BUFFER, this.VB); E.attr(P, 'p', 3, 5, 0); E.attr(P, 'u', 2, 5, 3); g.uniformMatrix4fv(P.u('vp'), false, VP); Sun.apply(P, cam);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tex); if (this.up !== t) { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.cv); } g.uniform1i(P.u('uTex'), 0); g.drawArrays(g.TRIANGLES, 0, this.n); }
};
