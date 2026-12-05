
// ============================================================
// EARTH EXPLORER - ADVANCED POLICE SYSTEM V7
// 5-Star Wanted | Voice Dispatch | Police AI | Helicopter
// Compatible with existing Vehicle.js and main.js
// ============================================================

const Police = {
  wanted: 0,
  heat: 0,
  calm: 0,
  beep: 0,
  arrest: 0,
  out: 0,
  alt: false,

  // Advanced settings
  maxWanted: 5,
  voiceEnabled: true,
  voiceCooldown: 0,
  lastAnnouncement: '',
  lastPoliceCount: 0,
  dispatchTimer: 0,
  heliAnnounced: false,
  searchTimer: 0,
  lastKnown: null,

  // ----------------------------------------------------------
  // VOICE ANNOUNCEMENT SYSTEM
  // ----------------------------------------------------------

  say(message, force = false) {
    if (!this.voiceEnabled) return;

    if (typeof window === 'undefined') return;
    if (!window.speechSynthesis ||
        typeof SpeechSynthesisUtterance === 'undefined') return;

    if (!force && this.voiceCooldown > 0) return;

    this.voiceCooldown = 3;
    this.lastAnnouncement = message;

    try {
      window.speechSynthesis.cancel();

      const speech = new SpeechSynthesisUtterance(message);
      speech.rate = 1.0;
      speech.pitch = 0.95;
      speech.volume = 1;

      window.speechSynthesis.speak(speech);
    } catch (e) {
      // Voice unavailable: game continues normally.
    }
  },

  enableVoice() {
    this.voiceEnabled = true;
    this.say('Police voice announcements activated.', true);
  },

  disableVoice() {
    this.voiceEnabled = false;

    if (typeof window !== 'undefined' &&
        window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  },

  // ----------------------------------------------------------
  // WANTED LEVEL
  // ----------------------------------------------------------

  crime(n) {
    if (Game.peace) return;

    this.heat += n;
    this.calm = 0;
    this.lastKnown = null;

    if (this.heat >= 1) {
      this.heat = 0;

      if (this.wanted < this.maxWanted) {
        this.wanted++;

        Game.toast('Wanted level ' + this.wanted + '!');

        const messages = [
          '',
          'Attention. Police are responding to your location.',
          'Warning. Police pursuit is now active.',
          'Danger. Multiple police units are responding.',
          'Emergency. Police backup and helicopter deployed.',
          'Maximum wanted level. All available police units responding.'
        ];

        this.say(messages[this.wanted], true);

        this.calm = 0;
      }
    }
  },

  // ----------------------------------------------------------
  // CLEAR POLICE
  // ----------------------------------------------------------

  clear(silent = false) {
    if (!silent && this.wanted > 0) {
      this.say('Police pursuit has ended. You are no longer wanted.', true);
    }

    this.wanted = 0;
    this.heat = 0;
    this.arrest = 0;
    this.out = 0;
    this.calm = 0;
    this.heliAnnounced = false;
    this.lastKnown = null;
    this.searchTimer = 0;

    Vehicle.list = Vehicle.list.filter(
      v => !v.pol || v === Vehicle.cur
    );
  },

  // ----------------------------------------------------------
  // POLICE CAR SPAWNING
  // ----------------------------------------------------------

  spawn(P) {
    for (let k = 0; k < 12; k++) {
      const a = Math.random() * Math.PI * 2;
      const d = 100 + Math.random() * 60;

      const x = P.x + Math.cos(a) * d;
      const z = P.z + Math.sin(a) * d;

      if (Elevation.h(x, z) < 2) continue;
      if (Building.hit(x, z, 3)) continue;

      Vehicle.add({
        k: 'car',
        type: 'police',
        pol: true,
        m: Vehicle.mesh('police', 'black'),
        x,
        z,
        yaw: Math.random() * 6.28,
        mx: 44,
        ai: true,
        name: 'Police Cruiser',
        hp: 100,
        sp: 0,
        siren: true
      });

      return;
    }
  },

  // ----------------------------------------------------------
  // POLICE HELICOPTER
  // ----------------------------------------------------------

  spawnHeli(P) {
    Vehicle.add({
      k: 'heli',
      pol: true,
      m: Heli.mesh(true),
      m2: Heli.rotor(),
      x: P.x + 120,
      z: P.z,
      y: Elevation.h(P.x, P.z) + 60,
      ai: true,
      rad: 4,
      name: 'Police Helicopter',
      sp: 0
    });

    if (!this.heliAnnounced) {
      this.say('Attention. Police helicopter deployed.', true);
      Game.toast('POLICE HELICOPTER DEPLOYED');
      this.heliAnnounced = true;
    }
  },

  // ----------------------------------------------------------
  // POLICE DISPATCH
  // ----------------------------------------------------------

  dispatch(P, dt) {
    this.dispatchTimer -= dt;

    if (this.dispatchTimer > 0) return;

    this.dispatchTimer = 12;

    const count = Vehicle.list.filter(v => v.pol).length;

    if (count > this.lastPoliceCount) {
      if (this.wanted >= 3) {
        Game.toast('Police backup has arrived!');
      }
    }

    this.lastPoliceCount = count;
  },

  // ----------------------------------------------------------
  // POLICE SEARCH
  // ----------------------------------------------------------

  search(P, dt) {
    if (!this.wanted) return;

    this.searchTimer += dt;

    if (this.searchTimer > 8) {
      this.searchTimer = 0;

      if (this.lastKnown) {
        Game.toast('Police searching last known location');
      }
    }
  },

  // ----------------------------------------------------------
  // MAIN POLICE UPDATE
  // ----------------------------------------------------------

  update(dt, P) {
    this.voiceCooldown = Math.max(0, this.voiceCooldown - dt);

    if (Game.peace) {
      if (this.wanted || Vehicle.list.some(v => v.pol)) {
        this.clear(true);
      }
      return;
    }

    this.calm += dt;

    // Wanted level reduction
    if (this.wanted && this.calm > 25) {
      this.wanted--;
      this.calm = 0;

      Game.toast('Wanted level reduced');

      if (this.wanted === 0) {
        this.say('Police pursuit ended. You escaped.', true);
        Game.toast('WANTED LEVEL CLEARED');
      } else {
        this.say('Police response level reduced.');
      }
    }

    const pol = Vehicle.list.filter(v => v.pol);

    if (!this.wanted) {
      if (pol.length) {
        this.out += dt;

        if (this.out > 8) {
          this.clear(true);
        }
      }

      return;
    }

    this.out = 0;

    this.lastKnown = {
      x: P.x,
      z: P.z
    };

    // Police siren
    this.beep -= dt;

    if (this.beep < 0) {
      this.beep = 0.55;
      this.alt = !this.alt;

      if (typeof Snd !== 'undefined' && Snd.tone) {
        Snd.tone(
          this.alt ? 780 : 620,
          0.3,
          0.025,
          'square'
        );
      }
    }

    // Spawn police backup
    const policeCars = pol.filter(v => v.k === 'car').length;
    const requiredCars = this.wanted * 2;

    if (
      policeCars < requiredCars &&
      Math.random() < dt * 0.8
    ) {
      this.spawn(P);
    }

    // Helicopter deployment
    if (
      this.wanted >= 3 &&
      !pol.some(v => v.k === 'heli')
    ) {
      this.spawnHeli(P);
    }

    this.dispatch(P, dt);
    this.search(P, dt);

    // Police attack and arrest detection
    let near = false;

    for (const v of pol) {
      const d = Math.hypot(v.x - P.x, v.z - P.z);

      v.cd = (v.cd || 0) - dt;

      if (d < 55 && v.cd <= 0) {
        v.cd = 1 + Math.random();

        if (Math.random() < 0.4) {
          P.hp -= v.k === 'heli' ? 4 : 6;

          if (typeof Game.hurt === 'function') {
            Game.hurt();
          }
        }

        if (typeof Snd !== 'undefined' && Snd.shot) {
          Snd.shot(0, 0.2);
        }
      }

      // Arrest on foot
      if (
        v.k === 'car' &&
        d < 7 &&
        !P.cur &&
        P.mode === 'foot'
      ) {
        near = true;
      }
    }

    // Arrest countdown
    if (near) {
      this.arrest += dt;

      if (this.arrest > 3) {
        P.cash = Math.max(0, P.cash - 300);

        this.say('You have been arrested. Police have taken you into custody.', true);

        Game.toast('BUSTED! -$300');

        this.clear(true);
        Game.respawn();
      }
    } else {
      this.arrest = Math.max(0, this.arrest - dt);
    }
  },

  // ----------------------------------------------------------
  // POLICE VEHICLE AI
  // Compatible with Vehicle.js Police.ai(v, dt, P)
  // ----------------------------------------------------------

  ai(v, dt, P) {
    const dx = P.x - v.x;
    const dz = P.z - v.z;

    const d = Math.hypot(dx, dz);
    const want = Math.atan2(-dx, -dz);

    // HELICOPTER AI
    if (v.k === 'heli') {
      v.yaw += E.clamp(
        E.angd(want - v.yaw),
        -1.2 * dt,
        1.2 * dt
      );

      v.sp += (
        (d > 30 ? 34 : 0) - v.sp
      ) * dt;

      v.x -= Math.sin(v.yaw) * v.sp * dt;
      v.z -= Math.cos(v.yaw) * v.sp * dt;

      v.y += (
        Math.max(
          Elevation.h(v.x, v.z) + 30,
          P.y + 35
        ) - v.y
      ) * dt * 0.8;

      v.pit = -v.sp * 0.01;
      v.rot += dt * 30;

      return;
    }

    // POLICE CAR PURSUIT AI
    const turnSpeed = d < 15 ? 1.5 : 2.0;

    v.yaw += E.clamp(
      E.angd(want - v.yaw),
      -turnSpeed * dt,
      turnSpeed * dt
    );

    const targetSpeed = d > 10 ? 27 : 0;

    v.sp += (
      targetSpeed - v.sp
    ) * dt * 1.2;

    const nx = v.x - Math.sin(v.yaw) * v.sp * dt;
    const nz = v.z - Math.cos(v.yaw) * v.sp * dt;

    // Collision avoidance
    if (
      Elevation.h(nx, nz) < -0.6 ||
      Building.hit(nx, nz, 1.6)
    ) {
      v.sp *= -0.2;
      v.yaw += dt * 2;
    } else {
      v.x = nx;
      v.z = nz;
    }

    Vehicle.align(v, dt);
  }
};
