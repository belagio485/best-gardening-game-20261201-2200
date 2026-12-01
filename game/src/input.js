// Sunpatch Beds — keyboard and mouse input: tools, movement, buttons.

import { BEDS, PLOTS_PER_BED, CROPS } from "./config.js";
import {
  plantSeed,
  waterPlot,
  harvestPlot,
  clearPlot,
  buySeed,
  sellHarvest,
  refillCan,
  endDay,
} from "./state.js";
import { plotRect, BUTTONS, WELL, seedButtonRect } from "./render.js";

let audioCtx = null;
export function blip(freq) {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = freq;
    osc.type = "triangle";
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
  } catch (err) {
    // Sound is decorative; the game plays silently without it.
  }
}

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function applyToolAt(state, bed, plot) {
  let ok = false;
  if (state.tool === "seed") ok = plantSeed(state, bed, plot);
  else if (state.tool === "water") ok = waterPlot(state, bed, plot);
  else if (state.tool === "harvest") ok = harvestPlot(state, bed, plot);
  else if (state.tool === "clear") ok = clearPlot(state, bed, plot);
  if (ok) blip(state.tool === "water" ? 520 : state.tool === "harvest" ? 880 : 660);
  return ok;
}

export function handleClick(state, x, y) {
  for (const b of BUTTONS) {
    if (!inside(x, y, b)) continue;
    if (b.id === "tool-seed") state.tool = "seed";
    else if (b.id === "tool-water") state.tool = "water";
    else if (b.id === "tool-harvest") state.tool = "harvest";
    else if (b.id === "tool-clear") state.tool = "clear";
    else if (b.id === "sell") sellHarvest(state);
    else if (b.id === "endday") endDay(state);
    blip(440);
    return;
  }
  for (let i = 0; i < CROPS.length; i++) {
    if (inside(x, y, seedButtonRect(i))) {
      state.seedChoice = CROPS[i].id;
      state.tool = "seed";
      state.message = `${CROPS[i].name} selected — ${CROPS[i].days} days, seed ${CROPS[i].seedPrice}c, sells ${CROPS[i].sellPrice}c (loves ${CROPS[i].favourite}).`;
      blip(560);
      return;
    }
  }
  if (inside(x, y, WELL)) {
    refillCan(state);
    state.gardener.tx = WELL.x + WELL.w / 2;
    state.gardener.ty = WELL.y - 8;
    blip(380);
    return;
  }
  for (let bed = 0; bed < BEDS; bed++) {
    for (let plot = 0; plot < PLOTS_PER_BED; plot++) {
      const r = plotRect(bed, plot);
      if (inside(x, y, r)) {
        state.gardener.tx = r.x + r.w / 2;
        state.gardener.ty = r.y + r.h + 14;
        applyToolAt(state, bed, plot);
        return;
      }
    }
  }
  state.gardener.tx = x;
  state.gardener.ty = y;
}

export function handleKey(state, key, restart) {
  const k = key.toLowerCase();
  if (k === "1") state.tool = "seed";
  else if (k === "2") state.tool = "water";
  else if (k === "3") state.tool = "harvest";
  else if (k === "4") state.tool = "clear";
  else if (k === "b") buySeed(state, state.seedChoice);
  else if (k === "v") sellHarvest(state);
  else if (k === "n" || k === "enter") endDay(state);
  else if (k === "r" && state.over) restart();
  else if (k === "tab") {
    const idx = CROPS.findIndex((c) => c.id === state.seedChoice);
    state.seedChoice = CROPS[(idx + 1) % CROPS.length].id;
    state.tool = "seed";
  }
}

export function moveGardener(state, keys, dt) {
  const g = state.gardener;
  const speed = 0.22 * dt;
  let moved = false;
  if (keys.has("a") || keys.has("arrowleft")) { g.x -= speed; moved = true; }
  if (keys.has("d") || keys.has("arrowright")) { g.x += speed; moved = true; }
  if (keys.has("w") || keys.has("arrowup")) { g.y -= speed; moved = true; }
  if (keys.has("s") || keys.has("arrowdown")) { g.y += speed; moved = true; }
  if (moved) {
    g.tx = g.x;
    g.ty = g.y;
  } else {
    const dx = g.tx - g.x;
    const dy = g.ty - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const step = Math.min(dist, speed);
      g.x += (dx / dist) * step;
      g.y += (dy / dist) * step;
    }
  }
  g.x = Math.max(24, Math.min(936, g.x));
  g.y = Math.max(90, Math.min(516, g.y));
}
