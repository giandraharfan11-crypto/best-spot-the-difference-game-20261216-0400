"use strict";
/* Six floating-garden scenes. Each palette re-skins the same rich diorama builder,
   so the hunt stays fresh: dawn, terraces, lantern night, atoll, canopy, sunset. */
const LEVELS = [
  {
    name: "Dawn Harbor of Awan", short: "Dawn Harbor", seed: 1601, diffs: 8, seconds: 210,
    sky: ["#2b4a8f", "#7fb2e5", "#ffd9a0"], sun: "#fff3b0", sunX: 0.80, sunY: 0.20, night: false,
    far: "#5b7fb8", mid: "#3e7d6b", ground: "#58a05c", groundDark: "#3c7a44", soil: "#8a5a3b",
    water: "#3fa7c4", roof: ["#c0392b", "#e67e22", "#8e44ad", "#16a085"], wall: ["#f7e3b8", "#f2c99a", "#d9ecf5", "#f6d7d7"],
    tree: ["#2e7d4f", "#43a35f", "#7cb342"], accent: "#ffcf4d", cloud: "rgba(255,255,255,0.92)",
  },
  {
    name: "Volcano Tea Terraces", short: "Tea Terraces", seed: 2718, diffs: 9, seconds: 210,
    sky: ["#3a7bd5", "#8fd0f2", "#e8fbff"], sun: "#fff8c9", sunX: 0.16, sunY: 0.16, night: false,
    far: "#6d8fb8", mid: "#4c8a5a", ground: "#6fbf5a", groundDark: "#4c9440", soil: "#7a4f30",
    water: "#57b8d6", roof: ["#a93226", "#d35400", "#7d3c98", "#117a65"], wall: ["#fdf0d0", "#f5d7a1", "#e3f2e8", "#f9e2e2"],
    tree: ["#1e6b3c", "#2f9e57", "#66bb6a"], accent: "#ffe082", cloud: "rgba(255,255,255,0.95)",
  },
  {
    name: "Lantern Night Market", short: "Night Market", seed: 3141, diffs: 10, seconds: 240,
    sky: ["#0d1440", "#27306e", "#5b3a7a"], sun: "#f5f0d8", sunX: 0.84, sunY: 0.15, night: true,
    far: "#2c3566", mid: "#274a44", ground: "#2f6b4a", groundDark: "#1f4d34", soil: "#5d4037",
    water: "#1d4e6b", roof: ["#e74c3c", "#f39c12", "#9b59b6", "#1abc9c"], wall: ["#f2d8a7", "#e8c39a", "#cfd8ec", "#eec9c9"],
    tree: ["#14532d", "#1e6b3c", "#2e7d4f"], accent: "#ffd54f", cloud: "rgba(200,210,255,0.55)",
  },
  {
    name: "Coral Atoll Gardens", short: "Coral Atoll", seed: 4242, diffs: 9, seconds: 210,
    sky: ["#1e90c8", "#6fd3e7", "#d8fbff"], sun: "#fffde7", sunX: 0.50, sunY: 0.13, night: false,
    far: "#4a9bb8", mid: "#2e9e8a", ground: "#7ed491", groundDark: "#4cae6b", soil: "#c2a06b",
    water: "#12b5c9", roof: ["#e84393", "#f39c12", "#6c5ce7", "#00b894"], wall: ["#fff3d6", "#ffe0ec", "#d6f5ff", "#e8ffd6"],
    tree: ["#00a86b", "#2ecc71", "#7ed957"], accent: "#ff8a5c", cloud: "rgba(255,255,255,0.95)",
  },
  {
    name: "Rainforest Canopy Village", short: "Canopy Village", seed: 5555, diffs: 10, seconds: 240,
    sky: ["#14532d", "#2e7d5b", "#b9f0c9"], sun: "#fff9c4", sunX: 0.22, sunY: 0.18, night: false,
    far: "#2c6e4f", mid: "#1e5c3a", ground: "#3d9950", groundDark: "#2a7038", soil: "#6d4c2f",
    water: "#2a9d8f", roof: ["#b03a2e", "#ca6f1e", "#6c3483", "#0e6655"], wall: ["#f5e0b8", "#eacd9d", "#d5e8d4", "#f2d7c9"],
    tree: ["#0b4d2a", "#157347", "#2f9e57"], accent: "#ffd54f", cloud: "rgba(240,255,240,0.85)",
  },
  {
    name: "Sunset Rice-Field Isles", short: "Sunset Isles", seed: 6789, diffs: 10, seconds: 240,
    sky: ["#3b2a6b", "#c94f6d", "#ffb36b"], sun: "#ffdf8e", sunX: 0.50, sunY: 0.34, night: false,
    far: "#7a4a72", mid: "#5c6e46", ground: "#8fbf4d", groundDark: "#66963a", soil: "#8a5a3b",
    water: "#e08a5c", roof: ["#922b21", "#ba4a00", "#5b2c6f", "#0b5345"], wall: ["#fdebd0", "#f5cba7", "#e8daef", "#fadbd8"],
    tree: ["#2e6b34", "#4c9440", "#82b54a"], accent: "#ffe082", cloud: "rgba(255,220,200,0.9)",
  },
];
const DIFF_KINDS = ["vanish", "recolor", "shift", "grow", "appear", "flip"];
const TOTAL_DIFFERENCES = LEVELS.reduce((sum, lv) => sum + lv.diffs, 0);
const DIFF_LABELS = {
  vanish: "something vanished", recolor: "a colour changed", shift: "something moved",
  grow: "something grew", appear: "something appeared", flip: "something flipped",
};
