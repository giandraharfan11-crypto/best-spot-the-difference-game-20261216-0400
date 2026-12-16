"use strict";
/* Procedural diorama art: a floating Nusantara garden island painted on canvas.
   buildScene() lays out every object once; drawScene() paints the same layout into
   either panel, applying that level's differences to the right-hand panel only. */
const PANEL_W = 600;
const PANEL_H = 544;

function buildScene(level) {
  const rng = mulberry32(level.seed);
  const els = [];
  const add = (kind, x, y, s, c, v) => { els.push({ kind, x, y, s, c, v: v || 0 }); return els[els.length - 1]; };
  // Sky life
  for (let i = 0; i < 6; i++) add("cloud", 55 + i * 100 + randRange(rng, -22, 22), randRange(rng, 34, 118), randRange(rng, 0.7, 1.25), 0, i);
  for (let i = 0; i < 5; i++) add("bird", randRange(rng, 60, 545), randRange(rng, 52, 168), randRange(rng, 0.8, 1.2), pickFrom(rng, ["#263238", "#6a1b9a", "#c62828", "#1565c0"]), i);
  add("kite", randRange(rng, 120, 200), randRange(rng, 92, 140), 1, pickFrom(rng, ["#e91e63", "#fb8c00", "#00acc1"]), 0);
  add("kite", randRange(rng, 400, 500), randRange(rng, 70, 120), 0.8, pickFrom(rng, ["#8e24aa", "#43a047", "#fdd835"]), 1);
  for (let i = 0; i < 7; i++) add("lantern", 48 + i * 84, 150 + Math.sin(i * 1.1) * 14, randRange(rng, 0.8, 1.05), pickFrom(rng, ["#ff5252", "#ffb300", "#ff80ab", "#69f0ae", "#40c4ff"]), i);
  // Back row of stilt houses on the plateau
  const backX = [78, 178, 282, 388, 492];
  backX.forEach((x, i) => add("house", x + randRange(rng, -10, 10), 318, randRange(rng, 0.78, 0.92), i, i));
  // Trees between and behind houses
  [34, 128, 232, 336, 442, 552].forEach((x, i) => add("tree", x + randRange(rng, -8, 8), 330, randRange(rng, 0.85, 1.2), i % 3, i));
  add("palm", 66, 428, 1.05, 0, 0);
  add("palm", 540, 424, 0.95, 1, 1);
  // Market stalls and lamps on the front terrace
  [118, 300, 478].forEach((x, i) => add("stall", x + randRange(rng, -8, 8), 446, randRange(rng, 0.92, 1.05), i, i));
  [196, 392].forEach((x, i) => add("lamp", x, 452, 1, i, i));
  add("lamp", 34, 462, 0.9, 2, 2);
  add("lamp", 570, 462, 0.9, 3, 3);
  // Villagers going about their day
  const skins = ["#8d5524", "#a9713f", "#c68642", "#e0ac69"];
  const shirts = ["#e53935", "#1e88e5", "#fdd835", "#8e24aa", "#00acc1", "#fb8c00"];
  for (let i = 0; i < 6; i++) {
    add("person", 70 + i * 92 + randRange(rng, -16, 16), 486 + (i % 2) * 14, randRange(rng, 0.9, 1.1),
      pickFrom(rng, shirts), i).skin = pickFrom(rng, skins);
  }
  // Foreground flowers, bushes, boats on the cloud sea
  for (let i = 0; i < 9; i++) add("flower", 36 + i * 66 + randRange(rng, -14, 14), randRange(rng, 500, 528), randRange(rng, 0.85, 1.25),
    pickFrom(rng, ["#ec407a", "#ffca28", "#ab47bc", "#ef5350", "#ffffff"]), i);
  add("bush", 160, 500, 1, 0, 0);
  add("bush", 438, 504, 1.1, 1, 1);
  add("boat", 84, 516, 0.9, pickFrom(rng, ["#8d6e63", "#5d4037", "#795548"]), 0);
  add("boat", 512, 520, 0.8, pickFrom(rng, ["#6d4c41", "#4e342e"]), 1);
  add("flag", 300, 238, 1, pickFrom(rng, ["#e53935", "#fdd835", "#1e88e5"]), 0);
  add("windmill", 300, 330, 1, 0, 0);
  return els;
}

