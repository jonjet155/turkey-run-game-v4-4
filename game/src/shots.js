// THE TURKEY HEIST — deterministic staged states for the 4 screenshots (?shot=1..4).
// Each shot is a real render of the game's own code, frozen at one readable moment.
const Shots = {
  current: 0,
  read() {
    const q = new URLSearchParams(window.location.search);
    const n = parseInt(q.get("shot") || "0", 10);
    return (n >= 1 && n <= 4) ? n : 0;
  },
  apply(n) {
    this.current = n;
    const w = World;
    if (n === 1) {
      // 1-cover: title + HUD bar + turkey sprite + farmer sprite + cone
      w.toCover();
      w.score = 0; w.meters = 0; w.clock = CFG.FEAST_SECONDS; w.hearts = 3;
      w.farmer.gap = 26; w.farmer.state = "suspicious"; w.gapLabel = "FAR AWAY";
    } else if (n === 2) {
      // 2-farm: hide moment — Gus peeking from the hay, farmer "?" + wide cone
      w.reset();
      w.mode = "playing";
      w.meters = 218; w.score = 1250; w.bonus = 250;
      w.clock = 118; w.hearts = 3; w.shield = false;
      w.turkey.hidden = true; w.turkey.hideId = 218;
      w.hideFlash = 2.2;
      w.farmer.gap = 15; w.farmer.state = "suspicious"; w.farmer.stateT = 1.2;
      w.gapLabel = "CLOSING IN";
      w.ents = [
        { kind: "hay", m: 218, done: false },
        { kind: "fence", m: 232, done: false },
        { kind: "corn", m: 226, done: false },
      ];
    } else if (n === 3) {
      // 3-kitchen: farmer "!" chase + bright cone + oven + big knife + SHIELD
      w.reset();
      w.mode = "playing";
      w.meters = 512; w.score = 2400; w.bonus = 640;
      w.clock = 76; w.hearts = 2; w.shield = true;
      w.farmer.gap = 6; w.farmer.state = "chase"; w.farmer.stateT = 1.0;
      w.gapLabel = "RIGHT BEHIND YOU!";
      w.ents = [
        { kind: "oven", m: 518, done: false },
        { kind: "pan", m: 524, done: false },
        { kind: "knife", m: 531, done: false },
        { kind: "corn", m: 514, done: false },
        { kind: "gravy", m: 506, done: false },
      ];
    } else if (n === 4) {
      // 4-end: Gus BIG centre + ESCAPED! + score + 1000 m + PRESS R
      w.reset();
      w.mode = "escaped";
      w.meters = CFG.ESCAPE_METERS; w.score = 3850; w.bonus = 1150;
      w.clock = 31; w.hearts = 2; w.shield = false;
      w.ents = [];
    }
  },
};
