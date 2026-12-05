
// ======================================================
// NATURE CITY BUILDING SYSTEM
// Modern buildings + houses + parks + trees + fountain
// Compatible with existing World.js, Mesh.js and main.js
// ======================================================

const Building = {
  boxes: [],
  M: null,
  pads: [],

  build(towns, rng) {
    this.boxes = [];
    this.pads = [];

    const B = Mesh.B();

    const palettes = [
      [.76,.70,.60],
      [.62,.67,.70],
      [.82,.61,.46],
      [.56,.66,.57],
      [.86,.83,.74],
      [.48,.57,.68],
      [.72,.65,.78],
      [.70,.76,.73]
    ];

    const glass = [.12,.23,.29,1];
    const dark = [.20,.23,.24];

    const rand = (a,b) => a + rng() * (b-a);

    // ---------------- STREET LIGHT ----------------

    const lamp = (x,z) => {
      const y = Elevation.h(x,z);

      B.cyl(
        [x,y,z],
        [x,y+4.3,z],
        .09,5,[.20,.22,.23],.07,false
      );

      B.box(x,y+4.25,z,.48,.12,.48,[.17,.19,.20]);

      B.sph(
        [x,y+4.55,z],
        .22,4,[1,.82,.48,2]
      );
    };

    // ---------------- CITY TREES ----------------

    const tree = (x,z,scale) => {
      const y = Elevation.h(x,z);
      const h = 2.3*scale;

      B.cyl(
        [x,y,z],
        [x,y+h,z],
        .16*scale,5,
        [.34,.23,.13],
        .12*scale
      );

      B.sph(
        [x,y+h+.65*scale,z],
        1.05*scale,5,
        [.16,.39,.19],
        .12,.9,1,1
      );

      B.sph(
        [x-.48*scale,y+h+.35*scale,z+.18*scale],
        .68*scale,4,[.20,.46,.22],.08
      );

      B.sph(
        [x+.43*scale,y+h+.45*scale,z-.16*scale],
        .72*scale,4,[.18,.42,.20],.08
      );
    };

    // ---------------- PARK BENCH ----------------

    const bench = (x,z) => {
      const y = Elevation.h(x,z);

      B.box(x,y+.48,z,.95,.12,.34,[.48,.27,.13]);

      B.box(
        x,y+.78,z-.13,
        .95,.48,.10,
        [.43,.24,.12]
      );

      for(const s of [-1,1]) {
        B.box(
          x+s*.36,y+.22,z,
          .09,.48,.09,dark
        );
      }
    };

    // ---------------- FLOWER PLANTER ----------------

    const planter = (x,z,w,d) => {
      const y = Elevation.h(x,z);

      B.box(x,y+.22,z,w,.42,d,[.48,.48,.42]);

      B.box(
        x,y+.44,z,
        w-.22,.06,d-.22,
        [.18,.28,.13]
      );

      for(let i=0;i<3;i++) {
        B.sph(
          [x+(i-1)*w*.22,y+.65,z],
          .19,3,[.22,.48,.20]
        );
      }
    };

    // ---------------- BUILDING WINDOWS ----------------

    const windows = (x,y,z,w,d,floors,stepY,frontCol) => {

      const cols = Math.max(2,Math.floor(w/3.2));

      for(let f=0;f<floors;f++) {

        const yy = y+f*stepY+1.05;

        for(let k=0;k<cols;k++) {

          const xx = x-w/2+(k+.5)*w/cols;
          const ww = Math.min(1.25,w/cols*.56);

          for(const side of [-1,1]) {

            const zz = z+side*(d/2+.035);

            B.quad(
              [xx-ww/2,yy,zz],
              [xx+ww/2,yy,zz],
              [xx+ww/2,yy+1.12,zz],
              [xx-ww/2,yy+1.12,zz],
              frontCol||glass,
              [x,y+floors*stepY/2,z]
            );
          }
        }

        const rows = Math.max(2,Math.floor(d/3.5));

        for(let k=0;k<rows;k++) {

          const zz = z-d/2+(k+.5)*d/rows;
          const ww = Math.min(1.15,d/rows*.55);

          for(const side of [-1,1]) {

            const xx = x+side*(w/2+.035);

            B.quad(
              [xx,yy,zz-ww/2],
              [xx,yy,zz+ww/2],
              [xx,yy+1.12,zz+ww/2],
              [xx,yy+1.12,zz-ww/2],
              frontCol||glass,
              [x,y+floors*stepY/2,z]
            );
          }
        }
      }
    };

    // ---------------- SMALL HOUSES ----------------

    const house = (x,z,w,d,col,style) => {

      const y = Elevation.h(x,z);
      const h = 3.2;

      B.box(x,y+h/2,z,w,h,d,col);

      this.boxes.push({
        x,z,
        hw:w/2,
        hd:d/2,
        top:y+h+.2
      });

      if(style===0) {

        this.gable(
          B,x,y+h,z,
          w+1,d+1,2.0,
          [.39,.22,.16],
          [.29,.17,.13],
          false
        );

      } else {

        B.box(
          x,y+h+.18,z,
          w+1,.36,d+1,
          [.34,.37,.36]
        );
      }

      // Front door
      B.box(
        x,y+1.05,z+d/2+.045,
        .82,2.05,.08,
        [.27,.16,.10]
      );

      // Windows
      for(const s of [-1,1]) {

        B.box(
          x+s*w*.27,y+2.0,z+d/2+.06,
          .85,.85,.07,
          [.12,.23,.29,1]
        );
      }

      // Entrance path
      B.box(
        x,y+.06,z+d/2+2.4,
        2.2,.12,3.2,
        [.62,.57,.46]
      );

      if(rng()>.45) {
        tree(x-w*.34,z-d*.32,.62);
        planter(x+w*.30,z+d*.34,1.4,1.1);
      }
    };

    // ---------------- MODERN TOWERS ----------------

    const tower = (x,z,w,d,floors,col,commercial) => {

      const y = Elevation.h(x,z);
      const step = 3.25;
      const h = floors*step;

      B.box(x,y+h/2,z,w,h,d,col);

      // Roof
      B.box(
        x,y+h+.18,z,
        w+.5,.36,d+.5,
        [.25,.29,.31]
      );

      this.boxes.push({
        x,z,
        hw:w/2,
        hd:d/2,
        top:y+h+.38
      });

      windows(
        x,y,z,w,d,floors,step,
        commercial?[.10,.25,.31,1]:glass
      );

      // Corner columns
      for(const sx of [-1,1]) {
        for(const sz of [-1,1]) {

          B.box(
            x+sx*(w/2-.22),
            y+h/2,
            z+sz*(d/2-.22),
            .42,h+.08,.42,
            [.73,.75,.72]
          );
        }
      }

      // Floor bands
      for(let f=1;f<floors;f++) {

        B.box(
          x,y+f*step,z,
          w+.12,.09,d+.12,
          [.43,.47,.48]
        );
      }

      // Rooftop garden and equipment
      if(floors>=7) {

        B.box(
          x,y+h+.72,z,
          w*.28,1.1,d*.28,
          [.38,.42,.43]
        );

        B.box(
          x,y+h+.25,z,
          w*.62,.10,d*.62,
          [.22,.36,.22]
        );
      }

      // Commercial glass entrance
      if(commercial) {

        B.box(
          x,y+1.15,z+d/2+.07,
          w*.68,1.7,.10,
          [.10,.18,.21]
        );

        B.box(
          x,y+2.15,z+d/2+.13,
          w*.72,.12,.12,
          [.88,.72,.42,2]
        );
      }

      // Balcony
      if(floors>=5 && rng()>.55) {

        B.box(
          x+w*.32,y+2.0,z+d/2+.35,
          2.4,.16,.85,
          [.45,.45,.43]
        );
      }
    };

    // ---------------- NATURE PARK ----------------

    const park = (cx,cz,size) => {

      const y = Elevation.h(cx,cz);
      const half = size/2;

      // Green park ground
      B.box(
        cx,y+.08,cz,
        size,.16,size,
        [.25,.43,.23]
      );

      // Walking paths
      B.box(
        cx,y+.17,cz,
        2.8,.12,size*.78,
        [.68,.65,.55]
      );

      B.box(
        cx,y+.18,cz,
        size*.78,.12,2.8,
        [.68,.65,.55]
      );

      // Fountain
      B.cyl(
        [cx,y+.22,cz],
        [cx,y+.55,cz],
        2.0,10,[.24,.55,.70]
      );

      B.cyl(
        [cx,y+.56,cz],
        [cx,y+.78,cz],
        .24,7,[.72,.86,.92]
      );

      // Trees around park
      for(let i=0;i<8;i++) {

        const a = i*Math.PI/4;

        const tx = cx+Math.cos(a)*half*.67;
        const tz = cz+Math.sin(a)*half*.67;

        tree(tx,tz,.72);
      }

      bench(cx+half*.32,cz);
      bench(cx-half*.32,cz);

      for(let i=-2;i<=2;i++) {

        planter(
          cx+i*2.2,
          cz+half*.30,
          1.4,1.1
        );
      }
    };

    // ==================================================
    // GENERATE EVERY TOWN
    // ==================================================

    for(const t of towns) {

      // Four possible green pockets
      const parkOffsets = [
        [-65,-65],
        [65,-65],
        [-65,65],
        [65,65]
      ];

      for(const [ox,oz] of parkOffsets) {

        if(rng()>.48) {
          park(t.x+ox,t.z+oz,25);
        }
      }

      // City building grid
      for(let gx=-3;gx<=3;gx++) {

        for(let gz=-3;gz<=3;gz++) {

          if(!gx||!gz) continue;

          const cx = t.x+gx*26;
          const cz = t.z+gz*26;
          const dist = Math.hypot(gx,gz)*26;

          if(dist>90) continue;

          // Small open gardens
          if(rng()<.13) {

            tree(cx,cz,.9);
            planter(cx+5,cz+4,2.5,1.5);

            continue;
          }

          const w = rand(13,17);
          const d = rand(13,17);

          const col = palettes[
            Math.floor(rng()*palettes.length)
          ];

          const inner = Math.max(
            Math.abs(gx),
            Math.abs(gz)
          );

          const roll = rng();

          // Downtown skyline
          if(inner===1 && roll>.24) {

            tower(
              cx,cz,w+2,d+2,
              7+Math.floor(rng()*7),
              col,true
            );

          // Apartments
          } else if(inner===2 && roll>.43) {

            tower(
              cx,cz,w,d,
              3+Math.floor(rng()*4),
              col,false
            );

          // Residential houses
          } else if(roll<.30) {

            house(
              cx,cz,w,d,col,
              Math.floor(rng()*2)
            );

          // Normal buildings
          } else {

            tower(
              cx,cz,w,d,
              2+Math.floor(rng()*3),
              col,roll>.78
            );
          }
        }
      }

      // Town square
      const sy = Elevation.h(t.x,t.z);

      B.box(
        t.x,sy+.12,t.z,
        18,.24,18,
        [.62,.61,.53]
      );

      B.box(
        t.x,sy+.26,t.z,
        7,.16,7,
        [.20,.43,.24]
      );

      // Decorative fountain
      B.cyl(
        [t.x,sy+.32,t.z],
        [t.x,sy+2.8,t.z],
        .12,7,[.72,.72,.68]
      );

      B.sph(
        [t.x,sy+3.0,t.z],
        .45,5,[.78,.88,.92]
      );

      // Square lights
      for(const [ox,oz] of [
        [-10,-10],
        [10,-10],
        [-10,10],
        [10,10]
      ]) {

        lamp(t.x+ox,t.z+oz);
      }

      bench(t.x-5,t.z+6);
      bench(t.x+5,t.z+6);

      tree(t.x-7,t.z-6,.9);
      tree(t.x+7,t.z-6,.9);

      // Streetlights
      for(let k=-4;k<=4;k++) {

        for(const s of [-1,1]) {

          lamp(t.x+s*7.5,t.z+k*17);
          lamp(t.x+k*17,t.z+s*7.5);
        }
      }

      // Original helipad position and appearance
      const px = t.x;
      const pz = t.z+90;
      const py = Elevation.h(px,pz);

      this.pads.push([px,pz]);

      B.cyl(
        [px,py+.05,pz],
        [px,py+.25,pz],
        10,18,[.32,.32,.35]
      );

      B.cyl(
        [px,py+.26,pz],
        [px,py+.30,pz],
        7,18,[.9,.8,.1]
      );

      B.cyl(
        [px,py+.31,pz],
        [px,py+.35,pz],
        6,18,[.32,.32,.35]
      );
    }

    this.M = B.done();
  },

  // Add a collision box
  solid(x,z,w,d,top) {

    this.boxes.push({
      x,z,
      hw:w/2,
      hd:d/2,
      top
    });
  },

  // Gable roof
  gable(B,x,y,z,w,d,h,col,gcol,alongX) {

    const p = (u,yy,v) =>
      alongX
        ? [x+v,yy,z+u]
        : [x+u,yy,z+v];

    const a = w/2;
    const b = d/2;
    const c = p(0,y+h*.3,0);

    B.quad(
      p(-a,y,-b),
      p(-a,y,b),
      p(0,y+h,b),
      p(0,y+h,-b),
      col,c
    );

    B.quad(
      p(a,y,-b),
      p(a,y,b),
      p(0,y+h,b),
      p(0,y+h,-b),
      col,c
    );

    B.T(
      p(-a,y,-b),
      p(a,y,-b),
      p(0,y+h,-b),
      gcol,c
    );

    B.T(
      p(-a,y,b),
      p(a,y,b),
      p(0,y+h,b),
      gcol,c
    );
  },

  // Player collision
  push(p,r) {

    let hit = false;

    for(const b of this.boxes) {

      const dx = p.x-b.x;
      const dz = p.z-b.z;

      const ox = b.hw+r-Math.abs(dx);
      const oz = b.hd+r-Math.abs(dz);

      if(ox>0 && oz>0) {

        hit = true;

        if(ox<oz) {
          p.x += Math.sign(dx||1)*ox;
        } else {
          p.z += Math.sign(dz||1)*oz;
        }
      }
    }

    return hit;
  },

  hit(x,z,r) {

    for(const b of this.boxes) {

      if(
        Math.abs(x-b.x)<b.hw+r &&
        Math.abs(z-b.z)<b.hd+r
      ) {
        return true;
      }
    }

    return false;
  },

  hitY(x,y,z) {

    for(const b of this.boxes) {

      if(
        Math.abs(x-b.x)<b.hw &&
        Math.abs(z-b.z)<b.hd &&
        y<b.top
      ) {
        return true;
      }
    }

    return false;
  },

  draw() {
    Mesh.draw(this.M);
  }
};