/* Choose well-spread difference targets so the hunt covers the whole picture. */
function chooseDifferences(level, els) {
  const rng = mulberry32(level.seed * 7 + 13);
  const flippable = { kite: 1, boat: 1, flag: 1, person: 1, bird: 1 };
  const pool = shuffleInPlace(rng, els.map((el, i) => i).filter((i) => els[i].kind !== "windmill"));
  const chosen = [];
  for (const idx of pool) {
    if (chosen.length >= level.diffs - 1) break;
    const el = els[idx];
    if (chosen.some((c) => Math.hypot(els[c.idx].x - el.x, els[c.idx].y - el.y) < 96)) continue;
    chosen.push({ idx });
  }
  const kinds = shuffleInPlace(rng, DIFF_KINDS.filter((k) => k !== "appear"));
  const diffs = chosen.map((c, i) => {
    const el = els[c.idx];
    let kind = kinds[i % kinds.length];
    if (kind === "flip" && !flippable[el.kind]) kind = "recolor";
    if (kind === "grow" && (el.kind === "house" || el.kind === "stall")) kind = "recolor";
    if (kind === "shift" && el.kind === "house") kind = "vanish";
    return { idx: c.idx, kind, x: el.x, y: el.y - elementLift(el), r: 40, found: false };
  });
  // One thing appears only in the right picture.
  const extraKinds = ["lantern", "bird", "flower", "kite"];
  const ek = pickFrom(rng, extraKinds);
  const spots = { lantern: [300, 196], bird: [300, 96], flower: [300, 518], kite: [300, 128] };
  const extra = { kind: ek, x: spots[ek][0] + randRange(rng, -70, 70), y: spots[ek][1], s: 1.05,
    c: pickFrom(rng, ["#ff5252", "#ffd740", "#69f0ae", "#40c4ff"]), v: 9 };
  diffs.push({ idx: -1, kind: "appear", extra, x: extra.x, y: extra.y - elementLift(extra), r: 40, found: false });
  return shuffleInPlace(rng, diffs);
}
function elementLift(el) {
  const lifts = { house: 52, stall: 40, tree: 62, palm: 70, lamp: 58, person: 30, windmill: 66, flag: 26 };
  return (lifts[el.kind] || 8) * (el.s || 1);
}
function altColour(el, level) {
  const swaps = { "#e53935": "#1e88e5", "#1e88e5": "#fdd835", "#fdd835": "#8e24aa", "#8e24aa": "#00acc1",
    "#00acc1": "#fb8c00", "#fb8c00": "#e53935", "#ec407a": "#ffee58", "#ffca28": "#ab47bc",
    "#ab47bc": "#66bb6a", "#ef5350": "#42a5f5", "#ffffff": "#ec407a", "#263238": "#c62828",
    "#6a1b9a": "#fdd835", "#c62828": "#1565c0", "#1565c0": "#ef6c00", "#e91e63": "#00acc1",
    "#8e24aa": "#fdd835", "#43a047": "#e91e63", "#ff5252": "#40c4ff", "#ffb300": "#69f0ae",
    "#ff80ab": "#ffd740", "#69f0ae": "#ff5252", "#40c4ff": "#ffb300", "#8d6e63": "#26a69a",
    "#5d4037": "#ab47bc", "#795548": "#ef5350", "#6d4c41": "#fdd835", "#4e342e": "#42a5f5" };
  if (typeof el.c === "string" && swaps[el.c]) return swaps[el.c];
  if (el.kind === "house") return (el.c + 2) % level.roof.length;
  if (el.kind === "stall") return (el.c + 1) % 3;
  if (el.kind === "tree" || el.kind === "bush") return (el.c + 1) % 3;
  if (el.kind === "lamp") return (el.c + 2) % 4;
  return el.c;
}

