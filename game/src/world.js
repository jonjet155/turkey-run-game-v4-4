// THE TURKEY HEIST — game state: Gus, the farmer AI, spawns, collisions, score.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const World = {
  PX_PER_M: 34,
  mode: "cover", // cover | playing | caught | escaped
  caughtReason: "",
  meters: 0,
  score: 0,
  bonus: 0,
  hearts: 3,
  shield: false,
  clock: CFG.FEAST_SECONDS,
  time: 0,
  turkey: { y: 0, vy: 0, onGround: true, hidden: false, hideId: -1 },
  farmer: { gap: CFG.START_GAP, state: "patrol", stateT: 0, hiddenT: 0 },
  ents: [], // {kind, m, done}
  nextSpawn: 40,
  rng: mulberry32(20261129),
  hideFlash: 0, // seconds left to show HIDE! / HIDDEN! +250
  hurtFlash: 0,
  shieldFlash: 0,
  gapLabel: "FAR AWAY",

  reset() {
    this.mode = "playing";
    this.caughtReason = "";
    this.meters = 0; this.score = 0; this.bonus = 0;
    this.hearts = 3; this.shield = false;
    this.clock = CFG.FEAST_SECONDS; this.time = 0;
    this.turkey = { y: 0, vy: 0, onGround: true, hidden: false, hideId: -1 };
    this.farmer = { gap: CFG.START_GAP, state: "patrol", stateT: 0, hiddenT: 0 };
    this.ents = [];
    this.nextSpawn = 40;
    this.rng = mulberry32(20261129);
    this.hideFlash = 0; this.hurtFlash = 0; this.shieldFlash = 0;
    this.gapLabel = "FAR AWAY";
    Input.clear();
  },
  toCover() {
    this.reset();
    this.mode = "cover";
    this.clock = CFG.FEAST_SECONDS;
  },

  stageName() { return stageFor(this.meters).name; },

  spawnAhead() {
    while (this.nextSpawn < this.meters + 60) {
      const m = this.nextSpawn;
      const stage = stageFor(m).name;
      const r = this.rng();
      if (stage === "BARNYARD") {
        if (r < 0.3) this.ents.push({ kind: "fence", m, done: false });
        else if (r < 0.5) this.ents.push({ kind: "hay", m, done: false });
        else if (r < 0.8) this.ents.push({ kind: "corn", m, done: false });
        else this.ents.push({ kind: "gravy", m, done: false });
      } else if (stage === "KITCHEN") {
        if (r < 0.28) this.ents.push({ kind: "oven", m, done: false });
        else if (r < 0.48) this.ents.push({ kind: "knife", m, done: false });
        else if (r < 0.62) this.ents.push({ kind: "pan", m, done: false });
        else if (r < 0.88) this.ents.push({ kind: "corn", m, done: false });
        else this.ents.push({ kind: "gravy", m, done: false });
      } else {
        if (r < 0.3) this.ents.push({ kind: "fence", m, done: false });
        else if (r < 0.5) this.ents.push({ kind: "knife", m, done: false });
        else if (r < 0.65) this.ents.push({ kind: "hay", m, done: false });
        else if (r < 0.9) this.ents.push({ kind: "corn", m, done: false });
        else this.ents.push({ kind: "gravy", m, done: false });
      }
      this.nextSpawn += 26 + this.rng() * 42;
    }
    this.ents = this.ents.filter((e) => e.m > this.meters - 12);
  },

  loseHeart(kind) {
    if (this.shield) {
      this.shield = false;
      this.shieldFlash = 1.6;
      AudioBox.shield();
      return;
    }
    this.hearts -= 1;
    this.hurtFlash = 0.9;
    AudioBox.hurt();
    if (this.hearts <= 0) this.endCaught(kind === "fence" ? "TRIPPED ON A FENCE!" : "THE FARMER'S KITCHEN GOT GUS!");
  },
  endCaught(reason) {
    if (this.mode !== "playing") return;
    this.mode = "caught";
    this.caughtReason = reason;
    AudioBox.caught();
  },
  endEscaped() {
    if (this.mode !== "playing") return;
    this.mode = "escaped";
    this.meters = CFG.ESCAPE_METERS;
    AudioBox.escaped();
  },

  update(dt) {
    if (this.mode !== "playing") return;
    this.time += dt;
    this.clock -= dt;
    if (this.clock <= 0) { this.clock = 0; this.endCaught("DINNER TIME! THE FEAST CLOCK RAN OUT."); return; }
    if (this.hideFlash > 0) this.hideFlash -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    if (this.shieldFlash > 0) this.shieldFlash -= dt;

    // --- jump ---
    const t = this.turkey;
    if (Input.consumeJump() && t.onGround && !t.hidden) {
      t.vy = CFG.JUMP_V; t.onGround = false; AudioBox.jump();
    }
    if (!t.onGround) {
      t.vy += CFG.GRAVITY * dt;
      t.y += t.vy * dt;
      if (t.y >= 0) { t.y = 0; t.vy = 0; t.onGround = true; }
    }

    // --- haystack hiding: hold DOWN near a haystack ---
    const nearHay = this.ents.find((e) => e.kind === "hay" && !e.done && Math.abs(e.m - this.meters) < 2.2);
    if (Input.downHeld && nearHay && t.onGround) {
      if (!t.hidden) {
        t.hidden = true;
        t.hideId = nearHay.m;
        this.bonus += 250;
        this.hideFlash = 2.2;
        AudioBox.hide();
      }
    } else if (t.hidden && !Input.downHeld) {
      t.hidden = false;
    }
    if (t.hidden && nearHay && nearHay.m !== t.hideId) t.hideId = nearHay.m;

    // --- run forward (not while hidden) ---
    const speed = t.hidden ? 0 : Math.min(8.6, CFG.RUN_SPEED + this.meters * 0.0012);
    this.meters += speed * dt;
    this.score = Math.floor(this.meters) * 10 + this.bonus;
    if (this.meters >= CFG.ESCAPE_METERS) { this.endEscaped(); return; }

    // --- farmer AI: patrol -> "?" suspicious -> "!" chase ---
    const f = this.farmer;
    f.stateT += dt;
    const visible = !t.hidden;
    if (visible) f.hiddenT = 0; else f.hiddenT += dt;
    if (f.state === "patrol") {
      f.gap = Math.min(34, f.gap + 0.7 * dt);
      if (visible && f.gap < 24) { f.state = "suspicious"; f.stateT = 0; }
    } else if (f.state === "suspicious") {
      f.gap -= 1.1 * dt;
      if (!visible && f.hiddenT > 1.0) { f.state = "patrol"; f.stateT = 0; f.gap = Math.min(34, f.gap + 4); }
      else if (visible && f.stateT > 2.4) { f.state = "chase"; f.stateT = 0; AudioBox.alarm(); }
    } else { // chase
      f.gap -= 2.6 * dt;
      if (!visible && f.hiddenT > 1.5) { f.state = "suspicious"; f.stateT = 0; f.gap = Math.min(34, f.gap + 5); }
      else if (f.gap > 30) { f.state = "patrol"; f.stateT = 0; }
    }
    this.gapLabel = f.gap > 20 ? "FAR AWAY" : f.gap > 10 ? "CLOSING IN" : f.gap > 4 ? "RIGHT BEHIND YOU!" : "HE'S ON YOUR TAIL!";
    if (f.gap <= CFG.CATCH_GAP) { this.endCaught("THE FARMER CAUGHT GUS!"); return; }

    // --- spawns + collisions ---
    this.spawnAhead();
    for (const e of this.ents) {
      if (e.done) continue;
      const d = Math.abs(e.m - this.meters);
      if (e.kind === "corn" && d < 1.6) {
        e.done = true; this.bonus += 100; this.score += 100; AudioBox.corn();
      } else if (e.kind === "gravy" && d < 1.6) {
        e.done = true; this.shield = true; AudioBox.shield();
      } else if (e.kind === "fence" && d < 1.3) {
        e.done = true;
        if (t.y > -80) this.loseHeart("fence"); // jumped clear if high enough
      } else if ((e.kind === "oven" || e.kind === "pan" || e.kind === "knife") && d < 1.5) {
        e.done = true;
        if (t.y > -95) this.loseHeart(e.kind); // jumped clear if high enough
      }
    }
  },
};
