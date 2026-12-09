// Builds the terrain mesh (interleaved pos+normal) from Elevation. hm() returns the exact rendered mesh height.
const Terrain = {
  get G() { return Elevation.Q < 1 ? 300 : 400; }, H: null,
  build() {
    const G = this.G, S = Elevation.SIZE, st = S/G, n = G+1, H = new Float32Array(n*n); this.H = H;
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) H[z*n+x] = Elevation.h(x*st - S/2, z*st - S/2);
    const V = new Float32Array(n*n*6);
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      const hl = H[z*n+Math.max(x-1,0)], hr = H[z*n+Math.min(x+1,G)], hd = H[Math.max(z-1,0)*n+x], hu = H[Math.min(z+1,G)*n+x];
      const nx = hl-hr, ny = 2*st, nz = hd-hu, l = Math.hypot(nx, ny, nz);
      V.set([x*st-S/2, H[z*n+x], z*st-S/2, nx/l, ny/l, nz/l], (z*n+x)*6);
    }
    const I = new Uint32Array(G*G*6); let k = 0;
    for (let z = 0; z < G; z++) for (let x = 0; x < G; x++) { const i = z*n+x; I.set([i,i+n,i+1,i+1,i+n,i+n+1], k); k += 6; }
    return { V, I };
  },
  hm(x, z) { const G = this.G, S = Elevation.SIZE, st = S/G, n = G+1, H = this.H; if (!H) return Elevation.h(x, z);
    const fx = E.clamp((x+S/2)/st, 0, G-.001), fz = E.clamp((z+S/2)/st, 0, G-.001), ix = Math.floor(fx), iz = Math.floor(fz), tx = fx-ix, tz = fz-iz;
    const a = H[iz*n+ix], b = H[iz*n+ix+1], c = H[(iz+1)*n+ix], d = H[(iz+1)*n+ix+1];
    return tx+tz <= 1 ? a+(b-a)*tx+(c-a)*tz : d+(b-d)*(1-tz)+(c-d)*(1-tx); }
};
