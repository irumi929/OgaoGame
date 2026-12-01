// Route entries use seconds; the game clock uses milliseconds.
const route = (entries) => entries.map(([at, kind, lane], index) => ({
  id: index,
  at: at * 1000,
  kind,
  lane,
}));

const levels = {
  easy: {
    label: "簡易",
    catLimit: 2500,
    events: route([
      [4, "greens", "center"], [8, "basket", "center"],
      [12, "greens", "left"], [16, "stone", "right"],
      [21, "rice", "right"], [25, "stone", "center"], [29, "basket", "left"],
      [32, "cat"], [38, "greens", "left"], [42, "rival"],
      [47, "basket", "right"], [53, "basket", "left"],
      [56, "warning", "right"], [58, "scooter", "right"], [65, "exit"],
    ]),
  },
  hard: {
    label: "極難",
    catLimit: 1250,
    events: route([
      [4, "greens", "left"], [7, "basket", "left"], [8.6, "stone", "center"],
      [12, "greens", "right"], [14, "basket", "right"],
      [19, "rice", "center"], [20.5, "stone", "center"], [22, "basket", "left"],
      [25.5, "rice", "right"], [27, "stone", "right"],
      [32, "cat"], [35, "basket", "left"], [36.6, "stone", "center"],
      [38.2, "basket", "right"], [42, "rival"], [46, "greens", "center"],
      [47.6, "stone", "center"], [52, "basket", "left"], [53.6, "stone", "center"],
      [55.2, "basket", "right"], [57.8, "warning", "center"],
      [59, "scooter", "center"], [65, "exit"],
    ]),
  },
};
