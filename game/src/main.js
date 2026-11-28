// THE TURKEY HEIST — boot + game loop. One job: wire input, world and render together.
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let lastT = 0;
let shotFrozen = false;

function frame(ts) {
  const t = ts / 1000;
  const dt = Math.min(0.05, lastT ? t - lastT : 0.016);
  lastT = t;
  if (Shots.current === 0) {
    // live play
    if (World.mode === "cover" && Input.consumeStart()) {
      World.reset();
      AudioBox.ensure();
      AudioBox.gobble();
    } else if (World.mode === "playing") {
      if (Input.consumeRestart()) World.reset();
      else World.update(dt);
    } else if ((World.mode === "caught" || World.mode === "escaped") && Input.consumeRestart()) {
      World.reset();
      AudioBox.gobble();
    }
    Render.draw(ctx, World, t);
    requestAnimationFrame(frame);
  } else if (!shotFrozen) {
    // staged screenshot: one frozen frame at a fixed time
    shotFrozen = true;
    Render.draw(ctx, World, 1.2);
  }
}

function boot() {
  Input.attach(() => AudioBox.ensure());
  const shot = Shots.read();
  World.toCover();
  if (shot) Shots.apply(shot);
  Assets.load(() => {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(frame));
    } else {
      requestAnimationFrame(frame);
    }
  });
}
boot();
