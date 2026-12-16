"use strict";
/* Skygarden Archipelago — spot the difference across six floating garden isles.
   Click a difference in either picture. Find them all before the sky-clock runs out. */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const STAGE_W = 1280, STAGE_H = 720;
const PANEL_Y = 100, LEFT_X = 16, RIGHT_X = 664;
const query = new URLSearchParams(location.search);
const SHOT = query.get("shot") || "";

const game = {
  levelIndex: 0, level: LEVELS[0], els: [], diffs: [],
  state: "play", // play | map | pause | win | lose
  timeLeft: 0, score: 0, totalScore: 0, combo: 0, bestCombo: 0,
  hints: 3, mistakes: 0, foundCount: 0, stars: [0, 0, 0, 0, 0, 0],
  hintDiff: null, hintUntil: 0, wrongMark: null, shakeUntil: 0,
  particles: [], floaters: [], message: "", messageUntil: 0,
  cursor: { panel: 0, x: 300, y: 272, shown: false },
  buttons: [], startedAt: 0, elapsed: 0, lastTick: 0, coverBanner: false,
};

function remaining() { return game.diffs.filter((d) => !d.found).length; }
function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function startLevel(index, keepScore) {
  game.levelIndex = clampNumber(index, 0, LEVELS.length - 1);
  game.level = LEVELS[game.levelIndex];
  game.els = buildScene(game.level);
  game.diffs = chooseDifferences(game.level, game.els);
  game.state = "play";
  game.timeLeft = game.level.seconds;
  game.elapsed = 0;
  game.combo = 0; game.bestCombo = 0; game.hints = 3; game.mistakes = 0;
  game.foundCount = 0; game.hintDiff = null; game.wrongMark = null;
  game.particles = []; game.floaters = [];
  if (!keepScore) game.score = 0;
  say("Find " + game.diffs.length + " differences on " + game.level.short + "!", 2.6);
}
function say(text, seconds) {
  game.message = text;
  game.messageUntil = performance.now() / 1000 + (seconds || 2);
}
function burst(x, y, colours) {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
    const speed = 60 + Math.random() * 150;
    game.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 60,
      life: 0.9, maxLife: 0.9, r: 2.5 + Math.random() * 3.5,
      colour: colours[i % colours.length] });
  }
}
function guess(panel, px, py) {
  if (game.state !== "play") return;
  SoundBox.ensure(); SoundBox.startMusic();
  const hit = game.diffs.find((d) => !d.found && Math.hypot(d.x - px, d.y - py) <= d.r + 8);
  const originX = panel === 0 ? LEFT_X : RIGHT_X;
  if (hit) {
    hit.found = true;
    game.foundCount++;
    game.combo++;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    const gained = 100 + (game.combo - 1) * 25;
    game.score += gained;
    if (game.hintDiff === hit) game.hintDiff = null;
    SoundBox.found(game.combo);
    burst(originX + hit.x, PANEL_Y + hit.y, ["#69f0ae", "#ffd54f", "#ffffff", "#40c4ff"]);
    burst((panel === 0 ? RIGHT_X : LEFT_X) + hit.x, PANEL_Y + hit.y, ["#69f0ae", "#ffd54f", "#ffffff"]);
    game.floaters.push({ x: originX + hit.x, y: PANEL_Y + hit.y - 46, text: "+" + gained, life: 1.1 });
    say(game.combo >= 3 ? "Combo x" + game.combo + "! " + DIFF_LABELS[hit.kind] + "."
      : "Found it — " + DIFF_LABELS[hit.kind] + "!", 1.8);
    if (remaining() === 0) winLevel();
  } else {
    game.mistakes++;
    game.combo = 0;
    game.score = Math.max(0, game.score - 40);
    game.timeLeft = Math.max(0, game.timeLeft - 5);
    game.wrongMark = { panel, x: px, y: py, until: performance.now() / 1000 + 0.7 };
    game.shakeUntil = performance.now() / 1000 + 0.32;
    SoundBox.wrong();
    say("Not there — minus 5 seconds!", 1.5);
    if (game.timeLeft <= 0) loseLevel();
  }
}
function useHint() {
  if (game.state !== "play") return;
  SoundBox.ensure();
  if (game.hints <= 0) { say("No hints left — trust your eyes!", 1.8); return; }
  const open = game.diffs.filter((d) => !d.found);
  if (!open.length) return;
  game.hints--;
  game.score = Math.max(0, game.score - 75);
  game.hintDiff = open[Math.floor(Math.random() * open.length)];
  game.hintUntil = performance.now() / 1000 + 2.6;
  SoundBox.hint();
  say("A hint sparkles on both pictures…", 2);
}
function winLevel() {
  game.state = "win";
  const timeBonus = Math.round(game.timeLeft) * 5;
  game.score += timeBonus;
  game.totalScore += game.score;
  let stars = 1;
  if (game.mistakes <= 3) stars++;
  if (game.timeLeft > game.level.seconds * 0.35 && game.mistakes <= 1) stars++;
  game.stars[game.levelIndex] = Math.max(game.stars[game.levelIndex], stars);
  game.winStars = stars; game.winBonus = timeBonus;
  SoundBox.win();
  for (let i = 0; i < 5; i++) {
    burst(180 + i * 230, 240 + (i % 2) * 90, ["#ffd54f", "#69f0ae", "#ff80ab", "#40c4ff", "#ffffff"]);
  }
}
function loseLevel() {
  game.state = "lose";
  SoundBox.lose();
}

