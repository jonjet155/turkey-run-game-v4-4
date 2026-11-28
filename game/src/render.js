// THE TURKEY HEIST — all drawing: AI backgrounds + AI sprites, code-drawn rest.
const Assets = {
  imgs: {},
  loaded: false,
  load(done) {
    const list = {
      farm: "assets/farm.jpg", kitchen: "assets/kitchen.jpg", woods: "assets/woods.jpg",
      turkey: "assets/turkey.png", farmer: "assets/farmer.png",
    };
    const keys = Object.keys(list);
    let n = 0;
    for (const k of keys) {
      const im = new Image();
      im.onload = () => { this.imgs[k] = im; if (++n === keys.length) { this.loaded = true; done && done(); } };
      im.onerror = () => { if (++n === keys.length) { this.loaded = true; done && done(); } };
      im.src = list[k];
    }
  },
};

const Render = {
  // ---------- helpers ----------
  rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  },
  pill(ctx, text, cx, y, fontPx, opts) {
    const o = opts || {};
    ctx.save();
    ctx.font = fontPx + 'px GameSans, "Noto Sans", sans-serif';
    const tw = ctx.measureText(text).width;
    const pad = o.pad != null ? o.pad : 16;
    const w = tw + pad * 2, h = fontPx + 18;
    const x = cx - w / 2;
    if (o.scrim) { // light scrim so the pill reads over busy AI art
      this.rr(ctx, x - 8, y - 8, w + 16, h + 16, 14);
      ctx.fillStyle = "rgba(255,244,214,0.55)";
      ctx.fill();
    }
    this.rr(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = o.bg || CFG.PILL_BG;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = o.border || CFG.PILL_BORDER;
    ctx.stroke();
    ctx.fillStyle = o.fg || CFG.PILL_TEXT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, y + h / 2 + 1);
    ctx.restore();
    return w;
  },
  scrim(ctx, x, y, w, h) {
    ctx.save();
    this.rr(ctx, x, y, w, h, 16);
    ctx.fillStyle = "rgba(255,244,214,0.45)";
    ctx.fill();
    ctx.restore();
  },
  goldText(ctx, text, cx, y, px) {
    ctx.save();
    ctx.font = px + 'px GameSerif, "Noto Serif Display", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const g = ctx.createLinearGradient(0, y - px / 2, 0, y + px / 2);
    g.addColorStop(0, "#fff3b0");
    g.addColorStop(0.45, "#ffd23e");
    g.addColorStop(1, "#e8960c");
    ctx.lineWidth = px / 6;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#4a2408";
    ctx.strokeText(text, cx, y);
    ctx.fillStyle = g;
    ctx.fillText(text, cx, y);
    ctx.restore();
  },

  // ---------- background ----------
  drawBackground(ctx, stageName, meters) {
    const key = stageName === "KITCHEN" ? "kitchen" : stageName === "WOODS" ? "woods" : "farm";
    const im = Assets.imgs[key];
    if (im) {
      const s = Math.max(CFG.W / im.width, CFG.H / im.height);
      const dw = im.width * s, dh = im.height * s;
      const shift = (meters * 6) % Math.max(1, dw - CFG.W);
      ctx.drawImage(im, -shift, (CFG.H - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = "#e8b25e";
      ctx.fillRect(0, 0, CFG.W, CFG.H);
    }
    // warm haze: keeps the bright AI art from fighting the HUD
    const hz = ctx.createLinearGradient(0, 0, 0, CFG.H);
    hz.addColorStop(0, "rgba(255,236,180,0.20)");
    hz.addColorStop(0.5, "rgba(255,236,180,0.0)");
    hz.addColorStop(1, "rgba(120,70,20,0.18)");
    ctx.fillStyle = hz;
    ctx.fillRect(0, 0, CFG.W, CFG.H);
  },
  drawForeground(ctx, stageName, meters, t) {
    // scrolling ground props (parallax layer) + ground shadow band
    ctx.save();
    ctx.fillStyle = "rgba(90,50,15,0.20)";
    ctx.fillRect(0, CFG.GROUND_Y + 46, CFG.W, CFG.H - CFG.GROUND_Y - 46);
    const off = (meters * CFG.PX_PER_M * 1.6) % 260;
    ctx.strokeStyle = "rgba(90,55,15,0.55)";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    for (let x = -off; x < CFG.W + 260; x += 260) {
      if (stageName === "KITCHEN") {
        // checkered floor edge scrolling under the kitchen table line
        ctx.fillStyle = (Math.floor(x / 130) % 2 === 0) ? "rgba(255,233,163,0.5)" : "rgba(150,60,20,0.35)";
        ctx.fillRect(x, CFG.GROUND_Y + 46, 130, 26);
      } else {
        // grass tufts / ferns
        ctx.beginPath();
        ctx.moveTo(x, CFG.GROUND_Y + 78);
        ctx.quadraticCurveTo(x + 8, CFG.GROUND_Y + 48, x + 16, CFG.GROUND_Y + 74);
        ctx.moveTo(x + 22, CFG.GROUND_Y + 78);
        ctx.quadraticCurveTo(x + 30, CFG.GROUND_Y + 44, x + 40, CFG.GROUND_Y + 74);
        ctx.stroke();
      }
    }
    ctx.restore();
  },
  shadow(ctx, cx, groundY, w) {
    ctx.save();
    ctx.fillStyle = "rgba(40,20,5,0.30)";
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 8, w / 2, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  // ---------- sprites ----------
  drawTurkey(ctx, cx, groundY, o) {
    const im = Assets.imgs.turkey;
    const w = o.w || CFG.TURKEY_W;
    const h = w * 562 / 814;
    const bob = o.bob || 0;
    const tilt = o.tilt || 0;
    ctx.save();
    ctx.translate(cx, groundY + (o.y || 0) - h / 2 + bob);
    ctx.rotate(tilt);
    if (im) ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
    return h;
  },
  drawFarmer(ctx, cx, groundY, o) {
    const im = Assets.imgs.farmer;
    const w = o.w || CFG.FARMER_W;
    const h = w * 636 / 326;
    const bob = o.bob || 0;
    ctx.save();
    ctx.translate(cx, groundY - h / 2 + bob);
    if (im) ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
    // "?" or "!" bubble above the straw hat
    if (o.mark) {
      const bx = cx + w * 0.28, by = groundY - h - 26;
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, 30, 0, Math.PI * 2);
      ctx.fillStyle = "#fff6d8";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#6b3f1d";
      ctx.stroke();
      ctx.fillStyle = o.mark === "!" ? "#c81e1e" : "#8a5a00";
      ctx.font = '52px GameSans, "Noto Sans", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(o.mark, bx, by + 2);
      ctx.restore();
    }
    return h;
  },
  drawCone(ctx, fx, fy, tx, strength) {
    // wide bright yellow vision cone from the farmer toward Gus
    const len = Math.max(120, tx - fx);
    const spread = 90 + strength * 110;
    ctx.save();
    const g = ctx.createLinearGradient(fx, 0, tx, 0);
    g.addColorStop(0, "rgba(255,220,60," + (0.55 + strength * 0.25) + ")");
    g.addColorStop(1, "rgba(255,220,60," + (0.10 + strength * 0.12) + ")");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(tx, fy - spread);
    ctx.lineTo(tx, fy + spread * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  // ---------- code-drawn props ----------
  drawHaystack(ctx, cx, groundY, w, h) {
    // golden hay mound: Gus hides behind it, head + tail peeking out
    ctx.save();
    ctx.translate(cx, groundY);
    ctx.fillStyle = "#e8b13c";
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = "#c78d1e";
    ctx.lineWidth = 4;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * w / 8, -h * 0.15);
      ctx.quadraticCurveTo(i * w / 8 + 8, -h * 0.6, i * w / 8 + 16, -h * 0.85);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(246,207,94,0.7)";
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * w / 7, -h * 0.3);
      ctx.quadraticCurveTo(i * w / 7 + 6, -h * 0.55, i * w / 7 + 10, -h * 0.7);
      ctx.stroke();
    }
    ctx.restore();
  },
  drawFence(ctx, cx, groundY) {
    ctx.save();
    ctx.strokeStyle = "#7a4a22";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 70, groundY - 96); ctx.lineTo(cx - 70, groundY);
    ctx.moveTo(cx + 70, groundY - 96); ctx.lineTo(cx + 70, groundY);
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cx - 84, groundY - 78); ctx.lineTo(cx + 84, groundY - 78);
    ctx.moveTo(cx - 84, groundY - 40); ctx.lineTo(cx + 84, groundY - 40);
    ctx.stroke();
    ctx.restore();
  },
  drawOven(ctx, cx, groundY) {
    ctx.save();
    ctx.translate(cx, groundY);
    ctx.fillStyle = "#2b2b30";
    this.rr(ctx, -95, -150, 190, 150, 10);
    ctx.fill();
    ctx.fillStyle = "#ff7a1a";
    this.rr(ctx, -62, -118, 124, 84, 6);
    ctx.fill();
    ctx.fillStyle = "#ffd23e";
    for (let i = 0; i < 4; i++) ctx.fillRect(-50 + i * 30, -112, 16, 72);
    ctx.fillStyle = "#1c1c20";
    ctx.fillRect(-95, -168, 190, 18);
    ctx.fillStyle = "rgba(255,150,40,0.5)";
    ctx.beginPath(); ctx.ellipse(0, -170, 60, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },
  drawKnife(ctx, cx, groundY, big) {
    const s = big ? 1.2 : 1;
    ctx.save();
    ctx.translate(cx, groundY - 60 * s);
    ctx.rotate(-0.6);
    ctx.fillStyle = "#dfe6ee";
    ctx.beginPath();
    ctx.moveTo(-110 * s, 0);
    ctx.lineTo(30 * s, -26 * s);
    ctx.lineTo(70 * s, 0);
    ctx.lineTo(30 * s, 26 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#8a94a3";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#4a2c14";
    this.rr(ctx, 66 * s, -16 * s, 62 * s, 32 * s, 10);
    ctx.fill();
    ctx.strokeStyle = "#2a1607";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  },
  drawPan(ctx, cx, groundY) {
    ctx.save();
    ctx.translate(cx, groundY);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-30 + i * 28, -70);
      ctx.quadraticCurveTo(-20 + i * 28, -100, -30 + i * 28, -128);
      ctx.stroke();
    }
    ctx.fillStyle = "#3a3a40";
    ctx.beginPath(); ctx.ellipse(0, -34, 74, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ff8c1a";
    ctx.beginPath(); ctx.ellipse(0, -40, 58, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#6b3f1d";
    ctx.fillRect(62, -52, 66, 12);
    ctx.restore();
  },
  drawCorn(ctx, cx, groundY, t) {
    const bob = Math.sin(t * 4 + cx) * 6;
    ctx.save();
    ctx.translate(cx, groundY - 52 + bob);
    // green husk leaves first (behind the cob), then the yellow cob
    ctx.fillStyle = "#3f8f2e";
    ctx.beginPath(); ctx.moveTo(-28, -6); ctx.quadraticCurveTo(-52, 34, -30, 52); ctx.quadraticCurveTo(-14, 30, -12, 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(28, -6); ctx.quadraticCurveTo(52, 34, 30, 52); ctx.quadraticCurveTo(14, 30, 12, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd23e";
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#a87e00";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "#d9a400";
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 14, -40); ctx.lineTo(i * 14, 40); ctx.stroke(); }
    for (let j = -2; j <= 2; j++) { ctx.beginPath(); ctx.moveTo(-26, j * 16); ctx.lineTo(26, j * 16); ctx.stroke(); }
    ctx.restore();
  },
  drawGravy(ctx, cx, groundY, t) {
    const bob = Math.sin(t * 4 + cx) * 6;
    ctx.save();
    ctx.translate(cx, groundY - 40 + bob);
    ctx.fillStyle = "#fff6e8";
    ctx.beginPath();
    ctx.moveTo(-52, -18); ctx.quadraticCurveTo(-52, 26, 0, 26); ctx.quadraticCurveTo(52, 26, 52, -18);
    ctx.quadraticCurveTo(20, -30, 0, -30); ctx.quadraticCurveTo(-20, -30, -52, -18);
    ctx.fill();
    ctx.strokeStyle = "#8a6a3a"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#c98a2e";
    ctx.beginPath(); ctx.ellipse(0, -16, 40, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c98a2e";
    ctx.fillRect(44, -26, 26, 8);
    ctx.restore();
  },

  // ---------- HUD + footer (identical on every shot) ----------
  drawHUD(ctx, w) {
    const y = 14;
    const pills = [
      "SCORE " + w.score,
      Math.floor(w.meters) + " m",
      w.stageName(),
      "DINNER IN " + fmtClock(w.clock),
      "\u2665".repeat(Math.max(0, w.hearts)) + "\u2661".repeat(Math.max(0, 3 - w.hearts)),
    ];
    if (w.shield) pills.push("SHIELD");
    ctx.save();
    ctx.font = '22px GameSans, "Noto Sans", sans-serif';
    const widths = pills.map((p) => ctx.measureText(p).width + 32 + 6);
    const gap = 10;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (pills.length - 1);
    let x = (CFG.W - total) / 2;
    for (let i = 0; i < pills.length; i++) {
      const cx = x + widths[i] / 2;
      this.pill(ctx, pills[i], cx, y, 22, { pad: 16 });
      x += widths[i] + gap;
    }
    // farmer gap bar
    const barW = 300, barX = (CFG.W - barW) / 2, barY = y + 52;
    this.scrim(ctx, barX - 92, barY - 6, barW + 184, 34);
    ctx.fillStyle = "#4a2408";
    ctx.font = '18px GameSans, "Noto Sans", sans-serif';
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.fillText("FARMER", barX - 10, barY + 11);
    ctx.fillStyle = "#fff6d8";
    this.rr(ctx, barX, barY, barW, 22, 11); ctx.fill();
    const frac = Math.max(0, Math.min(1, 1 - w.farmer.gap / 34));
    ctx.fillStyle = frac < 0.4 ? "#4e9b3a" : frac < 0.75 ? "#e8a100" : "#c81e1e";
    if (frac > 0.02) { this.rr(ctx, barX + 2, barY + 2, (barW - 4) * frac, 18, 9); ctx.fill(); }
    ctx.fillStyle = "#4a2408";
    ctx.textAlign = "left";
    ctx.fillText(w.gapLabel, barX + barW + 10, barY + 11);
    ctx.restore();
  },
  drawFooter(ctx) {
    ctx.save();
    ctx.fillStyle = "rgba(74,36,8,0.88)";
    ctx.fillRect(0, CFG.H - 36, CFG.W, 36);
    ctx.fillStyle = "#ffe9a3";
    ctx.font = '20px GameSans, "Noto Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(CFG.FOOTER, CFG.W / 2, CFG.H - 17);
    ctx.restore();
  },

  // ---------- entities ----------
  drawEntities(ctx, w, t) {
    for (const e of w.ents) {
      if (e.done) continue;
      const sx = CFG.TURKEY_X + (e.m - w.meters) * World.PX_PER_M;
      if (sx < -220 || sx > CFG.W + 220) continue;
      if (e.kind === "fence") this.drawFence(ctx, sx, CFG.GROUND_Y);
      else if (e.kind === "hay") this.drawHaystack(ctx, sx, CFG.GROUND_Y, 220, 92);
      else if (e.kind === "oven") { this.drawOven(ctx, sx, CFG.GROUND_Y); this.pill(ctx, "OVEN!", sx, CFG.GROUND_Y - 210, 26, { scrim: true }); }
      else if (e.kind === "knife") { this.drawKnife(ctx, sx, CFG.GROUND_Y, true); this.pill(ctx, "KNIFE!", sx, CFG.GROUND_Y - 230, 26, { scrim: true }); }
      else if (e.kind === "pan") this.drawPan(ctx, sx, CFG.GROUND_Y);
      else if (e.kind === "corn") this.drawCorn(ctx, sx, CFG.GROUND_Y, t);
      else if (e.kind === "gravy") this.drawGravy(ctx, sx, CFG.GROUND_Y, t);
    }
  },

  // ---------- main draw ----------
  draw(ctx, w, t) {
    const stage = w.stageName();
    this.drawBackground(ctx, stage, w.meters);
    const f = w.farmer;
    const farmerX = CFG.TURKEY_X - 90 - f.gap * 12;
    // vision cone (behind the sprites)
    if (w.mode !== "cover" && w.mode !== "escaped") {
      const strength = f.state === "chase" ? 1 : f.state === "suspicious" ? 0.75 : 0.25;
      this.drawCone(ctx, farmerX + 70, CFG.GROUND_Y - 235, CFG.TURKEY_X + 130, strength);
    }
    this.drawForeground(ctx, stage, w.meters, t);
    this.drawEntities(ctx, w, t);

    // farmer sprite (front-facing 3/4: he faces the camera / Gus, pitchfork left)
    // cover + escaped screens draw their own hero pair, so skip the in-run pair there
    if (w.mode !== "escaped" && w.mode !== "cover") {
      const mark = f.state === "chase" ? "!" : f.state === "suspicious" ? "?" : null;
      this.shadow(ctx, farmerX, CFG.GROUND_Y, 120);
      this.drawFarmer(ctx, farmerX, CFG.GROUND_Y, { mark, bob: f.state === "chase" ? Math.sin(t * 12) * 3 : 0 });
    }

    // Gus the turkey sprite
    const tk = w.turkey;
    const running = w.mode === "playing" && !tk.hidden;
    const bob = running ? Math.abs(Math.sin(t * 10)) * -5 : 0;
    const tilt = !tk.onGround ? (tk.vy < 0 ? -0.1 : 0.08) : 0;
    if (w.mode !== "escaped" && w.mode !== "cover") {
      this.shadow(ctx, CFG.TURKEY_X, CFG.GROUND_Y, 200);
      if (tk.hidden) {
        // hide pose: same running sprite, feet on the ground, sunk behind a
        // code-drawn haystack — head + fanned tail peek out above the hay
        this.drawTurkey(ctx, CFG.TURKEY_X, CFG.GROUND_Y, { y: 0, bob: Math.sin(t * 2) * 3 });
        this.drawHaystack(ctx, CFG.TURKEY_X, CFG.GROUND_Y, 300, 118);
        this.pill(ctx, "HIDDEN! +250", CFG.TURKEY_X, CFG.GROUND_Y - 268, 30, { scrim: true });
      } else {
        this.drawTurkey(ctx, CFG.TURKEY_X, CFG.GROUND_Y, { y: tk.y, bob, tilt });
        if (w.hideFlash > 0 && !tk.hidden) this.pill(ctx, "HIDE!", CFG.TURKEY_X, CFG.GROUND_Y - 268, 30, { scrim: true });
      }
    }
    if (w.shieldFlash > 0) this.pill(ctx, "SHIELD SAVED GUS!", CFG.W / 2, 150, 28, { scrim: true });
    if (w.hurtFlash > 0) {
      ctx.save();
      ctx.fillStyle = "rgba(200,30,30,0.18)";
      ctx.fillRect(0, 0, CFG.W, CFG.H);
      ctx.restore();
    }

    this.drawHUD(ctx, w);
    this.drawFooter(ctx);

    if (w.mode === "cover") this.drawCover(ctx, w, t);
    else if (w.mode === "caught") this.drawCaught(ctx, w);
    else if (w.mode === "escaped") this.drawEscaped(ctx, w);
  },

  drawCover(ctx, w, t) {
    // title + big sprites over the farm; HUD bar already drawn above
    ctx.save();
    ctx.fillStyle = "rgba(74,36,8,0.30)";
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.restore();
    this.goldText(ctx, "THE TURKEY HEIST", CFG.W / 2, 190, 96);
    this.pill(ctx, "GUS ESCAPES THANKSGIVING DINNER", CFG.W / 2, 268, 26, { pad: 22 });
    // hero turkey (big, centre-left) + farmer with cone (right)
    this.drawCone(ctx, 950, CFG.GROUND_Y - 235, 700, 0.5);
    this.shadow(ctx, 430, CFG.GROUND_Y, 260);
    this.drawTurkey(ctx, 430, CFG.GROUND_Y, { w: 380, bob: Math.sin(t * 3) * 4 });
    this.shadow(ctx, 980, CFG.GROUND_Y, 130);
    this.drawFarmer(ctx, 980, CFG.GROUND_Y, { w: 165, mark: "?" });
    this.pill(ctx, "PRESS ENTER TO RUN", CFG.W / 2, 560, 30, { pad: 24 });
    ctx.save();
    ctx.fillStyle = "#fff6d8";
    ctx.font = '22px GameSans, "Noto Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(74,36,8,0.9)";
    ctx.shadowBlur = 6;
    ctx.fillText("SPACE / UP — JUMP THE FENCE    •    HOLD DOWN — HIDE IN THE HAY    •    R — RESTART", CFG.W / 2, 620);
    ctx.restore();
  },
  drawCaught(ctx, w) {
    ctx.save();
    ctx.fillStyle = "rgba(90,10,10,0.55)";
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.restore();
    this.goldText(ctx, "CAUGHT!", CFG.W / 2, 250, 110);
    this.pill(ctx, w.caughtReason || "THE FARMER GOT GUS!", CFG.W / 2, 350, 26, { pad: 22 });
    this.pill(ctx, "SCORE " + w.score + "  •  " + Math.floor(w.meters) + " m", CFG.W / 2, 420, 26, { pad: 22 });
    this.pill(ctx, "PRESS R TO RUN AGAIN", CFG.W / 2, 500, 28, { pad: 24 });
  },
  drawEscaped(ctx, w) {
    // woods end screen: Gus BIG in the centre
    this.shadow(ctx, CFG.W / 2, CFG.GROUND_Y + 10, 380);
    this.drawTurkey(ctx, CFG.W / 2, CFG.GROUND_Y + 10, { w: 520 });
    this.goldText(ctx, "ESCAPED!", CFG.W / 2, 190, 110);
    this.pill(ctx, "GUS IS FREE — THANKSGIVING IS CANCELLED!", CFG.W / 2, 268, 26, { pad: 22 });
    this.pill(ctx, "SCORE " + w.score + "  •  1000 m", CFG.W / 2, 560, 28, { pad: 24 });
    this.pill(ctx, "PRESS R TO RUN AGAIN", CFG.W / 2, 630, 28, { pad: 24 });
  },
};
