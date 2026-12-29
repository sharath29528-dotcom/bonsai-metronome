// 5 levels for Bonsai Metronome (Phase 1)
window.BonsaiLevels = [
  {
    id: 1,
    name: "Spring Sprout",
    bpm: 60,
    totalTargets: 12,
    moves: 16,
    hint: "Match platform BPM (60, 90, 120) to solidify steps and reach the gate!",
    platforms: [
      { x: 0, y: 485, w: 960, h: 115, bpm: 60, solid: true, baseX: 0, moveRange: 0, matchedOnce: true },
      { x: 170, y: 400, w: 130, h: 18, bpm: 60, solid: true, baseX: 170, moveRange: 35, matchedOnce: false },
      { x: 410, y: 340, w: 130, h: 18, bpm: 90, solid: false, baseX: 410, moveRange: 40, matchedOnce: false },
      { x: 650, y: 390, w: 130, h: 18, bpm: 120, solid: false, baseX: 650, moveRange: 40, matchedOnce: false }
    ],
    knots: [],
    subtitle: "Find the rhythm. Press SPACE or Click on the beat."
  },
  {
    id: 2,
    name: "Morning Dew",
    bpm: 75,
    totalTargets: 16,
    subtitle: "The branches awaken. Keep your timing steady."
  },
  {
    id: 3,
    name: "Summer Canopy",
    bpm: 90,
    totalTargets: 20,
    subtitle: "Sunlight pours in. Prune and nurture with precision."
  },
  {
    id: 4,
    name: "Autumn Wind",
    bpm: 105,
    totalTargets: 24,
    subtitle: "Brisk tempo. Stay calm as the leaves turn."
  },
  {
    id: 5,
    name: "Zen Master",
    bpm: 120,
    totalTargets: 28,
    subtitle: "Final mastery. Become one with the metronome."
  }
];
