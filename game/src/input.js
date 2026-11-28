// THE TURKEY HEIST — keyboard (and click) input. One job: turn keys into intents.
const Input = {
  jumpQueued: false,
  downHeld: false,
  startQueued: false,
  restartQueued: false,
  _seen: {},
  attach(onFirstGesture) {
    window.addEventListener("keydown", (e) => {
      if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      onFirstGesture && onFirstGesture();
      if (e.code === "Space" || e.code === "ArrowUp") this.jumpQueued = true;
      if (e.code === "ArrowDown") this.downHeld = true;
      if (e.code === "Enter" || e.code === "Space") this.startQueued = true;
      if (e.code === "KeyR") this.restartQueued = true;
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "ArrowDown") this.downHeld = false;
    });
    window.addEventListener("mousedown", () => {
      onFirstGesture && onFirstGesture();
      this.startQueued = true;
    });
  },
  consumeJump() { const j = this.jumpQueued; this.jumpQueued = false; return j; },
  consumeStart() { const s = this.startQueued; this.startQueued = false; return s; },
  consumeRestart() { const r = this.restartQueued; this.restartQueued = false; return r; },
  clear() { this.jumpQueued = false; this.startQueued = false; this.restartQueued = false; },
};
