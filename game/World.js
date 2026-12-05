
// ============================================================
// EARTH EXPLORER - EXPANDED WORLD GENERATOR
// Terrain, towns, cities, lakes, airports, army, farms,
// waterfalls, roads, forests, vehicles, people and wildlife.
// ============================================================

const World = {

  // ----------------------------------------------------------
  // WORLD SETTINGS - EDIT THESE TO EXPAND WORLD GENERATION
  // ----------------------------------------------------------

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

  // ----------------------------------------------------------
  // POI REGISTRY
  // ----------------------------------------------------------

  addPoi(p) {
    p.circles = p.circles ||
      [{ x:p.x, z:p.z, r:p.r || 40 }];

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

    if(
      Math.abs(x)>S*.43 ||
      Math.abs(z)>S*.43
    ) return false;

    // Town clearance.
    for(const t of this.towns) {
      if(
        Math.hypot(x-t.x,z-t.z) <
        t.r+r+60
      ) return false;
    }

    // Lake clearance.
    for(const l of Elevation.lakes) {
      if(
        Math.hypot(x-l.x,z-l.z) <
        l.r*1.5+r+20
      ) return false;
    }

    // Waterfall clearance.
    for(const f of Elevation.falls) {
      if(
        Math.hypot(x-f.x,z-f.z) <
        f.R+r
      ) return false;
    }

    return !this.inPoi(x,z,r+20);
  },

  // ----------------------------------------------------------
  // FLAT LAND SITE GENERATOR
  // ----------------------------------------------------------

  site(rng,o={}) {

    const S=Elevation.SIZE;
    const tries=o.tries || this.CONFIG.SITE_TRIES;
    const radius=o.r || 40;
    const lo=o.lo ?? 4;
    const hi=o.hi ?? 35;
    const range=o.range ?? 10;

    for(let k=0;k<tries;k++) {

      const x=(rng()-.5)*S*this.CONFIG.WORLD_SITE_RANGE;
      const z=(rng()-.5)*S*this.CONFIG.WORLD_SITE_RANGE;
      const e=Elevation.h(x,z);

      if(e<lo || e>hi) continue;
      if(!this.free(x,z,radius)) continue;

      let mn=e;
      let mx=e;
      let ok=true;

      // Check terrain in eight directions.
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

      if(ok && mx-mn<=range) {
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

    return this.towns.reduce((best,t) => {

      return Math.hypot(t.x-x,t.z-z) <
        Math.hypot(best.x-x,best.z-z)
        ? t : best;

    });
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
  // RESET WORLD OBJECTS
  // ----------------------------------------------------------

  resetGenerated() {

    this.towns=[];
    this.pois=[];
    this.stats={};

    // Reset landmark planning data.
    Airport.plans=[];
    Airport.list=[];

    Army.list=[];

    Farmer.sites=[];
    Farmer.list=[];

    Waterfall.list=[];

    // Clear generated building collision data.
    Building.boxes=[];
    Building.pads=[];

    // Clear generated road data.
    Road.paths=[];
    Road.all=[];
    Road.M=null;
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

      if(e<(relaxed?4:6) || e>34) continue;

      if(
        Elevation.slope(x,z) >
        (relaxed?5:3)
      ) continue;

      let separated=true;

      for(const t of this.towns) {
        if(
          Math.hypot(x-t.x,z-t.z) <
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
      ? this.CONFIG.LAKES_DRY_BIOME
      : this.CONFIG.LAKES_NORMAL_BIOME;

    let tries=0;

    while(
      Elevation.lakes.length<wanted &&
      tries++<this.CONFIG.LAKE_TRIES
    ) {

      const S=Elevation.SIZE;

      const x=(rng()-.5)*S*.55;
      const z=(rng()-.5)*S*.55;
      const e=Elevation.h(x,z);

      if(e<8 || e>40) continue;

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
  // GENERATE LANDMARK PLANS
  // ----------------------------------------------------------

  generateLandmarks(rng,land) {

    if(!land) return;

    if(this.CONFIG.ENABLE_AIRPORTS) {
      Airport.plan(rng);
    }

    if(this.CONFIG.ENABLE_ARMY) {
      Army.plan(rng);
    }

    if(this.CONFIG.ENABLE_FARMS) {
      Farmer.plan(rng);
    }

    if(this.CONFIG.ENABLE_WATERFALLS) {
      Waterfall.plan(rng);
    }
  },

  // ----------------------------------------------------------
  // BUILD WORLD SYSTEMS
  // ----------------------------------------------------------

  buildWorld(rng,biome) {

    const T=this.towns;

    // 1. Terrain and world surface.
    Land.build(rng);

    // 2. City buildings first.
    // Road.js can now inspect actual building collision boxes.
    Building.build(T,rng);

    // 3. Roads, highways, bridges and expressways.
    if(this.CONFIG.ENABLE_ROADS) {
      Road.build(T,rng);
    }

    // 4. Natural environment.
    if(this.CONFIG.ENABLE_FORESTS) {
      Forest.build(rng,T,biome);
    }

    if(this.CONFIG.ENABLE_GRASS) {
      Grass.build(rng,T,biome);
    }

    Particles.list=[];

    // 5. Traffic and transport.
    if(this.CONFIG.ENABLE_TRAFFIC) {
      Vehicle.spawn(T,rng);
    }

    Heli.spawn(T);
    Boat.spawn(rng);
    Ship.spawn(rng);

    // 6. People.
    if(this.CONFIG.ENABLE_PEOPLE) {
      People.spawn(T,rng);
    }

    // 7. Wildlife.
    Fish.build(rng);
    Shark.build(rng);

    Loot.build(rng,T);

    if(this.CONFIG.ENABLE_WILDLIFE) {
      Animals.spawn(rng);
      Birds.build(rng);
    }

    // 8. Landmark buildings and their vehicles.
    Farmer.build(rng);
    Army.build(rng);
    Airport.build(rng);
    Waterfall.build();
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

      airports:this.pois.filter(p=>
        p.kind==="airport"
      ).length,

      armyBases:this.pois.filter(p=>
        p.kind==="army"
      ).length,

      farms:this.pois.filter(p=>
        p.kind==="farm"
      ).length,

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
  // ENTER / GENERATE NEW WORLD
  // ----------------------------------------------------------

  enter(lat,lon,s) {

    // Deterministic seed based on the selected world location.
    const seed=Math.floor(
      (lat+3)*10000+(lon+7)*9000
    );

    const rng=E.rnd(seed);

    const land=!!s.land;
    const biome=s.b;

    this.id++;
    this.seed=seed;
    this.biome=biome;

    this.resetGenerated();

    // Reset terrain and its generated water features.
    Elevation.set(
      [rng()*4000,rng()*4000],
      land?1:0
    );

    Land.biome=biome;

    // 1. Towns.
    this.generateTowns(rng);

    // 2. Lakes.
    this.generateLakes(rng,biome);

    // 3. Airports, army bases, farms and waterfalls.
    this.generateLandmarks(rng,land);

    // 4. Complete world.
    this.buildWorld(rng,biome);

    // 5. Missions and navigation.
    Missions.vis={};
    Missions.found=0;

    Minimap.build();

    // 6. Weather and player systems.
    Weather.reset();
    Drive.reset();
    Police.clear();

    P.cur=null;
    P.under=false;
    P.hp=100;
    P.vy=0;
    P.yaw=0;
    P.pitch=0;

    Game.cam.yo=0;
    Game.cam.po=0;

    // --------------------------------------------------------
    // PLAYER START LOCATION
    // --------------------------------------------------------

    if(this.towns.length) {

      const t=this.towns[0];

      P.mode="foot";
      P.x=t.x+3;
      P.z=t.z+8;
      P.y=Elevation.h(P.x,P.z)+1.7;

    } else {

      const v=Vehicle.list.find(v=>
        v.k==="boat"
      );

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

    // 7. Record world statistics.
    this.updateStats();

    // 8. Welcome message.
    const count=k=>
      this.pois.filter(p=>p.kind===k).length;

    Game.toast(
      land
        ? `Welcome! ${Globe.names[biome]} land · ${this.towns.length} towns · ${count("airport")} airports · ${count("farm")} farms · ${count("fall")} waterfalls · press N for the map`
        : "Open ocean — sail, dive and explore!"
    );
  }
};
