
// ============================================================
// EARTH EXPLORER - WORLD GENERATOR V2
// Staged loading | Progress | Same-session world cache
// ============================================================

const World = {
  CONFIG: {
    MAX_TOWNS: 6,
    MIN_TOWN_DISTANCE: 300,

    LAKES_NORMAL_BIOME: 3,
    LAKES_DRY_BIOME: 1,

    TOWN_TRIES: 4000,
    LAKE_TRIES: 3000,

    SITE_TRIES: 2500,
    WORLD_SITE_RANGE: .70,

    ENABLE_CITIES: true,
    ENABLE_LAKES: true,
    ENABLE_AIRPORTS: true,
    ENABLE_ARMY: true,
    ENABLE_FARMS: true,
    ENABLE_WATERFALLS: true,

    ENABLE_ROADS: true,
    ENABLE_FORESTS: true,
    ENABLE_GRASS: true,
    ENABLE_TRAFFIC: true,
    ENABLE_PEOPLE: true,
    ENABLE_WILDLIFE: true
  },

  towns: [],
  pois: [],
  id: 0,
  seed: 0,
  biome: 0,
  stats: {},

  ready: false,
  busy: false,
  progress: 0,
  stage: "Waiting",
  readyCacheKey: null,
  generationToken: 0,
  currentLand: false,

  // ----------------------------------------------------------
  // BROWSER YIELD
  // ----------------------------------------------------------

  yieldFrame() {
    return new Promise(resolve =>
      requestAnimationFrame(resolve)
    );
  },

  async stageUpdate(percent,message,token) {
    if(token!==this.generationToken) {
      throw new Error("World generation cancelled");
    }

    this.progress=percent;
    this.stage=message;

    if(typeof Game!=="undefined" &&
       typeof Game.loadProgress==="function") {
      Game.loadProgress(percent,message);
    }

    await this.yieldFrame();

    if(token!==this.generationToken) {
      throw new Error("World generation cancelled");
    }
  },

  cancel() {
    this.generationToken++;
    this.busy=false;
  },

  // ----------------------------------------------------------
  // POI REGISTRY
  // ----------------------------------------------------------

  addPoi(p) {
    p.circles=p.circles ||
      [{x:p.x,z:p.z,r:p.r||40}];

    this.pois.push(p);
    return p;
  },

  inPoi(x,z,pad=0) {
    for(const p of this.pois) {
      for(const c of p.circles) {
        if(Math.hypot(x-c.x,z-c.z)<c.r+pad) {
          return true;
        }
      }
    }
    return false;
  },

  // ----------------------------------------------------------
  // LOCATION CLEARANCE
  // ----------------------------------------------------------

  free(x,z,r=0) {
    const S=Elevation.SIZE;

    if(Math.abs(x)>S*.43 || Math.abs(z)>S*.43) {
      return false;
    }

    for(const t of this.towns) {
      if(Math.hypot(x-t.x,z-t.z)<t.r+r+60) {
        return false;
      }
    }

    for(const l of Elevation.lakes) {
      if(Math.hypot(x-l.x,z-l.z)<l.r*1.5+r+20) {
        return false;
      }
    }

    for(const f of Elevation.falls) {
      if(Math.hypot(x-f.x,z-f.z)<f.R+r) {
        return false;
      }
    }

    return !this.inPoi(x,z,r+20);
  },

  // ----------------------------------------------------------
  // FLAT LAND SITE GENERATOR
  // ----------------------------------------------------------

  site(rng,o={}) {
    const S=Elevation.SIZE;
    const tries=o.tries||this.CONFIG.SITE_TRIES;
    const radius=o.r||40;
    const lo=o.lo??4;
    const hi=o.hi??35;
    const range=o.range??10;

    for(let k=0;k<tries;k++) {
      const x=(rng()-.5)*S*this.CONFIG.WORLD_SITE_RANGE;
      const z=(rng()-.5)*S*this.CONFIG.WORLD_SITE_RANGE;
      const e=Elevation.h(x,z);

      if(e<lo||e>hi) continue;
      if(!this.free(x,z,radius)) continue;

      let mn=e,mx=e,ok=true;

      for(let j=0;j<8;j++) {
        const a=j*Math.PI/4;

        const hh=Elevation.h(
          x+Math.cos(a)*radius,
          z+Math.sin(a)*radius
        );

        if(hh<3) {
          ok=false;
          break;
        }

        mn=Math.min(mn,hh);
        mx=Math.max(mx,hh);
      }

      if(ok&&mx-mn<=range) {
        return {x,z,y:e};
      }
    }

    return null;
  },

  // ----------------------------------------------------------
  // TOWN HELPERS
  // ----------------------------------------------------------

  nearestTown(x,z) {
    if(!this.towns.length) return null;

    return this.towns.reduce((best,t) =>
      Math.hypot(t.x-x,t.z-z)<
      Math.hypot(best.x-x,best.z-z)?t:best
    );
  },

  // ----------------------------------------------------------
  // DESTINATION REGISTRY
  // ----------------------------------------------------------

  dest() {
    const L=this.towns.map((t,i)=>({
      n:"Town "+(i+1),
      ic:"🏘",
      kind:"town",
      x:t.x,
      z:t.z,

      go:{
        x:t.x,
        z:t.z+12,
        yaw:0
      },

      ft:{
        x:t.x+3,
        z:t.z+8,
        yaw:0
      }
    }));

    return L.concat(this.pois);
  },

  // ----------------------------------------------------------
  // RESET GENERATED OBJECTS
  // ----------------------------------------------------------

  resetGenerated() {
    this.towns=[];
    this.pois=[];
    this.stats={};

    Airport.plans=[];
    Airport.list=[];

    Army.list=[];

    Farmer.sites=[];
    Farmer.list=[];

    Waterfall.list=[];

    Building.boxes=[];
    Building.pads=[];

    Road.paths=[];
    Road.all=[];
    Road.M=null;

    // Clear generated traffic and NPCs.
    Vehicle.list=[];
    Vehicle.cur=null;

    People.list=[];
    Animals.list=[];
    Birds.list=[];

    Particles.list=[];
  },

  // ----------------------------------------------------------
  // GENERATE TOWNS
  // ----------------------------------------------------------

  generateTowns(rng) {
    if(!this.CONFIG.ENABLE_CITIES) return;

    const S=Elevation.SIZE;
    let tries=0;

    while(
      this.towns.length<this.CONFIG.MAX_TOWNS &&
      tries++<this.CONFIG.TOWN_TRIES
    ) {
      const x=(rng()-.5)*S*.62;
      const z=(rng()-.5)*S*.62;
      const e=Elevation.h(x,z);

      const relaxed=tries>this.CONFIG.TOWN_TRIES*.5;

      if(e<(relaxed?4:6)||e>34) continue;

      if(Elevation.slope(x,z)>(relaxed?5:3)) continue;

      let separated=true;

      for(const t of this.towns) {
        if(
          Math.hypot(x-t.x,z-t.z)<
          this.CONFIG.MIN_TOWN_DISTANCE
        ) {
          separated=false;
          break;
        }
      }

      if(!separated) continue;

      const town={
        x,z,y:e,
        r:100,
        id:this.towns.length,
        name:"Town "+(this.towns.length+1)
      };

      this.towns.push(town);

      Elevation.flats.push({
        x,z,r:100,y:e
      });
    }
  },

  // ----------------------------------------------------------
  // GENERATE LAKES
  // ----------------------------------------------------------

  generateLakes(rng,biome) {
    if(!this.CONFIG.ENABLE_LAKES) return;

    const wanted=biome===1
      ?this.CONFIG.LAKES_DRY_BIOME
      :this.CONFIG.LAKES_NORMAL_BIOME;

    let tries=0;

    while(
      Elevation.lakes.length<wanted &&
      tries++<this.CONFIG.LAKE_TRIES
    ) {
      const S=Elevation.SIZE;

      const x=(rng()-.5)*S*.55;
      const z=(rng()-.5)*S*.55;
      const e=Elevation.h(x,z);

      if(e<8||e>40) continue;

      if(this.towns.some(t=>
        Math.hypot(x-t.x,z-t.z)<250
      )) continue;

      if(Elevation.lakes.some(l=>
        Math.hypot(x-l.x,z-l.z)<200
      )) continue;

      Elevation.lakes.push({
        x,z,
        r:35+rng()*35,
        L:e-.5
      });
    }
  },

  // ----------------------------------------------------------
  // LANDMARK PLANS
  // ----------------------------------------------------------

  generateLandmarks(rng,land) {
    if(!land) return;

    if(this.CONFIG.ENABLE_AIRPORTS) Airport.plan(rng);
    if(this.CONFIG.ENABLE_ARMY) Army.plan(rng);
    if(this.CONFIG.ENABLE_FARMS) Farmer.plan(rng);
    if(this.CONFIG.ENABLE_WATERFALLS) Waterfall.plan(rng);
  },

  // ----------------------------------------------------------
  // SEPARATE BUILD STAGES
  // ----------------------------------------------------------

  buildTerrain(rng) {
    Land.build(rng);
  },

  buildCities(rng) {
    Building.build(this.towns,rng);
  },

  buildRoads(rng) {
    if(this.CONFIG.ENABLE_ROADS) {
      Road.build(this.towns,rng);
    }
  },

  buildNature(rng,biome) {
    if(this.CONFIG.ENABLE_FORESTS) {
      Forest.build(rng,this.towns,biome);
    }

    if(this.CONFIG.ENABLE_GRASS) {
      Grass.build(rng,this.towns,biome);
    }

    Particles.list=[];
  },

  buildTransport(rng) {
    if(this.CONFIG.ENABLE_TRAFFIC) {
      Vehicle.spawn(this.towns,rng);
    }

    Heli.spawn(this.towns);
    Boat.spawn(rng);
    Ship.spawn(rng);
  },

  buildPeople(rng) {
    if(this.CONFIG.ENABLE_PEOPLE) {
      People.spawn(this.towns,rng);
    }
  },

  buildWildlife(rng) {
    Fish.build(rng);
    Shark.build(rng);

    Loot.build(rng,this.towns);

    if(this.CONFIG.ENABLE_WILDLIFE) {
      Animals.spawn(rng);
      Birds.build(rng);
    }
  },

  buildLandmarks(rng) {
    Farmer.build(rng);
    Army.build(rng);
    Airport.build(rng);
    Waterfall.build();
  },

  // Compatibility with existing callers.
  buildWorld(rng,biome) {
    this.buildTerrain(rng);
    this.buildCities(rng);
    this.buildRoads(rng);
    this.buildNature(rng,biome);
    this.buildTransport(rng);
    this.buildPeople(rng);
    this.buildWildlife(rng);
    this.buildLandmarks(rng);
  },

  // ----------------------------------------------------------
  // WORLD STATISTICS
  // ----------------------------------------------------------

  updateStats() {
    this.stats={
      seed:this.seed,
      biome:this.biome,

      towns:this.towns.length,
      lakes:Elevation.lakes.length,
      waterfalls:Elevation.falls.length,

      airports:this.pois.filter(p=>p.kind==="airport").length,
      armyBases:this.pois.filter(p=>p.kind==="army").length,
      farms:this.pois.filter(p=>p.kind==="farm").length,

      roads:Road.paths.length,
      vehicles:Vehicle.list.length,
      people:People.list.length,
      animals:Animals.list.length
    };

    return this.stats;
  },

  getStats() {
    return this.stats;
  },

  // ----------------------------------------------------------
  // PLAYER INITIALIZATION
  // ----------------------------------------------------------

  finishPlayer() {
    Missions.vis={};
    Missions.found=0;

    Weather.reset();
    Drive.reset();
    Police.clear();

    P.cur=null;
    P.under=false;
    P.hp=100;
    P.vy=0;
    P.yaw=0;
    P.pitch=0;

    Vehicle.cur=null;

    Game.cam.yo=0;
    Game.cam.po=0;

    if(this.towns.length) {
      const t=this.towns[0];

      P.mode="foot";
      P.x=t.x+3;
      P.z=t.z+8;
      P.y=Elevation.h(P.x,P.z)+1.7;

    } else {
      const v=Vehicle.list.find(v=>v.k==="boat");

      if(v) {
        Vehicle.cur=v;
        v.ai=false;

        P.cur=v;
        P.mode="boat";
        P.x=v.x;
        P.z=v.z;
        P.y=1;

      } else {
        P.mode="swim";
        P.x=0;
        P.z=0;
        P.y=1;
      }
    }

    this.updateStats();

    const count=k=>
      this.pois.filter(p=>p.kind===k).length;

    Game.toast(
      this.currentLand
        ?`Welcome! ${Globe.names[this.biome]} land · ${this.towns.length} towns · ${count("airport")} airports · ${count("farm")} farms · ${count("fall")} waterfalls · press N for the map`
        :"Open ocean — sail, dive and explore!"
    );
  },

  // ----------------------------------------------------------
  // ASYNC WORLD GENERATION
  // ----------------------------------------------------------

  async enter(lat,lon,s) {
    const token=++this.generationToken;

    const seed=Math.floor(
      (lat+3)*10000+(lon+7)*9000
    );

    const land=!!s.land;
    const biome=s.b;

    const cacheKey=
      seed+"|"+(land?1:0)+"|"+biome;

    const reuse=
      this.ready&&
      this.readyCacheKey===cacheKey;

    this.busy=true;
    this.ready=false;

    this.id++;
    this.seed=seed;
    this.biome=biome;
    this.currentLand=land;

    // Reuse current in-memory world.
    if(reuse) {
      this.finishPlayer();
      Minimap.build();

      this.progress=100;
      this.stage="Loaded from memory";

      this.ready=true;
      this.busy=false;

      if(typeof Game!=="undefined"&&
         typeof Game.loadProgress==="function") {
        Game.loadProgress(100,this.stage);
      }

      return true;
    }

    this.resetGenerated();

    await this.stageUpdate(
      3,"Preparing terrain…",token
    );

    const rng=E.rnd(seed);

    Elevation.set(
      [rng()*4000,rng()*4000],
      land?1:0
    );

    Land.biome=biome;

    await this.stageUpdate(
      10,"Generating towns…",token
    );
    this.generateTowns(rng);

    await this.stageUpdate(
      18,"Generating lakes…",token
    );
    this.generateLakes(rng,biome);

    await this.stageUpdate(
      24,"Planning airports and bases…",token
    );
    this.generateLandmarks(rng,land);

    await this.stageUpdate(
      30,"Building terrain…",token
    );
    this.buildTerrain(rng);

    await this.stageUpdate(
      42,"Building city structures…",token
    );
    this.buildCities(rng);

    await this.stageUpdate(
      58,"Constructing roads and bridges…",token
    );
    this.buildRoads(rng);

    await this.stageUpdate(
      68,"Growing forests and grass…",token
    );
    this.buildNature(rng,biome);

    await this.stageUpdate(
      76,"Creating traffic and aircraft…",token
    );
    this.buildTransport(rng);

    await this.stageUpdate(
      82,"Adding people…",token
    );
    this.buildPeople(rng);

    await this.stageUpdate(
      88,"Adding wildlife…",token
    );
    this.buildWildlife(rng);

    await this.stageUpdate(
      94,"Finishing landmarks…",token
    );
    this.buildLandmarks(rng);

    await this.stageUpdate(
      97,"Preparing map and player…",token
    );

    this.finishPlayer();
    Minimap.build();

    await this.stageUpdate(
      100,"World ready!",token
    );

    this.readyCacheKey=cacheKey;
    this.ready=true;
    this.busy=false;

    return true;
  }
};
