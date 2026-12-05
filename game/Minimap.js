// Rotating radar minimap: terrain image baked per world + towns, lakes, vehicles, treasure
const Minimap = {
  img: null, c: null, x: null,
  init() { this.c = document.getElementById('mini'); this.x = this.c.getContext('2d'); },
  build() { const N = 128, S = Elevation.SIZE, o = document.createElement('canvas'); o.width = o.height = N; const g = o.getContext('2d'), d = g.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = Elevation.h((i/N-.5)*S, (j/N-.5)*S), c = h < -8 ? [10,50,110] : h < 0 ? [30,100,160] : h < 3 ? [210,195,140] : h < 28 ? [70,130,60] : h < 48 ? [130,120,105] : [240,240,245]; d.data.set([...c, 255], (j*N+i)*4); }
    g.putImageData(d, 0, 0); this.img = o; },
  draw() {
    const x = this.x; if (!x || !this.img) return; const W = this.c.width || 110, s = W/2/350, S = Elevation.SIZE; x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(W/2, W/2, W/2-1, 0, 6.283); x.clip();
    x.fillStyle = '#0a2a55'; x.fillRect(0, 0, W, W); x.translate(W/2, W/2); x.rotate(P.yaw); x.translate(-P.x*s, -P.z*s); x.drawImage(this.img, -S/2*s, -S/2*s, S*s, S*s);
    x.fillStyle = '#ddd'; for (const t of World.towns) x.fillRect(t.x*s-3, t.z*s-3, 6, 6);
    x.fillStyle = '#ffd34d'; for (const b of Land.beacons) x.fillRect(b[0]*s-2, b[2]*s-2, 4, 4);
    for (const p of World.pois) { x.fillStyle = { farm:'#7dd35f', army:'#e0453a', airport:'#fff', fall:'#5fd4ff' }[p.kind] || '#fff'; const r = p.kind === 'airport' ? 5 : 4; x.fillRect(p.x*s-r, p.z*s-r, r*2, r*2); }
    if (Drive.on && Drive.m) { x.fillStyle = '#4df'; x.beginPath(); x.arc(Drive.m.x*s, Drive.m.z*s, 5, 0, 6.283); x.fill(); }
    for (const v of Vehicle.list) { if (Math.abs(v.x-P.x) > 380 || Math.abs(v.z-P.z) > 380) continue; x.fillStyle = v.pol ? '#ff3030' : v === P.cur ? '#fff' : '#9cf'; x.fillRect(v.x*s-1.5, v.z*s-1.5, 3, 3); }
    x.restore(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(W/2, W/2-7); x.lineTo(W/2+5, W/2+5); x.lineTo(W/2-5, W/2+5); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2; x.beginPath(); x.arc(W/2, W/2, W/2-1, 0, 6.283); x.stroke();
  }
};
