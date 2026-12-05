
// ============================================================
// EARTH EXPLORER - ADVANCED ROAD SYSTEM
// Expressways, NH, SH, MDR, ODR, village and city roads
// Automatic water bridges, flyover-ready routing, terrain fit
// Compatible with Vehicle.js path arrays and Mesh.js
// ============================================================

const Road = {
  paths: [],
  all: [],
  M: null,

  TYPES: {
    EXPRESSWAY: { name:"Expressway", width:10, speed:120 },
    NH:         { name:"National Highway", width:8, speed:100 },
    SH:         { name:"State Highway", width:6.5, speed:80 },
    MDR:        { name:"Major District Road", width:5.5, speed:65 },
    ODR:        { name:"Other District Road", width:4.3, speed:50 },
    VILLAGE:    { name:"Village Road", width:3.2, speed:30 },
    URBAN_MAIN: { name:"Urban Main Road", width:6.5, speed:50 },
    URBAN_LOCAL:{ name:"Urban Local Road", width:2.7, speed:30 },
    SERVICE:    { name:"Service Road", width:3.2, speed:30 }
  },

  heightAt(x,z) {
    let best = null;
    let bd = Infinity;

    for (const p of this.paths) {
      for (let i=0; i<p.length; i++) {
        const q = p[i];
        const d = Math.hypot(q[0]-x,q[1]-z);
        if (d < bd && d < 18) {
          bd = d;
          best = q;
        }
      }
    }

    return best && best.roadY !== undefined
      ? best.roadY
      : Elevation.h(x,z);
  },

  speedLimitFor(type) {
    return (this.TYPES[type] || this.TYPES.URBAN_LOCAL).speed;
  },

  speedLimitAt(x,z) {
    let best = null;
    let bd = 25;

    for (const p of this.paths) {
      for (const q of p) {
        const d = Math.hypot(q[0]-x,q[1]-z);
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
    }

    return best ? best.speedLimit : 0;
  },

  near(x,z,r) {
    for (const p of this.all) {
      if (Math.abs(p[0]-x)<r && Math.abs(p[1]-z)<r) return true;
    }
    return false;
  },

  build(towns,rng) {
    this.paths = [];
    this.all = [];

    const B = Mesh.B();
    const STEP = 12;

    // --------------------------------------------------------
    // OBSTACLE CHECK
    // Building boxes are available when World.js builds
    // buildings before roads.
    // --------------------------------------------------------

    const blocked = (x,z,pad=0) => {
      if (Math.abs(x)>Elevation.SIZE*.47 || Math.abs(z)>Elevation.SIZE*.47) {
        return true;
      }

      for (const b of (Building.boxes || [])) {
        if (
          Math.abs(x-b.x)<b.hw+pad &&
          Math.abs(z-b.z)<b.hd+pad
        ) return true;
      }

      // Keep planned park areas free of roads.
      for (const t of towns) {
        for (const [ox,oz] of [
          [-65,-65],[65,-65],[-65,65],[65,65]
        ]) {
          if (
            Math.abs(x-(t.x+ox))<13+pad &&
            Math.abs(z-(t.z+oz))<13+pad
          ) return true;
        }
      }

      return false;
    };

    // --------------------------------------------------------
    // TERRAIN CHECK
    // Water can be crossed by a bridge.
    // --------------------------------------------------------

    const waterAt = (x,z) => Elevation.h(x,z)<1.2;

    const terrainCost = (x,z) => {
      const h = Elevation.h(x,z);
      const slope = Elevation.slope(x,z);

      if (h < -5) return 2.5;
      if (slope > 10) return 4.5;
      if (slope > 6) return 2.2;

      return 1 + slope*.12;
    };

    // --------------------------------------------------------
    // PRIORITY QUEUE
    // --------------------------------------------------------

    const heapPush = (heap,node) => {
      heap.push(node);
      let i=heap.length-1;

      while(i>0) {
        const p=(i-1)>>1;
        if(heap[p].f<=heap[i].f) break;
        [heap[p],heap[i]]=[heap[i],heap[p]];
        i=p;
      }
    };

    const heapPop = heap => {
      const top=heap[0];
      const last=heap.pop();

      if(heap.length) {
        heap[0]=last;
        let i=0;

        while(true) {
          let a=i*2+1,b=a+1,m=i;

          if(a<heap.length && heap[a].f<heap[m].f) m=a;
          if(b<heap.length && heap[b].f<heap[m].f) m=b;
          if(m===i) break;

          [heap[i],heap[m]]=[heap[m],heap[i]];
          i=m;
        }
      }

      return top;
    };

    // --------------------------------------------------------
    // A* ROUTE PLANNING
    // --------------------------------------------------------

    const findRoute = (start,end,width) => {
      const sx=Math.round(start.x/STEP);
      const sz=Math.round(start.z/STEP);
      const ex=Math.round(end.x/STEP);
      const ez=Math.round(end.z/STEP);

      const key=(x,z)=>x+","+z;
      const open=[];
      const costs=new Map();
      const parents=new Map();
      const closed=new Set();

      const startKey=key(sx,sz);
      const endKey=key(ex,ez);

      const heuristic=(x,z)=>Math.hypot(ex-x,ez-z);

      costs.set(startKey,0);
      heapPush(open,{x:sx,z:sz,g:0,f:heuristic(sx,sz)});

      const dirs=[
        [1,0],[-1,0],[0,1],[0,-1],
        [1,1],[1,-1],[-1,1],[-1,-1]
      ];

      let found=false;
      let iterations=0;

      while(open.length && iterations++<18000) {
        const cur=heapPop(open);
        const ck=key(cur.x,cur.z);

        if(closed.has(ck)) continue;
        closed.add(ck);

        if(ck===endKey) {
          found=true;
          break;
        }

        for(const [dx,dz] of dirs) {
          const nx=cur.x+dx;
          const nz=cur.z+dz;
          const nk=key(nx,nz);

          if(closed.has(nk)) continue;

          const x=nx*STEP;
          const z=nz*STEP;

          if(blocked(x,z,width*.5+.8)) continue;

          const h=Elevation.h(x,z);
          if(h < -7) continue;

          const diagonal=dx!==0 && dz!==0 ? 1.414 : 1;
          const ng=cur.g+diagonal*terrainCost(x,z);

          if(ng >= (costs.get(nk) ?? Infinity)) continue;

          costs.set(nk,ng);
          parents.set(nk,ck);

          heapPush(open,{
            x:nx,z:nz,g:ng,
            f:ng+heuristic(nx,nz)
          });
        }
      }

      if(!found) return null;

      const raw=[];
      let k=endKey;

      while(k!==startKey) {
        const [x,z]=k.split(",").map(Number);
        raw.push([x*STEP,z*STEP]);
        k=parents.get(k);
        if(!k) return null;
      }

      raw.push([start.x,start.z]);
      raw.reverse();
      raw.push([end.x,end.z]);

      return raw;
    };

    // --------------------------------------------------------
    // PATH SMOOTHING
    // --------------------------------------------------------

    const smoothPath = (raw,width) => {
      if(!raw || raw.length<2) return null;

      const clearLine=(a,b) => {
        const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const n=Math.ceil(len/5);

        for(let i=1;i<n;i++) {
          const t=i/n;
          const x=a[0]+(b[0]-a[0])*t;
          const z=a[1]+(b[1]-a[1])*t;

          if(blocked(x,z,width*.5+.5)) return false;
        }

        return true;
      };

      const out=[raw[0]];
      let i=0;

      while(i<raw.length-1) {
        let j=raw.length-1;

        while(j>i+1 && !clearLine(raw[i],raw[j])) j--;

        out.push(raw[j]);
        i=j;
      }

      const dense=[out[0]];

      for(let i=0;i<out.length-1;i++) {
        const a=out[i],b=out[i+1];
        const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
        const n=Math.ceil(len/6);

        for(let j=1;j<=n;j++) {
          const t=j/n;
          dense.push([
            a[0]+(b[0]-a[0])*t,
            a[1]+(b[1]-a[1])*t
          ]);
        }
      }

      return dense;
    };

    // --------------------------------------------------------
    // BRIDGE DETECTION
    // Water-crossing sections receive a raised bridge deck.
    // --------------------------------------------------------

    const prepareHeights = pts => {
      const wet=pts.map(p=>waterAt(p[0],p[1]));
      const ys=pts.map(p=>Elevation.h(p[0],p[1]));

      let i=0;

      while(i<pts.length) {
        if(!wet[i]) {
          i++;
          continue;
        }

        const first=i;

        while(i<pts.length && wet[i]) i++;

        const last=i-1;

        const bankA=ys[Math.max(0,first-1)];
        const bankB=ys[Math.min(ys.length-1,last+1)];
        const deck=Math.max(bankA,bankB)+2.4;

        for(let j=first;j<=last;j++) {
          ys[j]=Math.max(deck,ys[j]+2.4);
          pts[j].bridge=true;
          pts[j].roadY=ys[j];
        }

        // Smooth bridge entry and exit.
        if(first>0) {
          pts[first-1].roadY=Math.max(
            ys[first-1],
            deck-.15
          );
        }

        if(last+1<pts.length) {
          pts[last+1].roadY=Math.max(
            ys[last+1],
            deck-.15
          );
        }
      }

      for(let j=0;j<pts.length;j++) {
        if(pts[j].roadY===undefined) pts[j].roadY=ys[j];
      }
    };

    // --------------------------------------------------------
    // ROAD SURFACE
    // --------------------------------------------------------

    const surface=(pts,half,col,lift=0) => {
      for(let i=0;i<pts.length-1;i++) {
        const a=pts[i],b=pts[i+1];

        const dx=b[0]-a[0];
        const dz=b[1]-a[1];
        const len=Math.hypot(dx,dz)||1;

        const ux=-dz/len;
        const uz=dx/len;

        const ya=(a.roadY ?? Elevation.h(a[0],a[1]))+lift;
        const yb=(b.roadY ?? Elevation.h(b[0],b[1]))+lift;

        B.quad(
          [a[0]+ux*half,ya,a[1]+uz*half],
          [a[0]-ux*half,ya,a[1]-uz*half],
          [b[0]-ux*half,yb,b[1]-uz*half],
          [b[0]+ux*half,yb,b[1]+uz*half],
          col,
          [a[0],ya-1,a[1]]
        );
      }
    };

    // --------------------------------------------------------
    // ROAD MARKINGS
    // --------------------------------------------------------

    const line=(pts,offset,half,col,dashed=false) => {
      for(let i=0;i<pts.length-1;i++) {
        const a=pts[i],b=pts[i+1];
        const dx=b[0]-a[0],dz=b[1]-a[1];
        const len=Math.hypot(dx,dz)||1;
        const ux=-dz/len,uz=dx/len;

        const draw=(s,e) => {
          const ax=a[0]+dx*s+ux*offset;
          const az=a[1]+dz*s+uz*offset;
          const bx=a[0]+dx*e+ux*offset;
          const bz=a[1]+dz*e+uz*offset;

          const ya=(a.roadY ?? Elevation.h(a[0],a[1]))+.12;
          const yb=(b.roadY ?? Elevation.h(b[0],b[1]))+.12;

          B.quad(
            [ax+ux*half,ya,az+uz*half],
            [ax-ux*half,ya,az-uz*half],
            [bx-ux*half,yb,bz-uz*half],
            [bx+ux*half,yb,bz+uz*half],
            col,
            [ax,ya-1,az]
          );
        };

        if(dashed) {
          for(let d=0;d<len;d+=12) {
            draw(d/len,Math.min(1,(d+5)/len));
          }
        } else {
          draw(0,1);
        }
      }
    };

    // --------------------------------------------------------
    // BRIDGE RAILINGS AND PILLARS
    // --------------------------------------------------------

    const bridgeDetails=(pts,width) => {
      let lastPillar=-100;

      for(let i=0;i<pts.length-1;i++) {
        const a=pts[i],b=pts[i+1];

        if(!a.bridge && !b.bridge) continue;

        const dx=b[0]-a[0],dz=b[1]-a[1];
        const len=Math.hypot(dx,dz)||1;
        const ux=-dz/len,uz=dx/len;

        const ya=(a.roadY ?? Elevation.h(a[0],a[1]));
        const yb=(b.roadY ?? Elevation.h(b[0],b[1]));

        // Side barriers.
        for(const side of [-1,1]) {
          B.quad(
            [a[0]+ux*(width+.35)*side,ya+.12,a[1]+uz*(width+.35)*side],
            [a[0]+ux*(width+.35)*side,ya+1.0,a[1]+uz*(width+.35)*side],
            [b[0]+ux*(width+.35)*side,yb+1.0,b[1]+uz*(width+.35)*side],
            [b[0]+ux*(width+.35)*side,yb+.12,b[1]+uz*(width+.35)*side],
            [.38,.42,.44],
            [a[0],ya,a[1]]
          );
        }

        // Bridge supports.
        const mid=(i*6);
        if(mid-lastPillar>25) {
          lastPillar=mid;

          const x=(a[0]+b[0])*.5;
          const z=(a[1]+b[1])*.5;
          const top=(ya+yb)*.5;
          const ground=Elevation.h(x,z);

          if(top-ground>2) {
            for(const side of [-1,1]) {
              const px=x+ux*(width*.65)*side;
              const pz=z+uz*(width*.65)*side;

              B.cyl(
                [px,ground,pz],
                [px,top,pz],
                .48,7,[.43,.45,.46]
              );
            }
          }
        }
      }
    };

    // --------------------------------------------------------
    // DRAW ROAD
    // --------------------------------------------------------

    const drawRoad=(pts,type) => {
      const T=this.TYPES[type] || this.TYPES.ODR;
      const w=T.width;

      surface(pts,w+1.1,[.25,.26,.26],-.02);
      surface(pts,w,[.105,.115,.125],.035);

      line(pts,w-.35,.09,[.94,.94,.90]);
      line(pts,-w+.35,.09,[.94,.94,.90]);

      if(type==="EXPRESSWAY" || type==="NH" || type==="SH") {
        line(pts,.22,.075,[.98,.78,.10]);
        line(pts,-.22,.075,[.98,.78,.10]);

        if(type==="EXPRESSWAY") {
          // Central divider.
          surface(pts,.34,[.48,.49,.47],.10);
        }
      } else {
        line(pts,0,.075,[.93,.91,.80],true);
      }

      if(type==="URBAN_MAIN" || type==="MDR") {
        for(const side of [-1,1]) {
          line(pts,side*(w+1),.15,[.45,.46,.44]);
          line(pts,side*(w+2),.65,[.52,.53,.50]);
        }
      }

      bridgeDetails(pts,w);
    };

    // --------------------------------------------------------
    // REGISTER ROAD
    // --------------------------------------------------------

    const addPath=(pts,type) => {
      if(!pts || pts.length<2) return null;

      const T=this.TYPES[type] || this.TYPES.ODR;

      prepareHeights(pts);

      pts.roadType=type;
      pts.roadName=T.name;
      pts.speedLimit=T.speed;
      pts.width=T.width;

      drawRoad(pts,type);

      this.paths.push(pts);
      this.all.push(...pts);

      return pts;
    };

    // --------------------------------------------------------
    // CONNECT TWO LOCATIONS
    // --------------------------------------------------------

    const connect=(a,b,type) => {
      const T=this.TYPES[type] || this.TYPES.ODR;

      const raw=findRoute(a,b,T.width);
      if(!raw) return null;

      const pts=smoothPath(raw,T.width);
      if(!pts) return null;

      return addPath(pts,type);
    };

    // --------------------------------------------------------
    // CITY ROADS
    // --------------------------------------------------------

    for(const t of towns) {
      // Main cross roads.
      const ew=[],ns=[];

      for(let k=-20;k<=20;k++) {
        ew.push([t.x+k*5,t.z]);
        ns.push([t.x,t.z+k*5]);
      }

      addPath(ew,"URBAN_MAIN");
      addPath(ns,"URBAN_MAIN");

      // Streets between building rows.
      for(const offset of [-39,-13,13,39]) {
        connect(
          {x:t.x-88,z:t.z+offset},
          {x:t.x+88,z:t.z+offset},
          "URBAN_LOCAL"
        );

        connect(
          {x:t.x+offset,z:t.z-88},
          {x:t.x+offset,z:t.z+88},
          "URBAN_LOCAL"
        );
      }
    }

    // --------------------------------------------------------
    // HIGHWAYS BETWEEN TOWNS
    // --------------------------------------------------------

    const used=new Set();

    towns.forEach((a,i) => {
      const nearest=towns
        .map((b,j)=>({
          b,j,
          d:Math.hypot(a.x-b.x,a.z-b.z)
        }))
        .filter(v=>v.j!==i)
        .sort((u,v)=>u.d-v.d)
        .slice(0,2);

      nearest.forEach((v,k) => {
        const key=Math.min(i,v.j)+"-"+Math.max(i,v.j);
        if(used.has(key)) return;
        used.add(key);

        const b=v.b;
        const type=k===0 ? "NH" : "SH";

        connect(
          {x:a.x,z:a.z},
          {x:b.x,z:b.z},
          type
        );
      });
    });

    // --------------------------------------------------------
    // EXPRESSWAY NETWORK
    // Connect the farthest town pairs when possible.
    // --------------------------------------------------------

    if(towns.length>=3) {
      const pairs=[];

      for(let i=0;i<towns.length;i++) {
        for(let j=i+1;j<towns.length;j++) {
          pairs.push({
            a:towns[i],
            b:towns[j],
            d:Math.hypot(
              towns[i].x-towns[j].x,
              towns[i].z-towns[j].z
            )
          });
        }
      }

      pairs.sort((a,b)=>b.d-a.d);

      const pair=pairs[0];

      if(pair && pair.d>260) {
        connect(
          {x:pair.a.x,z:pair.a.z},
          {x:pair.b.x,z:pair.b.z},
          "EXPRESSWAY"
        );
      }
    }

    // --------------------------------------------------------
    // POI ROADS: AIRPORT, ARMY BASE, FARMS, WATERFALLS
    // --------------------------------------------------------

    for(const p of (World.pois || [])) {
      if(!p.road || !towns.length) continue;

      const nearest=towns.reduce((best,t) =>
        Math.hypot(t.x-p.x,t.z-p.z) <
        Math.hypot(best.x-p.x,best.z-p.z) ? t : best
      );

      const start={
        x:p.rx!==undefined?p.rx:p.x,
        z:p.rz!==undefined?p.rz:p.z
      };

      let type="ODR";

      if(p.kind==="airport" || p.kind==="army") type="MDR";
      if(p.kind==="farm") type="VILLAGE";

      connect(
        start,
        {x:nearest.x,z:nearest.z},
        type
      );
    }

    // --------------------------------------------------------
    // FINISH
    // --------------------------------------------------------

    this.M=B.done();
  },

  draw() {
    Mesh.draw(this.M);
  }
};
