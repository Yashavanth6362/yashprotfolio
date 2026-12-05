// Grass tufts + wildflowers scattered over the land (swaying in the wind)
const Grass = {
  M: null,
  build(rng, towns, biome) {
    const CH = Mesh.chunks(300), max = Math.round([15000, 4800, 0, 15000][biome]*Elevation.Q), S = Elevation.SIZE; let n = 0, tr = 0;
    while (Elevation.isLand() && n < max && tr++ < max*6) {
      const x = (rng()-.5)*S*.9, z = (rng()-.5)*S*.9, y = Elevation.h(x, z); if (y < 3 || y > 34 || Elevation.slope(x, z) > 2.2) continue;
      if (towns.some(t => Math.hypot(x-t.x, z-t.z) < 105) || Road.near(x, z, 6) || World.inPoi(x, z, 6)) continue;
      const B = CH.at(x, z), s = .5+rng()*.6, k = rng()*.1, col = biome === 1 ? [.7+k, .6+k, .35, 3] : [.16+k, .4+k*1.5, .1, 3], a = rng()*3.14, dx = Math.cos(a)*.35*s, dz = Math.sin(a)*.35*s, c = [x, y-1, z];
      B.quad([x-dx, y, z-dz], [x+dx, y, z+dz], [x+dx*.6, y+.7*s, z+dz*.6], [x-dx*.6, y+.7*s, z-dz*.6], col, c);
      B.quad([x-dz, y, z+dx], [x+dz, y, z-dx], [x+dz*.6, y+.7*s, z-dx*.6], [x-dz*.6, y+.7*s, z+dx*.6], col, c);
      if (biome !== 1 && rng() < .04) B.sph([x, y+.75*s, z], .09, 2, [[.95,.9,.2], [.9,.3,.5], [.95,.95,.95], [.6,.4,.9]][Math.floor(rng()*4)]);
      n++;
    }
    this.M = CH.done();
  },
  draw() { Mesh.drawChunks(this.M, 520); }
};
