
// ============================================================
// EARTH EXPLORER - ROAD SYSTEM v4
// Road classes | Terrain routing | Bridges | Flyovers
// Viaducts | Structural supports | Traffic height queries
// Compatible with Mesh.B() and Vehicle path arrays
// ============================================================

const Road = {
  paths: [],
  all: [],
  M: null,
  spatial: new Map(),
  CELL: 40,
  stats: {},

  TYPES: {
    EXPRESSWAY:  { name:"Expressway", width:7.2, speed:120 },
    NH:          { name:"National Highway", width:6.2, speed:100 },
    SH:          { name:"State Highway", width:5.2, speed:80 },
    MDR:         { name:"Major District Road", width:4.2, speed:65 },
    ODR:         { name:"Other District Road", width:3.4, speed:50 },
    VILLAGE:     { name:"Village Road", width:2.5, speed:30 },
    URBAN_MAIN:  { name:"Urban Main Road", width:5.0, speed:50 },
    URBAN_LOCAL: { name:"Urban Local Road", width:2.35, speed:30 },
    SERVICE:     { name:"Service Road", width:2.7, speed:30 }
  },

  PRIORITY: {
    EXPRESSWAY:5, NH:4, SH:3, MDR:2.5,
    URBAN_MAIN:2.4, ODR:2, SERVICE:1.4,
    VILLAGE:1, URBAN_LOCAL:1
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

  // Closest point and interpolated deck height on a segment.
  project(x,z,a,b) {
    const dx=b[0]-a[0], dz=b[1]-a[1];
    const den=dx*dx+dz*dz || 1;

    const t=this.clamp(
      ((x-a[0])*dx+(z-a[1])*dz)/den,
      0,1
    );

    const px=a[0]+dx*t;
    const pz=a[1]+dz*t;

    const ya=Number.isFinite(a.roadY)
      ? a.roadY
      : Elevation.h(a[0],a[1]);

    const yb=Number.isFinite(b.roadY)
      ? b.roadY
      : Elevation.h(b[0],b[1]);

    return {
      t,x:px,z:pz,
      y:ya+(yb-ya)*t,
      d:Math.hypot(x-px,z-pz)
    };
  },

  pathHeight(path,x,z,index) {
    if(!path || path.length<2) {
      return Elevation.h(x,z);
    }

    let best=null,bd=Infinity;
    let lo=0,hi=path.length-2;

    if(Number.isFinite(index)) {
      lo=Math.max(0,Math.floor(index)-10);
      hi=Math.min(path.length-2,Math.floor(index)+10);
    }

    for(let i=lo;i<=hi;i++) {
      const q=this.project(
        x,z,path[i],path[i+1]
      );

      if(q.d<bd) {
        bd=q.d;
        best=q;
      }
    }

    if(!best && (lo!==0 || hi!==path.length-2)) {
      return this.pathHeight(path,x,z);
    }

    return best && bd<45
      ? best.y
      : Elevation.h(x,z);
  },

  _nearSegments(x,z,range=1) {
    const out=[];
    const cx=Math.floor(x/this.CELL);
    const cz=Math.floor(z/this.CELL);
    const r=Math.max(1,Math.ceil(range));

    for(let ix=cx-r;ix<=cx+r;ix++) {
      for(let iz=cz-r;iz<=cz+r;iz++) {
        const a=this.spatial.get(ix+","+iz);
        if(a) for(const s of a) out.push(s);
      }
    }

    return out;
  },

  // Correct elevation selection at stacked roads.
  heightAt(x,z,previousY,path,index) {
    if(path) {
      return this.pathHeight(path,x,z,index);
    }

    const segs=this._nearSegments(x,z,1);
    let best=null;
    let score=Infinity;

    for(const s of segs) {
      const q=this.project(x,z,s.a,s.b);

      if(q.d>s.width+5) continue;

      const vertical=Number.isFinite(previousY)
        ? Math.abs(q.y-previousY)
        : 0;

      if(
        Number.isFinite(previousY) &&
        vertical>5.5
      ) continue;

      const value=q.d+vertical*1.6;

      if(value<score) {
        score=value;
        best=q;
      }
    }

    return best?best.y:Elevation.h(x,z);
  },

  isRoadNear(x,z,pad=1.5,previousY) {
    for(const s of this._nearSegments(x,z,1)) {
      const q=this.project(x,z,s.a,s.b);

      if(q.d>s.width+pad) continue;

      if(
        Number.isFinite(previousY) &&
        Math.abs(q.y-previousY)>5.5
      ) continue;

      return true;
    }

    return false;
  },

  speedLimitFor(type) {
    return (this.TYPES[type] ||
      this.TYPES.URBAN_LOCAL).speed;
  },

  speedLimitAt(x,z) {
    let best=null,bd=Infinity;

    for(const s of this._nearSegments(x,z,1)) {
      const q=this.project(x,z,s.a,s.b);

      if(q.d<bd && q.d<=s.width+5) {
        bd=q.d;
        best=s.path;
      }
    }

    return best?best.speedLimit:0;
  },

  near(x,z,r) {
    for(const s of this._nearSegments(
      x,z,Math.ceil(r/this.CELL)+1
    )) {
      if(this.project(x,z,s.a,s.b).d<=r) {
        return true;
      }
    }

    return false;
  },

  _indexPath(path) {
    for(let i=0;i<path.length-1;i++) {
      const a=path[i],b=path[i+1];

      const seg={
        path,i,a,b,
        width:path.width
      };

      const pad=path.width+3;

      const x0=Math.floor(
        (Math.min(a[0],b[0])-pad)/this.CELL
      );

      const x1=Math.floor(
        (Math.max(a[0],b[0])+pad)/this.CELL
      );

      const z0=Math.floor(
        (Math.min(a[1],b[1])-pad)/this.CELL
      );

      const z1=Math.floor(
        (Math.max(a[1],b[1])+pad)/this.CELL
      );

      for(let x=x0;x<=x1;x++) {
        for(let z=z0;z<=z1;z++) {
          const k=x+","+z;
          let list=this.spatial.get(k);

          if(!list) {
            list=[];
            this.spatial.set(k,list);
          }

          list.push(seg);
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
    const GRID=12;
    const SAMPLE=4.5;

    // --------------------------------------------------------
    // BUILDING AND PARK OBSTACLES
    // --------------------------------------------------------

    const obstacles=new Map();

    const putObstacle=o=>{
      const c=this.CELL;
      const pad=14;

      const x0=Math.floor(
        (o.x-o.hw-pad)/c
      );

      const x1=Math.floor(
        (o.x+o.hw+pad)/c
      );

      const z0=Math.floor(
        (o.z-o.hd-pad)/c
      );

      const z1=Math.floor(
        (o.z+o.hd+pad)/c
      );

      for(let x=x0;x<=x1;x++) {
        for(let z=z0;z<=z1;z++) {
          const k=x+","+z;
          let a=obstacles.get(k);

          if(!a) {
            a=[];
            obstacles.set(k,a);
          }

          a.push(o);
        }
      }
    };

    for(const b of (Building.boxes||[])) {
      if(Number.isFinite(b.x)&&Number.isFinite(b.z)) {
        putObstacle(b);
      }
    }

    for(const p of (Building.pads||[])) {
      if(p&&Number.isFinite(p[0])) {
        putObstacle({
          x:p[0],z:p[1],
          hw:12,hd:12
        });
      }
    }

    for(const t of towns) {
      for(const [ox,oz] of [
        [-65,-65],[65,-65],
        [-65,65],[65,65]
      ]) {
        putObstacle({
          x:t.x+ox,
          z:t.z+oz,
          hw:13,hd:13
        });
      }
    }

    const blocked=(x,z,pad=0,allowedPoi=null)=> {
      const lim=Elevation.SIZE*.455;

      if(
        Math.abs(x)>lim ||
        Math.abs(z)>lim
      ) return true;

      const list=obstacles.get(
        this.key(x,z)
      )||[];

      for(const b of list) {
        if(
          Math.abs(x-b.x)<b.hw+pad &&
          Math.abs(z-b.z)<b.hd+pad
        ) return true;
      }

      for(const p of (World.pois||[])) {
        if(p===allowedPoi) {
          if(
            Math.hypot(x-p.x,z-p.z)<
            (p.r||35)*.65
          ) return true;

          continue;
        }

        const circles=p.circles||
          [{x:p.x,z:p.z,r:p.r||35}];

        for(const c of circles) {
          if(
            Math.hypot(x-c.x,z-c.z)<
            c.r+pad
          ) return true;
        }
      }

      return false;
    };

    // --------------------------------------------------------
    // WATER DETECTION
    // --------------------------------------------------------

    const waterAt=(x,z)=> {
      for(const l of Elevation.lakes) {
        if(
          Math.hypot(x-l.x,z-l.z)<
          l.r*1.16
        ) {
          return {
            level:l.L,
            kind:"lake"
          };
        }
      }

      return Elevation.h(x,z)<-1.5
        ? {level:0,kind:"sea"}
        : null;
    };

    const terrainCost=(x,z)=> {
      const slope=Elevation.slope(x,z);

      return 1+
        Math.max(0,slope-2)*.18+
        (slope>8?2.5:0);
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
    // TERRAIN-AWARE ROUTING
    // --------------------------------------------------------

    const findRoute=(start,end,width,allowedPoi)=> {
      const sx=Math.round(start.x/GRID);
      const sz=Math.round(start.z/GRID);
      const ex=Math.round(end.x/GRID);
      const ez=Math.round(end.z/GRID);

      const key=(x,z)=>x+","+z;
      const sk=key(sx,sz);
      const ek=key(ex,ez);

      const open=[];
      const costs=new Map();
      const parent=new Map();
      const closed=new Set();

      const heuristic=(x,z)=>
        Math.hypot(ex-x,ez-z);

      costs.set(sk,0);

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
        iterations++<22000
      ) {
        const cur=heapPop(open);
        const ck=key(cur.x,cur.z);

        if(closed.has(ck)) continue;

        closed.add(ck);

        if(ck===ek) {
          found=true;
          break;
        }

        const cx=cur.x*GRID;
        const cz=cur.z*GRID;
        const ch=Elevation.h(cx,cz);
        const wet0=!!waterAt(cx,cz);

        for(const [dx,dz] of dirs) {
          const nx=cur.x+dx;
          const nz=cur.z+dz;
          const nk=key(nx,nz);

          if(closed.has(nk)) continue;

          const x=nx*GRID;
          const z=nz*GRID;

          if(
            blocked(x,z,width*.55+.65,allowedPoi)
          ) continue;

          const nh=Elevation.h(x,z);
          const wet1=!!waterAt(x,z);

          if(nh < -15) continue;

          if(
            !wet0 &&
            !wet1 &&
            Math.abs(nh-ch)/GRID>.42
          ) continue;

          const diag=dx&&dz?1.414:1;

          const ng=
            cur.g+
            diag*terrainCost(x,z)+
            (wet1?1.8:0);

          if(
            ng>=(costs.get(nk)??Infinity)
          ) continue;

          costs.set(nk,ng);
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

        raw.push([x*GRID,z*GRID]);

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

    const smoothPath=(raw,width,allowedPoi)=> {
      if(!raw||raw.length<2) return null;

      const clear=(a,b)=> {
        const len=Math.hypot(
          b[0]-a[0],
          b[1]-a[1]
        );

        const n=Math.max(1,Math.ceil(len/4));
        let prev=null;

        for(let i=0;i<=n;i++) {
          const t=i/n;

          const x=a[0]+(b[0]-a[0])*t;
          const z=a[1]+(b[1]-a[1])*t;

          if(
            i>0 &&
            blocked(x,z,width*.5+.55,allowedPoi)
          ) return false;

          const h=Elevation.h(x,z);
          const wet=!!waterAt(x,z);

          if(
            prev &&
            !wet &&
            !prev.wet &&
            Math.abs(h-prev.h)/4>.48
          ) return false;

          if(h < -15) return false;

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

        const n=Math.max(
          1,
          Math.ceil(
            Math.hypot(
              b[0]-a[0],
              b[1]-a[1]
            )/SAMPLE
          )
        );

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

    const cumulative=pts=> {
      const d=[0];

      for(let i=1;i<pts.length;i++) {
        d[i]=d[i-1]+Math.hypot(
          pts[i][0]-pts[i-1][0],
          pts[i][1]-pts[i-1][1]
        );
      }

      return d;
    };

    // --------------------------------------------------------
    // ROAD INTERSECTION DETECTION
    // --------------------------------------------------------

    const intersection=(a,b,c,d)=> {
      const rx=b[0]-a[0];
      const rz=b[1]-a[1];
      const sx=d[0]-c[0];
      const sz=d[1]-c[1];

      const den=rx*sz-rz*sx;

      if(Math.abs(den)<1e-6) return null;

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

    const crossingsFor=(pts,type)=> {
      const priority=this.PRIORITY[type]||1;
      const cum=cumulative(pts);
      const hits=[];

      if(priority<2.5) return hits;

      for(const old of this.paths) {
        if(
          (this.PRIORITY[old.roadType]||1)>=priority
        ) continue;

        for(let i=0;i<pts.length-1;i++) {
          for(let j=0;j<old.length-1;j++) {
            const h=intersection(
              pts[i],pts[i+1],
              old[j],old[j+1]
            );

            if(!h) continue;

            if(towns.some(t=>
              Math.hypot(h.x-t.x,h.z-t.z)<72
            )) continue;

            const s=
              cum[i]+
              Math.hypot(
                pts[i+1][0]-pts[i][0],
                pts[i+1][1]-pts[i][1]
              )*h.t;

            if(
              hits.some(v=>Math.abs(v.s-s)<55)
            ) continue;

            const y0=Number.isFinite(old[j].roadY)
              ? old[j].roadY
              : Elevation.h(old[j][0],old[j][1]);

            const y1=Number.isFinite(old[j+1].roadY)
              ? old[j+1].roadY
              : Elevation.h(old[j+1][0],old[j+1][1]);

            hits.push({
              s,
              y:y0+(y1-y0)*h.u
            });
          }
        }
      }

      return hits;
    };

    // --------------------------------------------------------
    // BRIDGE TYPE SELECTION
    // --------------------------------------------------------

    const bridgeType=span=> {
      if(span<20) return "CULVERT";
      if(span<65) return "GIRDER";
      if(span<125) return "ARCH";
      if(span<210) return "CABLE_STAYED";
      return "SUSPENSION";
    };

    // --------------------------------------------------------
    // WATER BRIDGE AND FLYOVER PROFILES
    // --------------------------------------------------------

    const prepareProfile=(pts,type)=> {
      const dist=cumulative(pts);

      const ground=pts.map(p=>
        Elevation.h(p[0],p[1])
      );

      const ys=ground.slice();

      const wet=pts.map(p=>
        waterAt(p[0],p[1])
      );

      let i=0;

      while(i<pts.length) {
        if(!wet[i]) {
          i++;
          continue;
        }

        const first=i;
        let level=-Infinity;

        while(i<pts.length&&wet[i]) {
          level=Math.max(level,wet[i].level);
          i++;
        }

        const last=i-1;
        const span=dist[last]-dist[first];

        const left=first>0
          ? ground[first-1]
          : ground[first];

        const right=last+1<ground.length
          ? ground[last+1]
          : ground[last];

        const deckA=Math.max(level+3.2,left+.8);
        const deckB=Math.max(level+3.2,right+.8);

        const kind=bridgeType(span);

        for(let j=first;j<=last;j++) {
          const t=span>0
            ? (dist[j]-dist[first])/span
            : 0;

          ys[j]=deckA+(deckB-deckA)*t;

          pts[j].bridge=true;
          pts[j].bridgeType=kind;
        }

        // Smooth approach ramps.
        const rampA=Math.max(
          24,Math.abs(deckA-left)*10
        );

        for(
          let j=first-1;
          j>=0 && dist[first]-dist[j]<rampA;
          j--
        ) {
          const f=1-this.smooth(
            (dist[first]-dist[j])/rampA
          );

          ys[j]=Math.max(
            ys[j],
            ground[j]+(deckA-ground[j])*f
          );

          if(f>.08) pts[j].bridgeApproach=true;
        }

        const rampB=Math.max(
          24,Math.abs(deckB-right)*10
        );

        for(
          let j=last+1;
          j<pts.length && dist[j]-dist[last]<rampB;
          j++
        ) {
          const f=1-this.smooth(
            (dist[j]-dist[last])/rampB
          );

          ys[j]=Math.max(
            ys[j],
            ground[j]+(deckB-ground[j])*f
          );

          if(f>.08) pts[j].bridgeApproach=true;
        }
      }

      // Higher-class roads cross lower roads on flyovers.
      for(const h of crossingsFor(pts,type)) {
        const ramp=58;
        const target=h.y+6.5;

        for(let j=0;j<pts.length;j++) {
          const d=Math.abs(dist[j]-h.s);
          if(d>=ramp) continue;

          const f=1-this.smooth(d/ramp);

          ys[j]=Math.max(
            ys[j],
            ground[j]+(target-ground[j])*f
          );

          if(f>.08) pts[j].overpass=true;
        }
      }

      // Remove small terrain noise without flattening ramps.
      for(let pass=0;pass<2;pass++) {
        const next=ys.slice();

        for(let j=1;j<ys.length-1;j++) {
          if(
            pts[j].bridge ||
            pts[j].bridgeApproach ||
            pts[j].overpass
          ) continue;

          next[j]=
            ys[j]*.6+
            (ys[j-1]+ys[j+1])*.2;
        }

        for(let j=0;j<ys.length;j++) {
          ys[j]=next[j];
        }
      }

      for(let j=0;j<pts.length;j++) {
        pts[j].roadY=ys[j];

        if(
          ys[j]-ground[j]>5.2 &&
          !pts[j].bridge
        ) {
          pts[j].viaduct=true;
        }
      }
    };

    // --------------------------------------------------------
    // ROAD GEOMETRY HELPERS
    // --------------------------------------------------------

    const frame=(pts,i)=> {
      const a=pts[Math.max(0,i-1)];
      const b=pts[Math.min(pts.length-1,i+1)];

      const dx=b[0]-a[0];
      const dz=b[1]-a[1];
      const len=Math.hypot(dx,dz)||1;

      return {
        nx:-dz/len,
        nz:dx/len
      };
    };

    const surface=(pts,half,col,lift=0)=> {
      for(let i=0;i<pts.length-1;i++) {
        const a=pts[i];
        const b=pts[i+1];

        const dx=b[0]-a[0];
        const dz=b[1]-a[1];
        const len=Math.hypot(dx,dz)||1;

        const nx=-dz/len;
        const nz=dx/len;

        const elevated=
          a.bridge||b.bridge||
          a.overpass||b.overpass||
          a.viaduct||b.viaduct;

        const vertex=(p,side)=> {
          const x=p[0]+nx*half*side;
          const z=p[1]+nz*half*side;

          let y=p.roadY+lift;

          if(!elevated) {
            y+=this.clamp(
              Elevation.h(x,z)-
              Elevation.h(p[0],p[1]),
              -.3,.3
            );
          }

          return [x,y,z];
        };

        B.quad(
          vertex(a,1),
          vertex(a,-1),
          vertex(b,-1),
          vertex(b,1),
          col,
          [a[0],a.roadY-1,a[1]]
        );
      }
    };

    const roadLine=(pts,offset,half,col,dashed=false)=> {
      for(let i=0;i<pts.length-1;i++) {
        const a=pts[i];
        const b=pts[i+1];

        const dx=b[0]-a[0];
        const dz=b[1]-a[1];
        const len=Math.hypot(dx,dz)||1;

        const nx=-dz/len;
        const nz=dx/len;

        const draw=(u,v)=> {
          const ax=a[0]+dx*u+nx*offset;
          const az=a[1]+dz*u+nz*offset;

          const bx=a[0]+dx*v+nx*offset;
          const bz=a[1]+dz*v+nz*offset;

          const ya=
            a.roadY+(b.roadY-a.roadY)*u+.105;

          const yb=
            a.roadY+(b.roadY-a.roadY)*v+.105;

          B.quad(
            [ax+nx*half,ya,az+nz*half],
            [ax-nx*half,ya,az-nz*half],
            [bx-nx*half,yb,bz-nz*half],
            [bx+nx*half,yb,bz+nz*half],
            col,
            [ax,ya-1,az]
          );
        };

        if(dashed) {
          for(let d=0;d<len;d+=12) {
            draw(d/len,Math.min(1,(d+5.2)/len));
          }
        } else {
          draw(0,1);
        }
      }
    };

    // --------------------------------------------------------
    // BRIDGE SUPPORT FOUNDATIONS AND COLUMNS
    // --------------------------------------------------------

    const pier=(pts,i,width)=> {
      const p=pts[i];
      const f=frame(pts,i);
      const deck=p.roadY;

      for(const side of [-.53,.53]) {
        const x=p[0]+f.nx*width*side;
        const z=p[1]+f.nz*width*side;

        const ground=Elevation.h(x,z);

        if(deck-ground<2.5) continue;

        const r=Math.max(
          .35,
          Math.min(.72,width*.075)
        );

        // Foundation footing.
        B.cyl(
          [x,ground-.25,z],
          [x,ground+.55,z],
          r*1.75,8,[.43,.45,.46]
        );

        // Concrete column.
        B.cyl(
          [x,ground+.4,z],
          [x,deck-.95,z],
          r,9,[.57,.58,.59]
        );

        // Bearing cap.
        B.cyl(
          [x,deck-1.05,z],
          [x,deck-.55,z],
          r*1.55,9,[.47,.49,.50]
        );
      }

      // Crosshead support beam.
      const x1=p[0]-f.nx*width*.72;
      const z1=p[1]-f.nz*width*.72;

      const x2=p[0]+f.nx*width*.72;
      const z2=p[1]+f.nz*width*.72;

      B.cyl(
        [x1,deck-.72,z1],
        [x2,deck-.72,z2],
        .42,8,[.49,.50,.51]
      );
    };

    // --------------------------------------------------------
    // BRIDGE SAFETY RAILINGS
    // --------------------------------------------------------

    const railings=(pts,first,last,width)=> {
      for(let i=first;i<last;i++) {
        const a=pts[i];
        const b=pts[i+1];

        const f=frame(pts,i);
        const g=frame(pts,i+1);

        for(const side of [-1,1]) {
          const ax=
            a[0]+f.nx*(width+.28)*side;

          const az=
            a[1]+f.nz*(width+.28)*side;

          const bx=
            b[0]+g.nx*(width+.28)*side;

          const bz=
            b[1]+g.nz*(width+.28)*side;

          B.quad(
            [ax,a.roadY+.08,az],
            [ax,a.roadY+1.0,az],
            [bx,b.roadY+1.0,bz],
            [bx,b.roadY+.08,bz],
            [.39,.43,.45],
            [a[0],a.roadY,a[1]]
          );

          B.cyl(
            [ax,a.roadY+1.0,az],
            [bx,b.roadY+1.0,bz],
            .075,6,[.72,.73,.74],.075,false
          );
        }
      }
    };

    // --------------------------------------------------------
    // GIRDER BEAMS
    // --------------------------------------------------------

    const girder=(pts,first,last,width)=> {
      for(const side of [-1,1]) {
        for(let i=first;i<last;i++) {
          const a=pts[i];
          const b=pts[i+1];

          const f=frame(pts,i);
          const g=frame(pts,i+1);

          B.cyl(
            [
              a[0]+f.nx*width*.76*side,
              a.roadY-.78,
              a[1]+f.nz*width*.76*side
            ],
            [
              b[0]+g.nx*width*.76*side,
              b.roadY-.78,
              b[1]+g.nz*width*.76*side
            ],
            .32,7,[.35,.38,.40],.32,false
          );
        }
      }
    };

    // --------------------------------------------------------
    // ARCH BRIDGE
    // --------------------------------------------------------

    const bridgeArch=(pts,first,last,width)=> {
      for(const side of [-1,1]) {
        let prev=null;

        for(let k=0;k<=30;k++) {
          const t=k/30;

          const ix=first+(last-first)*t;

          const i=Math.min(
            last-1,
            Math.max(first,Math.floor(ix))
          );

          const f=ix-i;
          const p=pts[i];
          const q=pts[i+1];

          const x=p[0]+(q[0]-p[0])*f;
          const z=p[1]+(q[1]-p[1])*f;

          const y=
            p.roadY+(q.roadY-p.roadY)*f;

          const fr=frame(pts,i);

          const cur=[
            x+fr.nx*width*.72*side,
            y-6+5.2*Math.sin(Math.PI*t),
            z+fr.nz*width*.72*side
          ];

          if(prev) {
            B.cyl(
              prev,cur,.30,8,
              [.55,.56,.57],.30,false
            );
          }

          prev=cur;

          if(k>0 && k<30 && k%3===0) {
            B.cyl(
              cur,
              [cur[0],y-.25,cur[2]],
              .10,6,[.66,.67,.68],.10,false
            );
          }
        }
      }

      pier(pts,first,width);
      pier(pts,last,width);
    };

    // --------------------------------------------------------
    // CABLE-STAYED BRIDGE
    // --------------------------------------------------------

    const cableBridge=(pts,first,last,width)=> {
      const towers=[
        Math.floor(first+(last-first)*.30),
        Math.floor(first+(last-first)*.70)
      ];

      for(const ti of towers) {
        const p=pts[ti];
        const f=frame(pts,ti);
        const tops=[];

        for(const side of [-1,1]) {
          const x=p[0]+f.nx*width*.63*side;
          const z=p[1]+f.nz*width*.63*side;

          B.cyl(
            [x,p.roadY-.3,z],
            [x,p.roadY+17,z],
            .42,9,[.51,.53,.55]
          );

          tops.push([
            x,p.roadY+17,z
          ]);
        }

        B.cyl(
          tops[0],tops[1],
          .34,8,[.48,.5,.52]
        );

        for(const side of [-1,1]) {
          const towerPoint=tops[side===1?1:0];

          for(let d=-5;d<=5;d++) {
            if(!d) continue;

            const j=ti+d*2;

            if(j<first||j>last) continue;

            const q=pts[j];
            const g=frame(pts,j);

            const x=q[0]+g.nx*width*.70*side;
            const z=q[1]+g.nz*width*.70*side;

            B.cyl(
              towerPoint,
              [x,q.roadY+.12,z],
              .045,5,[.78,.79,.80],.045,false
            );
          }
        }

        pier(pts,ti,width);
      }

      girder(pts,first,last,width);
    };

    // --------------------------------------------------------
    // SUSPENSION BRIDGE
    // --------------------------------------------------------

    const suspensionBridge=(pts,first,last,width)=> {
      const towers=[
        Math.floor(first+(last-first)*.24),
        Math.floor(first+(last-first)*.76)
      ];

      const cableHeight=t=> {
        const knots=[
          [0,12],
          [.24,21],
          [.5,11],
          [.76,21],
          [1,12]
        ];

        for(let k=0;k<knots.length-1;k++) {
          const a=knots[k];
          const b=knots[k+1];

          if(t<=b[0]) {
            const f=(t-a[0])/(b[0]-a[0]);
            return a[1]+(b[1]-a[1])*f;
          }
        }

        return 12;
      };

      for(const side of [-1,1]) {
        let prev=null;

        for(let k=0;k<=40;k++) {
          const t=k/40;
          const ix=first+(last-first)*t;

          const i=Math.min(
            last-1,
            Math.max(first,Math.floor(ix))
          );

          const f=ix-i;
          const p=pts[i];
          const q=pts[i+1];

          const x=p[0]+(q[0]-p[0])*f;
          const z=p[1]+(q[1]-p[1])*f;
          const y=p.roadY+(q.roadY-p.roadY)*f;

          const g=frame(pts,i);

          const cur=[
            x+g.nx*width*.72*side,
            y+cableHeight(t),
            z+g.nz*width*.72*side
          ];

          if(prev) {
            B.cyl(
              prev,cur,.12,7,
              [.49,.51,.53],.12,false
            );
          }

          prev=cur;

          if(k%2===0) {
            B.cyl(
              cur,
              [cur[0],y+.25,cur[2]],
              .045,5,[.78,.79,.8],.045,false
            );
          }
        }
      }

      for(const ti of towers) {
        const p=pts[ti];
        const f=frame(pts,ti);
        const y=p.roadY;

        for(const side of [-1,1]) {
          const x=p[0]+f.nx*width*.72*side;
          const z=p[1]+f.nz*width*.72*side;

          B.cyl(
            [x,y-.3,z],
            [x,y+21,z],
            .52,9,[.49,.51,.53]
          );
        }

        B.cyl(
          [
            p[0]-f.nx*width*.72,
            y+20,
            p[1]-f.nz*width*.72
          ],
          [
            p[0]+f.nx*width*.72,
            y+20,
            p[1]+f.nz*width*.72
          ],
          .42,8,[.47,.49,.51]
        );

        pier(pts,ti,width);
      }

      girder(pts,first,last,width);
    };

    // --------------------------------------------------------
    // VIADUCT / ELEVATED ROAD SUPPORTS
    // --------------------------------------------------------

    const supports=(
      pts,first,last,width,spacing=23
    )=> {
      let lastD=-Infinity;

      for(let i=first+1;i<last;i++) {
        const d=(i-first)*SAMPLE;

        if(d-lastD<spacing) continue;

        if(
          pts[i].roadY-
          Elevation.h(pts[i][0],pts[i][1])<2.8
        ) continue;

        pier(pts,i,width);
        lastD=d;
      }

      girder(pts,first,last,width);
    };

    // --------------------------------------------------------
    // SHORT-SPAN DRAINAGE CULVERT
    // --------------------------------------------------------

    const culvert=(pts,first,last,width)=> {
      const mid=Math.floor((first+last)*.5);
      const p=pts[mid];
      const f=frame(pts,mid);

      const ground=Elevation.h(p[0],p[1]);
      const y=Math.min(p.roadY-.55,ground+1.0);

      for(const side of [-1,1]) {
        const x=p[0]+f.nx*(width+.25)*side;
        const z=p[1]+f.nz*(width+.25)*side;

        B.box(
          x,y+.8,z,
          .45,1.6,.55,
          [.48,.50,.51]
        );
      }

      // Two drainage barrels across the roadway.
      const tx=-f.nz;
      const tz=f.nx;

      for(const off of [-.34,.34]) {
        const x1=p[0]+f.nx*width*.72+tx*off;
        const z1=p[1]+f.nz*width*.72+tz*off;

        const x2=p[0]-f.nx*width*.72+tx*off;
        const z2=p[1]-f.nz*width*.72+tz*off;

        B.cyl(
          [x1,y+.32,z1],
          [x2,y+.32,z2],
          .36,8,[.35,.38,.40]
        );
      }

      if(p.roadY-ground>2.8) {
        pier(pts,mid,width);
      }
    };

    // --------------------------------------------------------
    // STRUCTURE GROUPING
    // --------------------------------------------------------

    const structures=(pts,width)=> {
      let i=0;

      const active=p=>
        p.bridge||p.overpass||p.viaduct;

      while(i<pts.length) {
        if(!active(pts[i])) {
          i++;
          continue;
        }

        let first=i;

        while(i<pts.length&&active(pts[i])) {
          i++;
        }

        let last=i-1;

        // Include neighbouring deck segments for narrow crossings.
        first=Math.max(0,first-1);
        last=Math.min(pts.length-1,last+1);

        if(last<=first) continue;

        const sample=pts[
          Math.min(last,first+1)
        ];

        const kind=sample.bridgeType||
          (sample.overpass
            ? "OVERPASS"
            : sample.viaduct
              ? "VIADUCT"
              : "GIRDER");

        railings(pts,first,last,width);

        if(kind==="CULVERT") {
          culvert(pts,first,last,width);
        } else if(kind==="ARCH") {
          bridgeArch(pts,first,last,width);
        } else if(kind==="CABLE_STAYED") {
          cableBridge(pts,first,last,width);
        } else if(kind==="SUSPENSION") {
          suspensionBridge(pts,first,last,width);
        } else {
          supports(pts,first,last,width,22);
        }
      }
    };

    // --------------------------------------------------------
    // ROAD DRAWING
    // --------------------------------------------------------

    const drawRoad=(pts,type)=> {
      const T=this.TYPES[type]||this.TYPES.ODR;
      const w=T.width;

      surface(pts,w+1.0,[.27,.28,.28],-.035);
      surface(pts,w,[.105,.115,.125],.035);

      roadLine(pts,w-.32,.075,[.94,.94,.90]);
      roadLine(pts,-w+.32,.075,[.94,.94,.90]);

      if(type==="EXPRESSWAY") {
        surface(pts,.32,[.43,.45,.43],.08);

        roadLine(pts,.52,.06,[1,.79,.12]);
        roadLine(pts,-.52,.06,[1,.79,.12]);

        roadLine(
          pts,w*.48,.055,
          [.95,.95,.91],true
        );

        roadLine(
          pts,-w*.48,.055,
          [.95,.95,.91],true
        );

      } else if(type==="NH"||type==="SH") {
        roadLine(pts,.16,.065,[1,.78,.12]);
        roadLine(pts,-.16,.065,[1,.78,.12]);

      } else {
        roadLine(pts,0,.065,[.92,.91,.82],true);
      }

      if(
        type==="URBAN_MAIN" ||
        type==="MDR"
      ) {
        for(const s of [-1,1]) {
          roadLine(
            pts,s*(w+1),.13,
            [.47,.48,.46]
          );

          roadLine(
            pts,s*(w+1.8),.58,
            [.56,.57,.54]
          );
        }
      }

      structures(pts,w);
    };

    // --------------------------------------------------------
    // REGISTER ROAD
    // --------------------------------------------------------

    const addPath=(pts,type)=> {
      if(!pts||pts.length<2) return null;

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

    const connect=(a,b,type,allowedPoi=null)=> {
      const T=this.TYPES[type]||this.TYPES.ODR;

      const raw=findRoute(
        a,b,T.width,allowedPoi
      );

      if(!raw) return null;

      const pts=smoothPath(
        raw,T.width,allowedPoi
      );

      return pts?addPath(pts,type):null;
    };

    // --------------------------------------------------------
    // CITY ROAD GRID
    // --------------------------------------------------------

    for(const t of towns) {
      connect(
        {x:t.x-98,z:t.z},
        {x:t.x+98,z:t.z},
        "URBAN_MAIN"
      );

      connect(
        {x:t.x,z:t.z-98},
        {x:t.x,z:t.z+98},
        "URBAN_MAIN"
      );

      for(const off of [-39,-13,13,39]) {
        connect(
          {x:t.x-88,z:t.z+off},
          {x:t.x+88,z:t.z+off},
          "URBAN_LOCAL"
        );

        connect(
          {x:t.x+off,z:t.z-88},
          {x:t.x+off,z:t.z+88},
          "URBAN_LOCAL"
        );
      }
    }

    // --------------------------------------------------------
    // NATIONAL AND STATE HIGHWAYS
    // --------------------------------------------------------

    const used=new Set();

    towns.forEach((a,i)=> {
      const near=towns
        .map((b,j)=>({
          b,j,
          d:Math.hypot(a.x-b.x,a.z-b.z)
        }))
        .filter(v=>v.j!==i)
        .sort((u,v)=>u.d-v.d)
        .slice(0,2);

      for(let k=0;k<near.length;k++) {
        const v=near[k];

        const id=
          Math.min(i,v.j)+"-"+
          Math.max(i,v.j);

        if(used.has(id)) continue;

        used.add(id);

        connect(
          {x:a.x,z:a.z},
          {x:v.b.x,z:v.b.z},
          k===0?"NH":"SH"
        );
      }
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

          if(!pair||d>pair.d) {
            pair={
              a:towns[i],
              b:towns[j],
              d
            };
          }
        }
      }

      if(pair&&pair.d>260) {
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
      if(!p.road||!towns.length) continue;

      const t=typeof World.nearestTown==="function"
        ? World.nearestTown(p.x,p.z)
        : towns.reduce((best,q)=>
            Math.hypot(q.x-p.x,q.z-p.z)<
            Math.hypot(best.x-p.x,best.z-p.z)
              ? q
              : best
          );

      if(!t) continue;

      const gate={
        x:p.rx!==undefined?p.rx:p.x,
        z:p.rz!==undefined?p.rz:p.z
      };

      const type=
        p.kind==="airport"||p.kind==="army"
          ? "MDR"
          : p.kind==="farm"
            ? "VILLAGE"
            : "ODR";

      connect(
        gate,
        {x:t.x,z:t.z},
        type,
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

      bridgeRoads:this.paths.filter(
        p=>p.some(q=>q.bridge)
      ).length,

      flyovers:this.paths.filter(
        p=>p.some(q=>q.overpass)
      ).length,

      viaducts:this.paths.filter(
        p=>p.some(q=>q.viaduct)
      ).length
    };

    this.M=B.done();
  },

  draw() {
    Mesh.draw(this.M);
  }
};
