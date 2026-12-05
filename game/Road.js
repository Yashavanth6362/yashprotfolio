
// ============================================================
// EARTH EXPLORER - ADVANCED ROAD SYSTEM v3
// Highways | Expressways | Bridges | Flyovers | Viaducts
// Terrain routing | Building avoidance | Traffic height support
// Compatible with Vehicle.js paths: [[x,z], ...]
// ============================================================

const Road = {
  paths: [],
  all: [],
  M: null,
  spatial: new Map(),
  CELL: 32,
  stats: {},

  TYPES: {
    EXPRESSWAY: {name:"Expressway",width:7.2,speed:120},
    NH: {name:"National Highway",width:6.2,speed:100},
    SH: {name:"State Highway",width:5.2,speed:80},
    MDR: {name:"Major District Road",width:4.2,speed:65},
    ODR: {name:"Other District Road",width:3.4,speed:50},
    VILLAGE: {name:"Village Road",width:2.5,speed:30},
    URBAN_MAIN: {name:"Urban Main Road",width:5,speed:50},
    URBAN_LOCAL: {name:"Urban Local Road",width:2.35,speed:30},
    SERVICE: {name:"Service Road",width:2.7,speed:30}
  },

  PRIORITY: {
    EXPRESSWAY:5,
    NH:4,
    SH:3,
    MDR:2.5,
    URBAN_MAIN:2.4,
    ODR:2,
    SERVICE:1.4,
    VILLAGE:1,
    URBAN_LOCAL:1
  },

  clamp(v,a,b) {
    return Math.max(a,Math.min(b,v));
  },

  smooth(t) {
    t=this.clamp(t,0,1);
    return t*t*(3-2*t);
  },

  key(x,z) {
    return Math.floor(x/this.CELL)+","+
           Math.floor(z/this.CELL);
  },

  // ----------------------------------------------------------
  // PROJECT POINT ONTO A ROAD SEGMENT
  // ----------------------------------------------------------

  project(x,z,a,b) {
    const dx=b[0]-a[0];
    const dz=b[1]-a[1];
    const l2=dx*dx+dz*dz || 1;

    const t=this.clamp(
      ((x-a[0])*dx+(z-a[1])*dz)/l2,
      0,1
    );

    const px=a[0]+dx*t;
    const pz=a[1]+dz*t;

    const ya=a.roadY===undefined
      ? Elevation.h(a[0],a[1])
      : a.roadY;

    const yb=b.roadY===undefined
      ? Elevation.h(b[0],b[1])
      : b.roadY;

    return {
      t,x:px,z:pz,
      y:ya+(yb-ya)*t,
      d:Math.hypot(x-px,z-pz)
    };
  },

  // ----------------------------------------------------------
  // EXACT HEIGHT ON A PARTICULAR TRAFFIC PATH
  // ----------------------------------------------------------

  pathHeight(path,x,z,index) {
    if(!path || path.length<2) {
      return Elevation.h(x,z);
    }

    let best=null;
    let bd=Infinity;

    let lo=0;
    let hi=path.length-2;

    if(Number.isFinite(index)) {
      lo=Math.max(0,Math.floor(index)-8);
      hi=Math.min(path.length-2,Math.floor(index)+8);
    }

    for(let i=lo;i<=hi;i++) {
      const q=this.project(x,z,path[i],path[i+1]);

      if(q.d<bd) {
        bd=q.d;
        best=q;
      }
    }

    if(!best && (lo!==0 || hi!==path.length-2)) {
      return this.pathHeight(path,x,z);
    }

    return best && bd<40
      ? best.y
      : Elevation.h(x,z);
  },

  // ----------------------------------------------------------
  // SPATIAL ROAD INDEX
  // ----------------------------------------------------------

  _nearSegments(x,z,range=1) {
    const out=[];
    const cx=Math.floor(x/this.CELL);
    const cz=Math.floor(z/this.CELL);

    for(let ix=cx-range;ix<=cx+range;ix++) {
      for(let iz=cz-range;iz<=cz+range;iz++) {
        const a=this.spatial.get(ix+","+iz);
        if(a) for(const s of a) out.push(s);
      }
    }

    return out;
  },

  heightAt(x,z,previousY,path,index) {
    if(path) {
      return this.pathHeight(path,x,z,index);
    }

    const segs=this._nearSegments(x,z,1);
    let best=null;
    let score=Infinity;

    for(const s of segs) {
      const q=this.project(x,z,s.a,s.b);

      if(q.d>s.width+4) continue;

      if(
        Number.isFinite(previousY) &&
        Math.abs(q.y-previousY)>4.2
      ) continue;

      const vertical=Number.isFinite(previousY)
        ? Math.abs(q.y-previousY)*1.25
        : 0;

      const sc=q.d+vertical;

      if(sc<score) {
        score=sc;
        best=q;
      }
    }

    return best ? best.y : Elevation.h(x,z);
  },

  isRoadNear(x,z,pad=1.5,previousY) {
    const segs=this._nearSegments(x,z,1);

    for(const s of segs) {
      const q=this.project(x,z,s.a,s.b);

      if(
        Number.isFinite(previousY) &&
        Math.abs(q.y-previousY)>4.2
      ) continue;

      if(q.d<=s.width+pad) return true;
    }

    return false;
  },

  speedLimitFor(type) {
    return (this.TYPES[type] ||
      this.TYPES.URBAN_LOCAL).speed;
  },

  speedLimitAt(x,z) {
    const segs=this._nearSegments(x,z,1);
    let best=null;
    let bd=Infinity;

    for(const s of segs) {
      const q=this.project(x,z,s.a,s.b);

      if(q.d<bd) {
        bd=q.d;
        best=s.path;
      }
    }

    return best && bd<best.width+5
      ? best.speedLimit
      : 0;
  },

  near(x,z,r) {
    const segs=this._nearSegments(x,z,1);

    for(const s of segs) {
      if(this.project(x,z,s.a,s.b).d<r) {
        return true;
      }
    }

    return false;
  },

  _indexPath(path) {
    const cell=this.CELL;

    for(let i=0;i<path.length-1;i++) {
      const a=path[i];
      const b=path[i+1];

      const s={
        path,i,a,b,
        width:path.width
      };

      const pad=path.width+2;

      const x0=Math.floor(
        (Math.min(a[0],b[0])-pad)/cell
      );
      const x1=Math.floor(
        (Math.max(a[0],b[0])+pad)/cell
      );
      const z0=Math.floor(
        (Math.min(a[1],b[1])-pad)/cell
      );
      const z1=Math.floor(
        (Math.max(a[1],b[1])+pad)/cell
      );

      for(let x=x0;x<=x1;x++) {
        for(let z=z0;z<=z1;z++) {
          const k=x+","+z;
          let list=this.spatial.get(k);

          if(!list) {
            list=[];
            this.spatial.set(k,list);
          }

          list.push(s);
        }
      }
    }
  },

  // ==========================================================
  // BUILD ROAD NETWORK
  // ==========================================================

  build(towns,rng) {
    this.paths=[];
    this.all=[];
    this.spatial=new Map();
    this.stats={};

    const B=Mesh.B();
    const STEP=12;
    const DENSE=5;

    const parkOffsets=[
      [-65,-65],[65,-65],
      [-65,65],[65,65]
    ];

    // --------------------------------------------------------
    // BUILDING OBSTACLE SPATIAL BINS
    // --------------------------------------------------------

    const obstacleBins=new Map();

    const putObstacle=o=> {
      const cell=32;
      const extra=12;

      const x0=Math.floor(
        (o.x-o.hw-extra)/cell
      );
      const x1=Math.floor(
        (o.x+o.hw+extra)/cell
      );
      const z0=Math.floor(
        (o.z-o.hd-extra)/cell
      );
      const z1=Math.floor(
        (o.z+o.hd+extra)/cell
      );

      for(let ix=x0;ix<=x1;ix++) {
        for(let iz=z0;iz<=z1;iz++) {
          const k=ix+","+iz;
          let a=obstacleBins.get(k);

          if(!a) {
            a=[];
            obstacleBins.set(k,a);
          }

          a.push(o);
        }
      }
    };

    for(const b of (Building.boxes||[])) {
      putObstacle(b);
    }

    for(const p of (Building.pads||[])) {
      putObstacle({
        x:p[0],z:p[1],
        hw:11,hd:11
      });
    }

    for(const t of towns) {
      for(const [ox,oz] of parkOffsets) {
        putObstacle({
          x:t.x+ox,
          z:t.z+oz,
          hw:13,hd:13
        });
      }
    }

    // --------------------------------------------------------
    // COLLISION CHECK
    // --------------------------------------------------------

    const blocked=(x,z,pad=0,allowPoi=null)=> {
      const limit=Elevation.SIZE*.455;

      if(
        Math.abs(x)>limit ||
        Math.abs(z)>limit
      ) return true;

      const nearby=obstacleBins.get(
        this.key(x,z)
      ) || [];

      for(const b of nearby) {
        if(
          Math.abs(x-b.x)<b.hw+pad &&
          Math.abs(z-b.z)<b.hd+pad
        ) return true;
      }

      for(const p of (World.pois||[])) {
        if(p===allowPoi) {
          const inner=(p.r||40)*.72;

          if(
            Math.hypot(x-p.x,z-p.z)<inner
          ) return true;

          continue;
        }

        for(const c of (
          p.circles ||
          [{x:p.x,z:p.z,r:p.r||40}]
        )) {
          if(
            Math.hypot(x-c.x,z-c.z)<c.r+pad
          ) return true;
        }
      }

      return false;
    };

    // --------------------------------------------------------
    // WATER AND LAKE DETECTION
    // --------------------------------------------------------

    const waterInfo=(x,z)=> {
      for(const l of Elevation.lakes) {
        if(
          Math.hypot(x-l.x,z-l.z)<l.r*1.18
        ) {
          return {
            level:l.L,
            kind:"lake"
          };
        }
      }

      const h=Elevation.h(x,z);

      if(h < -1.5) {
        return {
          level:0,
          kind:"water"
        };
      }

      return null;
    };

    const terrainCost=(x,z)=> {
      const h=Elevation.h(x,z);
      const sl=Elevation.slope(x,z);

      let c=1+Math.max(0,sl-2)*.12;

      if(h < -1.5) c+=3.2;
      if(sl>7) c+=3;
      if(sl>10) c+=5;

      return c;
    };

    // --------------------------------------------------------
    // A* PRIORITY QUEUE
    // --------------------------------------------------------

    const heapPush=(h,n)=> {
      h.push(n);
      let i=h.length-1;

      while(i>0) {
        const p=(i-1)>>1;

        if(h[p].f<=h[i].f) break;

        [h[p],h[i]]=[h[i],h[p]];
        i=p;
      }
    };

    const heapPop=h=> {
      const top=h[0];
      const last=h.pop();

      if(h.length) {
        h[0]=last;
        let i=0;

        for(;;) {
          const a=i*2+1;
          const b=a+1;
          let m=i;

          if(a<h.length && h[a].f<h[m].f) m=a;
          if(b<h.length && h[b].f<h[m].f) m=b;
          if(m===i) break;

          [h[i],h[m]]=[h[m],h[i]];
          i=m;
        }
      }

      return top;
    };

    // --------------------------------------------------------
    // A* ROUTING
    // --------------------------------------------------------

    const findRoute=(start,end,width,allowPoi=null)=> {
      const sx=Math.round(start.x/STEP);
      const sz=Math.round(start.z/STEP);
      const ex=Math.round(end.x/STEP);
      const ez=Math.round(end.z/STEP);

      const key=(x,z)=>x+","+z;

      const sk=key(sx,sz);
      const ek=key(ex,ez);

      const open=[];
      const cost=new Map();
      const parent=new Map();
      const closed=new Set();

      const heuristic=(x,z)=>
        Math.hypot(ex-x,ez-z);

      cost.set(sk,0);

      heapPush(open,{
        x:sx,z:sz,g:0,
        f:heuristic(sx,sz)
      });

      const dirs=[
        [1,0],[-1,0],[0,1],[0,-1],
        [1,1],[1,-1],[-1,1],[-1,-1]
      ];

      let found=false;
      let iterations=0;

      while(
        open.length &&
        iterations++<26000
      ) {
        const cur=heapPop(open);
        const ck=key(cur.x,cur.z);

        if(closed.has(ck)) continue;
        closed.add(ck);

        if(ck===ek) {
          found=true;
          break;
        }

        const cx=cur.x*STEP;
        const cz=cur.z*STEP;
        const ch=Elevation.h(cx,cz);

        for(const [dx,dz] of dirs) {
          const nx=cur.x+dx;
          const nz=cur.z+dz;
          const nk=key(nx,nz);

          if(closed.has(nk)) continue;

          const x=nx*STEP;
          const z=nz*STEP;

          if(
            blocked(x,z,width*.78+.8,allowPoi)
          ) continue;

          const nh=Elevation.h(x,z);

          if(nh < -12) continue;

          const wet0=!!waterInfo(cx,cz);
          const wet1=!!waterInfo(x,z);

          // Avoid impossible steep road grades.
          if(
            !wet0 && !wet1 &&
            Math.abs(nh-ch)/STEP>.34
          ) continue;

          const diag=dx && dz ? 1.414 : 1;

          const ng=
            cur.g+diag*terrainCost(x,z);

          if(
            ng >= (cost.get(nk) ?? Infinity)
          ) continue;

          cost.set(nk,ng);
          parent.set(nk,ck);

          heapPush(open,{
            x:nx,z:nz,g:ng,
            f:ng+heuristic(nx,nz)
          });
        }
      }

      if(!found) return null;

      const raw=[];
      let k=ek;

      while(k!==sk) {
        const [x,z]=k.split(",").map(Number);

        raw.push([x*STEP,z*STEP]);

        k=parent.get(k);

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

    const smoothPath=(raw,width,allowPoi=null)=> {
      if(!raw || raw.length<2) return null;

      const clear=(a,b)=> {
        const len=Math.hypot(
          b[0]-a[0],
          b[1]-a[1]
        );

        const n=Math.max(1,Math.ceil(len/5));
        let prev=null;

        for(let i=0;i<=n;i++) {
          const t=i/n;

          const x=a[0]+(b[0]-a[0])*t;
          const z=a[1]+(b[1]-a[1])*t;

          if(
            i>0 &&
            blocked(x,z,width*.5+.65,allowPoi)
          ) return false;

          const h=Elevation.h(x,z);
          const wet=!!waterInfo(x,z);

          if(
            prev &&
            !wet &&
            !prev.wet &&
            Math.abs(h-prev.h)/5.1>.37
          ) return false;

          if(h < -12) return false;

          prev={h,wet};
        }

        return true;
      };

      const sparse=[raw[0]];
      let i=0;

      while(i<raw.length-1) {
        let j=raw.length-1;

        while(
          j>i+1 &&
          !clear(raw[i],raw[j])
        ) j--;

        sparse.push(raw[j]);
        i=j;
      }

      const dense=[sparse[0]];

      for(let k=0;k<sparse.length-1;k++) {
        const a=sparse[k];
        const b=sparse[k+1];

        const len=Math.hypot(
          b[0]-a[0],
          b[1]-a[1]
        );

        const n=Math.max(1,Math.ceil(len/DENSE));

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
    // CUMULATIVE DISTANCE
    // --------------------------------------------------------

    const cumulative=pts=> {
      const c=[0];

      for(let i=1;i<pts.length;i++) {
        c[i]=c[i-1]+Math.hypot(
          pts[i][0]-pts[i-1][0],
          pts[i][1]-pts[i-1][1]
        );
      }

      return c;
    };

    // --------------------------------------------------------
    // ROAD CROSSING DETECTION
    // --------------------------------------------------------

    const segmentIntersection=(a,b,c,d)=> {
      const rx=b[0]-a[0];
      const rz=b[1]-a[1];

      const sx=d[0]-c[0];
      const sz=d[1]-c[1];

      const den=rx*sz-rz*sx;

      if(Math.abs(den)<1e-5) return null;

      const qx=c[0]-a[0];
      const qz=c[1]-a[1];

      const t=(qx*sz-qz*sx)/den;
      const u=(qx*rz-qz*rx)/den;

      if(
        t<.02 || t>.98 ||
        u<.02 || u>.98
      ) return null;

      return {
        t,u,
        x:a[0]+rx*t,
        z:a[1]+rz*t
      };
    };

    const findCrossings=(pts,type)=> {
      const priority=this.PRIORITY[type]||1;
      const cum=cumulative(pts);
      const hits=[];

      if(priority<2.5) return hits;

      for(const old of this.paths) {
        if(
          (this.PRIORITY[old.roadType]||1)>=priority
        ) continue;

        for(let i=0;i<pts.length-1;i++) {
          const a=pts[i];
          const b=pts[i+1];

          for(let j=0;j<old.length-1;j++) {
            const c=old[j];
            const d=old[j+1];

            const hit=segmentIntersection(a,b,c,d);
            if(!hit) continue;

            // Keep intersections inside the town centre level.
            let townCore=false;

            for(const t of towns) {
              if(
                Math.hypot(
                  hit.x-t.x,
                  hit.z-t.z
                )<78
              ) {
                townCore=true;
                break;
              }
            }

            if(townCore) continue;

            const s=
              cum[i]+
              Math.hypot(
                b[0]-a[0],
                b[1]-a[1]
              )*hit.t;

            if(
              hits.some(v=>Math.abs(v.s-s)<48)
            ) continue;

            const ya=c.roadY ?? Elevation.h(c[0],c[1]);
            const yb=d.roadY ?? Elevation.h(d[0],d[1]);

            hits.push({
              s,
              lowerY:ya+(yb-ya)*hit.u
            });
          }
        }
      }

      return hits;
    };

    // --------------------------------------------------------
    // BRIDGE TYPE SELECTION
    // --------------------------------------------------------

    const bridgeTypeFor=span=> {
      if(span<18) return "CULVERT";
      if(span<58) return "GIRDER";
      if(span<112) return "ARCH";
      if(span<190) return "CABLE_STAYED";
      return "SUSPENSION";
    };

    // --------------------------------------------------------
    // ROAD VERTICAL PROFILE
    // Water bridges, approach ramps and flyovers.
    // --------------------------------------------------------

    const prepareProfile=(pts,type)=> {
      const cum=cumulative(pts);

      const ground=pts.map(p=>
        Elevation.h(p[0],p[1])
      );

      const ys=ground.slice();

      const wet=pts.map(p=>
        waterInfo(p[0],p[1])
      );

      let i=0;

      while(i<pts.length) {
        if(!wet[i]) {
          i++;
          continue;
        }

        const first=i;
        let level=-Infinity;

        while(i<pts.length && wet[i]) {
          level=Math.max(level,wet[i].level);
          i++;
        }

        const last=i-1;

        if(last-first<1) continue;

        const span=cum[last]-cum[first];

        const left=first>0
          ? ground[first-1]
          : ground[first];

        const right=last+1<ground.length
          ? ground[last+1]
          : ground[last];

        const deckA=Math.max(level+3.4,left+.65);
        const deckB=Math.max(level+3.4,right+.65);

        const kind=bridgeTypeFor(span);

        for(let j=first;j<=last;j++) {
          const t=span>0
            ? (cum[j]-cum[first])/span
            : 0;

          ys[j]=Math.max(
            level+3.4,
            deckA+(deckB-deckA)*t
          );

          pts[j].bridge=true;
          pts[j].bridgeType=kind;
        }

        // Long approach ramps.
        const rampA=Math.max(
          24,Math.abs(deckA-left)*11
        );

        for(
          let j=first-1;
          j>=0 && cum[first]-cum[j]<rampA;
          j--
        ) {
          const d=cum[first]-cum[j];
          const f=1-this.smooth(d/rampA);

          ys[j]=Math.max(
            ys[j],
            ground[j]+(deckA-ground[j])*f
          );

          if(f>.12) pts[j].bridgeApproach=true;
        }

        const rampB=Math.max(
          24,Math.abs(deckB-right)*11
        );

        for(
          let j=last+1;
          j<pts.length && cum[j]-cum[last]<rampB;
          j++
        ) {
          const d=cum[j]-cum[last];
          const f=1-this.smooth(d/rampB);

          ys[j]=Math.max(
            ys[j],
            ground[j]+(deckB-ground[j])*f
          );

          if(f>.12) pts[j].bridgeApproach=true;
        }
      }

      // Elevated crossing over a lower road.
      const crossings=findCrossings(pts,type);

      for(const hit of crossings) {
        const ramp=62;

        for(let j=0;j<pts.length;j++) {
          const dist=Math.abs(cum[j]-hit.s);
          if(dist>=ramp) continue;

          const f=1-this.smooth(dist/ramp);

          const target=Math.max(
            ys[j],
            hit.lowerY+6.6
          );

          ys[j]=Math.max(
            ys[j],
            ground[j]+(target-ground[j])*f
          );

          if(f>.08) pts[j].overpass=true;
        }
      }

      // Smooth small terrain noise.
      for(let pass=0;pass<2;pass++) {
        const next=ys.slice();

        for(let j=1;j<ys.length-1;j++) {
          if(pts[j].bridge || pts[j].overpass) continue;

          next[j]=
            ys[j]*.55+
            (ys[j-1]+ys[j+1])*.225;
        }

        for(let j=0;j<ys.length;j++) {
          ys[j]=next[j];
        }
      }

      for(let j=0;j<pts.length;j++) {
        pts[j].roadY=ys[j];

        const fill=ys[j]-ground[j];

        if(fill>5.5 && !pts[j].bridge) {
          pts[j].viaduct=true;
        }
      }
    };

    // --------------------------------------------------------
    // ROAD SURFACE
    // --------------------------------------------------------

    const surface=(pts,half,color,lift=0)=> {
      for(let i=0;i<pts.length-1;i++) {
        const a=pts[i];
        const b=pts[i+1];

        const dx=b[0]-a[0];
        const dz=b[1]-a[1];
        const len=Math.hypot(dx,dz)||1;

        const ux=-dz/len;
        const uz=dx/len;

        const raised=
          a.bridge||b.bridge||
          a.overpass||b.overpass||
          a.viaduct||b.viaduct;

        const vertex=(p,side)=> {
          const x=p[0]+ux*half*side;
          const z=p[1]+uz*half*side;

          let y=p.roadY+lift;

          if(!raised) {
            const centre=Elevation.h(p[0],p[1]);

            y+=this.clamp(
              Elevation.h(x,z)-centre,
              -.42,.42
            );
          }

          return [x,y,z];
        };

        B.quad(
          vertex(a,1),
          vertex(a,-1),
          vertex(b,-1),
          vertex(b,1),
          color,
          [a[0],a.roadY-1,a[1]]
        );
      }
    };

    // --------------------------------------------------------
    // ROAD LINES
    // --------------------------------------------------------

    const line=(pts,offset,half,color,dashed=false)=> {
      for(let i=0;i<pts.length-1;i++) {
        const a=pts[i];
        const b=pts[i+1];

        const dx=b[0]-a[0];
        const dz=b[1]-a[1];

        const len=Math.hypot(dx,dz)||1;

        const ux=-dz/len;
        const uz=dx/len;

        const draw=(from,to)=> {
          const ax=a[0]+dx*from+ux*offset;
          const az=a[1]+dz*from+uz*offset;

          const bx=a[0]+dx*to+ux*offset;
          const bz=a[1]+dz*to+uz*offset;

          const ya=
            a.roadY+(b.roadY-a.roadY)*from+.10;

          const yb=
            a.roadY+(b.roadY-a.roadY)*to+.10;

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
          for(let d=0;d<len;d+=12) {
            draw(
              d/len,
              Math.min(1,(d+5.5)/len)
            );
          }
        } else {
          draw(0,1);
        }
      }
    };

    // --------------------------------------------------------
    // BRIDGE GEOMETRY HELPERS
    // --------------------------------------------------------

    const frameAt=(pts,i)=> {
      const a=pts[Math.max(0,i-1)];
      const b=pts[Math.min(pts.length-1,i+1)];

      const dx=b[0]-a[0];
      const dz=b[1]-a[1];
      const l=Math.hypot(dx,dz)||1;

      return {
        tx:dx/l,
        tz:dz/l,
        nx:-dz/l,
        nz:dx/l
      };
    };

    const sampleAt=(pts,first,last,t)=> {
      const ix=first+(last-first)*t;

      const i=Math.min(
        last-1,
        Math.max(first,Math.floor(ix))
      );

      const f=ix-i;

      const a=pts[i];
      const b=pts[i+1];

      return {
        x:a[0]+(b[0]-a[0])*f,
        z:a[1]+(b[1]-a[1])*f,
        y:a.roadY+(b.roadY-a.roadY)*f,
        i
      };
    };

    // --------------------------------------------------------
    // BRIDGE PIERS / COLUMNS / FOOTINGS
    // --------------------------------------------------------

    const pier=(pts,i,width)=> {
      const p=pts[i];
      const fr=frameAt(pts,i);
      const deck=p.roadY;

      for(const s of [-.52,.52]) {
        const x=p[0]+fr.nx*width*s;
        const z=p[1]+fr.nz*width*s;

        const ground=Elevation.h(x,z);

        if(deck-ground<2.2) continue;

        const r=Math.max(
          .38,
          Math.min(.78,width*.075)
        );

        // Concrete foundation.
        B.cyl(
          [x,ground-.25,z],
          [x,ground+.55,z],
          r*1.85,8,[.43,.45,.46]
        );

        // Main column.
        B.cyl(
          [x,ground+.45,z],
          [x,deck-.95,z],
          r,9,[.56,.57,.57]
        );

        // Bearing cap.
        B.cyl(
          [x,deck-1.05,z],
          [x,deck-.55,z],
          r*1.55,9,[.47,.49,.50]
        );
      }

      // Crosshead beam.
      const lx=p[0]-fr.nx*width*.72;
      const lz=p[1]-fr.nz*width*.72;

      const rx=p[0]+fr.nx*width*.72;
      const rz=p[1]+fr.nz*width*.72;

      B.cyl(
        [lx,deck-.72,lz],
        [rx,deck-.72,rz],
        .48,9,[.48,.50,.51]
      );
    };

    // --------------------------------------------------------
    // BRIDGE RAILINGS
    // --------------------------------------------------------

    const bridgeRails=(pts,first,last,width)=> {
      for(let i=first;i<last;i++) {
        const a=pts[i];
        const b=pts[i+1];

        const fr=frameAt(pts,i);

        for(const side of [-1,1]) {
          const ox=fr.nx*(width+.35)*side;
          const oz=fr.nz*(width+.35)*side;

          B.quad(
            [a[0]+ox,a.roadY+.10,a[1]+oz],
            [a[0]+ox,a.roadY+1.05,a[1]+oz],
            [b[0]+ox,b.roadY+1.05,b[1]+oz],
            [b[0]+ox,b.roadY+.10,b[1]+oz],
            [.39,.43,.45],
            [a[0],a.roadY,a[1]]
          );

          B.cyl(
            [a[0]+ox,a.roadY+1.05,a[1]+oz],
            [b[0]+ox,b.roadY+1.05,b[1]+oz],
            .09,6,[.68,.70,.71],.09,false
          );
        }
      }
    };

    // --------------------------------------------------------
    // GIRDER BEAMS
    // --------------------------------------------------------

    const girderBeams=(pts,first,last,width)=> {
      for(const side of [-1,1]) {
        for(let i=first;i<last;i++) {
          const a=pts[i];
          const b=pts[i+1];

          const fa=frameAt(pts,i);
          const fb=frameAt(pts,i+1);

          const ax=a[0]+fa.nx*width*.78*side;
          const az=a[1]+fa.nz*width*.78*side;

          const bx=b[0]+fb.nx*width*.78*side;
          const bz=b[1]+fb.nz*width*.78*side;

          B.cyl(
            [ax,a.roadY-.78,az],
            [bx,b.roadY-.78,bz],
            .34,7,[.34,.37,.39],.34,false
          );
        }
      }
    };

    // --------------------------------------------------------
    // ARCH BRIDGE
    // --------------------------------------------------------

    const archStructure=(pts,first,last,width)=> {
      const steps=28;

      for(const side of [-1,1]) {
        let prev=null;

        for(let k=0;k<=steps;k++) {
          const t=k/steps;
          const p=sampleAt(pts,first,last,t);
          const fr=frameAt(pts,p.i);

          const x=p.x+fr.nx*width*.72*side;
          const z=p.z+fr.nz*width*.72*side;

          const y=p.y-7+6*Math.sin(Math.PI*t);
          const cur=[x,y,z];

          if(prev) {
            B.cyl(
              prev,cur,.34,8,
              [.55,.56,.57],.34,false
            );
          }

          prev=cur;
        }

        // Arch hangers.
        for(let k=2;k<steps;k+=3) {
          const t=k/steps;
          const p=sampleAt(pts,first,last,t);
          const fr=frameAt(pts,p.i);

          const x=p.x+fr.nx*width*.72*side;
          const z=p.z+fr.nz*width*.72*side;

          const archY=
            p.y-7+6*Math.sin(Math.PI*t);

          B.cyl(
            [x,archY,z],
            [x,p.y-.35,z],
            .12,6,[.62,.63,.64],.12,false
          );
        }
      }

      pier(pts,first,width);
      pier(pts,last,width);
    };

    // --------------------------------------------------------
    // CABLE-STAYED BRIDGE
    // --------------------------------------------------------

    const cableStayed=(pts,first,last,width)=> {
      const towerIndices=[
        Math.floor(first+(last-first)*.30),
        Math.floor(first+(last-first)*.70)
      ];

      for(const ti of towerIndices) {
        const p=pts[ti];
        const fr=frameAt(pts,ti);
        const top=p.roadY+17;
        const tops=[];

        for(const side of [-1,1]) {
          const x=p[0]+fr.nx*width*.67*side;
          const z=p[1]+fr.nz*width*.67*side;

          B.cyl(
            [x,p.roadY-.5,z],
            [x,top,z],
            .42,8,[.52,.54,.56]
          );

          tops.push([x,top,z]);
        }

        B.cyl(
          tops[0],tops[1],
          .38,8,[.48,.50,.52]
        );

        // Cable stays.
        for(const side of [-1,1]) {
          const pylon=tops[side===1?1:0];

          for(let d=-5;d<=5;d++) {
            if(!d) continue;

            const ai=ti+d*2;

            if(ai<first || ai>last) continue;

            const a=pts[ai];
            const af=frameAt(pts,ai);

            const ax=a[0]+af.nx*width*.72*side;
            const az=a[1]+af.nz*width*.72*side;

            B.cyl(
              pylon,
              [ax,a.roadY+.15,az],
              .065,5,[.72,.73,.74],.035,false
            );
          }
        }

        pier(pts,ti,width);
      }

      girderBeams(pts,first,last,width);
    };

    // --------------------------------------------------------
    // SUSPENSION BRIDGE
    // --------------------------------------------------------

    const suspension=(pts,first,last,width)=> {
      const towers=[
        Math.floor(first+(last-first)*.23),
        Math.floor(first+(last-first)*.77)
      ];

      for(const side of [-1,1]) {
        let prev=null;

        for(let k=0;k<=36;k++) {
          const t=k/36;
          const p=sampleAt(pts,first,last,t);
          const fr=frameAt(pts,p.i);

          const x=p.x+fr.nx*width*.75*side;
          const z=p.z+fr.nz*width*.75*side;

          const sag=
            12+11*Math.pow(
              this.clamp(Math.abs(t-.5)/.27,0,1),
              2
            );

          const y=p.y+sag;
          const cur=[x,y,z];

          if(prev) {
            B.cyl(
              prev,cur,.13,7,
              [.48,.50,.53],.13,false
            );
          }

          prev=cur;

          if(k%2===0) {
            B.cyl(
              [x,y,z],
              [x,p.y+.55,z],
              .055,5,[.78,.79,.80],.035,false
            );
          }
        }

        // Main bridge towers.
        for(const ti of towers) {
          const p=pts[ti];
          const fr=frameAt(pts,ti);

          const x=p[0]+fr.nx*width*.75*side;
          const z=p[1]+fr.nz*width*.75*side;

          B.cyl(
            [x,p.roadY-.5,z],
            [x,p.roadY+23,z],
            .55,9,[.48,.50,.52]
          );
        }
      }

      for(const ti of towers) {
        const p=pts[ti];
        const fr=frameAt(pts,ti);
        const y=p.roadY+22;

        B.cyl(
          [
            p[0]-fr.nx*width*.75,
            y,
            p[1]-fr.nz*width*.75
          ],
          [
            p[0]+fr.nx*width*.75,
            y,
            p[1]+fr.nz*width*.75
          ],
          .5,9,[.45,.47,.49]
        );

        pier(pts,ti,width);
      }
    };

    // --------------------------------------------------------
    // VIADUCT / ELEVATED ROAD COLUMNS
    // --------------------------------------------------------

    const viaductStructure=(
      pts,first,last,width,spacing=20
    )=> {
      let lastD=-Infinity;

      for(let i=first+1;i<last;i++) {
        const d=i-first;

        if(d*DENSE<lastD+spacing) continue;

        if(
          pts[i].roadY-
          Elevation.h(pts[i][0],pts[i][1])<3
        ) continue;

        pier(pts,i,width);
        lastD=d*DENSE;
      }

      girderBeams(pts,first,last,width);
    };

    // --------------------------------------------------------
    // GROUP BRIDGE STRUCTURES
    // --------------------------------------------------------

    const structureGroups=(pts,width)=> {
      let i=0;

      const active=p=>
        p.bridge||p.overpass||p.viaduct;

      while(i<pts.length) {
        if(!active(pts[i])) {
          i++;
          continue;
        }

        const first=i;

        while(
          i<pts.length &&
          active(pts[i])
        ) i++;

        const last=Math.min(pts.length-1,i-1);

        if(last<=first) {
          i=first+1;
          continue;
        }

        const sample=pts[
          Math.min(last,first+1)
        ];

        const kind=
          sample.bridgeType ||
          (sample.overpass
            ? "OVERPASS"
            : sample.viaduct
              ? "VIADUCT"
              : "GIRDER");

        bridgeRails(pts,first,last,width);

        if(kind==="ARCH") {
          archStructure(pts,first,last,width);
        } else if(kind==="CABLE_STAYED") {
          cableStayed(pts,first,last,width);
        } else if(kind==="SUSPENSION") {
          suspension(pts,first,last,width);
        } else {
          viaductStructure(
            pts,first,last,width,
            kind==="CULVERT"?35:22
          );
        }
      }
    };

    // --------------------------------------------------------
    // ROAD DRAWING
    // --------------------------------------------------------

    const drawRoad=(pts,type)=> {
      const T=this.TYPES[type]||this.TYPES.ODR;
      const w=T.width;

      // Shoulder and asphalt.
      surface(pts,w+1,[.27,.28,.28],-.035);
      surface(pts,w,[.105,.115,.125],.035);

      // Edge lines.
      line(pts,w-.30,.075,[.94,.94,.90]);
      line(pts,-w+.30,.075,[.94,.94,.90]);

      if(type==="EXPRESSWAY") {
        surface(pts,.34,[.42,.44,.43],.075);

        line(pts,.55,.075,[1,.79,.12]);
        line(pts,-.55,.075,[1,.79,.12]);

        line(
          pts,w*.48,.065,
          [.94,.94,.90],true
        );

        line(
          pts,-w*.48,.065,
          [.94,.94,.90],true
        );

      } else if(type==="NH" || type==="SH") {
        line(pts,.18,.075,[1,.78,.12]);
        line(pts,-.18,.075,[1,.78,.12]);

      } else {
        line(pts,0,.07,[.92,.91,.82],true);
      }

      // Urban sidewalks.
      if(
        type==="URBAN_MAIN" ||
        type==="MDR"
      ) {
        for(const side of [-1,1]) {
          line(
            pts,side*(w+1),.14,
            [.48,.49,.47]
          );

          line(
            pts,side*(w+1.85),.62,
            [.56,.57,.54]
          );
        }
      }

      structureGroups(pts,w);
    };

    // --------------------------------------------------------
    // ADD ROAD PATH
    // --------------------------------------------------------

    const addPath=(pts,type)=> {
      if(!pts || pts.length<2) return null;

      const T=this.TYPES[type]||this.TYPES.ODR;

      prepareProfile(pts,type);

      pts.roadType=type;
      pts.roadName=T.name;
      pts.speedLimit=T.speed;
      pts.width=T.width;

      drawRoad(pts,type);

      this.paths.push(pts);

      for(const p of pts) {
        this.all.push(p);
      }

      this._indexPath(pts);

      return pts;
    };

    // --------------------------------------------------------
    // CONNECT LOCATIONS
    // --------------------------------------------------------

    const connect=(a,b,type,allowPoi=null)=> {
      const T=this.TYPES[type]||this.TYPES.ODR;

      const raw=findRoute(
        a,b,T.width,allowPoi
      );

      if(!raw) return null;

      const pts=smoothPath(
        raw,T.width,allowPoi
      );

      return pts ? addPath(pts,type) : null;
    };

    // --------------------------------------------------------
    // TOWN ROAD NETWORK
    // --------------------------------------------------------

    for(const t of towns) {
      connect(
        {x:t.x-100,z:t.z},
        {x:t.x+100,z:t.z},
        "URBAN_MAIN"
      );

      connect(
        {x:t.x,z:t.z-100},
        {x:t.x,z:t.z+100},
        "URBAN_MAIN"
      );

      for(const offset of [-39,-13,13,39]) {
        connect(
          {x:t.x-90,z:t.z+offset},
          {x:t.x+90,z:t.z+offset},
          "URBAN_LOCAL"
        );

        connect(
          {x:t.x+offset,z:t.z-90},
          {x:t.x+offset,z:t.z+90},
          "URBAN_LOCAL"
        );
      }
    }

    // --------------------------------------------------------
    // NATIONAL AND STATE HIGHWAYS
    // --------------------------------------------------------

    const used=new Set();

    towns.forEach((a,i)=> {
      const nearest=towns
        .map((b,j)=>({
          b,j,
          d:Math.hypot(
            a.x-b.x,
            a.z-b.z
          )
        }))
        .filter(v=>v.j!==i)
        .sort((u,v)=>u.d-v.d)
        .slice(0,2);

      nearest.forEach((v,k)=> {
        const id=
          Math.min(i,v.j)+"-"+
          Math.max(i,v.j);

        if(used.has(id)) return;

        used.add(id);

        connect(
          {x:a.x,z:a.z},
          {x:v.b.x,z:v.b.z},
          k===0?"NH":"SH"
        );
      });
    });

    // --------------------------------------------------------
    // EXPRESSWAY SPINE
    // --------------------------------------------------------

    if(towns.length>=3) {
      let pair=null;

      for(let i=0;i<towns.length;i++) {
        for(let j=i+1;j<towns.length;j++) {
          const d=Math.hypot(
            towns[i].x-towns[j].x,
            towns[i].z-towns[j].z
          );

          if(!pair || d>pair.d) {
            pair={
              a:towns[i],
              b:towns[j],
              d
            };
          }
        }
      }

      if(pair && pair.d>260) {
        connect(
          {x:pair.a.x,z:pair.a.z},
          {x:pair.b.x,z:pair.b.z},
          "EXPRESSWAY"
        );
      }
    }

    // --------------------------------------------------------
    // AIRPORT / ARMY / FARM ACCESS ROADS
    // --------------------------------------------------------

    for(const p of (World.pois||[])) {
      if(!p.road || !towns.length) continue;

      const nearest=World.nearestTown(p.x,p.z);
      if(!nearest) continue;

      let gate;

      if(p.kind==="airport") {
        gate={
          x:p.rx!==undefined?p.rx:p.x,
          z:p.rz!==undefined?p.rz:p.z+65
        };
      } else if(
        p.kind==="army" ||
        p.kind==="farm"
      ) {
        gate={
          x:p.x,
          z:p.z+68
        };
      } else {
        gate={
          x:p.rx!==undefined?p.rx:p.x,
          z:p.rz!==undefined?p.rz:p.z
        };
      }

      const roadType=
        p.kind==="airport" || p.kind==="army"
          ? "MDR"
          : p.kind==="farm"
            ? "VILLAGE"
            : "ODR";

      connect(
        gate,
        {x:nearest.x,z:nearest.z},
        roadType,
        p
      );
    }

    // --------------------------------------------------------
    // ROAD STATISTICS
    // --------------------------------------------------------

    this.stats={
      total:this.paths.length,

      expressways:this.paths.filter(
        p=>p.roadType==="EXPRESSWAY"
      ).length,

      highways:this.paths.filter(
        p=>p.roadType==="NH" ||
           p.roadType==="SH"
      ).length,

      district:this.paths.filter(
        p=>p.roadType==="MDR" ||
           p.roadType==="ODR"
      ).length,

      bridges:this.paths.reduce(
        (n,p)=>n+(p.some(q=>q.bridge)?1:0),0
      ),

      overpasses:this.paths.reduce(
        (n,p)=>n+(p.some(q=>q.overpass)?1:0),0
      ),

      viaducts:this.paths.reduce(
        (n,p)=>n+(p.some(q=>q.viaduct)?1:0),0
      )
    };

    this.M=B.done();
  },

  draw() {
    Mesh.draw(this.M);
  }
};
