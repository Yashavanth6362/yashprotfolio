// Lakes: carved basins (Elevation) + animated water discs (Sea shader)
const Lake = { draw(VP, cam, t) { for (const l of Elevation.lakes) Sea.at(VP, cam, t, l.x, l.z, l.L, l.r, l.r); } };
