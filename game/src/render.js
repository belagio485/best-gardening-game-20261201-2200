// Sunpatch Beds — canvas rendering: beds, crops, gardener, HUD, calendar.

import {
  BEDS,
  PLOTS_PER_BED,
  CROPS,
  DAYS_PER_SEASON,
  SEASON_SKY,
  cropById,
  growthStage,
  seasonOfDay,
  dayInSeason,
  sellValue,
} from "./config.js";

export const VIEW_W = 960;
export const VIEW_H = 540;

export const BED_X = 36;
export const BED_Y = 118;
export const PLOT_W = 88;
export const PLOT_H = 62;
export const BED_GAP = 26;

export const WELL = { x: 44, y: 430, w: 92, h: 76 };

export const PANEL_X = 648;
export const PANEL_W = 288;

export function plotRect(bed, plot) {
  return {
    x: BED_X + plot * (PLOT_W + 6),
    y: BED_Y + bed * (PLOT_H + BED_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function bedRect(bed) {
  return {
    x: BED_X - 10,
    y: BED_Y + bed * (PLOT_H + BED_GAP) - 10,
    w: PLOTS_PER_BED * (PLOT_W + 6) + 14,
    h: PLOT_H + 20,
  };
}

export const BUTTONS = [
  { id: "tool-seed", label: "1 Seed", x: PANEL_X + 12, y: 300, w: 62, h: 34 },
  { id: "tool-water", label: "2 Water", x: PANEL_X + 80, y: 300, w: 62, h: 34 },
  { id: "tool-harvest", label: "3 Pick", x: PANEL_X + 148, y: 300, w: 62, h: 34 },
  { id: "tool-clear", label: "4 Dig", x: PANEL_X + 216, y: 300, w: 60, h: 34 },
  { id: "sell", label: "Sell harvest (V)", x: PANEL_X + 12, y: 344, w: 130, h: 36 },
  { id: "endday", label: "End day (N) >", x: PANEL_X + 150, y: 344, w: 126, h: 36 },
];

export function seedButtonRect(i) {
  return { x: PANEL_X + 12 + i * 68, y: 238, w: 62, h: 52 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, state, t) {
  const season = seasonOfDay(Math.min(state.day, 56));
  const [top, bottom] = SEASON_SKY[season];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, top);
  grad.addColorStop(0.55, bottom);
  grad.addColorStop(0.56, "#8fce6a");
  grad.addColorStop(1, "#5da244");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.fillStyle = "#fff3a0";
  ctx.beginPath();
  ctx.arc(596, 52, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  for (let i = 0; i < 3; i++) {
    const cx = 90 + i * 180 + Math.sin(t / 3000 + i) * 8;
    ctx.beginPath();
    ctx.ellipse(cx, 44 + (i % 2) * 14, 42, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30, 50 + (i % 2) * 14, 30, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (state.weather === "Rainy") {
    ctx.strokeStyle = "rgba(90,140,220,0.65)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 97 + (t / 6) % 97) % VIEW_W;
      const ry = (i * 61 + (t / 3) % 540) % 400;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 14);
      ctx.stroke();
    }
  }
}

function drawCrop(ctx, cell, r, t) {
  const stage = growthStage(cell);
  const cx = r.x + r.w / 2;
  const base = r.y + r.h - 8;
  if (stage < 0) return;
  const crop = cropById(cell.crop);
  if (stage === 0) {
    ctx.fillStyle = "#5a4632";
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, base - 4, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const sway = Math.sin(t / 700 + cx) * 2;
  const heights = [0, 14, 24, 34, 38];
  const h = heights[stage];
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + sway, base - h / 2, cx + sway, base - h);
  ctx.stroke();
  ctx.fillStyle = crop.sprout;
  const leafPairs = stage + 1;
  for (let i = 0; i < leafPairs; i++) {
    const ly = base - 6 - i * (h / (leafPairs + 1));
    const lx = cx + sway * (i / leafPairs);
    ctx.beginPath();
    ctx.ellipse(lx - 8, ly, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(lx + 8, ly, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 3) {
    ctx.fillStyle = stage === 4 ? crop.fruit : "#ffe9a8";
    const spots = stage === 4 ? [-12, 0, 12] : [-8, 8];
    for (const dx of spots) {
      ctx.beginPath();
      ctx.arc(cx + sway + dx, base - h + 4, stage === 4 ? 7 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 4) {
    ctx.fillStyle = "#fff7c0";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("RIPE", cx, r.y + 13);
  }
}

function drawBeds(ctx, state, t) {
  for (let b = 0; b < BEDS; b++) {
    const br = bedRect(b);
    ctx.fillStyle = "#8a5a33";
    roundRect(ctx, br.x, br.y, br.w, br.h, 8);
    ctx.fill();
    ctx.fillStyle = "#a06a3a";
    roundRect(ctx, br.x + 4, br.y + 4, br.w - 8, 10, 5);
    ctx.fill();
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const cell = state.beds[b][p];
      const r = plotRect(b, p);
      const wet = ["#c9a06a", "#a97c4c", "#7d5a36", "#5d4226"][cell.moisture];
      ctx.fillStyle = wet;
      roundRect(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fill();
      ctx.strokeStyle = "rgba(60,40,20,0.35)";
      ctx.lineWidth = 1;
      for (let row = 1; row <= 2; row++) {
        ctx.beginPath();
        ctx.moveTo(r.x + 6, r.y + (r.h / 3) * row);
        ctx.lineTo(r.x + r.w - 6, r.y + (r.h / 3) * row);
        ctx.stroke();
      }
      drawCrop(ctx, cell, r, t);
    }
  }
}

function drawWell(ctx, state) {
  ctx.fillStyle = "#6b7c8c";
  roundRect(ctx, WELL.x, WELL.y + 22, WELL.w, WELL.h - 22, 8);
  ctx.fill();
  ctx.fillStyle = "#3d5a80";
  ctx.beginPath();
  ctx.ellipse(WELL.x + WELL.w / 2, WELL.y + 24, WELL.w / 2 - 6, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5a4632";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(WELL.x + 6, WELL.y + 26);
  ctx.lineTo(WELL.x + 6, WELL.y - 6);
  ctx.moveTo(WELL.x + WELL.w - 6, WELL.y + 26);
  ctx.lineTo(WELL.x + WELL.w - 6, WELL.y - 6);
  ctx.stroke();
  ctx.fillStyle = "#8a5a33";
  roundRect(ctx, WELL.x - 4, WELL.y - 16, WELL.w + 8, 12, 5);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 12px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("WELL", WELL.x + WELL.w / 2, WELL.y + WELL.h - 8);
}

function drawGardener(ctx, state, t) {
  const g = state.gardener;
  const bob = Math.sin(t / 220) * 1.5;
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.ellipse(g.x, g.y + 22, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3f6fb5";
  roundRect(ctx, g.x - 10, g.y - 6 + bob, 20, 26, 6);
  ctx.fill();
  ctx.fillStyle = "#f2c894";
  ctx.beginPath();
  ctx.arc(g.x, g.y - 16 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e8b93e";
  ctx.beginPath();
  ctx.ellipse(g.x, g.y - 22 + bob, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, g.x - 8, g.y - 32 + bob, 16, 10, 4);
  ctx.fill();
  if (state.tool === "water") {
    ctx.fillStyle = "#4aa3df";
    roundRect(ctx, g.x + 10, g.y - 2 + bob, 16, 12, 3);
    ctx.fill();
    ctx.strokeStyle = "#2e6ea8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(g.x + 24, g.y + 2 + bob);
    ctx.lineTo(g.x + 34, g.y - 4 + bob);
    ctx.stroke();
    ctx.fillStyle = "#7ec8ff";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(g.x + 36 + i * 3, g.y + 2 + i * 5 + bob, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (state.tool === "seed") {
    ctx.fillStyle = "#ffe27a";
    roundRect(ctx, g.x + 10, g.y - 4 + bob, 12, 14, 2);
    ctx.fill();
    ctx.fillStyle = "#5a4632";
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SEED", g.x + 16, g.y + 5 + bob);
  } else if (state.tool === "clear") {
    ctx.strokeStyle = "#8a5a33";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(g.x + 12, g.y - 14 + bob);
    ctx.lineTo(g.x + 22, g.y + 14 + bob);
    ctx.stroke();
    ctx.fillStyle = "#9aa5ad";
    roundRect(ctx, g.x + 18, g.y + 10 + bob, 9, 10, 2);
    ctx.fill();
  }
}

function drawCalendar(ctx, state) {
  const season = seasonOfDay(Math.min(state.day, 56));
  const today = dayInSeason(Math.min(state.day, 56));
  ctx.fillStyle = "#2f4a2a";
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`${season} calendar`, PANEL_X + 12, 118);
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const x = PANEL_X + 12 + col * 39;
    const y = 126 + row * 36;
    const dayNumber = (seasonIndex(season) * DAYS_PER_SEASON) + d;
    const w = state.forecast[dayNumber - 1] || "Sunny";
    ctx.fillStyle = d === today ? "#ffd94e" : d < today ? "#b9d9a8" : "#eef5e4";
    roundRect(ctx, x, y, 34, 30, 5);
    ctx.fill();
    ctx.fillStyle = "#2f4a2a";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(d), x + 17, y + 14);
    ctx.font = "9px sans-serif";
    ctx.fillText(w === "Rainy" ? "rain" : w === "Cloudy" ? "cloud" : "sun", x + 17, y + 25);
  }
}

function seasonIndex(season) {
  return ["Spring", "Summer", "Autumn", "Winter"].indexOf(season);
}

function drawPanel(ctx, state) {
  ctx.fillStyle = "rgba(255,251,238,0.96)";
  roundRect(ctx, PANEL_X, 84, PANEL_W, 428, 12);
  ctx.fill();
  ctx.strokeStyle = "#8a5a33";
  ctx.lineWidth = 3;
  ctx.stroke();

  drawCalendar(ctx, state);

  ctx.fillStyle = "#2f4a2a";
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Seed & harvest inventory", PANEL_X + 12, 228);

  CROPS.forEach((crop, i) => {
    const r = seedButtonRect(i);
    const selected = state.seedChoice === crop.id && state.tool === "seed";
    ctx.fillStyle = selected ? "#ffd94e" : "#eef5e4";
    roundRect(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    ctx.strokeStyle = selected ? "#b8860b" : "#9db98a";
    ctx.lineWidth = selected ? 3 : 1;
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + 15, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2f4a2a";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(crop.name, r.x + r.w / 2, r.y + 35);
    ctx.font = "10px sans-serif";
    ctx.fillText(`seed x${state.seeds[crop.id]}`, r.x + r.w / 2, r.y + 47);
  });

  ctx.fillStyle = "#2f4a2a";
  ctx.font = "12px sans-serif";
  ctx.textAlign = "left";
  const season = seasonOfDay(Math.min(state.day, 56));
  const harvestA = CROPS.slice(0, 2)
    .map((c) => `${c.name} x${state.harvest[c.id]} (${sellValue(c, season)}c)`)
    .join("   ");
  const harvestB = CROPS.slice(2)
    .map((c) => `${c.name} x${state.harvest[c.id]} (${sellValue(c, season)}c)`)
    .join("   ");
  ctx.fillText("Harvest: " + harvestA, PANEL_X + 12, 392);
  ctx.fillText(harvestB, PANEL_X + 12, 408);
  ctx.fillText(
    `Watering can: ${state.can} charge(s) — click the well to refill`,
    PANEL_X + 12,
    426
  );

  for (const b of BUTTONS) {
    const active =
      (b.id === "tool-seed" && state.tool === "seed") ||
      (b.id === "tool-water" && state.tool === "water") ||
      (b.id === "tool-harvest" && state.tool === "harvest") ||
      (b.id === "tool-clear" && state.tool === "clear");
    ctx.fillStyle = active ? "#ffd94e" : b.id === "endday" ? "#7ec850" : "#e3eed6";
    roundRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.strokeStyle = "#7a9a5e";
    ctx.lineWidth = active ? 3 : 1;
    ctx.stroke();
    ctx.fillStyle = "#243d20";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 4);
  }

  ctx.fillStyle = "#243d20";
  ctx.font = "12px sans-serif";
  ctx.textAlign = "left";
  wrapText(ctx, state.message, PANEL_X + 12, 440, PANEL_W - 24, 15);
  ctx.font = "11px sans-serif";
  ctx.fillStyle = "#5a6e52";
  ctx.fillText("Keys: WASD/arrows move, 1-4 tools, B buy seed,", PANEL_X + 12, 486);
  ctx.fillText("V sell, N next day. Click beds, well and buttons.", PANEL_X + 12, 500);
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(" ");
  let line = "";
  let cy = y;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

function drawHud(ctx, state) {
  ctx.fillStyle = "rgba(29,43,26,0.88)";
  roundRect(ctx, 12, 10, VIEW_W - 24, 52, 10);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Sunpatch Beds", 28, 43);
  const season = seasonOfDay(Math.min(state.day, 56));
  ctx.font = "bold 16px sans-serif";
  ctx.fillText(
    `Day ${Math.min(state.day, 56)} — ${season} ${dayInSeason(Math.min(state.day, 56))}/14`,
    250,
    43
  );
  ctx.fillText(`Weather: ${state.weather}`, 520, 43);
  ctx.fillStyle = "#ffd94e";
  ctx.fillText(`Coins: ${state.coins}`, 730, 43);
}

function drawSparkles(ctx, state, t) {
  for (const s of state.sparkles) {
    const r = plotRect(s.bed, s.plot);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2 - s.t * 0.5;
    ctx.fillStyle = s.color;
    ctx.globalAlpha = Math.max(0, 1 - s.t / 40);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(cx + Math.sin(i * 2.4) * 14, cy + Math.cos(i * 1.7) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawOver(ctx, state) {
  ctx.fillStyle = "rgba(20,30,18,0.78)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = "#fffbee";
  roundRect(ctx, 250, 150, 460, 220, 16);
  ctx.fill();
  ctx.fillStyle = "#2f4a2a";
  ctx.font = "bold 30px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Year complete!", VIEW_W / 2, 210);
  ctx.font = "18px sans-serif";
  ctx.fillText(`Final score: ${state.finalScore} coins`, VIEW_W / 2, 252);
  ctx.font = "14px sans-serif";
  ctx.fillText("Coins plus unsold harvest value.", VIEW_W / 2, 282);
  ctx.fillText("Press R to garden another year.", VIEW_W / 2, 312);
}

export function draw(ctx, state, t) {
  drawSky(ctx, state, t);
  drawBeds(ctx, state, t);
  drawWell(ctx, state);
  drawGardener(ctx, state, t);
  drawSparkles(ctx, state, t);
  drawHud(ctx, state);
  drawPanel(ctx, state);
  if (state.over) drawOver(ctx, state);
}
