
// ============================================================
// AIRPORT.JS v2
// Airports, runway, taxiway, terminal, tower, hangars and jets
// Mobile-safe airport placement with limited retry attempts
// ============================================================

const Airport = {
  plans: [],
  list: [],

  init() {},

  // ----------------------------------------------------------
  // PLAN AIRPORT LOCATIONS
  // ----------------------------------------------------------

  plan(rng) {
    this.plans = [];

    const L = 360;
    let made = 0;
    let attempts = 0;

    // Maximum 8 placement attempts.
    while (made < 2 && attempts < 8) {
      attempts++;

      const s = World.site(rng, {
        r: 130,
        lo: 8,
        hi: 26,
        range: 16,
        tries: 1500
      });

      if (!s) break;

      const ax = rng() < .5;
      const side = rng() < .5 ? 1 : -1;

      const W = (a, o) =>
        ax
          ? [s.x + a, s.z + o * side]
          : [s.x + o * side, s.z + a];

      // Check both runway ends.
      const endA = Elevation.h(
        ...W(L / 2 + 40, 0)
      );

      const endB = Elevation.h(
        ...W(-L / 2 - 40, 0)
      );

      if (endA < 3 || endB < 3) {
        continue;
      }

      // Flatten runway and taxiway surroundings.
      const circ = [];

      for (const o of [0, 35, 70]) {
        for (
          let a = -L / 2 - 30;
          a <= L / 2 + 30;
          a += 40
        ) {
          const [x, z] = W(a, o);

          Elevation.flats.push({
            x,
            z,
            r: 50,
            y: s.y
          });

          circ.push({
            x,
            z,
            r: 60
          });
        }
      }

      const dir = ax ? -Math.PI / 2 : 0;
      const ap = W(0, 60);
      const P0 = W(-L / 2 + 30, 0);
      const ft = W(0, 66);

      const p = World.addPoi({
        kind: 'airport',
        n: 'Airport ' + (made + 1),
        ic: '✈',

        x: s.x,
        z: s.z,
        r: 60,

        circles: circ,
        road: true,

        rx: ap[0],
        rz: ap[1],

        mx: ap[0],
        mz: ap[1],

        go: {
          x: P0[0],
          z: P0[1],
          yaw: dir
        },

        ft: {
          x: ft[0],
          z: ft[1],
          yaw: 0
        }
      });

      this.plans.push({
        x: s.x,
        z: s.z,
        y: s.y,
        ax,
        side,
        L,
        dir,
        p
      });

      made++;
    }
  },

  // ----------------------------------------------------------
  // BUILD AIRPORT OBJECTS
  // ----------------------------------------------------------

  build(rng) {
    this.list = this.plans.map(S => {
      const B = Mesh.B();

      const y = S.y;
      const ax = S.ax;
      const L = S.L;

      const W = (a, o) =>
        ax
          ? [S.x + a, S.z + o * S.side]
          : [S.x + o * S.side, S.z + a];

      // Ground strips.
      const strip = (a0, a1, o0, o1, c, dy) => {
        const p = [
          W(a0, o0),
          W(a1, o0),
          W(a1, o1),
          W(a0, o1)
        ].map(q => [
          q[0],
          y + dy,
          q[1]
        ]);

        B.quad(
          p[0],
          p[1],
          p[2],
          p[3],
          c,
          [S.x, y - 1, S.z]
        );
      };

      // Building helper.
      const bx = (a, o, l, d, h, c, solid) => {
        const [x, z] = W(a, o);

        const w = ax ? l : d;
        const dd = ax ? d : l;

        B.box(
          x,
          y + h / 2,
          z,
          w,
          h,
          dd,
          c
        );

        if (solid) {
          Building.solid(
            x,
            z,
            w,
            dd,
            y + h
          );
        }
      };

      const asp = [.1, .1, .12];
      const wh = [.95, .95, .95];
      const ye = [.9, .75, .1];

      // ------------------------------------------------------
      // RUNWAY
      // ------------------------------------------------------

      strip(
        -L / 2,
        L / 2,
        -13,
        13,
        asp,
        .13
      );

      // Runway side lines.
      strip(
        -L / 2,
        L / 2,
        -12.6,
        -12.2,
        wh,
        .15
      );

      strip(
        -L / 2,
        L / 2,
        12.2,
        12.6,
        wh,
        .15
      );

      // Centre runway markings.
      for (
        let a = -L / 2 + 25;
        a < L / 2 - 30;
        a += 20
      ) {
        strip(
          a,
          a + 10,
          -.3,
          .3,
          wh,
          .15
        );
      }

      // Runway threshold markings.
      for (const [a0, a1] of [
        [-L / 2 + 3, -L / 2 + 13],
        [L / 2 - 13, L / 2 - 3]
      ]) {
        for (let k = 0; k < 8; k++) {
          strip(
            a0,
            a1,
            -11 + k * 3,
            -10 + k * 3,
            wh,
            .15
          );
        }
      }

      // ------------------------------------------------------
      // TAXIWAY
      // ------------------------------------------------------

      strip(
        -L / 2 + 10,
        L / 2 - 10,
        33,
        43,
        [.14, .14, .16],
        .12
      );

      for (const a of [-120, 0, 120]) {
        strip(
          a - 5,
          a + 5,
          13,
          33,
          [.14, .14, .16],
          .12
        );

        strip(
          a - .15,
          a + .15,
          13,
          33,
          ye,
          .14
        );
      }

      strip(
        -L / 2 + 10,
        L / 2 - 10,
        37.85,
        38.15,
        ye,
        .14
      );

      // ------------------------------------------------------
      // AIRCRAFT PARKING APRON
      // ------------------------------------------------------

      strip(
        -70,
        70,
        43,
        78,
        [.2, .2, .22],
        .12
      );

      for (const a of [-50, -10, 30]) {
        strip(
          a,
          a + .3,
          45,
          70,
          ye,
          .14
        );
      }

      // ------------------------------------------------------
      // TERMINAL
      // ------------------------------------------------------

      bx(
        0,
        86,
        60,
        14,
        9,
        [.82, .82, .85],
        1
      );

      // Terminal roof.
      bx(
        0,
        86,
        60.4,
        14.4,
        .5,
        [.25, .25, .3]
      );

      // Control tower.
      bx(
        -60,
        86,
        6,
        6,
        24,
        [.85, .85, .88],
        1
      );

      bx(
        -60,
        86,
        8,
        8,
        4,
        [.1, .15, .22]
      );

      bx(
        -60,
        86,
        9,
        9,
        .6,
        [.3, .3, .35]
      );

      // Tower windows.
      for (let k = -13; k <= 13; k++) {
        const q = [
          W(k * 2.2 - .8, 78.9),
          W(k * 2.2 + .8, 78.9)
        ].map(c => [c[0], c[1]]);

        B.quad(
          [
            q[0][0],
            y + 2,
            q[0][1]
          ],
          [
            q[1][0],
            y + 2,
            q[1][1]
          ],
          [
            q[1][0],
            y + 6,
            q[1][1]
          ],
          [
            q[0][0],
            y + 6,
            q[0][1]
          ],
          [.1, .14, .2, 2],
          [S.x, y + 3, S.z]
        );
      }

      // ------------------------------------------------------
      // HANGARS
      // ------------------------------------------------------

      for (const a of [-120, 120]) {
        bx(
          a,
          84,
          30,
          18,
          10,
          [.6, .62, .66],
          1
        );

        const [hx, hz] = W(a, 84);

        Building.gable(
          B,
          hx,
          y + 10,
          hz,
          ax ? 18.6 : 30.6,
          ax ? 30.6 : 18.6,
          3,
          [.3, .32, .36],
          [.6, .62, .66],
          ax
        );
      }

      // ------------------------------------------------------
      // WINDSOCK
      // ------------------------------------------------------

      const [px, pz] = W(-L / 2 + 40, -22);

      B.cyl(
        [px, y, pz],
        [px, y + 7, pz],
        .12,
        5,
        [.8, .8, .8],
        .12,
        false
      );

      for (let k = 0; k < 4; k++) {
        B.cyl(
          [
            px + (ax ? k * 1.3 : 0),
            y + 6.8,
            pz + (ax ? 0 : k * 1.3)
          ],
          [
            px + (ax ? k * 1.3 + 1.3 : 0),
            y + 6.8,
            pz + (ax ? 0 : k * 1.3 + 1.3)
          ],
          .7 - k * .12,
          6,
          k % 2
            ? [.95, .95, .95]
            : [1, .45, .1],
          .7 - (k + 1) * .12,
          false
        );
      }

      // ------------------------------------------------------
      // RUNWAY LIGHTS
      // ------------------------------------------------------

      for (
        let a = -L / 2;
        a <= L / 2;
        a += 25
      ) {
        for (const o of [-14.5, 14.5]) {
          const [x, z] = W(a, o);

          B.sph(
            [x, y + .3, z],
            .25,
            3,
            [1, .9, .6, 2]
          );
        }
      }

      // ------------------------------------------------------
      // LUXURY JETS
      // ------------------------------------------------------

      for (const a of [-60, 50]) {
        const [x, z] = W(a, 58);

        Vehicle.add({
          k: 'plane',

          m: Plane.mesh(
            a < 0
              ? [.1, .25, .7, .25]
              : [.8, .62, .12, .25]
          ),

          x,
          z,
          y,

          yaw: S.dir,

          rad: 8,

          cam: [26, 7],
          eye: [0, 2.75, -5.2],
          bump: [0, 1.8, -9.2],

          name: 'Luxury Jet'
        });
      }

      return {
        M: B.done(),
        x: S.x,
        z: S.z
      };
    });
  },

  // ----------------------------------------------------------
  // DRAW AIRPORT
  // ----------------------------------------------------------

  draw(cam) {
    for (const a of this.list) {
      if (
        Math.abs(a.x - cam[0]) < 1200 &&
        Math.abs(a.z - cam[2]) < 1200
      ) {
        Mesh.draw(a.M);
      }
    }
  }
};


