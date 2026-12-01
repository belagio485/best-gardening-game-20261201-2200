// Sunpatch Beds — boot, main loop and demo garden states.

import { newGame, plantSeed, waterPlot, harvestPlot, endDay } from "./state.js";
import { draw } from "./render.js";
import { handleClick, handleKey, moveGardener } from "./input.js";

const canvas = document.getElementById("garden");
const ctx = canvas.getContext("2d");

let state = newGame();
const keys = new Set();

function restart() {
  state = newGame();
}

function demoGarden(name) {
  const s = newGame();
  if (name === "cover") {
    s.day = 9;
    s.weather = s.forecast[8];
    s.coins = 86;
    s.tool = "water";
    const plan = [
      ["sunradish", 2], ["moonbean", 3], ["emberpumpkin", 5],
      ["frostberry", 2], ["sunradish", 1], ["moonbean", 4],
      ["emberpumpkin", 7], ["sunradish", 2], ["frostberry", 4],
      ["moonbean", 1], ["emberpumpkin", 3], ["sunradish", 0],
      ["frostberry", 5], ["moonbean", 2], ["emberpumpkin", 6],
      ["sunradish", 2], ["frostberry", 1], ["moonbean", 0],
    ];
    plan.forEach(([crop, grown], i) => {
      const bed = Math.floor(i / 6);
      const plot = i % 6;
      s.beds[bed][plot].crop = crop;
      s.beds[bed][plot].grown = grown;
      s.beds[bed][plot].moisture = (i % 3) + 1;
    });
    s.seeds = { sunradish: 4, moonbean: 2, emberpumpkin: 1, frostberry: 3 };
    s.harvest = { sunradish: 3, moonbean: 1, emberpumpkin: 0, frostberry: 0 };
    s.gardener = { x: 300, y: 262, tx: 300, ty: 262 };
    s.message = "Spring day 9: radishes ripe, pumpkins swelling. Water, pick, sell!";
  } else if (name === "water") {
    s.day = 3;
    s.weather = "Sunny";
    s.tool = "water";
    s.can = 4;
    s.beds[0][0] = { crop: "sunradish", grown: 1, moisture: 2 };
    s.beds[0][1] = { crop: "moonbean", grown: 1, moisture: 1 };
    s.beds[0][2] = { crop: "emberpumpkin", grown: 0, moisture: 0 };
    s.beds[1][0] = { crop: "frostberry", grown: 2, moisture: 3 };
    s.beds[1][1] = { crop: "sunradish", grown: 0, moisture: 1 };
    s.gardener = { x: 180, y: 196, tx: 180, ty: 196 };
    s.message = "Watering can in hand — dry soil (pale) will not grow tonight.";
  } else if (name === "harvest") {
    s.day = 24;
    s.weather = s.forecast[23];
    s.coins = 142;
    s.tool = "harvest";
    s.beds[0][0] = { crop: "emberpumpkin", grown: 7, moisture: 2 };
    s.beds[0][1] = { crop: "emberpumpkin", grown: 7, moisture: 1 };
    s.beds[0][2] = { crop: "moonbean", grown: 4, moisture: 2 };
    s.beds[1][0] = { crop: "frostberry", grown: 5, moisture: 3 };
    s.beds[1][1] = { crop: "sunradish", grown: 2, moisture: 1 };
    s.beds[2][3] = { crop: "moonbean", grown: 2, moisture: 2 };
    s.harvest = { sunradish: 5, moonbean: 3, emberpumpkin: 2, frostberry: 1 };
    s.seeds = { sunradish: 2, moonbean: 4, emberpumpkin: 2, frostberry: 1 };
    s.gardener = { x: 130, y: 196, tx: 130, ty: 196 };
    s.message = "Summer harvest: pick ripe crops, then sell while prices shine.";
  } else if (name === "end") {
    s.day = 56;
    s.weather = "Cloudy";
    s.coins = 231;
    s.beds[0][0] = { crop: "frostberry", grown: 5, moisture: 2 };
    s.beds[0][1] = { crop: "frostberry", grown: 4, moisture: 1 };
    s.beds[1][2] = { crop: "moonbean", grown: 4, moisture: 2 };
    s.harvest = { sunradish: 2, moonbean: 1, emberpumpkin: 1, frostberry: 3 };
    endDay(s);
  }
  return s;
}

const params = new URLSearchParams(location.search);
const demo = params.get("demo");
if (demo) state = demoGarden(demo);

canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  handleClick(state, x, y);
});

window.addEventListener("keydown", (event) => {
  const k = event.key.toLowerCase();
  if (k === "tab") event.preventDefault();
  keys.add(k);
  handleKey(state, event.key, restart);
});
window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  moveGardener(state, keys, dt);
  for (const s of state.sparkles) s.t += dt / 16;
  state.sparkles = state.sparkles.filter((s) => s.t < 40);
  draw(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Keep the state helpers referenced for tools that tree-shake modules.
export const _helpers = { plantSeed, waterPlot, harvestPlot };
