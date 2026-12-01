// Sunpatch Beds — game state: beds, soil moisture, inventory, day cycle.

import {
  BEDS,
  PLOTS_PER_BED,
  START_COINS,
  CAN_CHARGES,
  MOISTURE_MAX,
  TOTAL_DAYS,
  WEATHERS,
  cropById,
  seasonOfDay,
  sellValue,
} from "./config.js";

let seed = 20261202;
export function rand() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}

export function makePlot() {
  return { crop: null, grown: 0, moisture: 1 };
}

export function newGame() {
  const beds = [];
  for (let b = 0; b < BEDS; b++) {
    const plots = [];
    for (let p = 0; p < PLOTS_PER_BED; p++) plots.push(makePlot());
    beds.push(plots);
  }
  return {
    day: 1,
    coins: START_COINS,
    beds,
    seeds: { sunradish: 6, moonbean: 3, emberpumpkin: 1, frostberry: 2 },
    harvest: { sunradish: 0, moonbean: 0, emberpumpkin: 0, frostberry: 0 },
    can: CAN_CHARGES,
    tool: "seed",
    seedChoice: "sunradish",
    weather: "Sunny",
    forecast: makeForecast(),
    gardener: { x: 480, y: 300, tx: 480, ty: 300 },
    message: "Pick a seed, click a bed to plant. Water every day!",
    over: false,
    finalScore: 0,
    sparkles: [],
  };
}

export function makeForecast() {
  const days = [];
  for (let i = 0; i < TOTAL_DAYS; i++) {
    const r = rand();
    days.push(r < 0.55 ? WEATHERS[0] : r < 0.8 ? WEATHERS[1] : WEATHERS[2]);
  }
  return days;
}

export function season(state) {
  return seasonOfDay(state.day);
}

export function plotAt(state, bed, plot) {
  return state.beds[bed][plot];
}

export function plantSeed(state, bed, plot) {
  const cell = plotAt(state, bed, plot);
  const crop = cropById(state.seedChoice);
  if (cell.crop) {
    state.message = "That plot is already planted.";
    return false;
  }
  if (state.seeds[crop.id] <= 0) {
    state.message = `No ${crop.name} seeds left — buy more with B.`;
    return false;
  }
  state.seeds[crop.id] -= 1;
  cell.crop = crop.id;
  cell.grown = 0;
  state.message = `Planted ${crop.name}. Keep it watered for ${crop.days} days.`;
  addSparkle(state, bed, plot, "#ffe27a");
  return true;
}

export function waterPlot(state, bed, plot) {
  const cell = plotAt(state, bed, plot);
  if (state.can <= 0) {
    state.message = "The watering can is empty — click the well to refill.";
    return false;
  }
  if (cell.moisture >= MOISTURE_MAX) {
    state.message = "That soil is already soaked.";
    return false;
  }
  state.can -= 1;
  cell.moisture = Math.min(MOISTURE_MAX, cell.moisture + 2);
  state.message = "Watered. Moist soil grows crops overnight.";
  addSparkle(state, bed, plot, "#7ec8ff");
  return true;
}

export function harvestPlot(state, bed, plot) {
  const cell = plotAt(state, bed, plot);
  if (!cell.crop) {
    state.message = "Nothing to harvest here.";
    return false;
  }
  const crop = cropById(cell.crop);
  if (cell.grown < crop.days) {
    state.message = `${crop.name} needs ${crop.days - cell.grown} more day(s).`;
    return false;
  }
  state.harvest[crop.id] += 1;
  cell.crop = null;
  cell.grown = 0;
  const value = sellValue(crop, season(state));
  state.message = `Harvested ${crop.name}! Worth ${value} coins this season.`;
  addSparkle(state, bed, plot, "#ffb84e");
  return true;
}

export function clearPlot(state, bed, plot) {
  const cell = plotAt(state, bed, plot);
  if (!cell.crop) {
    state.message = "That plot is already empty.";
    return false;
  }
  cell.crop = null;
  cell.grown = 0;
  state.message = "Cleared the plot.";
  return true;
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (state.coins < crop.seedPrice) {
    state.message = `Not enough coins for ${crop.name} seeds.`;
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  state.message = `Bought a ${crop.name} seed for ${crop.seedPrice} coins.`;
  return true;
}

export function sellHarvest(state) {
  let total = 0;
  for (const id of Object.keys(state.harvest)) {
    const crop = cropById(id);
    total += state.harvest[id] * sellValue(crop, season(state));
    state.harvest[id] = 0;
  }
  if (total === 0) {
    state.message = "No harvest to sell yet.";
    return false;
  }
  state.coins += total;
  state.message = `Sold the harvest for ${total} coins!`;
  return true;
}

export function refillCan(state) {
  state.can = CAN_CHARGES;
  state.message = "Watering can refilled at the well.";
}

export function endDay(state) {
  if (state.over) return;
  const rainy = state.weather === "Rainy";
  for (const bed of state.beds) {
    for (const cell of bed) {
      if (rainy) cell.moisture = Math.min(MOISTURE_MAX, cell.moisture + 1);
      if (cell.crop && cell.moisture > 0) {
        cell.grown = Math.min(cropById(cell.crop).days, cell.grown + 1);
      }
      cell.moisture = Math.max(0, cell.moisture - 1);
    }
  }
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    let value = state.coins;
    for (const id of Object.keys(state.harvest)) {
      value += state.harvest[id] * sellValue(cropById(id), "Winter");
    }
    state.finalScore = value;
    state.message = "The year is over — thanks for gardening!";
    return;
  }
  state.weather = state.forecast[state.day - 1] || "Sunny";
  const ripe = countRipe(state);
  state.message =
    ripe > 0
      ? `Day ${state.day}: ${ripe} crop(s) ripe and ready to harvest!`
      : `Day ${state.day} dawns ${state.weather.toLowerCase()}.`;
}

export function countRipe(state) {
  let n = 0;
  for (const bed of state.beds) {
    for (const cell of bed) {
      if (cell.crop && cell.grown >= cropById(cell.crop).days) n += 1;
    }
  }
  return n;
}

export function addSparkle(state, bed, plot, color) {
  state.sparkles.push({ bed, plot, color, t: 0 });
}