// ============================================================
// PLANE MODEL AND FLIGHT PHYSICS
// Keep Plane API compatible with Vehicle.js
// ============================================================

const Plane = {
  cache: {},

  // ----------------------------------------------------------
  // PLANE MODEL
  // ----------------------------------------------------------

  mesh(c) {
    const key = c.join();

    if (this.cache[key]) {
      return this.cache[key];
    }

    const B = Mesh.B();

    const w = [.93, .94, .96, .25];
    const d = [.08, .09, .11, .3];
    const dk = [.12, .12, .14];

    // Main fuselage.
    B.sph(
      [0, 2.3, 0],
      1.5,
      6,
      w,
      0,
      1,
      1,
      4.6
    );

    // Cockpit.
    B.sph(
      [0, 2.3, -5.2],
      1.38,
      4,
      w,
      0,
      .95,
      1,
      1.4
    );

    B.box(
      0,
      2.95,
      -4.9,
      1.9,
      .55,
      1.6,
      d
    );

    // Main wings.
    B.box(
      0,
      2.3,
      0,
      3.04,
      .3,
      9.5,
      c
    );

    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        B.box(
          s * (1.4 + k * 2.2),
          2,
          .6 + k * .9,
          2.3,
          .18,
          3.2 - k * .55,
          k > 2 ? c : w
        );
      }

      // Wing tip.
      B.box(
        s * 9.3,
        2.4,
        3.2,
        .15,
        .8,
        1.1,
        c
      );

      // Tail stabilizer.
      B.box(
        s * 1.7,
        3.2,
        6.3,
        3,
        .14,
        1.5,
        w
      );

      // Engine.
      B.cyl(
        [s * 3.6, 1.2, -.4],
        [s * 3.6, 1.2, 2.6],
        .62,
        8,
        dk,
        .5
      );

      B.cyl(
        [s * 3.6, 1.2, -.5],
        [s * 3.6, 1.2, -.3],
        .55,
        8,
        [.6, .62, .66, .25]
      );

      // Landing gear.
      B.cyl(
        [s * 1.5, .6, 1.4],
        [s * 1.2, 1.8, 1.4],
        .09,
        4,
        dk,
        .09,
        false
      );

      B.cyl(
        [s * 1.5 - .15, .5, 1.4],
        [s * 1.5 + .15, .5, 1.4],
        .5,
        8,
        [.05, .05, .06]
      );

      // Windows.
      for (let k = 0; k < 7; k++) {
        B.box(
          s * 1.46,
          2.75,
          -2.6 + k * 1.1,
          .06,
          .36,
          .5,
          d
        );
      }
    }

    // Vertical tail.
    B.box(
      0,
      4.4,
      5.9,
      .2,
      2.4,
      2.2,
      c
    );

    // Front landing gear.
    B.cyl(
      [0, .4, -4],
      [0, 1.6, -4],
      .07,
      4,
      dk,
      .07,
      false
    );

    B.cyl(
      [-.12, .38, -4],
      [.12, .38, -4],
      .38,
      8,
      [.05, .05, .06]
    );

    // Navigation lights.
    B.box(
      -9.3,
      2.4,
      2.2,
      .1,
      .1,
      .1,
      [1, .1, .1, 1]
    );

    B.box(
      9.3,
      2.4,
      2.2,
      .1,
      .1,
      .1,
      [.1, 1, .2, 1]
    );

    return this.cache[key] = B.done();
  },

  // ----------------------------------------------------------
  // PLANE FLIGHT PHYSICS
  // ----------------------------------------------------------

  step(v, dt, i) {
    const lim = Elevation.SIZE / 2 - 5;

    const gy = Math.max(
      Elevation.h(v.x, v.z),
      Swim.wl(v.x, v.z)
    );

    const ground = !v.air;

    v.thr = E.clamp(
      (v.thr || 0) + i.f * dt * .5,
      0,
      1
    );

    if (ground && i.dive) {
      v.sp *= Math.pow(.2, dt);
    }

    const th = v.thr * (i.run ? 1.35 : 1);

    v.sp += (
      th * (ground ? 9 : 12) -
      v.sp * (ground ? .1 : .12)
    ) * dt;

    if (v.sp < 0) {
      v.sp = 0;
    }

    // --------------------------------------------------------
    // GROUND MOVEMENT
    // --------------------------------------------------------

    if (ground) {
      v.yaw -=
        i.r *
        dt *
        .7 *
        E.clamp(v.sp / 8, 0, 1) *
        (v.sp > 40 ? .5 : 1);

      v.rol +=
        (0 - v.rol) * dt * 4;

      v.pit += (
        (v.sp > 28 && i.up > 0 ? .14 : 0) -
        v.pit
      ) * dt * 3;

      v.vy = 0;
      v.y = gy;

      // Takeoff.
      if (v.sp > 30 && i.up > 0) {
        v.air = true;
        v.vy = 2.5;
      }

      // Water damage.
      if (
        gy <= 0 &&
        Swim.wl(v.x, v.z) === 0 &&
        Elevation.h(v.x, v.z) < -.6
      ) {
        Vehicle.damage(v, 900);
        return;
      }
    }

    // --------------------------------------------------------
    // AIR MOVEMENT
    // --------------------------------------------------------

    else {
      const L = E.clamp(
        (v.sp - 24) / 14,
        0,
        1
      );

      v.pit += (
        i.up * .42 - v.pit
      ) * dt * 1.6;

      v.vy += (
        L * Math.sin(v.pit) * v.sp -
        (1 - L) * 22 -
        v.vy
      ) * dt * 1.4;

      v.y += v.vy * dt;

      v.rol += (
        -i.r * .7 - v.rol
      ) * dt * 2.2;

      v.yaw += v.rol * dt * .55;

      // Landing.
      if (v.y <= gy) {
        const hard = -v.vy;

        if (
          hard > 11 ||
          Math.abs(v.rol) > .5 ||
          v.pit < -.25
        ) {
          Vehicle.damage(
            v,
            hard * 14 + v.sp * .5
          );

          v.sp *= .6;
        }

        v.air = false;
        v.vy = 0;
        v.y = gy;
        v.pit = 0;
        v.rol = 0;
      }

      // Maximum altitude.
      if (v.y > 900) {
        v.y = 900;
        v.vy = 0;
      }
    }

    // --------------------------------------------------------
    // PLANE POSITION AND COLLISION
    // --------------------------------------------------------

    const c = Math.cos(v.pit);

    const nx =
      v.x - Math.sin(v.yaw) * v.sp * c * dt;

    const nz =
      v.z - Math.cos(v.yaw) * v.sp * c * dt;

    if (Building.hitY(nx, v.y + 1, nz)) {
      Vehicle.damage(v, v.sp * 5);
      v.sp *= .2;
    }

    else if (
      Math.abs(nx) > lim ||
      Math.abs(nz) > lim
    ) {
      v.sp *= .5;
    }

    else {
      v.x = nx;
      v.z = nz;
    }
  }
};
