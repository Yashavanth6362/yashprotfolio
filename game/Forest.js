// Forest scattering by biome: clumped woods, meadows, rocks. One merged mesh.
const Forest = {
  M: null,
  build(rng, towns, biome) {
    const CH = Mesh.chunks(300), S = Elevation.SIZE, max = Math.round([820, 140, 700, 820][biome]*Elevation.Q); let n = 0, tries = 0;
    while (Elevation.isLand() && n < max && tries++ < max*40) {
      const x = (rng()-.5)*S*.9, z = (rng()-.5)*S*.9, y = Elevation.h(x, z);
      if (y < 2.8 || y > (biome === 2 ? 60 : 46) || Elevation.slope(x, z) > 3) continue;
      if (towns.some(t => Math.hypot(x-t.x, z-t.z) < 108) || Road.near(x, z, 9) || World.inPoi(x, z, 14)) continue;
      if (Elevation.lakes.some(l => Math.hypot(x-l.x, z-l.z) < l.r*1.4)) continue;
      if (biome !== 1 && Elevation.fbm(x*.012+9, z*.012, 3) < .46) continue;
      const s = .8 + rng()*.7, r = rng(), B = CH.at(x, z);
      if (biome === 0) (r < .5 ? Tree.oak : Tree.pine)(B, x, y, z, s, rng);
      else if (biome === 1) (r < .7 ? Tree.cactus : Tree.rock)(B, x, y, z, s, rng);
      else if (biome === 2) Tree.pine(B, x, y, z, s, rng, r < .6);
      else (r < .6 ? Tree.palm : Tree.oak)(B, x, y, z, s, rng);
      B.cyl([x, y+.08, z], [x, y+.1, z], (biome === 1 ? 1 : 2.6)*s, 6, [[.05,.1,.05], [.35,.28,.18], [.3,.33,.36], [.04,.1,.04]][biome]); n++;
    }
    for (let k = 0; k < 220; k++) { const x = (rng()-.5)*S*.8, z = (rng()-.5)*S*.8, y = Elevation.h(x, z); if (y > 1 && !Road.near(x, z, 6) && !World.inPoi(x, z, 8)) Tree.rock(CH.at(x, z), x, y, z, .6+rng()*1.4, rng); }
    this.M = CH.done();
  },
  draw() { Mesh.drawChunks(this.M, 1300); }
};
