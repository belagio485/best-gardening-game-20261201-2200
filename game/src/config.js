// Sunpatch Beds — crop catalogue, seasons and tuning constants.

export const CROPS = [
  {
    id: "sunradish",
    name: "Sunradish",
    days: 2,
    seedPrice: 3,
    sellPrice: 9,
    favourite: "Spring",
    sprout: "#7ec850",
    leaf: "#3f9e4d",
    fruit: "#ff5a4e",
  },
  {
    id: "moonbean",
    name: "Moonbean",
    days: 4,
    seedPrice: 6,
    sellPrice: 22,
    favourite: "Summer",
    sprout: "#a8d86a",
    leaf: "#2e7d46",
    fruit: "#c9b8ff",
  },
  {
    id: "emberpumpkin",
    name: "Emberpumpkin",
    days: 7,
    seedPrice: 12,
    sellPrice: 55,
    favourite: "Autumn",
    sprout: "#8fce5a",
    leaf: "#357a3c",
    fruit: "#ff8c2e",
  },
  {
    id: "frostberry",
    name: "Frostberry",
    days: 5,
    seedPrice: 9,
    sellPrice: 38,
    favourite: "Winter",
    sprout: "#bfe3c0",
    leaf: "#4a8f7a",
    fruit: "#5ec8e8",
  },
];

export const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];
export const DAYS_PER_SEASON = 14;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON;

export const BEDS = 3;
export const PLOTS_PER_BED = 6;
export const START_COINS = 40;
export const CAN_CHARGES = 6;
export const MOISTURE_MAX = 3;

export const WEATHERS = ["Sunny", "Cloudy", "Rainy"];

export const SEASON_SKY = {
  Spring: ["#aee3ff", "#e8ffd9"],
  Summer: ["#7ec8ff", "#fff3b0"],
  Autumn: ["#ffc98a", "#ffe3c2"],
  Winter: ["#cfe4f5", "#ffffff"],
};

export const SEASON_BONUS = 1.5;

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function seasonOfDay(day) {
  const idx = Math.min(
    SEASONS.length - 1,
    Math.floor((day - 1) / DAYS_PER_SEASON)
  );
  return SEASONS[idx];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  const ratio = plot.grown / crop.days;
  if (ratio >= 1) return 4;
  if (ratio >= 0.66) return 3;
  if (ratio >= 0.33) return 2;
  if (ratio > 0) return 1;
  return 0;
}

export function sellValue(crop, season) {
  const bonus = crop.favourite === season ? SEASON_BONUS : 1;
  return Math.round(crop.sellPrice * bonus);
}