/* ---------- background: sky, volcano, island, terraces, cloud sea ---------- */
function drawBackground(ctx, level, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  sky.addColorStop(0, level.sky[0]); sky.addColorStop(0.55, level.sky[1]); sky.addColorStop(1, level.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  const rng = mulberry32(level.seed + 99);
  if (level.night) {
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 90; i++) { ctx.globalAlpha = 0.35 + rng() * 0.65; ctx.fillRect(rng() * PANEL_W, rng() * 240, 2, 2); }
    ctx.globalAlpha = 1;
  }
  // Sun or moon with a soft halo
  const sx = level.sunX * PANEL_W, sy = level.sunY * PANEL_H;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 92);
  halo.addColorStop(0, "rgba(255,244,190,0.85)"); halo.addColorStop(1, "rgba(255,244,190,0)");
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sx, sy, 92, 0, 7); ctx.fill();
  ctx.fillStyle = level.sun; ctx.beginPath(); ctx.arc(sx, sy, level.night ? 24 : 30, 0, 7); ctx.fill();
  if (level.night) { ctx.fillStyle = level.sky[0]; ctx.beginPath(); ctx.arc(sx + 11, sy - 6, 20, 0, 7); ctx.fill(); }
  // Rainbow on the bright scenes
  if (level.seed === 4242 || level.seed === 1601) {
    const bands = ["rgba(239,83,80,.5)", "rgba(255,167,38,.5)", "rgba(255,238,88,.5)", "rgba(102,187,106,.5)", "rgba(66,165,245,.5)"];
    bands.forEach((col, i) => {
      ctx.strokeStyle = col; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(300, 360, 268 - i * 10, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    });
  }
  // Distant volcano with a smoke plume, and far floating islets
  drawVolcano(ctx, 96, 318, 150, level, t);
  drawVolcano(ctx, 520, 330, 104, level, t + 2);
  drawFarIslet(ctx, 196, 206, 0.8, level);
  drawFarIslet(ctx, 428, 188, 0.62, level);
  drawFarIslet(ctx, 300, 150, 0.45, level);
  // The island: grassy plateau, soil rim, rocky underside
  ctx.fillStyle = level.soil;
  ctx.beginPath();
  ctx.moveTo(18, 330); ctx.quadraticCurveTo(300, 286, 582, 330);
  ctx.quadraticCurveTo(520, 452, 402, 500); ctx.quadraticCurveTo(330, 532, 300, 540);
  ctx.quadraticCurveTo(262, 528, 196, 498); ctx.quadraticCurveTo(76, 450, 18, 330);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  for (let i = 0; i < 26; i++) { const x = 60 + rng() * 480, y = 452 + rng() * 66; ctx.beginPath(); ctx.ellipse(x, y, 12 + rng() * 20, 5 + rng() * 6, 0, 0, 7); ctx.fill(); }
  const grass = ctx.createLinearGradient(0, 290, 0, 480);
  grass.addColorStop(0, level.ground); grass.addColorStop(1, level.groundDark);
  ctx.fillStyle = grass;
  ctx.beginPath();
  ctx.moveTo(14, 334); ctx.quadraticCurveTo(300, 284, 586, 334);
  ctx.quadraticCurveTo(560, 424, 470, 468); ctx.quadraticCurveTo(300, 500, 130, 468);
  ctx.quadraticCurveTo(40, 424, 14, 334);
  ctx.fill();
  // Terrace arcs and a stepping-stone path
  ctx.strokeStyle = "rgba(255,255,255,0.20)"; ctx.lineWidth = 7;
  [352, 392, 432].forEach((y) => { ctx.beginPath(); ctx.moveTo(30, y); ctx.quadraticCurveTo(300, y - 34, 570, y); ctx.stroke(); });
  ctx.fillStyle = "rgba(255,248,220,0.75)";
  for (let i = 0; i < 9; i++) { const x = 84 + i * 54, y = 468 + Math.sin(i * 1.4) * 7; ctx.beginPath(); ctx.ellipse(x, y, 17, 6, 0, 0, 7); ctx.fill(); }
  // Grass tufts and tiny blossoms sprinkled identically in both panels
  for (let i = 0; i < 130; i++) {
    const x = 26 + rng() * 548, y = 336 + rng() * 148;
    ctx.strokeStyle = "rgba(20,80,35,0.55)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 8); ctx.moveTo(x + 3, y); ctx.lineTo(x + 6, y - 7); ctx.stroke();
    if (rng() < 0.3) { ctx.fillStyle = pickFrom(rng, ["#fff59d", "#f8bbd0", "#ffffff"]); ctx.beginPath(); ctx.arc(x + 7, y - 4, 2.6, 0, 7); ctx.fill(); }
  }
  // Waterfall spilling off the island into the cloud sea
  const wx = 556;
  const falls = ctx.createLinearGradient(0, 360, 0, 540);
  falls.addColorStop(0, "rgba(160,225,255,0.95)"); falls.addColorStop(1, "rgba(160,225,255,0.15)");
  ctx.fillStyle = falls;
  ctx.beginPath(); ctx.moveTo(wx - 11, 366); ctx.lineTo(wx + 13, 366); ctx.lineTo(wx + 20, 538); ctx.lineTo(wx - 18, 538); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const off = ((t * 60 + i * 46) % 170);
    ctx.beginPath(); ctx.moveTo(wx - 6 + i * 6, 372 + off); ctx.lineTo(wx - 4 + i * 6, 396 + off); ctx.stroke();
  }
  // Butterflies drifting over the terraces, identical in both pictures
  const wingCols = ["#ff80ab", "#82b1ff", "#ffd180", "#b9f6ca"];
  for (let i = 0; i < 6; i++) {
    const bx = 70 + i * 92 + Math.sin(t * 0.9 + i * 2.3) * 14;
    const by = 356 + (i % 3) * 44 + Math.cos(t * 1.3 + i * 1.7) * 9;
    const flap = 0.35 + Math.abs(Math.sin(t * 9 + i * 2)) * 0.65;
    ctx.fillStyle = wingCols[i % wingCols.length];
    ctx.beginPath(); ctx.ellipse(bx - 6 * flap, by, 7 * flap, 5, -0.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(bx + 6 * flap, by, 7 * flap, 5, 0.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#37474f"; ctx.beginPath(); ctx.ellipse(bx, by + 1, 2, 5, 0, 0, 7); ctx.fill();
  }
  // Cloud sea along the bottom
  for (let i = 0; i < 15; i++) {
    const x = i * 44 + Math.sin(t * 0.4 + i) * 4, y = 522 + (i % 3) * 9;
    drawPuff(ctx, x, y, 34 + (i % 4) * 7, level.cloud);
  }
}
function drawPuff(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  [[0, 0, 1], [-0.75, 0.16, 0.68], [0.75, 0.16, 0.72], [-0.35, -0.28, 0.62], [0.38, -0.3, 0.66]].forEach((p) => {
    ctx.beginPath(); ctx.arc(x + p[0] * r, y + p[1] * r, r * p[2] * 0.62, 0, 7); ctx.fill();
  });
}
function drawVolcano(ctx, x, baseY, h, level, t) {
  ctx.fillStyle = level.far;
  ctx.beginPath(); ctx.moveTo(x - h * 0.95, baseY); ctx.lineTo(x - 16, baseY - h); ctx.lineTo(x + 16, baseY - h); ctx.lineTo(x + h * 0.95, baseY); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath(); ctx.moveTo(x - 26, baseY - h + 26); ctx.lineTo(x - 16, baseY - h); ctx.lineTo(x + 16, baseY - h); ctx.lineTo(x + 27, baseY - h + 27);
  ctx.lineTo(x + 9, baseY - h + 18); ctx.lineTo(x - 3, baseY - h + 30); ctx.lineTo(x - 14, baseY - h + 17); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 4; i++) {
    const rise = ((t * 14 + i * 26) % 104);
    ctx.globalAlpha = 0.75 - rise / 150;
    ctx.beginPath(); ctx.arc(x + rise * 0.24, baseY - h - 8 - rise, 9 + rise * 0.16, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawFarIslet(ctx, x, y, s, level) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = level.mid;
  ctx.beginPath(); ctx.moveTo(-52, 0); ctx.quadraticCurveTo(0, -16, 52, 0); ctx.quadraticCurveTo(24, 30, 0, 44); ctx.quadraticCurveTo(-26, 30, -52, 0); ctx.fill();
  ctx.fillStyle = level.wall[0]; ctx.fillRect(-14, -30, 28, 24);
  ctx.fillStyle = level.roof[0];
  ctx.beginPath(); ctx.moveTo(-20, -30); ctx.lineTo(0, -48); ctx.lineTo(20, -30); ctx.fill();
  ctx.fillStyle = level.tree[0];
  ctx.beginPath(); ctx.arc(30, -18, 13, 0, 7); ctx.arc(-32, -14, 10, 0, 7); ctx.fill();
  ctx.restore();
}

/* ---------- one painter per object kind ---------- */
function drawElement(ctx, el, level, t, flip) {
  ctx.save();
  ctx.translate(el.x, el.y);
  ctx.scale((flip ? -1 : 1) * el.s, el.s);
  const painters = { cloud: paintCloud, bird: paintBird, kite: paintKite, lantern: paintLantern,
    house: paintHouse, tree: paintTree, palm: paintPalm, stall: paintStall, lamp: paintLamp,
    person: paintPerson, flower: paintFlower, bush: paintBush, boat: paintBoat, flag: paintFlag,
    windmill: paintWindmill };
  (painters[el.kind] || paintFlower)(ctx, el, level, t);
  ctx.restore();
}
function paintCloud(ctx, el, level, t) {
  const drift = Math.sin(t * 0.25 + el.v * 1.7) * 5;
  drawPuff(ctx, drift, 0, 34, level.cloud);
  ctx.fillStyle = "rgba(120,150,200,0.25)";
  ctx.beginPath(); ctx.ellipse(drift, 13, 30, 8, 0, 0, 7); ctx.fill();
}
function paintBird(ctx, el, level, t) {
  const flap = Math.sin(t * 7 + el.v * 2.1) * 7;
  ctx.strokeStyle = el.c; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-17, flap); ctx.quadraticCurveTo(-7, -7, 0, 0);
  ctx.quadraticCurveTo(7, -7, 17, flap);
  ctx.stroke();
  ctx.fillStyle = el.c; ctx.beginPath(); ctx.ellipse(0, 2, 6, 4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffb300"; ctx.beginPath(); ctx.moveTo(6, 1); ctx.lineTo(13, 3); ctx.lineTo(6, 5); ctx.fill();
}
function paintKite(ctx, el, level, t) {
  const sway = Math.sin(t * 1.6 + el.v * 2.4) * 5;
  ctx.translate(sway, Math.cos(t * 1.3 + el.v) * 3);
  ctx.strokeStyle = "rgba(40,40,60,0.55)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, 22); ctx.quadraticCurveTo(-16, 62, -30, 108); ctx.stroke();
  ctx.fillStyle = el.c;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(19, 0); ctx.lineTo(0, 26); ctx.lineTo(-19, 0); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(19, 0); ctx.lineTo(0, 0); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, 26); ctx.moveTo(-19, 0); ctx.lineTo(19, 0); ctx.stroke();
  const tailCols = ["#ef5350", "#ffee58", "#66bb6a", "#42a5f5"];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = tailCols[i];
    const ty = 30 + i * 13, tx = Math.sin(t * 3 + i) * 5 - i * 3;
    ctx.beginPath(); ctx.moveTo(tx - 6, ty); ctx.lineTo(tx + 6, ty); ctx.lineTo(tx, ty + 9); ctx.fill();
  }
}
function paintLantern(ctx, el, level, t) {
  const sway = Math.sin(t * 1.8 + el.v * 1.3) * 3;
  ctx.translate(sway, 0);
  if (level.night) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    glow.addColorStop(0, "rgba(255,205,90,0.75)"); glow.addColorStop(1, "rgba(255,205,90,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = "rgba(60,40,20,0.8)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, -13); ctx.stroke();
  ctx.fillStyle = el.c;
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 16, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.28)"; ctx.lineWidth = 1.6;
  [-8, -4, 0, 4, 8].forEach((x) => { ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(x) + 2, 16, 0, 0, 7); ctx.stroke(); });
  ctx.fillStyle = "#5d4037"; ctx.fillRect(-6, -18, 12, 5); ctx.fillRect(-6, 13, 12, 5);
  ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, 30); ctx.stroke();
}
function paintHouse(ctx, el, level) {
  const roof = level.roof[el.c % level.roof.length];
  const wall = level.wall[el.c % level.wall.length];
  ctx.fillStyle = "rgba(0,0,0,0.20)"; ctx.beginPath(); ctx.ellipse(0, 4, 46, 8, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#6d4c2f"; ctx.lineWidth = 5;
  [[-30, 0], [-10, 0], [12, 0], [32, 0]].forEach((p) => { ctx.beginPath(); ctx.moveTo(p[0], -18); ctx.lineTo(p[0], 2); ctx.stroke(); });
  ctx.fillStyle = wall; ctx.fillRect(-38, -64, 76, 48);
  ctx.strokeStyle = "rgba(90,60,30,0.5)"; ctx.lineWidth = 2; ctx.strokeRect(-38, -64, 76, 48);
  ctx.fillStyle = "rgba(0,0,0,0.08)"; ctx.fillRect(-38, -34, 76, 5);
  // Steep saddle roof with upturned eaves, in the island style
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(-52, -60); ctx.quadraticCurveTo(-30, -74, -18, -92); ctx.quadraticCurveTo(0, -102, 18, -92);
  ctx.quadraticCurveTo(30, -74, 52, -60); ctx.quadraticCurveTo(26, -68, 0, -68); ctx.quadraticCurveTo(-26, -68, -52, -60);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.30)"; ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 11, -66); ctx.quadraticCurveTo(i * 13, -82, i * 7, -94); ctx.stroke(); }
  ctx.fillStyle = "#ffd54f"; ctx.beginPath(); ctx.arc(0, -99, 4.5, 0, 7); ctx.fill();
  // Door, glowing windows, flower box
  ctx.fillStyle = "#6d4c2f"; ctx.fillRect(-9, -44, 18, 28);
  ctx.fillStyle = "#ffd54f"; ctx.beginPath(); ctx.arc(5, -30, 2.4, 0, 7); ctx.fill();
  [[-30, -56], [16, -56]].forEach((w) => {
    ctx.fillStyle = level.night ? "#ffe082" : "#b3e5fc"; ctx.fillRect(w[0], w[1], 15, 16);
    ctx.strokeStyle = "#6d4c2f"; ctx.lineWidth = 2; ctx.strokeRect(w[0], w[1], 15, 16);
    ctx.beginPath(); ctx.moveTo(w[0] + 7.5, w[1]); ctx.lineTo(w[0] + 7.5, w[1] + 16); ctx.stroke();
  });
  ctx.fillStyle = "#8d5524"; ctx.fillRect(-32, -38, 19, 6);
  ["#ec407a", "#ffee58", "#ffffff"].forEach((col, i) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-28 + i * 7, -40, 3.4, 0, 7); ctx.fill(); });
}
function paintTree(ctx, el, level) {
  const greens = level.tree;
  ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(0, 3, 30, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#6d4c2f";
  ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-3, -44); ctx.lineTo(3, -44); ctx.lineTo(6, 0); ctx.fill();
  ctx.strokeStyle = "#6d4c2f"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(-20, -56); ctx.moveTo(0, -40); ctx.lineTo(20, -60); ctx.stroke();
  const blobs = [[0, -78, 34], [-26, -58, 24], [26, -60, 25], [-12, -94, 22], [15, -92, 21]];
  blobs.forEach((b, i) => { ctx.fillStyle = greens[(el.c + i) % greens.length]; ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, 7); ctx.fill(); });
  ctx.fillStyle = "rgba(255,255,255,0.20)";
  ctx.beginPath(); ctx.arc(-12, -92, 16, 0, 7); ctx.fill();
  const fruit = ["#ff7043", "#ffd54f", "#ec407a"][el.c % 3];
  ctx.fillStyle = fruit;
  [[-20, -70], [8, -84], [24, -56], [-4, -58], [16, -98]].forEach((p) => { ctx.beginPath(); ctx.arc(p[0], p[1], 4, 0, 7); ctx.fill(); });
}
function paintPalm(ctx, el, level, t) {
  ctx.strokeStyle = "#795548"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -52, 20, -92); ctx.stroke();
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 2;
  [0.25, 0.5, 0.75].forEach((f) => { ctx.beginPath(); ctx.moveTo(2 + f * 16, -f * 88); ctx.lineTo(10 + f * 16, -f * 88 - 3); ctx.stroke(); });
  const sway = Math.sin(t * 1.2 + el.v * 2) * 0.05;
  ctx.save(); ctx.translate(20, -92); ctx.rotate(sway);
  for (let i = 0; i < 7; i++) {
    const a = -2.7 + i * 0.52;
    ctx.strokeStyle = level.tree[i % level.tree.length]; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.cos(a) * 34, Math.sin(a) * 34 - 8, Math.cos(a) * 58, Math.sin(a) * 58 + 18);
    ctx.stroke();
  }
  ctx.fillStyle = "#6d4c2f";
  [[-6, 4], [6, 5], [0, 10]].forEach((p) => { ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, 7); ctx.fill(); });
  ctx.restore();
}
function paintStall(ctx, el, level) {
  const awnings = [["#e53935", "#ffffff"], ["#1e88e5", "#ffffff"], ["#fb8c00", "#fff3e0"]];
  const pair = awnings[el.c % awnings.length];
  ctx.fillStyle = "rgba(0,0,0,0.20)"; ctx.beginPath(); ctx.ellipse(0, 4, 52, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#8d6e63"; ctx.fillRect(-44, -34, 88, 34);
  ctx.fillStyle = "#6d4c41"; ctx.fillRect(-44, -34, 88, 7);
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 2;
  [-22, 0, 22].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, -27); ctx.lineTo(x, 0); ctx.stroke(); });
  // Crates of fruit on the counter
  const fruits = ["#ff7043", "#ffd54f", "#66bb6a", "#ec407a", "#ab47bc"];
  for (let crate = 0; crate < 3; crate++) {
    const cx = -32 + crate * 32;
    ctx.fillStyle = "#a1887f"; ctx.fillRect(cx - 13, -46, 26, 12);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = fruits[(crate * 2 + i) % fruits.length];
      ctx.beginPath(); ctx.arc(cx - 9 + i * 4.6, -48 - (i % 2) * 4, 4.4, 0, 7); ctx.fill();
    }
  }
  ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-46, -34); ctx.lineTo(-46, -76); ctx.moveTo(46, -34); ctx.lineTo(46, -76); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = pair[i % 2];
    ctx.beginPath();
    ctx.moveTo(-54 + i * 18, -74); ctx.lineTo(-36 + i * 18, -74); ctx.lineTo(-40 + i * 18, -92); ctx.lineTo(-50 + i * 18, -92);
    ctx.fill();
    ctx.beginPath(); ctx.arc(-45 + i * 18, -74, 6.5, 0, Math.PI); ctx.fill();
  }
  ctx.fillStyle = "#ffd54f"; ctx.beginPath(); ctx.arc(0, -96, 5, 0, 7); ctx.fill();
}
function paintLamp(ctx, el, level) {
  const glows = ["#ffd54f", "#ff8a65", "#81d4fa", "#ce93d8"];
  const col = glows[el.c % glows.length];
  ctx.strokeStyle = "#37474f"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -74); ctx.quadraticCurveTo(0, -86, 14, -86); ctx.stroke();
  ctx.fillStyle = "#37474f"; ctx.fillRect(-8, -3, 16, 5);
  const glow = ctx.createRadialGradient(17, -76, 2, 17, -76, level.night ? 44 : 28);
  glow.addColorStop(0, level.night ? "rgba(255,213,79,0.8)" : "rgba(255,236,170,0.55)");
  glow.addColorStop(1, "rgba(255,213,79,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(17, -76, level.night ? 44 : 28, 0, 7); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(17, -76, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = "#37474f"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(17, -76, 9, 0, 7); ctx.stroke();
  ctx.fillStyle = "#37474f"; ctx.beginPath(); ctx.moveTo(7, -84); ctx.lineTo(27, -84); ctx.lineTo(17, -94); ctx.fill();
}
function paintPerson(ctx, el, level, t) {
  const bob = Math.sin(t * 2.6 + el.v * 1.9) * 1.6;
  ctx.translate(0, bob);
  ctx.fillStyle = "rgba(0,0,0,0.20)"; ctx.beginPath(); ctx.ellipse(0, 3 - bob, 15, 4, 0, 0, 7); ctx.fill();
  const trousers = ["#37474f", "#5d4037", "#283593", "#4a148c"][el.v % 4];
  ctx.strokeStyle = trousers; ctx.lineWidth = 7; ctx.lineCap = "round";
  const step = Math.sin(t * 2.6 + el.v * 1.9) * 4;
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-6 + step, 0); ctx.moveTo(0, -22); ctx.lineTo(7 - step, 0); ctx.stroke();
  ctx.fillStyle = el.c;
  ctx.beginPath(); ctx.moveTo(-10, -48); ctx.lineTo(10, -48); ctx.lineTo(8, -20); ctx.lineTo(-8, -20); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(-10, -36, 20, 4);
  ctx.strokeStyle = el.skin || "#a9713f"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-9, -44); ctx.lineTo(-17, -28 + step * 0.6); ctx.moveTo(9, -44); ctx.lineTo(17, -28 - step * 0.6); ctx.stroke();
  ctx.fillStyle = el.skin || "#a9713f"; ctx.beginPath(); ctx.arc(0, -58, 10, 0, 7); ctx.fill();
  ctx.fillStyle = "#263238"; ctx.beginPath(); ctx.arc(0, -61, 10, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  if (el.v % 3 === 0) { // conical hat
    ctx.fillStyle = "#e6c87a";
    ctx.beginPath(); ctx.moveTo(-17, -64); ctx.lineTo(0, -78); ctx.lineTo(17, -64); ctx.fill();
    ctx.strokeStyle = "rgba(120,85,30,0.6)"; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.fillStyle = "#263238";
  ctx.beginPath(); ctx.arc(-3.6, -58, 1.5, 0, 7); ctx.arc(3.6, -58, 1.5, 0, 7); ctx.fill();
  ctx.strokeStyle = "#263238"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, -54, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  if (el.v % 2 === 0) { // basket of greens
    ctx.fillStyle = "#a1887f"; ctx.beginPath(); ctx.moveTo(13, -26); ctx.lineTo(27, -26); ctx.lineTo(24, -14); ctx.lineTo(16, -14); ctx.fill();
    ctx.fillStyle = "#66bb6a"; ctx.beginPath(); ctx.arc(20, -28, 6, 0, 7); ctx.fill();
  }
}
function paintFlower(ctx, el) {
  ctx.strokeStyle = "#2e7d32"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -14, 0, -26); ctx.stroke();
  ctx.fillStyle = "#43a047";
  ctx.beginPath(); ctx.ellipse(-7, -12, 8, 4, -0.6, 0, 7); ctx.ellipse(7, -17, 8, 4, 0.6, 0, 7); ctx.fill();
  ctx.fillStyle = el.c;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * 9, -32 + Math.sin(a) * 9, 7.5, 5, a, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "#ff8f00"; ctx.beginPath(); ctx.arc(0, -32, 5.6, 0, 7); ctx.fill();
  ctx.fillStyle = "#fff3e0"; ctx.beginPath(); ctx.arc(-1.6, -33.6, 1.8, 0, 7); ctx.fill();
}
function paintBush(ctx, el, level) {
  const greens = level.tree;
  [[-20, -12, 17], [0, -20, 21], [20, -12, 17], [-8, -28, 15], [11, -27, 14]].forEach((b, i) => {
    ctx.fillStyle = greens[(el.c + i) % greens.length];
    ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, 7); ctx.fill();
  });
  ctx.fillStyle = ["#ec407a", "#ffee58", "#ffffff"][el.c % 3];
  [[-16, -20], [4, -32], [18, -16], [-2, -14]].forEach((p) => { ctx.beginPath(); ctx.arc(p[0], p[1], 3.6, 0, 7); ctx.fill(); });
}
function paintBoat(ctx, el, level, t) {
  const bob = Math.sin(t * 1.4 + el.v * 2.2) * 3;
  ctx.translate(0, bob); ctx.rotate(Math.sin(t * 1.1 + el.v) * 0.03);
  ctx.fillStyle = el.c;
  ctx.beginPath(); ctx.moveTo(-44, -8); ctx.lineTo(44, -8); ctx.lineTo(30, 12); ctx.lineTo(-30, 12); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(-44, -12, 88, 5);
  ctx.strokeStyle = "#4e342e"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -62); ctx.stroke();
  ctx.fillStyle = "#fff8e1";
  ctx.beginPath(); ctx.moveTo(3, -60); ctx.lineTo(3, -14); ctx.lineTo(34, -14); ctx.fill();
  ctx.fillStyle = "#ffcc80";
  ctx.beginPath(); ctx.moveTo(-3, -54); ctx.lineTo(-3, -14); ctx.lineTo(-26, -14); ctx.fill();
  ctx.fillStyle = "#e53935";
  ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(17, -57); ctx.lineTo(0, -51); ctx.fill();
  ctx.fillStyle = "#ffd54f"; ctx.beginPath(); ctx.arc(-30, -16, 5, 0, 7); ctx.arc(30, -16, 5, 0, 7); ctx.fill();
}
function paintFlag(ctx, el, level, t) {
  ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(0, -34); ctx.stroke();
  const wave = Math.sin(t * 4) * 4;
  ctx.fillStyle = el.c;
  ctx.beginPath();
  ctx.moveTo(0, -34); ctx.quadraticCurveTo(18, -38 + wave, 38, -30 + wave);
  ctx.quadraticCurveTo(18, -24 + wave, 0, -18); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(13, -27 + wave * 0.6, 4.6, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffd54f"; ctx.beginPath(); ctx.arc(0, -37, 4, 0, 7); ctx.fill();
}
function paintWindmill(ctx, el, level, t) {
  ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(0, 3, 26, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#efe0c8";
  ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(-11, -78); ctx.lineTo(11, -78); ctx.lineTo(17, 0); ctx.fill();
  ctx.strokeStyle = "rgba(120,85,30,0.45)"; ctx.lineWidth = 2;
  [-20, -42, -62].forEach((y) => { ctx.beginPath(); ctx.moveTo(-15, y); ctx.lineTo(15, y); ctx.stroke(); });
  ctx.fillStyle = "#b03a2e";
  ctx.beginPath(); ctx.moveTo(-15, -78); ctx.lineTo(0, -98); ctx.lineTo(15, -78); ctx.fill();
  ctx.fillStyle = "#6d4c2f"; ctx.fillRect(-6, -24, 12, 24);
  ctx.fillStyle = level.night ? "#ffe082" : "#b3e5fc"; ctx.fillRect(-5, -58, 10, 12);
  ctx.save(); ctx.translate(0, -84); ctx.rotate(t * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "#fff8e1";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, -12); ctx.lineTo(9, -46); ctx.lineTo(-3, -46); ctx.fill();
    ctx.strokeStyle = "#8d6e63"; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = "#5d4037"; ctx.beginPath(); ctx.arc(0, -84, 6, 0, 7); ctx.fill();
}

/* Paint one panel: background, lantern string, objects back-to-front, differences. */
function drawScene(ctx, level, els, diffs, side, t) {
  drawBackground(ctx, level, t);
  // Lantern string sagging across the sky, behind the lanterns themselves
  ctx.strokeStyle = "rgba(50,35,60,0.55)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(8, 128);
  for (let i = 0; i < 7; i++) {
    const x = 48 + i * 84, y = 150 + Math.sin(i * 1.1) * 14 - 30;
    ctx.quadraticCurveTo(x - 42, y + 22, x, y);
  }
  ctx.quadraticCurveTo(578, 140, 594, 124); ctx.stroke();
  const byIndex = new Map();
  diffs.forEach((d) => { if (d.idx >= 0) byIndex.set(d.idx, d); });
  const layerOf = (kind) => ({ cloud: 0, bird: 1, kite: 1, lantern: 2, tree: 3, palm: 3,
    house: 4, windmill: 4, flag: 4, stall: 5, lamp: 5, person: 6, bush: 7, flower: 7, boat: 7 }[kind] ?? 5);
  const order = els.map((el, i) => i)
    .sort((a, b) => (layerOf(els[a].kind) - layerOf(els[b].kind)) || (els[a].y - els[b].y));
  for (const i of order) {
    const el = els[i];
    const d = byIndex.get(i);
    if (side === "right" && d) {
      if (d.kind === "vanish") continue;
      const copy = Object.assign({}, el);
      let flip = false;
      if (d.kind === "recolor") copy.c = altColour(el, level);
      if (d.kind === "shift") copy.x += 30;
      if (d.kind === "grow") copy.s = el.s * 1.42;
      if (d.kind === "flip") flip = true;
      drawElement(ctx, copy, level, t, flip);
    } else {
      drawElement(ctx, el, level, t, false);
    }
  }
  if (side === "right") {
    diffs.forEach((d) => { if (d.kind === "appear") drawElement(ctx, d.extra, level, t, false); });
  }
}
