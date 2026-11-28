// THE TURKEY HEIST — shared constants. One job: every number the game tunes.
const CFG = {
  W: 1280,
  H: 800,
  GROUND_Y: 648,
  FEAST_SECONDS: 150, // 2:30 on the dinner clock
  ESCAPE_METERS: 1000,
  RUN_SPEED: 7.2, // metres per second at full sprint
  GRAVITY: 2600,
  JUMP_V: -980,
  TURKEY_X: 390,
  TURKEY_W: 300, // sprite drawn width (player, ~2x the farm painting's turkey)
  FARMER_W: 148,
  START_GAP: 26, // metres of farmer behind Gus at the whistle
  CATCH_GAP: 0.5,
  STAGES: [
    { name: "BARNYARD", from: 0, to: 400, bg: "assets/farm.jpg" },
    { name: "KITCHEN", from: 400, to: 700, bg: "assets/kitchen.jpg" },
    { name: "WOODS", from: 700, to: 1000, bg: "assets/woods.jpg" },
  ],
  PILL_BG: "#ffe9a3",
  PILL_BORDER: "#6b3f1d",
  PILL_TEXT: "#4a2408",
  FOOTER: "THE TURKEY HEIST \u2022 GUS ESCAPES THANKSGIVING DINNER \u2022 MAKE.FUN",
};
function stageFor(meters) {
  for (const s of CFG.STAGES) if (meters < s.to || s === CFG.STAGES[CFG.STAGES.length - 1]) return s;
  return CFG.STAGES[0];
}
function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