/* ---------- drawing the frame: HUD, panels, markers, overlays ---------- */
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function pill(x, y, w, h, fill, stroke) {
  roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.5; ctx.stroke(); }
}
function drawButton(id, x, y, w, h, label, fill) {
  pill(x, y, w, h, fill || "#2b3a6e", "rgba(255,255,255,0.45)");
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 19px 'Trebuchet MS', Verdana, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  game.buttons.push({ id, x, y, w, h });
}
function drawFrame(t, now) {
  game.buttons = [];
  const bg = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  bg.addColorStop(0, "#1b2450"); bg.addColorStop(0.5, "#232f63"); bg.addColorStop(1, "#141a33");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  // Twinkling frame stars
  const rng = mulberry32(777);
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.4 + i));
    ctx.fillRect(rng() * STAGE_W, rng() * 92, 2.4, 2.4);
  }
  ctx.globalAlpha = 1;
  drawHud(t, now);
  const shake = now < game.shakeUntil ? Math.sin(now * 90) * 5 : 0;
  drawPanel(LEFT_X + shake, "left", t, now);
  drawPanel(RIGHT_X + shake, "right", t, now);
  drawCentreVine(t);
  drawFooter(now);
  drawToast(now);
  if (game.coverBanner) drawCoverBanner(t);
  if (game.state === "map") drawLevelMap();
  if (game.state === "pause") drawPauseCard();
  if (game.state === "win") drawWinCard(t);
  if (game.state === "lose") drawLoseCard();
  drawParticlesAndFloaters();
}
function drawHud(t, now) {
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd54f";
  ctx.font = "bold 27px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("SKYGARDEN ARCHIPELAGO", 18, 27);
  ctx.fillStyle = "#cfe3ff";
  ctx.font = "bold 19px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("Level " + (game.levelIndex + 1) + " · " + game.level.name, 19, 60);
  ctx.fillStyle = "#8fa8d8";
  ctx.font = "16px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("Spot the difference — click either picture", 19, 82);
  // The big remaining counter, centre stage
  const left = remaining();
  pill(452, 10, 376, 66, left === 0 ? "#1e7d4f" : "#c62828", "#ffffff");
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.font = "bold 38px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText(left === 0 ? "ALL FOUND!" : "Sisa: " + left + " left", 640, 38);
  ctx.font = "bold 15px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillStyle = "#ffe9e9";
  ctx.fillText(game.foundCount + " of " + game.diffs.length + " differences found", 640, 64);
  // Progress dots under the counter
  game.diffs.forEach((d, i) => {
    const x = 640 + (i - (game.diffs.length - 1) / 2) * 26;
    ctx.beginPath(); ctx.arc(x, 88, 8, 0, 7);
    ctx.fillStyle = d.found ? "#69f0ae" : "rgba(255,255,255,0.22)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1.6; ctx.stroke();
    if (d.found) {
      ctx.strokeStyle = "#14532d"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x - 4, 88); ctx.lineTo(x - 1, 91.5); ctx.lineTo(x + 4.5, 84.5); ctx.stroke();
    }
  });
  // Timer with a draining bar — time pressure you can feel
  const frac = clampNumber(game.timeLeft / game.level.seconds, 0, 1);
  const danger = game.timeLeft <= 30 && game.state === "play";
  pill(852, 12, 150, 44, danger ? "#7f1414" : "#2b3a6e", danger ? "#ff5252" : "rgba(255,255,255,0.45)");
  ctx.fillStyle = danger && Math.sin(t * 8) > 0 ? "#ffb3b3" : "#ffffff";
  ctx.font = "bold 30px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("⏱ " + formatClock(game.timeLeft), 927, 35);
  roundRect(852, 62, 150, 10, 5); ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fill();
  roundRect(852, 62, 150 * frac, 10, 5);
  ctx.fillStyle = frac > 0.35 ? "#69f0ae" : (frac > 0.15 ? "#ffd54f" : "#ff5252"); ctx.fill();
  // Score and combo
  pill(1014, 12, 118, 44, "#2b3a6e", "rgba(255,255,255,0.45)");
  ctx.fillStyle = "#ffd54f"; ctx.font = "bold 24px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("★ " + game.score, 1073, 35);
  ctx.fillStyle = game.combo >= 2 ? "#69f0ae" : "#8fa8d8";
  ctx.font = "bold 17px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText(game.combo >= 2 ? "COMBO x" + game.combo : "combo ready", 1073, 68);
  drawButton("hint", 1144, 12, 118, 44, "💡 Hint ×" + game.hints, "#6a4a12");
  drawButton("pause", 1144, 62, 56, 34, "❚❚", "#2b3a6e");
  drawButton("mute", 1206, 62, 56, 34, SoundBox.muted ? "🔇" : "🔊", "#2b3a6e");
  drawButton("map", 1014, 62, 118, 34, "☰ Isles", "#2b3a6e");
}
function drawToast(now) {
  if (now >= game.messageUntil || game.state !== "play" || game.coverBanner) return;
  ctx.font = "bold 20px 'Trebuchet MS', Verdana, sans-serif";
  ctx.textBaseline = "middle";
  const w = ctx.measureText(game.message).width + 44;
  roundRect(640 - w / 2, PANEL_Y + 12, w, 38, 19);
  ctx.fillStyle = "rgba(16,22,48,0.92)"; ctx.fill();
  ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = "#fff8e1"; ctx.textAlign = "center";
  ctx.fillText(game.message, 640, PANEL_Y + 32);
}
function drawPanel(x, side, t, now) {
  ctx.save();
  roundRect(x - 5, PANEL_Y - 5, PANEL_W + 10, PANEL_H + 10, 20);
  ctx.fillStyle = "#0d1330"; ctx.fill();
  ctx.strokeStyle = side === "left" ? "#ffd54f" : "#69f0ae"; ctx.lineWidth = 4; ctx.stroke();
  roundRect(x, PANEL_Y, PANEL_W, PANEL_H, 15);
  ctx.clip();
  ctx.translate(x, PANEL_Y);
  drawScene(ctx, game.level, game.els, game.diffs, side, t);
  // Found markers: pulsing double rings with a check badge, on BOTH pictures
  game.diffs.forEach((d) => {
    if (!d.found) return;
    const pulse = 1 + Math.sin(t * 4 + d.x * 0.05) * 0.07;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * pulse, 0, 7);
    ctx.strokeStyle = "rgba(20,60,30,0.85)"; ctx.lineWidth = 9; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * pulse, 0, 7);
    ctx.strokeStyle = "#69f0ae"; ctx.lineWidth = 5.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, (d.r - 8) * pulse, 0, 7);
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2.4; ctx.stroke();
    const bx = d.x + d.r * 0.72, by = d.y - d.r * 0.72;
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, 7);
    ctx.fillStyle = "#1e7d4f"; ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(bx - 5.5, by); ctx.lineTo(bx - 1.5, by + 4.5); ctx.lineTo(bx + 6, by - 4.5); ctx.stroke();
  });
  // Hint sparkle ring
  if (game.hintDiff && now < game.hintUntil && !game.hintDiff.found) {
    const d = game.hintDiff;
    const phase = (now * 1.6) % 1;
    [0, 0.5].forEach((off) => {
      const p = (phase + off) % 1;
      ctx.beginPath(); ctx.arc(d.x, d.y, 18 + p * 46, 0, 7);
      ctx.strokeStyle = "rgba(255,213,79," + (1 - p) + ")"; ctx.lineWidth = 5; ctx.stroke();
    });
    ctx.setLineDash([8, 7]); ctx.lineDashOffset = -now * 40;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r + 6, 0, 7);
    ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = "bold 30px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffd54f"; ctx.strokeStyle = "rgba(60,40,0,0.9)"; ctx.lineWidth = 5;
    ctx.strokeText("?", d.x, d.y - d.r - 18); ctx.fillText("?", d.x, d.y - d.r - 18);
  }
  // Wrong-click cross
  if (game.wrongMark && now < game.wrongMark.until &&
      ((side === "left") === (game.wrongMark.panel === 0))) {
    const w = game.wrongMark;
    ctx.strokeStyle = "#ff1744"; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(w.x - 17, w.y - 17); ctx.lineTo(w.x + 17, w.y + 17);
    ctx.moveTo(w.x + 17, w.y - 17); ctx.lineTo(w.x - 17, w.y + 17);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(w.x, w.y, 27, 0, 7); ctx.stroke();
  }
  // Keyboard cursor
  if (game.cursor.shown && ((side === "left") === (game.cursor.panel === 0)) && game.state === "play") {
    const c = game.cursor;
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(c.x, c.y, 21, 0, 7); ctx.stroke();
    ctx.strokeStyle = "#ff4081"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(c.x, c.y, 15, 0, 7); ctx.stroke();
    ctx.fillStyle = "#ff4081"; ctx.beginPath(); ctx.arc(c.x, c.y, 3.4, 0, 7); ctx.fill();
  }
  ctx.restore();
  // Panel caption tab
  const label = side === "left" ? "ORIGINAL" : "CHANGED — find " + remaining() + " more";
  ctx.font = "bold 16px 'Trebuchet MS', Verdana, sans-serif";
  const w = ctx.measureText(label).width + 30;
  pill(x + PANEL_W / 2 - w / 2, PANEL_Y + PANEL_H - 15, w, 30,
    side === "left" ? "#8a6d1c" : "#14663f", "#ffffff");
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, x + PANEL_W / 2, PANEL_Y + PANEL_H);
}
function drawCentreVine(t) {
  const cx = 640;
  ctx.strokeStyle = "#2e7d4f"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(cx, PANEL_Y + 8);
  for (let y = 0; y <= PANEL_H - 16; y += 34) {
    ctx.quadraticCurveTo(cx + Math.sin(y * 0.05 + t) * 9, PANEL_Y + y + 17, cx, PANEL_Y + y + 34);
  }
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const y = PANEL_Y + 44 + i * 58, dir = i % 2 ? 1 : -1;
    ctx.fillStyle = i % 2 ? "#43a35f" : "#66bb6a";
    ctx.beginPath(); ctx.ellipse(cx + dir * 13, y, 14, 7, dir * 0.6, 0, 7); ctx.fill();
    ctx.fillStyle = ["#ec407a", "#ffd54f", "#ff8a65"][i % 3];
    ctx.beginPath(); ctx.arc(cx, y + 24, 6, 0, 7); ctx.fill();
  }
  // Magnifier badge in the middle
  ctx.beginPath(); ctx.arc(cx, PANEL_Y + PANEL_H / 2, 27, 0, 7);
  ctx.fillStyle = "#ffd54f"; ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.strokeStyle = "#4a3410"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(cx - 4, PANEL_Y + PANEL_H / 2 - 4, 11, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 5, PANEL_Y + PANEL_H / 2 + 5); ctx.lineTo(cx + 15, PANEL_Y + PANEL_H / 2 + 15); ctx.stroke();
}
function drawFooter(now) {
  ctx.textBaseline = "middle";
  // Level pips with earned stars
  LEVELS.forEach((lv, i) => {
    const x = 24 + i * 108, y = 662;
    const active = i === game.levelIndex;
    pill(x, y, 98, 42, active ? "#ffd54f" : "#2b3a6e", active ? "#ffffff" : "rgba(255,255,255,0.4)");
    ctx.fillStyle = active ? "#4a3410" : "#cfe3ff";
    ctx.font = "bold 16px 'Trebuchet MS', Verdana, sans-serif"; ctx.textAlign = "center";
    ctx.fillText((i + 1) + " " + lv.short.split(" ")[0], x + 49, y + 15);
    ctx.font = "14px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillStyle = active ? "#8a6d1c" : "#ffd54f";
    ctx.fillText("★".repeat(game.stars[i]) + "☆".repeat(3 - game.stars[i]), x + 49, y + 32);
    game.buttons.push({ id: "level" + i, x, y, w: 98, h: 42 });
  });
  ctx.fillStyle = "#a9bde4"; ctx.textAlign = "left";
  ctx.font = "16px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("Click a difference · Arrows + Enter · H hint · P pause · R restart · M mute", 688, 674);
  ctx.fillStyle = "#7186b8"; ctx.font = "14px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("Wrong clicks cost 5 seconds. Hints sparkle on both pictures.", 688, 696);
}
function drawCoverBanner(t) {
  const w = 640, x = 640 - w / 2, y = 112;
  roundRect(x, y, w, 92, 22);
  ctx.fillStyle = "rgba(16,22,48,0.90)"; ctx.fill();
  ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd54f";
  ctx.font = "bold 42px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("SKYGARDEN ARCHIPELAGO", 640, y + 34);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("Spot " + game.diffs.length + " differences between the twin isles!", 640, y + 70);
}
function card(x, y, w, h) {
  ctx.fillStyle = "rgba(8,11,28,0.62)"; ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  roundRect(x, y, w, h, 26);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#2b3a6e"); g.addColorStop(1, "#1b2450");
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = "#ffd54f"; ctx.lineWidth = 3.4; ctx.stroke();
}
function drawLevelMap() {
  card(190, 96, 900, 528);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd54f"; ctx.font = "bold 40px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("☰  CHOOSE YOUR ISLE", 640, 146);
  ctx.fillStyle = "#cfe3ff"; ctx.font = "19px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("Six floating gardens, each hiding more differences than the last.", 640, 184);
  LEVELS.forEach((lv, i) => {
    const x = 240 + (i % 3) * 272, y = 216 + Math.floor(i / 3) * 168, w = 248, h = 146;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, lv.sky[0]); g.addColorStop(0.6, lv.sky[1]); g.addColorStop(1, lv.ground);
    roundRect(x, y, w, h, 18); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = i === game.levelIndex ? "#ffffff" : "rgba(255,255,255,0.5)";
    ctx.lineWidth = i === game.levelIndex ? 4 : 2; ctx.stroke();
    ctx.fillStyle = lv.sun; ctx.beginPath(); ctx.arc(x + lv.sunX * w, y + 34, 15, 0, 7); ctx.fill();
    ctx.fillStyle = lv.groundDark;
    ctx.beginPath(); ctx.moveTo(x + 16, y + 96); ctx.quadraticCurveTo(x + w / 2, y + 76, x + w - 16, y + 96);
    ctx.quadraticCurveTo(x + w / 2, y + 128, x + 16, y + 96); ctx.fill();
    ctx.fillStyle = lv.roof[0];
    ctx.beginPath(); ctx.moveTo(x + w / 2 - 26, y + 88); ctx.lineTo(x + w / 2, y + 62); ctx.lineTo(x + w / 2 + 26, y + 88); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 20px 'Trebuchet MS', Verdana, sans-serif";
    ctx.strokeStyle = "rgba(10,14,36,0.85)"; ctx.lineWidth = 4;
    ctx.strokeText((i + 1) + ". " + lv.short, x + w / 2, y + h - 34);
    ctx.fillText((i + 1) + ". " + lv.short, x + w / 2, y + h - 34);
    ctx.font = "16px 'Trebuchet MS', Verdana, sans-serif"; ctx.fillStyle = "#ffe082";
    ctx.strokeText(lv.diffs + " differences · " + "★".repeat(game.stars[i]) + "☆".repeat(3 - game.stars[i]), x + w / 2, y + h - 12);
    ctx.fillText(lv.diffs + " differences · " + "★".repeat(game.stars[i]) + "☆".repeat(3 - game.stars[i]), x + w / 2, y + h - 12);
    game.buttons.push({ id: "level" + i, x, y, w, h });
  });
  drawButton("resume", 540, 560, 200, 48, "▶ Back to game", "#1e7d4f");
}
function drawPauseCard() {
  card(440, 196, 400, 328);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd54f"; ctx.font = "bold 44px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("❚❚ PAUSED", 640, 262);
  ctx.fillStyle = "#cfe3ff"; ctx.font = "20px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText(game.level.name + " · " + remaining() + " left · " + formatClock(game.timeLeft), 640, 310);
  drawButton("resume", 520, 344, 240, 52, "▶ Resume", "#1e7d4f");
  drawButton("restart", 520, 408, 240, 52, "↻ Restart isle", "#2b3a6e");
  drawButton("map", 520, 444, 240, 52, "☰ Choose isle", "#2b3a6e");
}
function drawStars(cx, cy, count, t) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * 92, r = i === 1 ? 44 : 36;
    const pop = 1 + Math.sin(t * 3 + i * 1.2) * 0.05;
    ctx.save(); ctx.translate(x, cy); ctx.scale(pop, pop); ctx.rotate(Math.sin(t * 2 + i) * 0.06);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rad = k % 2 ? r * 0.48 : r;
      if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = i < count ? "#ffd54f" : "rgba(255,255,255,0.16)"; ctx.fill();
    ctx.strokeStyle = i < count ? "#b8860b" : "rgba(255,255,255,0.45)"; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
}
function drawWinCard(t) {
  card(340, 128, 600, 464);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#69f0ae"; ctx.font = "bold 50px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("🎉 ISLE COMPLETE!", 640, 196);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 24px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText(game.level.name + " — every difference found!", 640, 242);
  drawStars(640, 322, game.winStars || 1, t);
  ctx.fillStyle = "#cfe3ff"; ctx.font = "21px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("Score " + game.score + "  ·  time bonus +" + (game.winBonus || 0) +
    "  ·  best combo x" + game.bestCombo, 640, 398);
  ctx.fillText("Mistakes " + game.mistakes + "  ·  time left " + formatClock(game.timeLeft) +
    "  ·  total ★ " + game.totalScore, 640, 432);
  if (game.levelIndex < LEVELS.length - 1) {
    drawButton("next", 500, 472, 280, 56, "▶ Next isle: " + LEVELS[game.levelIndex + 1].short, "#1e7d4f");
  } else {
    ctx.fillStyle = "#ffd54f"; ctx.font = "bold 24px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillText("🏆 You cleared the whole archipelago!", 640, 492);
  }
  drawButton("replay", 500, 540 - 8, 130, 46, "↻ Replay", "#2b3a6e");
  drawButton("map", 650, 540 - 8, 130, 46, "☰ Isles", "#2b3a6e");
}
function drawLoseCard() {
  card(360, 168, 560, 384);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ff8a80"; ctx.font = "bold 48px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("⏱ TIME'S UP!", 640, 244);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 24px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText(remaining() + " difference" + (remaining() === 1 ? "" : "s") + " still hiding on " + game.level.short + ".", 640, 300);
  ctx.fillStyle = "#cfe3ff"; ctx.font = "21px 'Trebuchet MS', Verdana, sans-serif";
  ctx.fillText("You found " + game.foundCount + " of " + game.diffs.length + " · score " + game.score, 640, 344);
  drawButton("restart", 500, 392, 280, 56, "↻ Try this isle again", "#1e7d4f");
  drawButton("map", 550, 464, 180, 48, "☰ Isles", "#2b3a6e");
}
function drawParticlesAndFloaters() {
  game.particles.forEach((p) => {
    ctx.globalAlpha = clampNumber(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  });
  ctx.globalAlpha = 1;
  game.floaters.forEach((f) => {
    ctx.globalAlpha = clampNumber(f.life, 0, 1);
    ctx.font = "bold 30px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.strokeStyle = "rgba(16,60,30,0.9)"; ctx.lineWidth = 6;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = "#a7ffcb"; ctx.fillText(f.text, f.x, f.y);
  });
  ctx.globalAlpha = 1;
}

/* ---------- input: mouse, touch, keyboard ---------- */
function stagePoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * STAGE_W,
    y: ((event.clientY - rect.top) / rect.height) * STAGE_H,
  };
}
function pressButton(id) {
  SoundBox.ensure(); SoundBox.click();
  if (id === "hint") useHint();
  else if (id === "pause") { if (game.state === "play") game.state = "pause"; }
  else if (id === "resume") game.state = "play";
  else if (id === "mute") SoundBox.setMuted(!SoundBox.muted);
  else if (id === "map") game.state = "map";
  else if (id === "restart" || id === "replay") startLevel(game.levelIndex, false);
  else if (id === "next") startLevel(game.levelIndex + 1, false);
  else if (id.startsWith("level")) startLevel(Number(id.slice(5)), false);
}
canvas.addEventListener("pointerdown", (event) => {
  const p = stagePoint(event);
  for (let i = game.buttons.length - 1; i >= 0; i--) {
    const b = game.buttons[i];
    if (b.w > 0 && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      pressButton(b.id);
      return;
    }
  }
  if (p.y >= PANEL_Y && p.y <= PANEL_Y + PANEL_H) {
    if (p.x >= LEFT_X && p.x <= LEFT_X + PANEL_W) guess(0, p.x - LEFT_X, p.y - PANEL_Y);
    else if (p.x >= RIGHT_X && p.x <= RIGHT_X + PANEL_W) guess(1, p.x - RIGHT_X, p.y - PANEL_Y);
  }
});
window.addEventListener("keydown", (event) => {
  const key = event.key;
  const step = event.shiftKey ? 42 : 18;
  if (key.startsWith("Arrow")) {
    game.cursor.shown = true;
    if (key === "ArrowLeft") game.cursor.x -= step;
    if (key === "ArrowRight") game.cursor.x += step;
    if (key === "ArrowUp") game.cursor.y -= step;
    if (key === "ArrowDown") game.cursor.y += step;
    game.cursor.x = clampNumber(game.cursor.x, 12, PANEL_W - 12);
    game.cursor.y = clampNumber(game.cursor.y, 12, PANEL_H - 12);
    event.preventDefault();
  } else if (key === "Tab") {
    game.cursor.shown = true;
    game.cursor.panel = game.cursor.panel === 0 ? 1 : 0;
    event.preventDefault();
  } else if (key === "Enter" || key === " ") {
    if (game.state === "play") guess(game.cursor.panel, game.cursor.x, game.cursor.y);
    else if (game.state === "pause" || game.state === "map") game.state = "play";
    event.preventDefault();
  } else if (key === "h" || key === "H") useHint();
  else if (key === "p" || key === "P" || key === "Escape") {
    if (game.state === "play") game.state = "pause";
    else if (game.state === "pause" || game.state === "map") game.state = "play";
  } else if (key === "r" || key === "R") startLevel(game.levelIndex, false);
  else if (key === "m" || key === "M") { SoundBox.ensure(); SoundBox.setMuted(!SoundBox.muted); }
  else if (key >= "1" && key <= "6") startLevel(Number(key) - 1, false);
});

