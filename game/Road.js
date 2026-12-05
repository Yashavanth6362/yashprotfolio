
// ======================================================
// ADVANCED ROAD NETWORK
// NH / SH / MDR / ODR / Village / Urban / Service Roads
// Clean asphalt, shoulders, road markings and sidewalks
// Compatible with existing Vehicle.js and World.js
// ======================================================

const Road = {
  paths: [],
  all: [],
  M: null,

  TYPES: {
    NH:          { name:"National Highway",       width:8,   speed:100 },
    SH:          { name:"State Highway",           width:6.5, speed:80 },
    MDR:         { name:"Major District Road",     width:5.5, speed:65 },
    ODR:         { name:"Other District Road",     width:4.3, speed:50 },
    VILLAGE:     { name:"Village Road",            width:3.2, speed:30 },
    URBAN_MAIN:  { name:"Urban Main Road",         width:6.5, speed:50 },
    URBAN_LOCAL: { name:"Urban Local Road",        width:2.7, speed:30 },
    SERVICE:     { name:"Service Road",            width:3.2, speed:30 }
  },

  near(x,z,r) {
    for(const p of this.all) {
      if(Math.abs(p[0]-x)<r && Math.abs(p[1]-z)<r) {
        return true;
      }
    }
    return false;
  },

  speedLimitFor(type) {
    return (this.TYPES[type] || this.TYPES.URBAN_LOCAL).speed;
  },

  // Return the nearest road's game speed limit.
  speedLimitAt(x,z) {
    let best = null;
    let distance = Infinity;

    for(const path of this.paths) {
      for(const p of path) {
        const d = Math.hypot(p[0]-x,p[1]-z);

        if(d<distance) {
          distance=d;
          best=path;
        }
      }
    }

    return best && distance<25
      ? best.speedLimit
      : 0;
  },

  build(towns,rng) {

    this.paths=[];
    this.all=[];

    const B=Mesh.B();

    // ---------------- ROAD GEOMETRY ----------------

    const surface = (pts,half,color,height) => {

      for(let i=0;i<pts.length-1;i++) {

        const a=pts[i];
        const b=pts[i+1];

        const dx=b[0]-a[0];
        const dz=b[1]-a[1];

        const len=Math.hypot(dx,dz)||1;

        const ux=-dz/len;
        const uz=dx/len;

        const ya=Elevation.h(a[0],a[1])+height;
        const yb=Elevation.h(b[0],b[1])+height;

        B.quad(
          [a[0]+ux*half,ya,a[1]+uz*half],
          [a[0]-ux*half,ya,a[1]-uz*half],
          [b[0]-ux*half,yb,b[1]-uz*half],
          [b[0]+ux*half,yb,b[1]+uz*half],
          color,
          [a[0],ya-1,a[1]]
        );
      }
    };

    // ---------------- ROAD PAINT ----------------

    const paintLine = (
      pts,
      offset,
      half,
      color,
      dashed=false,
      height=.28
    ) => {

      for(let i=0;i<pts.length-1;i++) {

        const a=pts[i];
        const b=pts[i+1];

        const dx=b[0]-a[0];
        const dz=b[1]-a[1];

        const len=Math.hypot(dx,dz)||1;

        const ux=-dz/len;
        const uz=dx/len;

        const dashLength=5;
        const gap=7;

        const drawSegment=(start,end) => {

          const ax=a[0]+dx*start+ux*offset;
          const az=a[1]+dz*start+uz*offset;

          const bx=a[0]+dx*end+ux*offset;
          const bz=a[1]+dz*end+uz*offset;

          const ya=Elevation.h(ax,az)+height;
          const yb=Elevation.h(bx,bz)+height;

          B.quad(
            [ax+ux*half,ya,az+uz*half],
            [ax-ux*half,ya,az-uz*half],
            [bx-ux*half,yb,bz-uz*half],
            [bx+ux*half,yb,bz+uz*half],
            color,
            [ax,ya-1,az]
          );
        };

        if(dashed) {

          let distance=0;

          while(distance<len) {

            const start=distance/len;
            const end=Math.min(1,(distance+dashLength)/len);

            drawSegment(start,end);

            distance+=dashLength+gap;
          }

        } else {

          drawSegment(0,1);
        }
      }
    };

    // ---------------- COMPLETE ROAD ----------------

    const drawRoad = (pts,type) => {

      const T=this.TYPES[type] || this.TYPES.URBAN_LOCAL;
      const w=T.width;

      // Road shoulder
      surface(
        pts,
        w+1.0,
        [.25,.25,.24],
        .13
      );

      // Smooth dark asphalt
      surface(
        pts,
        w,
        [.115,.125,.135],
        .19
      );

      // White road edge markings
      paintLine(
        pts,
        w-.35,
        .09,
        [.92,.93,.90],
        false,
        .27
      );

      paintLine(
        pts,
        -w+.35,
        .09,
        [.92,.93,.90],
        false,
        .27
      );

      // Highway centre markings
      if(type==="NH" || type==="SH") {

        paintLine(
          pts,.20,.075,
          [.98,.82,.12],
          false,.28
        );

        paintLine(
          pts,-.20,.075,
          [.98,.82,.12],
          false,.28
        );

      } else {

        // Dashed centre line
        paintLine(
          pts,0,.085,
          [.92,.90,.78],
          true,.28
        );
      }

      // City footpaths and curbs
      if(
        type==="URBAN_MAIN" ||
        type==="MDR"
      ) {

        for(const side of [-1,1]) {

          // Curb
          paintLine(
            pts,
            side*(w+1.0),
            .16,
            [.48,.49,.47],
            false,
            .22
          );

          // Clean pedestrian sidewalk
          paintLine(
            pts,
            side*(w+1.9),
            .70,
            [.48,.49,.46],
            false,
            .23
          );
        }
      }
    };

    // ---------------- REGISTER ROAD ----------------

    const addPath = (pts,type) => {

      if(!pts || pts.length<2) return null;

      const T=this.TYPES[type] || this.TYPES.URBAN_LOCAL;

      // Preserve array format for existing traffic AI.
      pts.roadType=type;
      pts.roadName=T.name;
      pts.speedLimit=T.speed;
      pts.width=T.width;

      drawRoad(pts,type);

      this.paths.push(pts);
      this.all.push(...pts);

      return pts;
    };

    // ---------------- STRAIGHT ROAD ----------------

    const straight = (x1,z1,x2,z2,step,type) => {

      const len=Math.hypot(x2-x1,z2-z1);
      const count=Math.max(2,Math.ceil(len/step));
      const pts=[];

      for(let i=0;i<=count;i++) {

        const t=i/count;

        pts.push([
          x1+(x2-x1)*t,
          z1+(z2-z1)*t
        ]);
      }

      return addPath(pts,type);
    };

    // ---------------- CURVED HIGHWAY ----------------

    const link = (a,b,type,amplitude) => {

      const dx=b.x-a.x;
      const dz=b.z-a.z;

      const len=Math.hypot(dx,dz);

      if(len<30) return;

      const count=Math.ceil(len/7);
      const amp=amplitude || 15;
      const phase=rng()*Math.PI*2;

      const pts=[];

      let valid=true;

      for(let i=0;i<=count;i++) {

        const t=i/count;

        const curve=
          Math.sin(t*Math.PI*2+phase)*
          amp*
          Math.sin(t*Math.PI);

        const x=
          a.x+dx*t-(dz/len)*curve;

        const z=
          a.z+dz*t+(dx/len)*curve;

        // Avoid routing roads through deep water.
        if(Elevation.h(x,z)<1.2) {
          valid=false;
          break;
        }

        pts.push([x,z]);
      }

      if(valid) {
        return addPath(pts,type);
      }

      return null;
    };

    // ==================================================
    // CITY ROADS
    // ==================================================

    for(const t of towns) {

      // Main east-west urban road
      const eastWest=[];

      for(let k=-18;k<=18;k++) {
        eastWest.push([t.x+k*5,t.z]);
      }

      addPath(eastWest,"URBAN_MAIN");

      // Main north-south urban road
      const northSouth=[];

      for(let k=-18;k<=18;k++) {
        northSouth.push([t.x,t.z+k*5]);
      }

      addPath(northSouth,"URBAN_MAIN");

      // District connecting streets.
      // Placed between building rows.
      for(const offset of [-65,-39,39,65]) {

        straight(
          t.x-85,
          t.z+offset,
          t.x+85,
          t.z+offset,
          5,
          "URBAN_LOCAL"
        );

        straight(
          t.x+offset,
          t.z-85,
          t.x+offset,
          t.z+85,
          5,
          "URBAN_LOCAL"
        );
      }

      // Short service access roads.
      straight(
        t.x+80,
        t.z+90,
        t.x+110,
        t.z+90,
        4,
        "SERVICE"
      );
    }

    // ==================================================
    // NATIONAL AND STATE HIGHWAYS
    // ==================================================

    const connected=new Set();

    towns.forEach((a,i)=>{

      const nearest=towns
        .map((b,j)=>({
          index:j,
          distance:Math.hypot(
            a.x-b.x,
            a.z-b.z
          )
        }))
        .filter(v=>v.index!==i)
        .sort((p,q)=>p.distance-q.distance)
        .slice(0,2);

      for(let k=0;k<nearest.length;k++) {

        const j=nearest[k].index;

        const key=
          Math.min(i,j)+"-"+Math.max(i,j);

        if(connected.has(key)) continue;

        connected.add(key);

        const b=towns[j];

        // First connection is the main NH route.
        // Second connection is the SH route.
        const type=k===0 ? "NH" : "SH";

        link(
          a,
          b,
          type,
          type==="NH" ? 16 : 11
        );
      }
    });

    // ==================================================
    // DISTRICT ROADS TO IMPORTANT LOCATIONS
    // ==================================================

    for(const p of World.pois) {

      if(!p.road || !towns.length) continue;

      const a={
        x:p.rx!==undefined?p.rx:p.x,
        z:p.rz!==undefined?p.rz:p.z
      };

      const nearest=towns.reduce((best,t)=>{

        return Math.hypot(
          t.x-a.x,
          t.z-a.z
        ) <
        Math.hypot(
          best.x-a.x,
          best.z-a.z
        ) ? t : best;

      });

      let type="ODR";

      if(
        p.kind==="airport" ||
        p.kind==="army"
      ) {
        type="MDR";
      }

      if(p.kind==="farm") {
        type="VILLAGE";
      }

      link(
        a,
        nearest,
        type,
        type==="MDR" ? 10 : 7
      );
    }

    // ==================================================
    // FINISH
    // ==================================================

    this.M=B.done();
  },

  draw() {
    Mesh.draw(this.M);
  }
};
