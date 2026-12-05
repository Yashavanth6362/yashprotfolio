// Full-screen world map (key N / 🗺): tap a town, farm, airport, army base or waterfall to fast-travel there
const TravelMap = {
  img: null, wid: -1, ds: [], sc: 1, ox: 0, oy: 0,
  init() { this.el = document.getElementById('map'); this.cv = document.getElementById('mapc'); this.x = this.cv.getContext('2d'); document.getElementById('mapx').onclick = () => this.close();
    this.cv.addEventListener('pointerdown', e => this.pick(e)); addEventListener('keydown', e => { if (e.code === 'Escape' && Game.state === 'map') this.close(); }); },
  bake() { const N = 256, S = Elevation.SIZE, H = new Float32Array(N*N), o = document.createElement('canvas'); o.width = o.height = N; const g = o.getContext('2d'), d = g.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j*N+i] = Elevation.h((i/N-.5)*S, (j/N-.5)*S);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = H[j*N+i], sh = E.clamp(1+(H[j*N+Math.max(i-1, 0)]-H[j*N+Math.min(i+1, N-1)])*.05, .6, 1.4), c = h < -8 ? [10,50,110] : h < 0 ? [30,100,160] : h < 3 ? [210,195,140] : h < 28 ? [70,130,60] : h < 48 ? [130,120,105] : [240,240,245]; d.data.set([c[0]*sh, c[1]*sh, c[2]*sh, 255], (j*N+i)*4); }
    g.putImageData(d, 0, 0); this.img = o; this.wid = World.id; },
  open() { if (Game.state !== 'play') return; if (this.wid !== World.id) this.bake(); Game.state = 'map'; this.el.style.display = 'block'; if (document.pointerLockElement) document.exitPointerLock(); this.draw(); },
  close() { this.el.style.display = 'none'; Game.state = 'play'; },
  draw() { const w = this.cv.width = innerWidth, h = this.cv.height = innerHeight, x = this.x, S = Elevation.SIZE, sz = Math.min(w, h-70), ox = (w-sz)/2, oy = 56; this.sc = sz/S; this.ox = ox+sz/2; this.oy = oy+sz/2;
    x.fillStyle = '#06182e'; x.fillRect(0, 0, w, h); x.imageSmoothingEnabled = true; x.drawImage(this.img, ox, oy, sz, sz); x.font = '22px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    this.ds = World.dest(); for (const d of this.ds) { d.sx = this.ox+d.x*this.sc; d.sy = this.oy+d.z*this.sc; x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.arc(d.sx, d.sy, 16, 0, 6.283); x.fill(); x.fillStyle = '#fff'; x.fillText(d.ic, d.sx, d.sy+1); }
    x.font = '12px sans-serif'; for (const d of this.ds) { x.fillStyle = '#fff'; x.fillText(d.n, d.sx, d.sy+26); }
    if (Drive.on && Drive.m) { x.fillStyle = '#4df'; x.beginPath(); x.arc(this.ox+Drive.m.x*this.sc, this.oy+Drive.m.z*this.sc, 7, 0, 6.283); x.fill(); }
    x.save(); x.translate(this.ox+P.x*this.sc, this.oy+P.z*this.sc); x.rotate(P.cur ? -P.cur.yaw+Math.PI : P.yaw+Math.PI); x.fillStyle = '#ff3b3b'; x.beginPath(); x.moveTo(0, 10); x.lineTo(7, -8); x.lineTo(-7, -8); x.fill(); x.restore(); },
  pick(e) { let b = null, bd = 34; for (const d of this.ds) { const k = Math.hypot(e.clientX-d.sx, e.clientY-d.sy); if (k < bd) { bd = k; b = d; } } if (b) this.go(b); },
  go(d) { const v = P.cur; if (v && (v.k === 'boat' || v.k === 'ship')) { Game.toast('Leave the boat first (E)'); return; } if (v && v.k === 'plane' && d.kind !== 'airport') { Game.toast('Planes can only fast-travel to airports'); return; }
    this.close(); const f = document.getElementById('fade'); f.style.transition = 'opacity .35s'; f.style.opacity = 1;
    setTimeout(() => { if (v) { const g = d.go; v.x = g.x; v.z = g.z; v.yaw = g.yaw; v.sp = 0; v.vy = 0; v.pit = v.rol = 0; v.air = false; v.y = Elevation.h(g.x, g.z)+(v.k === 'heli' ? .35 : 0); Game.cam.yo = Game.cam.po = 0; }
      else { const g = d.ft; P.x = g.x; P.z = g.z; P.mode = 'foot'; P.under = false; P.vy = 0; P.y = Elevation.h(g.x, g.z)+1.7; P.yaw = g.yaw || 0; }
      f.style.opacity = 0; setTimeout(() => f.style.transition = '', 400); Game.toast('📍 ' + d.n); }, 380); }
};