/* ---------- screenshot staging: ?shot=cover|play|hint|win ---------- */
function stageShot(name) {
  const markFound = (n) => {
    game.diffs.slice(0, n).forEach((d) => { d.found = true; });
    game.foundCount = n;
  };
  if (name === "cover") {
    startLevel(0, false);
    markFound(3);
    game.score = 375; game.combo = 3; game.bestCombo = 3;
    game.timeLeft = 168;
    game.coverBanner = true;
    game.messageUntil = 0;
  } else if (name === "play") {
    startLevel(2, false);
    markFound(4);
    game.score = 650; game.combo = 4; game.bestCombo = 4;
    game.timeLeft = 107; game.hints = 2;
    game.message = "Combo x4! A lantern changed colour.";
    game.messageUntil = performance.now() / 1000 + 999;
    const d = game.diffs[3];
    burst(RIGHT_X + d.x, PANEL_Y + d.y, ["#69f0ae", "#ffd54f", "#ffffff", "#ff80ab"]);
    game.floaters.push({ x: RIGHT_X + d.x, y: PANEL_Y + d.y - 52, text: "+175", life: 1 });
  } else if (name === "hint") {
    startLevel(3, false);
    markFound(2);
    game.score = 225; game.combo = 2; game.bestCombo = 2;
    game.timeLeft = 152; game.hints = 2;
    game.hintDiff = game.diffs.find((d) => !d.found && d.x > 90 && d.x < 500 && d.y > 90) ||
      game.diffs.find((d) => !d.found);
    game.hintUntil = performance.now() / 1000 + 999;
    game.message = "A hint sparkles on both pictures…";
    game.messageUntil = performance.now() / 1000 + 999;
  } else if (name === "win") {
    startLevel(5, false);
    markFound(game.diffs.length);
    game.score = 1425; game.combo = 6; game.bestCombo = 6;
    game.timeLeft = 96; game.mistakes = 1; game.hints = 2;
    game.state = "win"; game.winStars = 3; game.winBonus = 480;
    game.totalScore = 1425; game.stars[5] = 3; game.stars[0] = 3; game.stars[1] = 2;
    game.messageUntil = 0;
    for (let i = 0; i < 5; i++) {
      burst(180 + i * 230, 210 + (i % 2) * 110, ["#ffd54f", "#69f0ae", "#ff80ab", "#40c4ff"]);
    }
  }
}

/* ---------- main loop ---------- */
let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  const now = stamp / 1000;
  if (!SHOT) {
    if (game.state === "play") {
      game.timeLeft -= dt;
      game.elapsed += dt;
      if (game.timeLeft <= 0) { game.timeLeft = 0; loseLevel(); }
    }
    game.particles = game.particles.filter((p) => (p.life -= dt) > 0);
    game.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; });
    game.floaters = game.floaters.filter((f) => (f.life -= dt) > 0);
    game.floaters.forEach((f) => { f.y -= 42 * dt; });
  }
  drawFrame(SHOT ? 2.4 : now, SHOT ? performance.now() / 1000 : now);
  requestAnimationFrame(frame);
}
if (SHOT) stageShot(SHOT);
else startLevel(0, false);
requestAnimationFrame(frame);
